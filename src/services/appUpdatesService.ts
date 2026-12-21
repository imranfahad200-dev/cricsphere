import type {
  AppUpdatesFeedPayload,
  AppUpdatesWsEvent,
} from '../types/appUpdatesTypes';
import { authService } from './authService';
import { safeStorage } from './storageUtils';

const SEEN_STORAGE_KEY = 'cs_updates_last_seen_at_v2';
const SEEN_IDS_STORAGE_KEY = 'cs_updates_seen_ids_v2';
const LEGACY_SEEN_STORAGE_KEY = 'cs_updates_last_seen_at_v1';
const MAX_STORED_SEEN_IDS = 200;

class AppUpdatesService {
  getLastSeenTimestamp(): string | null {
    return (
      safeStorage.getItem(SEEN_STORAGE_KEY) ||
      safeStorage.getItem(LEGACY_SEEN_STORAGE_KEY)
    );
  }

  getSeenIds(): Set<string> {
    try {
      const raw = safeStorage.getItem(SEEN_IDS_STORAGE_KEY);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return new Set();
      return new Set(parsed.filter((v): v is string => typeof v === 'string' && v.length > 0));
    } catch {
      return new Set();
    }
  }

  markSeen(timestamp: string | null | undefined, itemIds?: string[]): void {
    const val = timestamp || new Date().toISOString();
    safeStorage.setItem(SEEN_STORAGE_KEY, val);
    safeStorage.setItem(LEGACY_SEEN_STORAGE_KEY, val);

    if (itemIds && itemIds.length > 0) {
      const merged = this.getSeenIds();
      itemIds.forEach((id) => {
        if (id) merged.add(id);
      });
      const trimmed = Array.from(merged).slice(-MAX_STORED_SEEN_IDS);
      safeStorage.setItem(SEEN_IDS_STORAGE_KEY, JSON.stringify(trimmed));
    }
  }

  getUnseenItems(payload: AppUpdatesFeedPayload | null) {
    if (!payload || !payload.items || payload.items.length === 0) {
      return [];
    }
    const seenIds = this.getSeenIds();
    const seenRaw = this.getLastSeenTimestamp();
    const seenMs = seenRaw ? Date.parse(seenRaw) : NaN;

    return payload.items.filter((item) => {
      if (!item?.id) return false;
      if (seenIds.has(item.id)) return false;
      const itemMs = Date.parse(item.timestamp);
      if (Number.isFinite(seenMs) && Number.isFinite(itemMs)) {
        return itemMs > seenMs;
      }
      // If user has never seen any updates yet, treat only genuinely fresh items (last 24h) as unseen
      if (!Number.isFinite(seenMs) && Number.isFinite(itemMs)) {
        return Date.now() - itemMs <= 24 * 60 * 60 * 1000;
      }
      return false;
    });
  }

  hasUnseenUpdates(payload: AppUpdatesFeedPayload | null): boolean {
    return this.getUnseenItems(payload).length > 0;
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
