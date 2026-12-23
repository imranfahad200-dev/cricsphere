import { authService } from './authService';

const DEVICE_ID_KEY = 'cricsphere_device_uid_v1';
const PENDING_REF_KEY = 'cricsphere_pending_ref_v1';

export type ReferralShareChannel =
  | 'whatsapp'
  | 'copy_link'
  | 'copy_message'
  | 'native_share'
  | 'direct_open';

export type EffectiveAccountState = 'ACTIVE' | 'FROZEN' | 'BLOCKED' | 'DEACTIVATED';

export type ReferralVerificationStatus = 'PENDING' | 'VERIFIED' | 'FLAGGED' | 'REJECTED';

export interface MyReferralStats {
  referralCode: string;
  sharesCount: number;
  clicksCount: number;
  joinedCount: number;
  verifiedCount?: number;
  pendingCount?: number;
  flaggedCount?: number;
  rejectedCount?: number;
  conversionRate: number;
  invitedUsers: Array<{
    id: string;
    name: string;
    role: string;
    joinedAt: string;
    status: EffectiveAccountState;
    verificationStatus?: ReferralVerificationStatus;
    verificationReasons?: string[];
  }>;
}

export interface ReferralMiniUser {
  id: string;
  name: string;
  role: string;
  isAppAdmin: boolean;
  isRootAdmin: boolean;
  phone: string;
  email: string;
  referralCode: string;
  accountState: EffectiveAccountState;
  accountStatus: string;
  lockedUntil: string | null;
  moderationReason: string | null;
  moderatedByName: string | null;
  moderatedAt: string | null;
  onlineNow: boolean;
  activeSessions: number;
  city: string;
  country: string;
  deviceType: string;
  lastLoginAt: string;
  createdAt: string;
  linkType?: 'REFERRED' | 'SAME_DEVICE' | 'BOTH' | 'SAME_NETWORK';
  verificationStatus?: ReferralVerificationStatus;
  verificationReasons?: string[];
  activitySummary?: {
    matchesCount: number;
    teamsCount: number;
    tournamentsCount: number;
    totalScore: number;
  };
  referralReviewedByAdmin?: boolean;
}

export interface ReferrerNetworkRecord extends ReferralMiniUser {
  sharesCount: number;
  clicksCount: number;
  joinedCount: number;
  verifiedReferralsCount?: number;
  pendingReferralsCount?: number;
  flaggedReferralsCount?: number;
  rejectedReferralsCount?: number;
  linkedDeviceCount: number;
  sameNetworkCount?: number;
  conversionRate: number;
  channelBreakdown: Record<string, number>;
  lastSharedAt: string | null;
  lastClickAt: string | null;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  referredUsers: ReferralMiniUser[];
  linkedSameDeviceAccounts: ReferralMiniUser[];
}

export interface DeviceClusterRecord {
  clusterId: string;
  deviceHashShort: string;
  clusterType?: 'DEVICE' | 'HARDWARE' | 'NETWORK';
  accountsCount: number;
  riskLevel: 'MEDIUM' | 'HIGH';
  hasBlockedOrFrozen: boolean;
  accounts: ReferralMiniUser[];
}

export interface ModeratedUserRecord extends ReferralMiniUser {
  referredByName: string | null;
  linkedDeviceCount: number;
}

export interface ReferralAuditEventItem {
  id: string;
  type:
    | 'SHARE'
    | 'CLICK'
    | 'JOIN'
    | 'LINKED_DEVICE'
    | 'FRAUD_FLAG'
    | 'VERIFIED'
    | 'REJECTED'
    | 'BLOCK'
    | 'FREEZE'
    | 'UNBLOCK'
    | 'UNFREEZE';
  actorUserId?: string;
  actorName?: string;
  targetUserId?: string;
  targetName?: string;
  referralCode?: string;
  channel?: string;
  details: string;
  createdAt: string;
}

export interface AdminReferralsOverview {
  summary: {
    totalUsers: number;
    totalSharers: number;
    totalShares: number;
    totalClicks: number;
    totalReferredJoins: number;
    verifiedReferralsCount?: number;
    pendingReferralsCount?: number;
    flaggedReferralsCount?: number;
    rejectedReferralsCount?: number;
    conversionRate: number;
    linkedAccountClusters: number;
    multiAccountUsers: number;
    blockedUsersCount: number;
    frozenUsersCount: number;
  };
  referrers: ReferrerNetworkRecord[];
  deviceClusters: DeviceClusterRecord[];
  moderatedUsers: ModeratedUserRecord[];
  recentEvents: ReferralAuditEventItem[];
  generatedAt: string;
}

class ReferralService {
  private lastClaimedUserKey = '';

  public getOrCreateDeviceId(): string {
    if (typeof window === 'undefined') return '';
    try {
      let id = localStorage.getItem(DEVICE_ID_KEY);
      if (!id || id.length < 8) {
        id =
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `dev_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
        localStorage.setItem(DEVICE_ID_KEY, id);
      }
      return id;
    } catch {
      return '';
    }
  }

  /**
   * Computes a lightweight, privacy-safe hardware & browser signal signature
   * that stays stable across Incognito windows and cleared localStorage.
   */
  public getEnvFingerprint(): string {
    if (typeof window === 'undefined') return '';
    try {
      const nav = window.navigator as any;
      const scr = window.screen;
      const tz = (() => {
        try {
          return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
        } catch {
          return '';
        }
      })();
      let gpuHint = '';
      try {
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
        if (gl) {
          const dbg = (gl as any).getExtension('WEBGL_debug_renderer_info');
          if (dbg) {
            gpuHint = String((gl as any).getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '').slice(0, 64);
          }
        }
      } catch {
        // ignore WebGL restrictions
      }
      const parts = [
        scr ? `${Math.min(scr.width, scr.height)}x${Math.max(scr.width, scr.height)}x${scr.colorDepth || 0}` : '',
        String(window.devicePixelRatio || 1),
        String(nav?.hardwareConcurrency || 0),
        String(nav?.deviceMemory || 0),
        String(nav?.maxTouchPoints || 0),
        String(nav?.platform || '').slice(0, 32),
        String(nav?.language || '').slice(0, 16),
        tz.slice(0, 40),
        gpuHint,
      ];
      return parts.join('|').slice(0, 220);
    } catch {
      return '';
    }
  }

  public getPendingRefCode(): string {
    if (typeof window === 'undefined') return '';
    try {
      return (localStorage.getItem(PENDING_REF_KEY) || '').trim().toUpperCase();
    } catch {
      return '';
    }
  }

  public captureIncomingRefFromUrl(): void {
    if (typeof window === 'undefined') return;
    try {
      const params = new URLSearchParams(window.location.search || '');
      const rawRef = (params.get('ref') || params.get('invite') || '').trim().toUpperCase();
      const refCode = rawRef.replace(/[^A-Z0-9_-]/g, '').slice(0, 16);
      if (!refCode) return;

      const channel = (params.get('ch') || 'direct_open').slice(0, 24);
      localStorage.setItem(PENDING_REF_KEY, refCode);

      // Fire real click/visit event cleanly in background
      fetch('/api/referrals/track-visit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          refCode,
          channel,
          deviceId: this.getOrCreateDeviceId(),
          visitorId: this.getOrCreateDeviceId(),
          envFingerprint: this.getEnvFingerprint(),
        }),
      }).catch(() => {});
    } catch {
      // Non-blocking
    }
  }

  public async trackShare(channel: ReferralShareChannel): Promise<string | null> {
    try {
      const res = await fetch('/api/referrals/track-share', {
        method: 'POST',
        headers: authService.getAuthHeaders(true),
        credentials: 'same-origin',
        body: JSON.stringify({
          channel,
          deviceId: this.getOrCreateDeviceId(),
          envFingerprint: this.getEnvFingerprint(),
        }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data?.referralCode || null;
    } catch {
      return null;
    }
  }

  public async claimPendingReferralForUser(userId?: string): Promise<void> {
    if (!userId) return;
    const refCode = this.getPendingRefCode();
    const key = `${userId}:${refCode}`;
    if (this.lastClaimedUserKey === key) return;
    this.lastClaimedUserKey = key;

    try {
      const res = await fetch('/api/referrals/claim', {
        method: 'POST',
        headers: authService.getAuthHeaders(true),
        credentials: 'same-origin',
        body: JSON.stringify({
          refCode,
          deviceId: this.getOrCreateDeviceId(),
          envFingerprint: this.getEnvFingerprint(),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.claimed && typeof window !== 'undefined') {
          try {
            localStorage.removeItem(PENDING_REF_KEY);
          } catch {}
        }
      }
    } catch {
      this.lastClaimedUserKey = '';
    }
  }

  public async fetchMyReferralStats(): Promise<MyReferralStats | null> {
    try {
      const res = await fetch('/api/referrals/me', {
        headers: authService.getAuthHeaders(false),
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (!data?.success) return null;
      return data as MyReferralStats;
    } catch {
      return null;
    }
  }

  public async fetchAdminOverview(): Promise<AdminReferralsOverview> {
    const res = await fetch('/api/admin/referrals/overview', {
      headers: authService.getAuthHeaders(false),
      credentials: 'same-origin',
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || 'Could not load referrals & linked accounts data.');
    }
    return data as AdminReferralsOverview;
  }

  public async applyModerationAction(params: {
    userId: string;
    action: 'BLOCK' | 'FREEZE' | 'UNBLOCK' | 'UNFREEZE';
    reason?: string;
    freezeHours?: number;
    applyToLinked?: boolean;
  }): Promise<{ success: boolean; affectedCount: number; message: string; skippedNames?: string[] }> {
    const res = await fetch(`/api/admin/referrals/users/${encodeURIComponent(params.userId)}/action`, {
      method: 'POST',
      headers: authService.getAuthHeaders(true),
      credentials: 'same-origin',
      body: JSON.stringify({
        action: params.action,
        reason: params.reason || '',
        freezeHours: params.freezeHours || 0,
        applyToLinked: Boolean(params.applyToLinked),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || 'Action failed.');
    }
    return data;
  }

  public async reviewReferralEligibility(params: {
    userId: string;
    decision: 'VERIFY' | 'REJECT';
    reason?: string;
  }): Promise<{ success: boolean; verificationStatus: ReferralVerificationStatus; referrerRewardUnlocked?: boolean; message: string }> {
    const res = await fetch(`/api/admin/referrals/users/${encodeURIComponent(params.userId)}/review`, {
      method: 'POST',
      headers: authService.getAuthHeaders(true),
      credentials: 'same-origin',
      body: JSON.stringify({
        decision: params.decision,
        reason: params.reason || '',
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || 'Could not review referral.');
    }
    return data;
  }
}

export const referralService = new ReferralService();
