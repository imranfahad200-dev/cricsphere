import type {
  AppUpdatesFeedPayload,
  AppUpdatesWsEvent,
} from '../types/appUpdatesTypes';
import { authService } from './authService';
import { safeStorage } from './storageUtils';

const SEEN_STORAGE_KEY = 'cs_updates_last_seen_at_v1';

class AppUpdatesService {
  getLastSeenTimestamp(): string | null {
    return safeStorage.getItem(SEEN_STORAGE_KEY);
  }

  markSeen(timestamp: string | null | undefined): void {
    const val = timestamp || new Date().toISOString();
    safeStorage.setItem(SEEN_STORAGE_KEY, val);
  }

  hasUnseenUpdates(payload: AppUpdatesFeedPayload | null): boolean {
    if (!payload || !payload.latestTimestamp || payload.items.length === 0) {
      return false;
    }
    const latestMs = Date.parse(payload.latestTimestamp);
    if (!Number.isFinite(latestMs)) return false;

    const seenRaw = this.getLastSeenTimestamp();
    if (!seenRaw) {
      return true;
    }
    const seenMs = Date.parse(seenRaw);
    if (!Number.isFinite(seenMs)) return true;
    return latestMs > seenMs;
  }

  async fetchUpdatesFeed(): Promise<AppUpdatesFeedPayload> {
    const res = await fetch('/api/app/updates-feed', {
      headers: authService.getAuthHeaders(),
      cache: 'no-store',
    });
    const json = await res.json();
    if (!res.ok || !json?.success || !json?.data) {
      throw new Error(json?.error || 'Failed to load updates feed');
    }
    return json.data as AppUpdatesFeedPayload;
  }

  connectUpdatesStream(onEvent: (event: AppUpdatesWsEvent) => void): () => void {
    if (typeof window === 'undefined' || typeof WebSocket === 'undefined') {
      return () => {};
    }

    let ws: WebSocket | null = null;
    let closedByClient = false;
    let attempt = 0;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      if (closedByClient) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const token = authService.getToken();
      const query = token ? `?authToken=${encodeURIComponent(token)}` : '';
      const url = `${proto}//${window.location.host}/api/app/updates/ws${query}`;

      try {
        ws = new WebSocket(url);
      } catch {
        scheduleReconnect();
        return;
      }

      ws.onopen = () => {
        attempt = 0;
      };

      ws.onmessage = (msg) => {
        try {
          const parsed = JSON.parse(String(msg.data)) as AppUpdatesWsEvent;
          if (parsed && (parsed.type === 'UPDATES_INITIAL' || parsed.type === 'UPDATES_CHANGED')) {
            onEvent(parsed);
          }
        } catch {
          // ignore malformed event
        }
      };

      ws.onclose = () => {
        if (!closedByClient) {
          scheduleReconnect();
        }
      };

      ws.onerror = () => {
        // triggers onclose
      };
    };

    const scheduleReconnect = () => {
      if (closedByClient) return;
      attempt += 1;
      const delay = Math.min(20000, 2000 * Math.pow(1.6, Math.min(attempt - 1, 5)));
      if (reconnectTimer) clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(connect, delay);
    };

    connect();

    return () => {
      closedByClient = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (ws) {
        try {
          ws.close(1000, 'Updates listener unmounted');
        } catch {
          // ignore
        }
      }
    };
  }
}

export const appUpdatesService = new AppUpdatesService();
