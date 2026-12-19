import { authService } from './authService';

const VISITOR_STORAGE_KEY = 'cricsphere_visitor_id_v1';
const COORDS_CACHE_KEY = 'cricsphere_area_coords_v1';
const COORDS_TTL_MS = 15 * 60 * 1000;
const HEARTBEAT_MS = 45_000;

interface CachedCoords {
  latitude: number;
  longitude: number;
  accuracyMeters?: number;
  capturedAt: number;
}

function generateVisitorId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `v_${crypto.randomUUID().replace(/-/g, '')}`;
    }
  } catch {
    // fallback below
  }
  const bytes = new Uint8Array(12);
  try {
    crypto.getRandomValues(bytes);
  } catch {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return `v_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

function getOrCreateVisitorId(): string {
  try {
    const existing = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{12,64}$/.test(existing)) {
      return existing;
    }
    const created = generateVisitorId();
    window.localStorage.setItem(VISITOR_STORAGE_KEY, created);
    return created;
  } catch {
    return generateVisitorId();
  }
}

function readCachedCoords(): CachedCoords | undefined {
  try {
    const raw = window.localStorage.getItem(COORDS_CACHE_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as CachedCoords;
    if (
      typeof parsed?.latitude === 'number' &&
      typeof parsed?.longitude === 'number' &&
      typeof parsed?.capturedAt === 'number' &&
      Date.now() - parsed.capturedAt < COORDS_TTL_MS
    ) {
      return parsed;
    }
  } catch {
    // ignore storage parse failure
  }
  return undefined;
}

function saveCachedCoords(coords: CachedCoords) {
  try {
    window.localStorage.setItem(COORDS_CACHE_KEY, JSON.stringify(coords));
  } catch {
    // ignore storage quota failure
  }
}

class TrafficTracker {
  private visitorId: string | null = null;
  private currentScreen = 'home';
  private heartbeatTimer: number | null = null;
  private lastPingAt = 0;
  private lastViewKey = '';
  private lastViewAt = 0;
  private started = false;
  private coordsLookupAttempted = false;

  private ensureVisitorId(): string {
    if (!this.visitorId) {
      this.visitorId = getOrCreateVisitorId();
    }
    return this.visitorId;
  }

  private getTelemetryHints() {
    let timezone: string | undefined;
    let language: string | undefined;
    let platform: string | undefined;
    let screen: string | undefined;
    try {
      timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      language = navigator.language;
      platform = (navigator as any).userAgentData?.platform || navigator.platform;
      screen = `${window.screen.width}x${window.screen.height}`;
    } catch {
      // ignore missing browser APIs
    }
    return { timezone, language, platform, screen };
  }

  /**
   * Silently reads rounded device coordinates ONLY if browser permission is already granted.
   * Never triggers an unprompted permission popup on app load.
   */
  private async trySilentCoordsCapture(): Promise<void> {
    if (this.coordsLookupAttempted) return;
    if (readCachedCoords()) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation || !navigator.permissions) return;

    this.coordsLookupAttempted = true;
    try {
      const status = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
      if (status.state !== 'granted') return;
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const rounded: CachedCoords = {
            latitude: Math.round(pos.coords.latitude * 100) / 100,
            longitude: Math.round(pos.coords.longitude * 100) / 100,
            accuracyMeters: Number.isFinite(pos.coords.accuracy) ? Math.round(pos.coords.accuracy) : undefined,
            capturedAt: Date.now(),
          };
          saveCachedCoords(rounded);
          void this.sendPing(this.currentScreen, false);
        },
        () => {
          // silent failure
        },
        { maximumAge: COORDS_TTL_MS, timeout: 6000, enableHighAccuracy: false }
      );
    } catch {
      // silent failure
    }
  }

  /**
   * Explicit user opt-in to share rounded (~1.1 km) area location for accurate analytics.
   */
  public requestPreciseAreaShare(): Promise<{
    ok: boolean;
    area?: string;
    city?: string;
    country?: string;
    error?: string;
  }> {
    return new Promise((resolve) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        resolve({ ok: false, error: 'Location services are not supported on this device.' });
        return;
      }
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const rounded: CachedCoords = {
            latitude: Math.round(pos.coords.latitude * 100) / 100,
            longitude: Math.round(pos.coords.longitude * 100) / 100,
            accuracyMeters: Number.isFinite(pos.coords.accuracy) ? Math.round(pos.coords.accuracy) : undefined,
            capturedAt: Date.now(),
          };
          saveCachedCoords(rounded);
          const loc = await this.sendPing(this.currentScreen, false);
          if (loc) {
            resolve({ ok: true, area: loc.area, city: loc.city, country: loc.country });
          } else {
            resolve({ ok: false, error: 'Could not sync area location with server.' });
          }
        },
        (err) => {
          resolve({ ok: false, error: err?.message || 'Location permission was declined.' });
        },
        { maximumAge: 60_000, timeout: 10_000, enableHighAccuracy: false }
      );
    });
  }

  public async sendPing(
    screen: string,
    isView: boolean = true
  ): Promise<{ area: string; city: string; country: string; source: string } | null> {
    if (typeof window === 'undefined') return null;
    const cleanScreen = String(screen || 'home').trim().slice(0, 48) || 'home';
    this.currentScreen = cleanScreen;

    const now = Date.now();
    if (isView) {
      if (cleanScreen === this.lastViewKey && now - this.lastViewAt < 2000) {
        return null;
      }
      this.lastViewKey = cleanScreen;
      this.lastViewAt = now;
    } else if (now - this.lastPingAt < 4000) {
      return null;
    }
    this.lastPingAt = now;

    const visitorId = this.ensureVisitorId();
    const hints = this.getTelemetryHints();
    const cachedCoords = readCachedCoords();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    const token = authService.getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    if (hints.timezone) headers['x-cricsphere-tz'] = hints.timezone;
    if (hints.language) headers['x-client-language'] = hints.language;

    try {
      const res = await fetch('/api/traffic/ping', {
        method: 'POST',
        headers,
        credentials: 'same-origin',
        keepalive: true,
        body: JSON.stringify({
          visitorId,
          screen: cleanScreen,
          isView,
          clientTelemetry: hints,
          coords: cachedCoords
            ? {
                latitude: cachedCoords.latitude,
                longitude: cachedCoords.longitude,
                accuracyMeters: cachedCoords.accuracyMeters,
              }
            : undefined,
        }),
      });
      if (!res.ok) return null;
      const data = await res.json().catch(() => null);
      return data?.location || null;
    } catch {
      return null;
    }
  }

  public sendLeaveBeacon() {
    if (typeof window === 'undefined' || !this.visitorId) return;
    try {
      const payload = JSON.stringify({ visitorId: this.visitorId });
      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([payload], { type: 'application/json' });
        navigator.sendBeacon('/api/traffic/leave', blob);
      }
    } catch {
      // ignore unload failures
    }
  }

  public start(initialScreen: string): () => void {
    if (typeof window === 'undefined') return () => {};
    if (this.started) {
      void this.sendPing(initialScreen, true);
      return () => {};
    }
    this.started = true;
    this.currentScreen = initialScreen || 'home';

    void this.sendPing(this.currentScreen, true);
    void this.trySilentCoordsCapture();

    this.heartbeatTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && navigator.onLine !== false) {
        void this.sendPing(this.currentScreen, false);
      }
    }, HEARTBEAT_MS);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void this.sendPing(this.currentScreen, false);
      }
    };
    const onPageHide = () => {
      this.sendLeaveBeacon();
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      this.started = false;
      if (this.heartbeatTimer !== null) {
        window.clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = null;
      }
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
    };
  }
}

export const trafficTracker = new TrafficTracker();
