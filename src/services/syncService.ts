import {
  CricketMatch,
  DetailedBall,
  Tournament,
  League,
  TournamentTeam,
  AcademyState,
  LiveMatch,
} from '../types';
import { authService } from './authService';
import { durableBackupService } from './durableBackupService';
import { idbGet, idbSet } from '../utils/offlineStorage';

export type SyncStatus = 'SYNCED' | 'OFFLINE' | 'SYNCING' | 'SYNC ERROR';

export type SyncQueueItem =
  | {
      type: 'match';
      id: string;
      data: CricketMatch;
      timestamp: number;
    }
  | {
      type: 'delivery';
      id: string;
      matchId: string;
      data: DetailedBall;
      timestamp: number;
    }
  | {
      type: 'tournament';
      id: string;
      action: 'create' | 'update';
      data: Tournament;
      timestamp: number;
    }
  | {
      type: 'league';
      id: string;
      action: 'create' | 'update';
      data: League;
      timestamp: number;
    }
  | {
      type: 'team';
      id: string;
      action: 'create' | 'update';
      data: TournamentTeam;
      timestamp: number;
    }
  | {
      type: 'boards_sync';
      id: 'sync_boards_bundle';
      data: {
        boards: any[];
        teams: any[];
        players: any[];
        competitions: any[];
        seasons: any[];
        officials: any[];
        pools: any[];
      };
      timestamp: number;
    }
  | {
      type: 'academy_state';
      id: 'sync_academy_state';
      data: AcademyState;
      timestamp: number;
    }
  | {
      type: 'live_match_legacy';
      id: 'sync_live_match_legacy';
      data: LiveMatch;
      timestamp: number;
    }
  | {
      type: 'api_mutation';
      id: string;
      method: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
      url: string;
      body?: any;
      timestamp: number;
    };

type SyncListener = (status: SyncStatus, pendingCount?: number) => void;

class SyncService {
  private status: SyncStatus = 'SYNCED';
  private listeners: SyncListener[] = [];
  private syncQueueKey = 'criccoach_sync_queue_v1';
  private memoryQueue: SyncQueueItem[] = [];
  private isSyncing = false;
  private pendingFlushRequested = false;
  private consecutiveFailures = 0;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private hydrated = false;

  constructor() {
    this.memoryQueue = this.readSyncStorage();

    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => this.handleNetworkChange(true));
      window.addEventListener('offline', () => this.handleNetworkChange(false));
      document.addEventListener('visibilitychange', () => {
        if (navigator.onLine && this.memoryQueue.length > 0) {
          void this.processQueue();
        }
      });
      window.addEventListener('pagehide', () => {
        if (navigator.onLine && this.memoryQueue.length > 0) {
          void this.processQueue();
        }
      });

      this.status = navigator.onLine
        ? this.memoryQueue.length > 0
          ? 'SYNCING'
          : 'SYNCED'
        : 'OFFLINE';

      // Hydrate from IndexedDB vault in case large offline payloads exceeded localStorage limits
      void this.hydrateFromVault();

      if (typeof navigator !== 'undefined' && navigator.onLine && this.memoryQueue.length > 0) {
        this.scheduleRetry(500);
      }
    }
  }

  private scheduleRetry(delayMs?: number) {
    if (typeof window === 'undefined') return;
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    const backoffMs =
      delayMs ?? Math.min(12000, 2500 * Math.pow(1.6, Math.min(this.consecutiveFailures, 4)));
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      if (typeof navigator !== 'undefined' && navigator.onLine && this.memoryQueue.length > 0) {
        void this.processQueue();
      }
    }, backoffMs);
  }

  private async fetchWithTimeout(
    url: string,
    init: RequestInit,
    timeoutMs = 8000
  ): Promise<Response> {
    if (typeof AbortController === 'undefined') {
      return fetch(url, init);
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  private async hydrateFromVault() {
    try {
      const idbQueue = await idbGet<SyncQueueItem[]>(this.syncQueueKey);
      if (Array.isArray(idbQueue) && idbQueue.length > this.memoryQueue.length) {
        this.memoryQueue = idbQueue;
        this.saveQueue(this.memoryQueue);
      }
      this.hydrated = true;
      if (typeof navigator !== 'undefined' && navigator.onLine && this.memoryQueue.length > 0) {
        setTimeout(() => void this.processQueue(), 150);
      } else if (typeof navigator !== 'undefined' && navigator.onLine && this.memoryQueue.length === 0) {
        this.setStatus('SYNCED');
      }
    } catch {
      this.hydrated = true;
    }
  }

  private handleNetworkChange(isOnline: boolean) {
    if (!isOnline) {
      this.setStatus('OFFLINE');
    } else {
      this.setStatus('SYNCING');
      void this.processQueue();
    }
  }

  public setStatus(newStatus: SyncStatus) {
    this.status = newStatus;
    const count = this.memoryQueue.length;
    this.listeners.forEach((l) => l(newStatus, count));
  }

  public getStatus(): SyncStatus {
    return this.status;
  }

  public getPendingCount(): number {
    return this.getQueue().length;
  }

  public hasPendingMatchSync(matchId: string): boolean {
    if (!matchId) return false;
    return this.getQueue().some(
      (item) =>
        (item.type === 'match' && item.data?.id === matchId) ||
        (item.type === 'delivery' && item.matchId === matchId)
    );
  }

  public subscribe(listener: SyncListener): () => void {
    this.listeners.push(listener);
    listener(this.status, this.memoryQueue.length);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private upsertQueueItem(item: SyncQueueItem, dedupeById = true) {
    const queue = this.getQueue();
    if (dedupeById) {
      const idx = queue.findIndex((q) => q.id === item.id);
      if (idx >= 0) {
        queue[idx] = item;
      } else {
        queue.push(item);
      }
    } else {
      queue.push(item);
    }
    this.saveQueue(queue);

    if (typeof navigator !== 'undefined' && navigator.onLine) {
      void this.processQueue();
    } else {
      this.setStatus('OFFLINE');
    }
  }

  // Match upsert sync
  public queueMatchSync(match: CricketMatch) {
    this.upsertQueueItem({
      type: 'match',
      id: `sync_match_${match.id}`,
      data: match,
      timestamp: Date.now(),
    });
  }

  // Ball-by-ball audit delivery sync
  public queueDeliverySync(matchId: string, delivery: DetailedBall) {
    this.upsertQueueItem({
      type: 'delivery',
      id: `sync_ball_${delivery.id}`,
      matchId,
      data: delivery,
      timestamp: Date.now(),
    });
  }

  public queueTournamentSync(tournament: Tournament, action: 'create' | 'update' = 'update') {
    this.upsertQueueItem({
      type: 'tournament',
      id: `sync_tournament_${tournament.id}`,
      action,
      data: tournament,
      timestamp: Date.now(),
    });
  }

  public queueLeagueSync(league: League, action: 'create' | 'update' = 'update') {
    this.upsertQueueItem({
      type: 'league',
      id: `sync_league_${league.id}`,
      action,
      data: league,
      timestamp: Date.now(),
    });
  }

  public queueTeamSync(team: TournamentTeam, action: 'create' | 'update' = 'update') {
    this.upsertQueueItem({
      type: 'team',
      id: `sync_team_${team.id}`,
      action,
      data: team,
      timestamp: Date.now(),
    });
  }

  public queueBoardsSync(payload: {
    boards: any[];
    teams: any[];
    players: any[];
    competitions: any[];
    seasons: any[];
    officials: any[];
    pools: any[];
  }) {
    this.upsertQueueItem({
      type: 'boards_sync',
      id: 'sync_boards_bundle',
      data: payload,
      timestamp: Date.now(),
    });
  }

  public queueAcademyStateSync(state: AcademyState) {
    this.upsertQueueItem({
      type: 'academy_state',
      id: 'sync_academy_state',
      data: state,
      timestamp: Date.now(),
    });
  }

  public queueLiveMatchSync(liveMatch: LiveMatch) {
    this.upsertQueueItem({
      type: 'live_match_legacy',
      id: 'sync_live_match_legacy',
      data: liveMatch,
      timestamp: Date.now(),
    });
  }

  public queueApiMutation(params: {
    method: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    url: string;
    body?: any;
    dedupeKey?: string;
  }) {
    const id =
      params.dedupeKey ||
      `api_${params.method}_${params.url}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    this.upsertQueueItem({
      type: 'api_mutation',
      id,
      method: params.method,
      url: params.url,
      body: params.body,
      timestamp: Date.now(),
    });
  }

  public async processQueue(): Promise<{ uploaded: number; remaining: number }> {
    if (this.isSyncing) {
      this.pendingFlushRequested = true;
      return { uploaded: 0, remaining: this.memoryQueue.length };
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.setStatus('OFFLINE');
      return { uploaded: 0, remaining: this.memoryQueue.length };
    }

    const queue = this.getQueue();
    if (queue.length === 0 && !authService.getUser()?.offlinePendingSync) {
      this.setStatus('SYNCED');
      return { uploaded: 0, remaining: 0 };
    }

    this.isSyncing = true;
    this.setStatus('SYNCING');

    // Step 1: If the user created an account offline, register/sync their profile on the server FIRST
    const syncedUser = await authService.syncPendingOfflineProfile().catch(() => null);
    const user = syncedUser || authService.getUser();
    const headers = authService.getAuthHeaders(true);

    const remainingQueue: SyncQueueItem[] = [];
    let uploaded = 0;

    for (const item of queue) {
      try {
        if (item.type === 'match') {
          const scorerToken =
            typeof sessionStorage !== 'undefined'
              ? sessionStorage.getItem(`cs_scorer_link_${item.data?.id}`)
              : null;
          const reqHeaders: Record<string, string> = {
            ...headers,
            ...(scorerToken ? { 'X-Scorer-Token': scorerToken } : {}),
          };
          const match: CricketMatch = {
            ...item.data,
            createdBy:
              !item.data.createdBy || String(item.data.createdBy).startsWith('offline_')
                ? user?.id
                : item.data.createdBy,
            ownerId:
              !item.data.ownerId || String(item.data.ownerId).startsWith('offline_')
                ? user?.id
                : item.data.ownerId,
            ownerName: item.data.ownerName || user?.name,
            ownerMobile: item.data.ownerMobile || user?.localMobile || user?.normalizedPhone,
            ownerEmail:
              item.data.ownerEmail ||
              (user?.email && !user.email.endsWith('@cricsphere.phone') && !user.email.endsWith('@member.cricsphere.local')
                ? user.email
                : undefined),
          };
          if (durableBackupService.isMatchDeleted(match.id)) {
            continue;
          }
          const res = await this.fetchWithTimeout(`/api/matches/${encodeURIComponent(match.id)}`, {
            method: 'PUT',
            headers: reqHeaders,
            credentials: 'include',
            body: JSON.stringify(match),
          });
          if (!res.ok) {
            if (res.status === 410) {
              durableBackupService.markMatchDeleted(match.id);
              continue;
            }
            if (res.status === 403) {
              const errJson = await res.json().catch(() => null);
              if (errJson?.code === 'MATCH_COMPLETED_LOCKED') {
                uploaded++;
              }
              continue;
            }
            if (res.status === 404) {
              const postRes = await this.fetchWithTimeout('/api/matches', {
                method: 'POST',
                headers: reqHeaders,
                credentials: 'include',
                body: JSON.stringify(match),
              });
              if (postRes.ok) uploaded++;
              else if (postRes.status === 410) {
                durableBackupService.markMatchDeleted(match.id);
              } else if (postRes.status === 403) {
                const postErr = await postRes.json().catch(() => null);
                if (postErr?.code === 'MATCH_COMPLETED_LOCKED') uploaded++;
              } else if (postRes.status === 401 || postRes.status === 408 || postRes.status === 429 || postRes.status >= 500) {
                remainingQueue.push(item);
              }
            } else if (res.status === 409) {
              // Stale conflict ignored safely
            } else if (res.status >= 500 || res.status === 401 || res.status === 408 || res.status === 429) {
              remainingQueue.push(item);
            }
          } else {
            uploaded++;
          }
        } else if (item.type === 'delivery') {
          const scorerToken =
            typeof sessionStorage !== 'undefined'
              ? sessionStorage.getItem(`cs_scorer_link_${item.matchId}`)
              : null;
          const reqHeaders: Record<string, string> = {
            ...headers,
            ...(scorerToken ? { 'X-Scorer-Token': scorerToken } : {}),
          };
          const res = await fetch(`/api/matches/${encodeURIComponent(item.matchId)}/deliveries`, {
            method: 'POST',
            headers: reqHeaders,
            credentials: 'same-origin',
            body: JSON.stringify({ deliveries: [item.data] }),
          });
          if (res.ok) uploaded++;
          else if (res.status >= 500 || res.status === 401) remainingQueue.push(item);
        } else if (item.type === 'tournament') {
          const payload = {
            ...item.data,
            createdBy:
              !item.data.createdBy || String(item.data.createdBy).startsWith('offline_')
                ? user?.id
                : item.data.createdBy,
            ownerId:
              !item.data.ownerId || String(item.data.ownerId).startsWith('offline_')
                ? user?.id
                : item.data.ownerId,
            ownerName: item.data.ownerName || user?.name,
            ownerMobile: item.data.ownerMobile || user?.localMobile || user?.normalizedPhone,
            ownerEmail:
              item.data.ownerEmail ||
              (user?.email && !user.email.endsWith('@cricsphere.phone') && !user.email.endsWith('@member.cricsphere.local')
                ? user.email
                : undefined),
          };
          const targetUrl =
            item.action === 'create'
              ? '/api/tournaments'
              : `/api/tournaments/${encodeURIComponent(payload.id)}`;
          let res = await fetch(targetUrl, {
            method: item.action === 'create' ? 'POST' : 'PUT',
            headers,
            credentials: 'same-origin',
            body: JSON.stringify(payload),
          });
          if (item.action === 'update' && res.status === 404) {
            res = await fetch('/api/tournaments', {
              method: 'POST',
              headers,
              credentials: 'same-origin',
              body: JSON.stringify(payload),
            });
          }
          if (res.ok) uploaded++;
          else if (res.status >= 500 || res.status === 401) remainingQueue.push(item);
        } else if (item.type === 'league') {
          const payload = {
            ...item.data,
            createdBy:
              !item.data.createdBy || String(item.data.createdBy).startsWith('offline_')
                ? user?.id
                : item.data.createdBy,
            ownerId:
              !item.data.ownerId || String(item.data.ownerId).startsWith('offline_')
                ? user?.id
                : item.data.ownerId,
            ownerName: item.data.ownerName || user?.name,
            ownerMobile: item.data.ownerMobile || user?.localMobile || user?.normalizedPhone,
            ownerEmail:
              item.data.ownerEmail ||
              (user?.email && !user.email.endsWith('@cricsphere.phone') && !user.email.endsWith('@member.cricsphere.local')
                ? user.email
                : undefined),
          };
          const targetUrl =
            item.action === 'create'
              ? '/api/leagues'
              : `/api/leagues/${encodeURIComponent(payload.id)}`;
          let res = await fetch(targetUrl, {
            method: item.action === 'create' ? 'POST' : 'PUT',
            headers,
            credentials: 'same-origin',
            body: JSON.stringify(payload),
          });
          if (item.action === 'update' && res.status === 404) {
            res = await fetch('/api/leagues', {
              method: 'POST',
              headers,
              credentials: 'same-origin',
              body: JSON.stringify(payload),
            });
          }
          if (res.ok) uploaded++;
          else if (res.status >= 500 || res.status === 401) remainingQueue.push(item);
        } else if (item.type === 'team') {
          const payload = {
            ...item.data,
            createdBy:
              !item.data.createdBy || String(item.data.createdBy).startsWith('offline_')
                ? user?.id
                : item.data.createdBy,
            ownerId:
              !item.data.ownerId || String(item.data.ownerId).startsWith('offline_')
                ? user?.id
                : item.data.ownerId,
            ownerMobile: item.data.ownerMobile || user?.localMobile || user?.normalizedPhone,
            ownerEmail:
              item.data.ownerEmail ||
              (user?.email && !user.email.endsWith('@cricsphere.phone') && !user.email.endsWith('@member.cricsphere.local')
                ? user.email
                : undefined),
          };
          const targetUrl =
            item.action === 'create' ? '/api/teams' : `/api/teams/${encodeURIComponent(payload.id)}`;
          let res = await fetch(targetUrl, {
            method: item.action === 'create' ? 'POST' : 'PUT',
            headers,
            credentials: 'same-origin',
            body: JSON.stringify(payload),
          });
          if (item.action === 'update' && res.status === 404) {
            res = await fetch('/api/teams', {
              method: 'POST',
              headers,
              credentials: 'same-origin',
              body: JSON.stringify(payload),
            });
          }
          if (res.ok) uploaded++;
          else if (res.status >= 500 || res.status === 401 || res.status === 408 || res.status === 429) remainingQueue.push(item);
        } else if (item.type === 'boards_sync') {
          const res = await this.fetchWithTimeout('/api/boards/sync', {
            method: 'POST',
            headers,
            credentials: 'include',
            body: JSON.stringify(item.data),
          }, 12000);
          if (res.ok) uploaded++;
          else if (res.status >= 500 || res.status === 401 || res.status === 408 || res.status === 429) remainingQueue.push(item);
        } else if (item.type === 'academy_state') {
          const res = await this.fetchWithTimeout('/api/sync', {
            method: 'POST',
            headers,
            credentials: 'include',
            body: JSON.stringify({
              clientTimestamp: item.data.lastSyncTimestamp || item.timestamp,
              state: item.data,
            }),
          });
          if (res.ok) uploaded++;
          else if (res.status >= 500 || res.status === 401 || res.status === 408 || res.status === 429) remainingQueue.push(item);
        } else if (item.type === 'live_match_legacy') {
          const res = await this.fetchWithTimeout('/api/live-match', {
            method: 'POST',
            headers,
            credentials: 'include',
            body: JSON.stringify(item.data),
          });
          if (res.ok) uploaded++;
          else if (res.status >= 500 || res.status === 408 || res.status === 429) remainingQueue.push(item);
        } else if (item.type === 'api_mutation') {
          const res = await this.fetchWithTimeout(item.url, {
            method: item.method,
            headers,
            credentials: 'include',
            ...(item.body !== undefined && item.method !== 'DELETE'
              ? { body: JSON.stringify(item.body) }
              : {}),
          });
          if (res.ok) uploaded++;
          else if (res.status >= 500 || res.status === 401 || res.status === 408 || res.status === 429) remainingQueue.push(item);
        }
      } catch {
        remainingQueue.push(item);
      }
    }

    // Preserve any brand-new items appended while this flush was running
    const processedIds = new Set(queue.map((q) => q.id));
    const newlyAdded = this.memoryQueue.filter((q) => !processedIds.has(q.id));
    const mergedRemaining = [...remainingQueue, ...newlyAdded];

    this.saveQueue(mergedRemaining);
    this.isSyncing = false;

    if (uploaded > 0) {
      this.consecutiveFailures = 0;
    } else if (remainingQueue.length > 0) {
      this.consecutiveFailures++;
    }

    const shouldFlushAgain = this.pendingFlushRequested || newlyAdded.length > 0;
    this.pendingFlushRequested = false;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.setStatus('OFFLINE');
    } else if (mergedRemaining.length === 0) {
      this.setStatus('SYNCED');
      if (this.retryTimer) {
        clearTimeout(this.retryTimer);
        this.retryTimer = null;
      }
    } else if (shouldFlushAgain && newlyAdded.length > 0) {
      this.setStatus('SYNCING');
      setTimeout(() => void this.processQueue(), 0);
    } else {
      this.setStatus('SYNC ERROR');
      this.scheduleRetry();
    }

    return { uploaded, remaining: mergedRemaining.length };
  }

  public clearQueueForTests() {
    this.memoryQueue = [];
    this.saveQueue([]);
  }

  private readSyncStorage(): SyncQueueItem[] {
    if (this.memoryQueue.length > 0) {
      return this.memoryQueue;
    }
    try {
      if (typeof localStorage !== 'undefined') {
        const q = localStorage.getItem(this.syncQueueKey);
        return q ? JSON.parse(q) : [];
      }
    } catch {
      return [];
    }
    return [];
  }

  private getQueue(): SyncQueueItem[] {
    if (this.hydrated || this.memoryQueue.length > 0) {
      return [...this.memoryQueue];
    }
    const parsed = this.readSyncStorage();
    this.memoryQueue = parsed;
    return [...parsed];
  }

  private saveQueue(queue: SyncQueueItem[]) {
    this.memoryQueue = queue;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(this.syncQueueKey, JSON.stringify(queue));
      }
    } catch {
      // Ignore quota limits; IndexedDB holds full queue
    }
    try {
      void idbSet(this.syncQueueKey, queue);
    } catch (e) {
      console.warn('Failed to persist sync queue', e);
    }
  }
}

export const syncService = new SyncService();
