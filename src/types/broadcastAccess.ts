export type BroadcastFeatureKey =
  | 'obs_link_only'
  | 'live_overlay'
  | 'graphics_library'
  | 'graphics_designer'
  | 'autopilot_ads'
  | 'screens_health';

export type WalletProviderId = 'JazzCash' | 'SadaPay' | 'Easypaisa';

export type GrantSource = 'ADMIN_GRANT' | 'WALLET_PAYMENT' | 'REFERRAL_REWARD';

export type PaymentRequestStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED';

export interface BroadcastFeatureRate {
  key: BroadcastFeatureKey;
  label: string;
  description: string;
  pricePKR: number;
  durationDays: number;
  maxMatches?: number | null;
  enabled: boolean;
}

export interface WalletAccountConfig {
  enabled: boolean;
  accountTitle: string;
  accountNumber: string;
  instructions: string;
}

export interface ReferralRewardTier {
  id: string;
  title: string;
  requiredReferrals: number;
  rewardMaxMatches: number;
  rewardDurationDays: number;
  rewardFeatures: BroadcastFeatureKey[];
  isMega?: boolean;
  consecutiveRequired?: boolean;
  enabled: boolean;
}

export interface ReferralMilestoneStatus {
  id: string;
  title: string;
  requiredReferrals: number;
  currentProgress: number;
  remaining: number;
  progressPercent: number;
  rewardMaxMatches: number;
  rewardDurationDays: number;
  rewardFeatures: BroadcastFeatureKey[];
  isMega: boolean;
  consecutiveRequired: boolean;
  status: 'LOCKED' | 'CLAIMABLE' | 'CLAIMED';
  claimedGrantId?: string;
  claimedAt?: string;
  claimedExpiresAt?: string | null;
  claimedRemainingMatches?: number | null;
}

export interface BroadcastReferralRewardConfig {
  enabled: boolean;
  requiredReferrals: number;
  rewardFeatures: BroadcastFeatureKey[];
  rewardDurationDays: number;
  rewardMaxMatches: number;
  rewardLabel: string;
  // Configurable milestone reward bars (e.g. Starter, Rising, Mega 10-Streak)
  milestones?: ReferralRewardTier[];
  // Anti-fraud & genuine user verification rules
  minAccountAgeHours: number;
  requireRealActivity: boolean;
  minActivityScore: number;
  requirePhoneOrEmail: boolean;
  blockSameDevice: boolean;
  blockSameNetwork: boolean;
  maxDailyVerifiedPerReferrer: number;
  maxRewardsPerMonth: number;
  requireAdminApproval: boolean;
}

export interface BroadcastAccessConfig {
  schemaVersion?: number;
  currency: 'PKR';
  fullAccessBundle: {
    enabled: boolean;
    label: string;
    pricePKR: number;
    durationDays: number;
    maxMatches: number | null;
  };
  featureRates: BroadcastFeatureRate[];
  wallets: Record<WalletProviderId, WalletAccountConfig>;
  referralReward: BroadcastReferralRewardConfig;
  updatedAt: string;
  updatedByName?: string;
}

export interface BroadcastUserGrant {
  id: string;
  userId: string;
  userName: string;
  userPhone?: string;
  userEmail?: string;
  source: GrantSource;
  grantType: 'FULL' | 'LIMITED';
  allowedFeatures: BroadcastFeatureKey[];
  startedAt: string;
  expiresAt: string | null; // null only for permanent admin grant
  maxMatches: number | null; // null = unlimited matches
  usedMatchIds: string[];
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
  grantedByName?: string;
  note?: string;
  paymentRequestId?: string;
  referralMilestoneCount?: number;
  referralMilestoneTierId?: string;
}

export interface WalletPaymentRequest {
  id: string;
  userId: string;
  userName: string;
  userPhone?: string;
  userEmail?: string;
  planType: 'FULL_BUNDLE' | 'CUSTOM_FEATURES';
  requestedFeatures: BroadcastFeatureKey[];
  amountPKR: number;
  durationDays: number;
  maxMatches: number | null;
  walletProvider: WalletProviderId;
  senderAccountNumber: string;
  transactionId: string;
  note?: string;
  status: PaymentRequestStatus;
  createdAt: string;
  reviewedAt?: string;
  reviewedByName?: string;
  reviewNote?: string;
  activatedGrantId?: string;
}

export interface BroadcastAccessAuditEntry {
  id: string;
  type:
    | 'PAYMENT_SUBMITTED'
    | 'PAYMENT_CONFIRMED'
    | 'PAYMENT_REJECTED'
    | 'ADMIN_GRANT_CREATED'
    | 'GRANT_REVOKED'
    | 'REFERRAL_REWARD_GRANTED'
    | 'CONFIG_UPDATED';
  actorName: string;
  targetName?: string;
  details: string;
  createdAt: string;
}

export interface UserBroadcastAccessSummary {
  isAdmin: boolean;
  hasAnyAccess: boolean;
  isFullAccess: boolean;
  allowedFeatures: BroadcastFeatureKey[];
  expiresAt: string | null; // earliest/latest active expiry display
  latestExpiresAt: string | null;
  remainingMs: number | null;
  remainingMatches: number | null; // null = unlimited
  hasExpiredGrant: boolean;
  activeGrants: BroadcastUserGrant[];
  grantHistory: BroadcastUserGrant[];
  paymentRequests: WalletPaymentRequest[];
  referralProgress: {
    enabled: boolean;
    joinedCount: number; // verified referrals counted toward rewards
    consecutiveVerifiedCount?: number; // clean consecutive verified streak without fraud rejection
    pendingCount?: number;
    flaggedCount?: number;
    rejectedCount?: number;
    rewardsThisMonth?: number;
    maxRewardsPerMonth?: number;
    requiredReferrals: number;
    nextMilestoneAt: number;
    unlockedMilestones: number;
    claimableCount?: number;
    milestones?: ReferralMilestoneStatus[];
    rewardFeatures: BroadcastFeatureKey[];
    rewardDurationDays: number;
    rewardMaxMatches: number;
    rewardLabel: string;
    rules?: {
      minAccountAgeHours: number;
      requireRealActivity: boolean;
      minActivityScore: number;
      requirePhoneOrEmail: boolean;
      blockSameDevice: boolean;
      blockSameNetwork: boolean;
      maxDailyVerifiedPerReferrer: number;
      maxRewardsPerMonth: number;
      requireAdminApproval: boolean;
    };
  };
}

export interface AdminBroadcastAccessOverview {
  metrics: {
    totalConfirmedPKR: number;
    pendingRequestsCount: number;
    confirmedRequestsCount: number;
    rejectedRequestsCount: number;
    activeBroadcastersCount: number;
    adminGrantsCount: number;
    referralGrantsCount: number;
    expiredGrantsCount: number;
  };
  config: BroadcastAccessConfig;
  paymentRequests: WalletPaymentRequest[];
  grants: BroadcastUserGrant[];
  auditLog: BroadcastAccessAuditEntry[];
}

export const ALL_BROADCAST_FEATURES: BroadcastFeatureKey[] = [
  'obs_link_only',
  'live_overlay',
  'graphics_library',
  'graphics_designer',
  'autopilot_ads',
  'screens_health',
];

export const BROADCAST_FEATURE_LABELS: Record<
  BroadcastFeatureKey,
  { label: string; shortLabel: string; description: string }
> = {
  obs_link_only: {
    label: 'Match OBS Live Link Only',
    shortLabel: 'OBS Link Only',
    description: 'Generate OBS/vMix live match link only (no graphics studio, designer, or ads). Includes time & match limit.',
  },
  live_overlay: {
    label: 'Live Air & OBS/vMix URL',
    shortLabel: 'Live Air',
    description: 'Generate live overlay link, control feed on/off, monitor program preview & live deck.',
  },
  graphics_library: {
    label: 'Pro Graphics Library & Templates',
    shortLabel: 'Graphics Library',
    description: 'Ticker strips, 50/100 milestone cards, matchup, over summary, squad & board official graphics.',
  },
  graphics_designer: {
    label: 'Custom Graphics Designer Studio',
    shortLabel: 'Designer Studio',
    description: 'Design, customize and save branded broadcast graphics and layouts.',
  },
  autopilot_ads: {
    label: 'Autopilot, Sponsors & Ads Studio',
    shortLabel: 'Autopilot & Ads',
    description: 'Automated ball-by-ball graphic triggers, sponsors manager, live broadcast ads & social drafts.',
  },
  screens_health: {
    label: 'Ground Screen & System Health',
    shortLabel: 'Screens & Health',
    description: 'Stadium jumbotron display, overlay defaults, broadcast audit trail & health checks.',
  },
};

export const WALLET_PROVIDER_META: Record<
  WalletProviderId,
  { name: string; colorClass: string; badgeClass: string; accentHex: string }
> = {
  JazzCash: {
    name: 'JazzCash',
    colorClass: 'from-rose-600 to-amber-500',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
    accentHex: '#e11d48',
  },
  SadaPay: {
    name: 'SadaPay',
    colorClass: 'from-teal-500 to-emerald-400',
    badgeClass: 'bg-teal-500/15 text-teal-300 border-teal-500/40',
    accentHex: '#14b8a6',
  },
  Easypaisa: {
    name: 'Easypaisa',
    colorClass: 'from-emerald-600 to-lime-500',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    accentHex: '#10b981',
  },
};
