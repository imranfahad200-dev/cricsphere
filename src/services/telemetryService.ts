import { authService } from './authService';
import type { ArchitectureTelemetrySnapshot } from '../types/architecture';

export type TelemetrySocketStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

const lastTrackedViewAt = new Map<string, number>();

export const telemetryService = {
  /**
   * Fire-and-forget client workflow usage & latency event.
   * Deliberately ignores self-telemetry views so opening the 3D view does not distort stats.
   */
  trackEvent(
    target: string,
    action: 'view' | 'action' | 'error' = 'view',
    detail?: string,
    latencyMs?: number
  ): void {
    const cleanTarget = String(target || '').trim();
    if (!cleanTarget || cleanTarget === 'architecture_3d') return;

    // Deduplicate rapid duplicate 'view' events on identical target within 1200ms
    if (action === 'view') {
      const now = Date.now();
      const prev = lastTrackedViewAt.get(cleanTarget) || 0;
      if (now - prev < 1200) return;
      lastTrackedViewAt.set(cleanTarget, now);
    }

    const token = authService.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    try {
      void fetch('/api/telemetry/track', {
        method: 'POST',
        headers,
        credentials: 'same-origin',
        keepalive: true,
        body: JSON.stringify({
          target: cleanTarget.slice(0, 64),
          action,
          detail: detail ? String(detail).slice(0, 140) : undefined,
          latencyMs: typeof latencyMs === 'number' && Number.isFinite(latencyMs) ? latencyMs : undefined,
        }),
      }).catch(() => {
        // Silent best-effort telemetry; never disrupt user workflows
      });
    } catch {
      // Ignore sync network dispatch failure
    }
  },

  async fetchArchitectureSnapshot(): Promise<ArchitectureTelemetrySnapshot> {
    const token = authService.getToken();
    const headers: Record<string, string> = {
      'Cache-Control': 'no-cache',
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch('/api/admin/architecture/telemetry', {
      method: 'GET',
      headers,
      credentials: 'same-origin',
    });

    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success || !data?.snapshot) {
      throw new Error(data?.error || `Failed to load live architecture telemetry (${res.status})`);
    }
    return data.snapshot as ArchitectureTelemetrySnapshot;
  },

  subscribeLiveSnapshot(
    onSnapshot: (snapshot: ArchitectureTelemetrySnapshot) => void,
    onStatus?: (status: TelemetrySocketStatus, errorMessage?: string) => void
  ): () => void {
    let closed = false;
    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let attempt = 0;

    const connect = () => {
      if (closed) return;
      onStatus?.(attempt === 0 ? 'connecting' : 'reconnecting');

      const token = authService.getToken();
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const qs = token ? `?authToken=${encodeURIComponent(token)}` : '';
      const wsUrl = `${proto}//${window.location.host}/api/telemetry/ws${qs}`;

      try {
        ws = new WebSocket(wsUrl);
      } catch (err: any) {
        onStatus?.('disconnected', err?.message || 'Unable to open live telemetry stream');
        return;
      }

      ws.onopen = () => {
        if (closed) {
          ws?.close();
          return;
        }
        attempt = 0;
        onStatus?.('connected');
      };

      ws.onmessage = (event) => {
        if (closed) return;
        try {
          const parsed = JSON.parse(String(event.data || '{}'));
          if (parsed?.type === 'TELEMETRY_SNAPSHOT' && parsed?.snapshot) {
            onSnapshot(parsed.snapshot as ArchitectureTelemetrySnapshot);
          }
        } catch {
          // ignore malformed frames
        }
      };

      ws.onclose = (ev) => {
        if (closed) return;
        // 1008 policy violation means not authorized; do not loop reconnect
        if (ev.code === 1008) {
          onStatus?.('disconnected', ev.reason || 'App Admin authorization required');
          return;
        }
        attempt += 1;
        const delayMs = Math.min(10000, 1000 * Math.pow(1.6, Math.min(attempt, 5)));
        onStatus?.('reconnecting');
        reconnectTimer = window.setTimeout(() => {
          connect();
        }, delayMs);
      };

      ws.onerror = () => {
        // onclose handles retry / error state cleanly
      };
    };

    connect();

    return () => {
      closed = true;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }
      if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
        try {
          ws.close(1000, 'View closed');
        } catch {
          // ignore
        }
      }
      onStatus?.('disconnected');
    };
  },
};
