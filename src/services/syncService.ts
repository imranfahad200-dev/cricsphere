import { CricketMatch, DetailedBall } from '../types';
import { authService } from './authService';

export type SyncStatus = 'SYNCED' | 'OFFLINE' | 'SYNCING' | 'SYNC ERROR';

type SyncListener = (status: SyncStatus) => void;

class SyncService {
  private status: SyncStatus = 'SYNCED';
  private listeners: SyncListener[] = [];
  private syncQueueKey = 'criccoach_sync_queue_v1';
  private isSyncing = false;

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => this.handleNetworkChange(true));
      window.addEventListener('offline', () => this.handleNetworkChange(false));
      this.status = navigator.onLine ? 'SYNCED' : 'OFFLINE';
      
      // Auto-trigger sync on startup if online
      if (navigator.onLine) {
        setTimeout(() => this.processQueue(), 1500);
      }
    }
  }

  private handleNetworkChange(isOnline: boolean) {
    if (!isOnline) {
      this.setStatus('OFFLINE');
    } else {
      this.setStatus('SYNCING');
      this.processQueue();
    }
  }

  public setStatus(newStatus: SyncStatus) {
    this.status = newStatus;
    this.listeners.forEach((l) => l(newStatus));
  }

  public getStatus(): SyncStatus {
    return this.status;
  }

  public subscribe(listener: SyncListener): () => void {
    this.listeners.push(listener);
    listener(this.status);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  // Queue a match update to be synced
  public queueMatchSync(match: CricketMatch) {
    try {
      const queue = this.getQueue();
      const existingIdx = queue.findIndex((item) => item.type === 'match' && item.data.id === match.id);
      if (existingIdx >= 0) {
        queue[existingIdx].data = match;
        queue[existingIdx].timestamp = Date.now();
      } else {
        queue.push({
          type: 'match',
          id: `sync_match_${match.id}`,
          data: match,
          timestamp: Date.now(),
        });
      }
      this.saveQueue(queue);

      if (typeof navigator !== 'undefined' && navigator.onLine) {
        this.processQueue();
      } else {
        this.setStatus('OFFLINE');
      }
    } catch (e) {
      console.error('Failed to queue match sync', e);
    }
  }

  // Queue deliveries for granular audit sync
  public queueDeliverySync(matchId: string, delivery: DetailedBall) {
    try {
      const queue = this.getQueue();
      queue.push({
        type: 'delivery',
        id: `sync_ball_${delivery.id}`,
        matchId,
        data: delivery,
        timestamp: Date.now(),
      });
      this.saveQueue(queue);
      if (typeof navigator !== 'undefined' && navigator.onLine) {
        this.processQueue();
      }
    } catch (e) {
      console.error('Failed to queue delivery sync', e);
    }
  }

  public async processQueue() {
    if (this.isSyncing || typeof navigator === 'undefined' || !navigator.onLine) return;
    const queue = this.getQueue();
    if (queue.length === 0) {
      this.setStatus('SYNCED');
      return;
    }

    this.isSyncing = true;
    this.setStatus('SYNCING');

    const token = authService.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const remainingQueue: any[] = [];

    for (const item of queue) {
      try {
        if (item.type === 'match') {
          const match: CricketMatch = item.data;
          const res = await fetch(`/api/matches/${match.id}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify(match),
          });
          if (!res.ok) {
            // Try POST if not exists
            if (res.status === 404) {
              await fetch('/api/matches', {
                method: 'POST',
                headers,
                body: JSON.stringify(match),
              });
            } else {
              remainingQueue.push(item);
            }
          }
        } else if (item.type === 'delivery') {
          const res = await fetch(`/api/matches/${item.matchId}/deliveries`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ deliveries: [item.data] }),
          });
          if (!res.ok) {
            remainingQueue.push(item);
          }
        }
      } catch (err) {
        console.warn('Network sync item failed, retaining in queue', item.id);
        remainingQueue.push(item);
      }
    }

    this.saveQueue(remainingQueue);
    this.isSyncing = false;

    if (remainingQueue.length === 0) {
      this.setStatus('SYNCED');
    } else {
      this.setStatus('SYNC ERROR');
    }
  }

  private getQueue(): any[] {
    try {
      const q = localStorage.getItem(this.syncQueueKey);
      return q ? JSON.parse(q) : [];
    } catch {
      return [];
    }
  }

  private saveQueue(queue: any[]) {
    try {
      localStorage.setItem(this.syncQueueKey, JSON.stringify(queue));
    } catch (e) {
      console.warn('Failed to save sync queue', e);
    }
  }
}

export const syncService = new SyncService();
