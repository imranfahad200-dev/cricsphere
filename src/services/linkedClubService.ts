import type {
  LinkedClubMirror,
  LinkedClubUpdateEvent,
  LinkedClubWsEvent,
} from '../types/linkedClubTypes';
import { authService } from './authService';

export type LinkedClubStreamStatus = 'CONNECTING' | 'CONNECTED' | 'RECONNECTING' | 'DISCONNECTED';

const CACHE_KEY = 'cs_linked_clubs_cache_v1';
const URLS_KEY = 'cs_linked_clubs_urls_v1';
const ADMIN_UNLINKED_KEY = 'cs_linked_clubs_admin_unlinked_v1';

interface SavedClubUrlEntry {
  id: string;
  sourceUrl: string;
  syncIntervalSec: number;
  clubName?: string;
}

function canUseStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

function readJson<T>(key: string, fallback: T): T {
  if (!canUseStorage()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function getAdminUnlinkedSet(): Set<string> {
  const arr = readJson<string[]>(ADMIN_UNLINKED_KEY, []);
  return new Set(Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : []);
}

function markAdminUnlinked(clubId: string, sourceUrl?: string): void {
  const unlinked = getAdminUnlinkedSet();
  unlinked.add(clubId);
  if (sourceUrl) unlinked.add(sourceUrl.toLowerCase());
  writeJson(ADMIN_UNLINKED_KEY, Array.from(unlinked).slice(-200));

  const nextCache = getCachedClubs().filter((c) => c.id !== clubId);
  writeJson(CACHE_KEY, nextCache);

  const nextUrls = getSavedClubUrls().filter(
    (u) => u.id !== clubId && (!sourceUrl || u.sourceUrl.toLowerCase() !== sourceUrl.toLowerCase())
  );
  writeJson(URLS_KEY, nextUrls);
}

function clearAdminUnlinkedForUrl(clubId: string, sourceUrl: string): void {
  const unlinked = getAdminUnlinkedSet();
  const changed = unlinked.delete(clubId) || unlinked.delete(sourceUrl.toLowerCase());
  if (changed) {
    writeJson(ADMIN_UNLINKED_KEY, Array.from(unlinked));
  }
}

function getCachedClubs(): LinkedClubMirror[] {
  const unlinked = getAdminUnlinkedSet();
  const arr = readJson<LinkedClubMirror[]>(CACHE_KEY, []);
  if (!Array.isArray(arr)) return [];
  return arr.filter(
    (c) =>
      c &&
      typeof c === 'object' &&
      typeof c.id === 'string' &&
      typeof c.sourceUrl === 'string' &&
      !unlinked.has(c.id) &&
      !unlinked.has(c.sourceUrl.toLowerCase())
  );
}

function getSavedClubUrls(): SavedClubUrlEntry[] {
  const unlinked = getAdminUnlinkedSet();
  const arr = readJson<SavedClubUrlEntry[]>(URLS_KEY, []);
  if (!Array.isArray(arr)) return [];
  return arr.filter(
    (u) =>
      u &&
      typeof u.sourceUrl === 'string' &&
      !unlinked.has(u.id) &&
      !unlinked.has(u.sourceUrl.toLowerCase())
  );
}

function persistClubsToClientCache(clubs: LinkedClubMirror[]): void {
  if (!Array.isArray(clubs) || clubs.length === 0) return;
  const unlinked = getAdminUnlinkedSet();
  const valid = clubs.filter(
    (c) =>
      c &&
      typeof c.id === 'string' &&
      typeof c.sourceUrl === 'string' &&
      !unlinked.has(c.id) &&
      !unlinked.has(c.sourceUrl.toLowerCase())
  );
  if (valid.length === 0) return;

  // Persist compact URL registry first (tiny, always fits in localStorage)
  const urls: SavedClubUrlEntry[] = valid.map((c) => ({
    id: c.id,
    sourceUrl: c.sourceUrl,
    syncIntervalSec: c.syncIntervalSec || 15,
    clubName: c.clubName,
  }));
  writeJson(URLS_KEY, urls);

  // Persist full snapshot for instant offline/post-deploy display
  writeJson(CACHE_KEY, valid);
}

function upsertClubInClientCache(club: LinkedClubMirror): void {
  const existing = getCachedClubs();
  const idx = existing.findIndex(
    (c) => c.id === club.id || c.sourceUrl.toLowerCase() === club.sourceUrl.toLowerCase()
  );
  const next = idx >= 0 ? existing.map((c, i) => (i === idx ? club : c)) : [club, ...existing];
  persistClubsToClientCache(next);
}

function buildHeaders(extra?: Record<string, string>): HeadersInit {
  return {
    'Content-Type': 'application/json',
    ...authService.getAuthHeaders(),
    ...(extra || {}),
  };
}

class LinkedClubService {
  private rehydratingUrls = new Set<string>();

  /**
   * If a fresh deployment/container update wiped ephemeral server disk,
   * safely re-register any non-unlinked source URLs remembered by this browser
   * so real-time upstream mirroring automatically resumes.
   */
  private async rehydrateServerFromRememberedUrls(
    entries: SavedClubUrlEntry[]
  ): Promise<LinkedClubMirror[]> {
    const restored: LinkedClubMirror[] = [];
    for (const entry of entries) {
      const key = entry.sourceUrl.toLowerCase();
      if (this.rehydratingUrls.has(key)) continue;
      this.rehydratingUrls.add(key);
      try {
        const res = await fetch('/api/linked-clubs', {
          method: 'POST',
          headers: buildHeaders(),
          body: JSON.stringify({
            sourceUrl: entry.sourceUrl,
            syncIntervalSec: entry.syncIntervalSec || 15,
          }),
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.success && data?.data) {
          restored.push(data.data);
          upsertClubInClientCache(data.data);
        }
      } catch {
        // Keep cached view intact; retry on next fetch
      } finally {
        this.rehydratingUrls.delete(key);
      }
    }
    return restored;
  }

  async fetchLinkedClubs(): Promise<LinkedClubMirror[]> {
    const cached = getCachedClubs();
    const savedUrls = getSavedClubUrls();

    try {
      const res = await fetch('/api/linked-clubs', {
        headers: authService.getAuthHeaders(),
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        if (cached.length > 0) return cached;
        throw new Error(data?.error || 'Failed to load linked clubs');
      }
      const serverList: LinkedClubMirror[] = Array.isArray(data.data) ? data.data : [];

      if (serverList.length > 0) {
        persistClubsToClientCache(serverList);
        // Check if any remembered non-unlinked club is missing after an update/reset
        const serverUrls = new Set(serverList.map((c) => c.sourceUrl.toLowerCase()));
        const missingEntries = savedUrls.filter((u) => !serverUrls.has(u.sourceUrl.toLowerCase()));
        if (missingEntries.length > 0) {
          void this.rehydrateServerFromRememberedUrls(missingEntries);
        }
        return serverList;
      }

      // Server returned [] — if browser still remembers clubs that were NOT explicitly unlinked by admin,
      // keep showing them immediately and re-attach them on the server in the background.
      if (savedUrls.length > 0) {
        void this.rehydrateServerFromRememberedUrls(savedUrls);
        return cached;
      }

      return [];
    } catch (err) {
      if (cached.length > 0) return cached;
      throw err;
    }
  }

  async linkClubUrl(
    sourceUrl: string,
    syncIntervalSec = 15
  ): Promise<{ club: LinkedClubMirror; created: boolean }> {
    const trimmed = sourceUrl.trim();
    const res = await fetch('/api/linked-clubs', {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify({ sourceUrl: trimmed, syncIntervalSec }),
    });
    const data = await res.json();
    if (!res.ok || !data?.success || !data?.data) {
      throw new Error(data?.error || 'Unable to link external club URL');
    }
    clearAdminUnlinkedForUrl(data.data.id, data.data.sourceUrl);
    upsertClubInClientCache(data.data);
    return { club: data.data, created: Boolean(data.created) };
  }

  async syncClubNow(
    clubId: string,
    force = false
  ): Promise<{ changed: boolean; club: LinkedClubMirror; newUpdates: LinkedClubUpdateEvent[] }> {
    const res = await fetch(`/api/linked-clubs/${encodeURIComponent(clubId)}/sync`, {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify({ force }),
    });
    const data = await res.json();
    if (!res.ok || !data?.success || !data?.data) {
      throw new Error(data?.error || 'Sync check failed');
    }
    upsertClubInClientCache(data.data);
    return {
      changed: Boolean(data.changed),
      club: data.data,
      newUpdates: Array.isArray(data.newUpdates) ? data.newUpdates : [],
    };
  }

  async updateSyncSettings(
    clubId: string,
    settings: { autoSyncEnabled?: boolean; syncIntervalSec?: number }
  ): Promise<LinkedClubMirror> {
    const res = await fetch(`/api/linked-clubs/${encodeURIComponent(clubId)}/settings`, {
      method: 'PATCH',
      headers: buildHeaders(),
      body: JSON.stringify(settings),
    });
    const data = await res.json();
    if (!res.ok || !data?.success || !data?.data) {
      throw new Error(data?.error || 'Failed to update auto-sync settings');
    }
    upsertClubInClientCache(data.data);
    return data.data;
  }

  /**
   * Strictly App Admin only — sends explicit confirmation header and marks
   * an explicit unlink tombstone only after the server confirms 200 OK.
   */
  async unlinkClub(clubId: string, sourceUrl?: string): Promise<void> {
    const res = await fetch(
      `/api/linked-clubs/${encodeURIComponent(clubId)}?confirm=true`,
      {
        method: 'DELETE',
        headers: buildHeaders({ 'x-admin-unlink-confirm': 'true' }),
      }
    );
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || 'Only an App Admin can unlink a linked club.');
    }
    markAdminUnlinked(clubId, sourceUrl);
  }

  connectLiveStream(
    onEvent: (event: LinkedClubWsEvent) => void,
    onStatusChange?: (status: LinkedClubStreamStatus) => void
  ): () => void {
    if (typeof window === 'undefined' || typeof WebSocket === 'undefined') {
      onStatusChange?.('DISCONNECTED');
      return () => {};
    }

    let ws: WebSocket | null = null;
    let closedByClient = false;
    let reconnectAttempt = 0;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      if (closedByClient) return;
      onStatusChange?.(reconnectAttempt === 0 ? 'CONNECTING' : 'RECONNECTING');

      const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${wsProto}//${window.location.host}/api/linked-clubs/ws`;

      try {
        ws = new WebSocket(url);
      } catch {
        scheduleReconnect();
        return;
      }

      ws.onopen = () => {
        reconnectAttempt = 0;
        onStatusChange?.('CONNECTED');
      };

      ws.onmessage = (msg) => {
        try {
          const parsed = JSON.parse(String(msg.data)) as LinkedClubWsEvent;
          if (!parsed || typeof parsed.type !== 'string') return;

          if (parsed.type === 'LINKED_CLUBS_INITIAL') {
            if (Array.isArray(parsed.clubs) && parsed.clubs.length > 0) {
              persistClubsToClientCache(parsed.clubs);
              onEvent(parsed);
            } else {
              // Server sent empty list (e.g. right after container restart/update).
              // Keep cached clubs visible & trigger safe re-attach instead of wiping UI!
              const cached = getCachedClubs();
              const savedUrls = getSavedClubUrls();
              if (savedUrls.length > 0) {
                void this.rehydrateServerFromRememberedUrls(savedUrls);
              }
              if (cached.length > 0) {
                onEvent({ ...parsed, clubs: cached });
              } else {
                onEvent(parsed);
              }
            }
            return;
          }

          if (
            parsed.type === 'LINKED_CLUB_LINKED' ||
            parsed.type === 'LINKED_CLUB_UPDATED' ||
            parsed.type === 'LINKED_CLUB_CHECKED'
          ) {
            upsertClubInClientCache(parsed.club);
          } else if (parsed.type === 'LINKED_CLUB_REMOVED') {
            markAdminUnlinked(parsed.clubId);
          }

          onEvent(parsed);
        } catch {
          // ignore malformed frames
        }
      };

      ws.onclose = () => {
        if (closedByClient) {
          onStatusChange?.('DISCONNECTED');
          return;
        }
        onStatusChange?.('RECONNECTING');
        scheduleReconnect();
      };

      ws.onerror = () => {
        // Error handler triggers close -> reconnect cleanly
      };
    };

    const scheduleReconnect = () => {
      if (closedByClient) return;
      reconnectAttempt += 1;
      const delayMs = Math.min(15000, 1500 * Math.pow(1.6, Math.min(reconnectAttempt - 1, 5)));
      if (reconnectTimer) clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(connect, delayMs);
    };

    connect();

    return () => {
      closedByClient = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (ws) {
        try {
          ws.close(1000, 'Client closed linked clubs view');
        } catch {
          // ignore
        }
      }
      onStatusChange?.('DISCONNECTED');
    };
  }
}

export const linkedClubService = new LinkedClubService();
