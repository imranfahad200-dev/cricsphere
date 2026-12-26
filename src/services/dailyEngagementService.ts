import { authService } from './authService';
import { db } from './db';

const PREF_KEY = 'cricsphere_daily_notif_prefs_v1';

export interface DailyNotifPrefs {
  enabled: boolean;
  lastDeliveredDate: string | null;
  pushSubscribed: boolean;
  updatedAt: string;
}

export interface DailyDigestPayload {
  id: string;
  dateKey: string;
  category: 'live_match' | 'player_stats' | 'tournament' | 'feature';
  title: string;
  body: string;
  targetView: string;
  playerId?: string;
  matchId?: string;
  ctaLabel: string;
  createdAt: string;
}

function getLocalDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

class DailyEngagementService {
  private prefsListeners = new Set<(prefs: DailyNotifPrefs) => void>();
  private vapidPublicKeyCache = '';
  private checkRunning = false;

  public getPrefs(): DailyNotifPrefs {
    if (typeof window === 'undefined') {
      return { enabled: true, lastDeliveredDate: null, pushSubscribed: false, updatedAt: '' };
    }
    try {
      const raw = localStorage.getItem(PREF_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
          lastDeliveredDate: typeof parsed.lastDeliveredDate === 'string' ? parsed.lastDeliveredDate : null,
          pushSubscribed: Boolean(parsed.pushSubscribed),
          updatedAt: String(parsed.updatedAt || ''),
        };
      }
    } catch {
      // default below
    }
    return { enabled: true, lastDeliveredDate: null, pushSubscribed: false, updatedAt: '' };
  }

  private savePrefs(next: DailyNotifPrefs): void {
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    for (const fn of this.prefsListeners) {
      try {
        fn(next);
      } catch {
        // ignore listener errors
      }
    }
  }

  public subscribePrefs(listener: (prefs: DailyNotifPrefs) => void): () => void {
    this.prefsListeners.add(listener);
    return () => {
      this.prefsListeners.delete(listener);
    };
  }

  public getNotificationPermission(): NotificationPermission | 'unsupported' {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  }

  private getHeaders(): Record<string, string> {
    const token = authService.getToken();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
  }

  public async fetchTodayDigest(): Promise<{ digest: DailyDigestPayload | null; vapidPublicKey: string }> {
    const dateKey = getLocalDateKey();
    try {
      const res = await fetch(`/api/notifications/daily-digest?dateKey=${encodeURIComponent(dateKey)}`, {
        cache: 'no-store',
      });
      if (!res.ok) return { digest: null, vapidPublicKey: this.vapidPublicKeyCache };
      const data = await res.json();
      if (data?.vapidPublicKey) {
        this.vapidPublicKeyCache = String(data.vapidPublicKey);
      }
      return {
        digest: data?.digest || null,
        vapidPublicKey: this.vapidPublicKeyCache,
      };
    } catch {
      return { digest: null, vapidPublicKey: this.vapidPublicKeyCache };
    }
  }

  /**
   * Checks once per day whether the user has received today's engaging digest.
   * Respects quiet hours (09:00–20:59 local) for OS popups and never spams.
   */
  public async runDailyDigestCheck(): Promise<DailyDigestPayload | null> {
    if (typeof window === 'undefined' || this.checkRunning) return null;
    const prefs = this.getPrefs();
    if (!prefs.enabled) return null;

    const todayKey = getLocalDateKey();
    if (prefs.lastDeliveredDate === todayKey) return null;

    this.checkRunning = true;
    try {
      const { digest, vapidPublicKey } = await this.fetchTodayDigest();
      if (!digest) return null;

      // Always add politely into the in-app Notifications inbox (once per day, never duplicated)
      const mappedType =
        digest.category === 'player_stats'
          ? 'assessment'
          : digest.category === 'live_match'
          ? 'target'
          : digest.category === 'tournament'
          ? 'session'
          : 'announcement';

      db.upsertNotification({
        id: digest.id,
        title: digest.title,
        message: digest.body,
        date: 'Today',
        type: mappedType,
        isRead: false,
        playerId: digest.playerId,
        targetView: digest.targetView,
        matchId: digest.matchId,
        ctaLabel: digest.ctaLabel,
      });

      this.savePrefs({
        ...prefs,
        lastDeliveredDate: todayKey,
        updatedAt: new Date().toISOString(),
      });

      // Only trigger OS browser popup if already granted AND within polite daytime hours (09:00–20:59)
      const hour = new Date().getHours();
      if (
        hour >= 9 &&
        hour < 21 &&
        'Notification' in window &&
        Notification.permission === 'granted' &&
        'serviceWorker' in navigator
      ) {
        try {
          const reg = await navigator.serviceWorker.ready;
          await reg.showNotification(digest.title, {
            body: digest.body,
            icon: '/pwa-192x192.png?v=2',
            badge: '/pwa-192x192.png?v=2',
            tag: 'cricsphere-daily-digest',
            data: {
              url: digest.matchId
                ? `/?notifyView=live_match&matchId=${encodeURIComponent(digest.matchId)}`
                : digest.playerId
                ? `/?notifyView=my_cricket&playerId=${encodeURIComponent(digest.playerId)}`
                : `/?notifyView=${encodeURIComponent(digest.targetView)}`,
              targetView: digest.targetView,
              playerId: digest.playerId || null,
              matchId: digest.matchId || null,
            },
          });
        } catch {
          // Graceful non-fatal fallback if sandbox blocks OS notifications
        }
      }

      // If user already granted permission and push key is available, silently refresh subscription
      if (vapidPublicKey && 'Notification' in window && Notification.permission === 'granted') {
        void this.syncPushSubscription(vapidPublicKey, true);
      }

      return digest;
    } finally {
      this.checkRunning = false;
    }
  }

  private async syncPushSubscription(vapidPublicKey: string, enabled: boolean): Promise<boolean> {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window)) {
      return false;
    }
    try {
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub && enabled && vapidPublicKey) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
        });
      }
      if (!sub) return false;

      const res = await fetch('/api/notifications/push/subscribe', {
        method: 'POST',
        headers: this.getHeaders(),
        credentials: 'same-origin',
        body: JSON.stringify({
          subscription: sub.toJSON(),
          enabled,
          timezoneOffsetMin: new Date().getTimezoneOffset(),
        }),
      });

      // Also register Chromium periodic background sync fallback when supported
      if (enabled && 'periodicSync' in reg) {
        try {
          await (reg as any).periodicSync.register('cricsphere-daily-digest', {
            minInterval: 24 * 60 * 60 * 1000, // 1 day
          });
        } catch {
          // Browser may restrict periodicSync until installed as PWA
        }
      }

      return res.ok;
    } catch {
      return false;
    }
  }

  public async enableBackgroundAlerts(): Promise<{
    ok: boolean;
    permission: NotificationPermission | 'unsupported';
    pushSubscribed: boolean;
    message: string;
  }> {
    const currentPrefs = this.getPrefs();
    if (typeof window === 'undefined' || !('Notification' in window)) {
      this.savePrefs({ ...currentPrefs, enabled: true, updatedAt: new Date().toISOString() });
      return {
        ok: true,
        permission: 'unsupported',
        pushSubscribed: false,
        message: 'In-app daily highlights are active. Browser alerts are not supported on this device.',
      };
    }

    let permission = Notification.permission;
    if (permission === 'default') {
      try {
        permission = await Notification.requestPermission();
      } catch {
        permission = Notification.permission;
      }
    }

    if (permission !== 'granted') {
      this.savePrefs({
        ...currentPrefs,
        enabled: true,
        pushSubscribed: false,
        updatedAt: new Date().toISOString(),
      });
      return {
        ok: false,
        permission,
        pushSubscribed: false,
        message: 'Notifications blocked by browser. In-app daily updates remain active.',
      };
    }

    const { vapidPublicKey } = await this.fetchTodayDigest();
    const subscribed = vapidPublicKey ? await this.syncPushSubscription(vapidPublicKey, true) : false;

    this.savePrefs({
      ...currentPrefs,
      enabled: true,
      pushSubscribed: subscribed,
      updatedAt: new Date().toISOString(),
    });

    // Ensure today's digest is populated cleanly
    await this.runDailyDigestCheck();

    return {
      ok: true,
      permission,
      pushSubscribed: subscribed,
      message: subscribed
        ? 'Daily background alerts enabled (max 1 gentle update/day during daytime).'
        : 'Daily alerts enabled (max 1 gentle update/day).',
    };
  }

  public async disableDailyAlerts(): Promise<void> {
    const currentPrefs = this.getPrefs();
    this.savePrefs({
      ...currentPrefs,
      enabled: false,
      pushSubscribed: false,
      updatedAt: new Date().toISOString(),
    });
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window) {
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          await fetch('/api/notifications/push/unsubscribe', {
            method: 'POST',
            headers: this.getHeaders(),
            credentials: 'same-origin',
            body: JSON.stringify({ endpoint: sub.endpoint }),
          }).catch(() => {});
          await sub.unsubscribe().catch(() => {});
        }
      } catch {
        // non-fatal
      }
    }
  }
}

export const dailyEngagementService = new DailyEngagementService();
