import { authService } from './authService';
import type {
  AdminBroadcastAccessOverview,
  BroadcastAccessConfig,
  BroadcastFeatureKey,
  BroadcastUserGrant,
  UserBroadcastAccessSummary,
  WalletPaymentRequest,
  WalletProviderId,
} from '../types/broadcastAccess';

type AccessListener = () => void;

class BroadcastAccessService {
  private listeners: Set<AccessListener> = new Set();
  private cachedAccess: UserBroadcastAccessSummary | null = null;
  private cachedUserId: string | null = null;
  private inFlightPromise: Promise<UserBroadcastAccessSummary | null> | null = null;
  private expiryTimer: ReturnType<typeof setTimeout> | null = null;
  private lastFetchAt = 0;
  private authRejectedUserId: string | null = null;

  public subscribe(listener: AccessListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private hasLiveServerSession(userId?: string | null): boolean {
    const user = authService.getUser();
    if (!user) return false;
    if (userId && user.id !== userId) return false;
    if (authService.getToken()) return true;
    if (user.offlineSession) return false;
    return true;
  }

  private notifyCacheUpdated(): void {
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch {
        // ignore listener failure
      }
    });
  }

  public notifyChanged(): void {
    this.lastFetchAt = 0;
    this.authRejectedUserId = null;
    const uid = this.cachedUserId || authService.getUser()?.id || null;
    if (uid && this.hasLiveServerSession(uid)) {
      this.fetchMyAccess().catch(() => {
        this.notifyCacheUpdated();
      });
    } else {
      this.notifyCacheUpdated();
    }
  }

  private scheduleExpiryCheck(access: UserBroadcastAccessSummary): void {
    if (this.expiryTimer) {
      clearTimeout(this.expiryTimer);
      this.expiryTimer = null;
    }
    if (access.isAdmin) return;
    const now = Date.now();
    let soonestExpiryMs: number | null = null;
    for (const g of access.activeGrants || []) {
      if (!g.expiresAt) continue;
      const ms = new Date(g.expiresAt).getTime();
      if (Number.isFinite(ms) && ms > now) {
        soonestExpiryMs = soonestExpiryMs === null ? ms : Math.min(soonestExpiryMs, ms);
      }
    }
    if (soonestExpiryMs === null) return;
    // Cap timeout delay to max safe 32-bit int (~24 days)
    const delayMs = Math.min(Math.max(1000, soonestExpiryMs - now + 500), 2147483000);
    this.expiryTimer = setTimeout(() => {
      this.expiryTimer = null;
      this.lastFetchAt = 0;
      this.notifyCacheUpdated();
      if (this.cachedUserId && this.hasLiveServerSession(this.cachedUserId)) {
        this.fetchMyAccess().catch(() => {});
      }
    }, delayMs);
  }

  public clearCache(): void {
    if (this.expiryTimer) {
      clearTimeout(this.expiryTimer);
      this.expiryTimer = null;
    }
    const hadState = Boolean(this.cachedAccess || this.cachedUserId);
    this.cachedAccess = null;
    this.cachedUserId = null;
    this.lastFetchAt = 0;
    this.authRejectedUserId = null;
    this.inFlightPromise = null;
    if (hadState) {
      this.notifyCacheUpdated();
    }
  }

  public getCachedAccess(userId?: string | null): UserBroadcastAccessSummary | null {
    if (!this.cachedAccess) return null;
    if (userId && this.cachedUserId && this.cachedUserId !== userId) return null;
    return this.cachedAccess;
  }

  private getActiveNonExpiredFeatures(access: UserBroadcastAccessSummary | null): BroadcastFeatureKey[] {
    if (!access) return [];
    if (access.isAdmin) {
      return ['obs_link_only', 'live_overlay', 'graphics_library', 'graphics_designer', 'autopilot_ads', 'screens_health'];
    }
    const now = Date.now();
    const validFeatures = new Set<BroadcastFeatureKey>();
    for (const g of access.activeGrants || []) {
      if (g.status !== 'ACTIVE') continue;
      if (g.expiresAt) {
        const expMs = new Date(g.expiresAt).getTime();
        if (!Number.isFinite(expMs) || expMs <= now) continue;
      }
      for (const f of g.allowedFeatures || []) {
        validFeatures.add(f);
      }
    }
    return Array.from(validFeatures);
  }

  public hasActiveAccess(userId?: string | null): boolean {
    const access = this.getCachedAccess(userId);
    if (!access) return false;
    if (access.isAdmin) return true;
    return access.hasAnyAccess && this.getActiveNonExpiredFeatures(access).length > 0;
  }

  public hasFeature(feature: BroadcastFeatureKey, userId?: string | null): boolean {
    const access = this.getCachedAccess(userId);
    if (!access) return false;
    if (access.isAdmin) return true;
    return this.getActiveNonExpiredFeatures(access).includes(feature);
  }

  public async ensureLoaded(userId?: string | null, maxAgeMs = 15000): Promise<UserBroadcastAccessSummary | null> {
    if (!userId) {
      if (this.cachedAccess || this.cachedUserId) this.clearCache();
      return null;
    }
    if (!this.hasLiveServerSession(userId)) {
      return this.getCachedAccess(userId);
    }
    if (this.authRejectedUserId === userId && Date.now() - this.lastFetchAt < maxAgeMs) {
      return this.getCachedAccess(userId);
    }
    if (
      this.cachedAccess &&
      this.cachedUserId === userId &&
      Date.now() - this.lastFetchAt < maxAgeMs
    ) {
      return this.cachedAccess;
    }
    if (this.inFlightPromise && this.cachedUserId === userId) {
      return this.inFlightPromise;
    }
    try {
      return await this.fetchMyAccess(false);
    } catch {
      return this.getCachedAccess(userId);
    }
  }

  public async fetchPublicConfig(): Promise<BroadcastAccessConfig> {
    const res = await fetch('/api/broadcast-access/config', {
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success || !data?.config) {
      throw new Error(data?.error || 'Could not load Broadcast Access pricing.');
    }
    return data.config as BroadcastAccessConfig;
  }

  public async fetchMyAccess(allowSessionRecovery = true): Promise<UserBroadcastAccessSummary | null> {
    const initialUser = authService.getUser();
    if (!initialUser?.id) {
      this.clearCache();
      return null;
    }

    if (!this.hasLiveServerSession(initialUser.id)) {
      if (!allowSessionRecovery || (typeof navigator !== 'undefined' && !navigator.onLine)) {
        return null;
      }
      const restored = await authService.validateSession().catch(() => null);
      if (!restored?.id || !this.hasLiveServerSession(restored.id)) {
        this.authRejectedUserId = initialUser.id;
        this.lastFetchAt = Date.now();
        return null;
      }
    }

    const activeUser = authService.getUser();
    const userId = activeUser?.id || null;
    if (!userId) {
      this.clearCache();
      return null;
    }

    if (this.inFlightPromise && this.cachedUserId === userId) {
      return this.inFlightPromise;
    }

    if (this.cachedUserId !== userId) {
      this.cachedAccess = null;
      this.cachedUserId = userId;
      this.authRejectedUserId = null;
    }

    const requestAccess = () =>
      fetch('/api/broadcast-access/me', {
        headers: authService.getAuthHeaders(false),
        credentials: 'same-origin',
        cache: 'no-store',
      });

    const p = (async (): Promise<UserBroadcastAccessSummary | null> => {
      let res = await requestAccess();
      if (res.status === 401 && allowSessionRecovery && (typeof navigator === 'undefined' || navigator.onLine)) {
        const restored = await authService.validateSession().catch(() => null);
        if (restored?.id && this.hasLiveServerSession(restored.id)) {
          res = await requestAccess();
        }
      }

      if (res.status === 401) {
        this.clearCache();
        this.authRejectedUserId = userId;
        this.lastFetchAt = Date.now();
        return null;
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data?.access) {
        throw new Error(data?.error || 'Could not load your Broadcast Access status.');
      }
      const access = data.access as UserBroadcastAccessSummary;
      this.cachedAccess = access;
      this.cachedUserId = userId;
      this.lastFetchAt = Date.now();
      this.authRejectedUserId = null;
      this.scheduleExpiryCheck(access);
      this.notifyCacheUpdated();
      return access;
    })();

    this.inFlightPromise = p;
    try {
      return await p;
    } finally {
      if (this.inFlightPromise === p) {
        this.inFlightPromise = null;
      }
    }
  }

  public async submitWalletPaymentRequest(params: {
    planType: 'FULL_BUNDLE' | 'CUSTOM_FEATURES';
    requestedFeatures: BroadcastFeatureKey[];
    walletProvider: WalletProviderId;
    senderAccountNumber: string;
    transactionId: string;
    note?: string;
  }): Promise<{ request: WalletPaymentRequest; message: string }> {
    const res = await fetch('/api/broadcast-access/payment-requests', {
      method: 'POST',
      headers: authService.getAuthHeaders(true),
      credentials: 'same-origin',
      body: JSON.stringify(params),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || 'Could not submit payment confirmation request.');
    }
    this.notifyChanged();
    return {
      request: data.request as WalletPaymentRequest,
      message: data.message || 'Payment submitted for admin confirmation.',
    };
  }

  public async claimReferralMilestone(tierId: string): Promise<{
    grant: BroadcastUserGrant;
    access: UserBroadcastAccessSummary;
    message: string;
  }> {
    const res = await fetch('/api/broadcast-access/referral/claim-milestone', {
      method: 'POST',
      headers: authService.getAuthHeaders(true),
      credentials: 'same-origin',
      body: JSON.stringify({ tierId }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success || !data?.access) {
      throw new Error(data?.error || 'Could not claim referral reward.');
    }
    const access = data.access as UserBroadcastAccessSummary;
    const uid = authService.getUser()?.id || null;
    this.cachedAccess = access;
    this.cachedUserId = uid;
    this.lastFetchAt = Date.now();
    this.authRejectedUserId = null;
    this.scheduleExpiryCheck(access);
    this.notifyCacheUpdated();
    return {
      grant: data.grant as BroadcastUserGrant,
      access,
      message: data.message || 'Reward claimed successfully!',
    };
  }

  public async consumeMatch(matchId: string): Promise<{
    allowed: boolean;
    reason?: string;
    remainingMatches: number | null;
  }> {
    const res = await fetch('/api/broadcast-access/consume-match', {
      method: 'POST',
      headers: authService.getAuthHeaders(true),
      credentials: 'same-origin',
      body: JSON.stringify({ matchId }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        allowed: false,
        reason: data?.error || 'Match limit reached for your current Broadcast access.',
        remainingMatches: 0,
      };
    }
    return {
      allowed: Boolean(data?.allowed),
      reason: data?.reason,
      remainingMatches: data?.remainingMatches ?? null,
    };
  }

  public async fetchAdminOverview(): Promise<AdminBroadcastAccessOverview> {
    const res = await fetch('/api/admin/broadcast-access/overview', {
      headers: authService.getAuthHeaders(false),
      credentials: 'same-origin',
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || 'Could not load Broadcast Access admin overview.');
    }
    return data.overview as AdminBroadcastAccessOverview;
  }

  public async updateConfig(config: Partial<BroadcastAccessConfig>): Promise<BroadcastAccessConfig> {
    const res = await fetch('/api/admin/broadcast-access/config', {
      method: 'PUT',
      headers: authService.getAuthHeaders(true),
      credentials: 'same-origin',
      body: JSON.stringify({ config }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || 'Could not save Broadcast pricing and wallet settings.');
    }
    this.notifyChanged();
    return data.config as BroadcastAccessConfig;
  }

  public async reviewPaymentRequest(
    requestId: string,
    decision: 'CONFIRM' | 'REJECT',
    reviewNote?: string
  ): Promise<{ request: WalletPaymentRequest; grant?: BroadcastUserGrant }> {
    const res = await fetch(`/api/admin/broadcast-access/payments/${encodeURIComponent(requestId)}/review`, {
      method: 'POST',
      headers: authService.getAuthHeaders(true),
      credentials: 'same-origin',
      body: JSON.stringify({ decision, reviewNote }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || 'Could not process payment confirmation.');
    }
    this.notifyChanged();
    return { request: data.request, grant: data.grant };
  }

  public async grantBroadcasterAccess(params: {
    targetUserId: string;
    grantType: 'FULL' | 'LIMITED';
    allowedFeatures: BroadcastFeatureKey[];
    durationDays: number | null; // null = permanent
    maxMatches: number | null; // null = unlimited
    note?: string;
  }): Promise<BroadcastUserGrant> {
    const res = await fetch('/api/admin/broadcast-access/grants', {
      method: 'POST',
      headers: authService.getAuthHeaders(true),
      credentials: 'same-origin',
      body: JSON.stringify(params),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || 'Could not grant broadcaster access.');
    }
    this.notifyChanged();
    return data.grant as BroadcastUserGrant;
  }

  public async revokeGrant(grantId: string, reason?: string): Promise<void> {
    const res = await fetch(`/api/admin/broadcast-access/grants/${encodeURIComponent(grantId)}/revoke`, {
      method: 'POST',
      headers: authService.getAuthHeaders(true),
      credentials: 'same-origin',
      body: JSON.stringify({ reason }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || 'Could not revoke grant.');
    }
    this.notifyChanged();
  }
}

export const broadcastAccessService = new BroadcastAccessService();
