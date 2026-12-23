import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Crown,
  Flame,
  Gift,
  Loader2,
  Lock,
  Radio,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import type { UserAccount } from '../../types';
import {
  BROADCAST_FEATURE_LABELS,
  type BroadcastAccessConfig,
  type BroadcastFeatureKey,
  type ReferralMilestoneStatus,
  type UserBroadcastAccessSummary,
} from '../../types/broadcastAccess';
import { broadcastAccessService } from '../../services/broadcastAccessService';

interface ReferralRewardTargetsCardProps {
  user: UserAccount | null;
  access?: UserBroadcastAccessSummary | null;
  config?: BroadcastAccessConfig | null;
  compact?: boolean;
  onAccessUpdated?: (next: UserBroadcastAccessSummary) => void;
  onOpenShareApp?: () => void;
  onOpenBroadcastCenter?: (featureKey?: BroadcastFeatureKey) => void;
  onOpenAuth?: (mode?: 'login' | 'signup') => void;
}

function summarizeRewardFeatures(features: BroadcastFeatureKey[]): string {
  if (!features || features.length === 0) return 'OBS Link Only';
  if (features.length === 1 && features[0] === 'obs_link_only') {
    return 'OBS Link Only';
  }
  if (features.length >= 6) return 'Full Broadcast Studio';
  return features
    .slice(0, 2)
    .map((k) => BROADCAST_FEATURE_LABELS[k]?.shortLabel || k)
    .join(' + ')
    .concat(features.length > 2 ? ` +${features.length - 2}` : '');
}

function formatShortExpiry(iso?: string | null): string {
  if (!iso) return 'Active';
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return 'Active';
  const diffMs = d.getTime() - Date.now();
  if (diffMs <= 0) return 'Expired';
  const days = Math.floor(diffMs / 86400000);
  if (days >= 1) return `${days}d left`;
  const hrs = Math.max(1, Math.floor(diffMs / 3600000));
  return `${hrs}h left`;
}

export const ReferralRewardTargetsCard: React.FC<ReferralRewardTargetsCardProps> = ({
  user,
  access: externalAccess,
  config: externalConfig,
  compact = false,
  onAccessUpdated,
  onOpenShareApp,
  onOpenBroadcastCenter,
  onOpenAuth,
}) => {
  const [internalAccess, setInternalAccess] = useState<UserBroadcastAccessSummary | null>(() =>
    user?.id ? broadcastAccessService.getCachedAccess(user.id) : null
  );
  const [internalConfig, setInternalConfig] = useState<BroadcastAccessConfig | null>(null);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const access = externalAccess !== undefined ? externalAccess : internalAccess;
  const config = externalConfig !== undefined ? externalConfig : internalConfig;

  useEffect(() => {
    let active = true;
    const sync = () => {
      if (!active || externalAccess !== undefined) return;
      setInternalAccess(user?.id ? broadcastAccessService.getCachedAccess(user.id) : null);
    };
    const unsub = broadcastAccessService.subscribe(sync);

    if (externalConfig === undefined) {
      broadcastAccessService
        .fetchPublicConfig()
        .then((cfg) => {
          if (active) setInternalConfig(cfg);
        })
        .catch(() => {});
    }

    if (externalAccess === undefined && user?.id) {
      broadcastAccessService.ensureLoaded(user.id).then((res) => {
        if (active && res) setInternalAccess(res);
      });
    } else if (externalAccess === undefined && !user?.id) {
      setInternalAccess(null);
    }

    return () => {
      active = false;
      unsub();
    };
  }, [user?.id, externalAccess, externalConfig]);

  const milestones: ReferralMilestoneStatus[] = useMemo(() => {
    if (access?.referralProgress?.milestones && access.referralProgress.milestones.length > 0) {
      return access.referralProgress.milestones;
    }
    const cfgTiers = config?.referralReward?.milestones;
    if (Array.isArray(cfgTiers) && cfgTiers.length > 0) {
      return cfgTiers
        .filter((t) => t.enabled)
        .map((t) => ({
          id: t.id,
          title: t.title,
          requiredReferrals: t.requiredReferrals,
          currentProgress: 0,
          remaining: t.requiredReferrals,
          progressPercent: 0,
          rewardMaxMatches: t.rewardMaxMatches,
          rewardDurationDays: t.rewardDurationDays,
          rewardFeatures: t.rewardFeatures,
          isMega: Boolean(t.isMega),
          consecutiveRequired: Boolean(t.consecutiveRequired),
          status: 'LOCKED' as const,
        }));
    }
    if (config?.referralReward) {
      const rr = config.referralReward;
      return [
        {
          id: 'tier_starter',
          title: rr.rewardLabel || 'Starter OBS Reward',
          requiredReferrals: rr.requiredReferrals,
          currentProgress: 0,
          remaining: rr.requiredReferrals,
          progressPercent: 0,
          rewardMaxMatches: rr.rewardMaxMatches,
          rewardDurationDays: rr.rewardDurationDays,
          rewardFeatures: rr.rewardFeatures || ['obs_link_only'],
          isMega: false,
          consecutiveRequired: false,
          status: 'LOCKED' as const,
        },
        {
          id: 'tier_mega_10',
          title: 'Mega 10-Streak OBS Box',
          requiredReferrals: 10,
          currentProgress: 0,
          remaining: 10,
          progressPercent: 0,
          rewardMaxMatches: 12,
          rewardDurationDays: 30,
          rewardFeatures: ['obs_link_only'],
          isMega: true,
          consecutiveRequired: true,
          status: 'LOCKED' as const,
        },
      ];
    }
    return [];
  }, [access?.referralProgress?.milestones, config?.referralReward]);

  const referralEnabled =
    access?.referralProgress?.enabled ?? config?.referralReward?.enabled ?? true;
  const verifiedCount = access?.referralProgress?.joinedCount ?? 0;
  const consecutiveCount = access?.referralProgress?.consecutiveVerifiedCount ?? 0;
  const claimableCount =
    access?.referralProgress?.claimableCount ??
    milestones.filter((m) => m.status === 'CLAIMABLE').length;

  const visibleMilestones = compact
    ? (() => {
        const claimable = milestones.filter((m) => m.status === 'CLAIMABLE');
        const mega = milestones.find((m) => m.isMega);
        const nextLocked = milestones.find((m) => m.status === 'LOCKED' && !m.isMega);
        const picked: ReferralMilestoneStatus[] = [];
        const addUnique = (m?: ReferralMilestoneStatus) => {
          if (m && !picked.some((p) => p.id === m.id)) picked.push(m);
        };
        claimable.forEach(addUnique);
        addUnique(nextLocked || milestones.find((m) => m.status === 'LOCKED'));
        addUnique(mega);
        if (picked.length === 0) milestones.slice(0, 2).forEach(addUnique);
        return picked.slice(0, 2);
      })()
    : milestones;

  const handleClaim = async (tier: ReferralMilestoneStatus) => {
    if (!user) {
      onOpenAuth?.('login');
      return;
    }
    setClaimingId(tier.id);
    setFeedback(null);
    try {
      const res = await broadcastAccessService.claimReferralMilestone(tier.id);
      if (externalAccess === undefined) {
        setInternalAccess(res.access);
      }
      onAccessUpdated?.(res.access);
      setFeedback({ type: 'ok', text: res.message });
    } catch (err: any) {
      setFeedback({
        type: 'err',
        text: err?.message || 'Could not claim this reward right now.',
      });
    } finally {
      setClaimingId(null);
    }
  };

  if (!referralEnabled || milestones.length === 0) {
    return null;
  }

  return (
    <div
      className={`rounded-2xl border border-amber-500/35 bg-gradient-to-br from-slate-900 via-[#0e172a] to-amber-950/20 shadow-xl overflow-hidden ${
        compact ? 'p-3.5 space-y-3' : 'p-4 sm:p-5 space-y-4'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`relative flex items-center justify-center rounded-xl border border-amber-400/50 bg-gradient-to-br from-amber-500/30 to-emerald-500/20 text-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.28)] shrink-0 ${
              compact ? 'w-8 h-8' : 'w-10 h-10'
            }`}
          >
            <Gift className={compact ? 'w-4 h-4' : 'w-5 h-5'} />
            {claimableCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-500 px-1 text-[9px] font-black text-slate-950 shadow">
                {claimableCount}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <h3
              className={`font-black text-white tracking-tight flex items-center gap-1.5 ${
                compact ? 'text-xs' : 'text-sm sm:text-base'
              }`}
            >
              <span>Referral Reward Targets</span>
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            </h3>
            <p className={`${compact ? 'text-[10px]' : 'text-[11px]'} text-amber-100/80`}>
              ٹارگٹ مکمل کریں اور چمکتا ہوا ریوارڈ باکس حاصل کریں
            </p>
          </div>
        </div>

        {/* Verified & Streak Counters */}
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold tabular-nums">
          <span className="inline-flex items-center gap-1 rounded-lg border border-sky-500/35 bg-sky-500/10 px-2 py-1 text-sky-200">
            <Users className="w-3 h-3" />
            {verifiedCount} Verified
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2 py-1 text-amber-200">
            <Flame className="w-3 h-3 text-amber-400" />
            {consecutiveCount} Streak
          </span>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`rounded-xl border px-3 py-2 text-xs font-semibold flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'border-emerald-500/45 bg-emerald-950/50 text-emerald-200'
              : 'border-rose-500/45 bg-rose-950/50 text-rose-200'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <Lock className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Milestone Target Bars with Shining Reward Box at the End */}
      <div className={compact ? 'space-y-2.5' : 'space-y-3'}>
        {visibleMilestones.map((tier) => {
          const isClaimable = tier.status === 'CLAIMABLE';
          const isClaimed = tier.status === 'CLAIMED';
          const isMega = tier.isMega;
          const featuresSummary = summarizeRewardFeatures(tier.rewardFeatures);
          const pct = Math.max(0, Math.min(100, tier.progressPercent));

          const barGradient = isClaimed
            ? 'from-emerald-500 via-teal-400 to-emerald-400'
            : isMega
            ? 'from-amber-500 via-yellow-300 to-orange-400'
            : 'from-sky-500 via-emerald-400 to-amber-400';

          const boxStyle = isClaimed
            ? 'border-emerald-400/55 bg-emerald-950/45 text-emerald-200 shadow-[0_0_18px_rgba(16,185,129,0.22)]'
            : isClaimable
            ? isMega
              ? 'border-yellow-300 bg-gradient-to-br from-amber-500/35 via-yellow-500/25 to-orange-500/30 text-yellow-100 shadow-[0_0_28px_rgba(250,204,21,0.55)] ring-2 ring-yellow-300/60'
              : 'border-emerald-300 bg-gradient-to-br from-emerald-500/30 via-teal-500/20 to-amber-500/25 text-white shadow-[0_0_24px_rgba(16,185,129,0.48)] ring-2 ring-emerald-400/50'
            : isMega
            ? 'border-amber-400/50 bg-gradient-to-br from-amber-950/75 via-yellow-950/45 to-slate-900 text-amber-100 shadow-[0_0_22px_rgba(251,191,36,0.25)]'
            : 'border-amber-500/30 bg-gradient-to-br from-slate-900/95 via-amber-950/25 to-slate-950 text-amber-100 shadow-[0_0_14px_rgba(251,191,36,0.12)]';

          return (
            <div
              key={tier.id}
              className={`relative rounded-xl border transition-all ${
                isMega
                  ? 'border-amber-400/45 bg-gradient-to-r from-amber-950/35 via-slate-900/85 to-orange-950/25'
                  : 'border-slate-700/80 bg-slate-950/70'
              } ${compact ? 'p-2.5' : 'p-3.5'}`}
            >
              <div className={`flex flex-col sm:flex-row sm:items-center gap-3 ${compact ? 'gap-2.5' : ''}`}>
                {/* Left + Center: Target Label & Horizontal Progress Bar */}
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {isMega ? (
                        <Crown className="w-4 h-4 text-yellow-300 shrink-0 drop-shadow-[0_0_6px_rgba(253,224,71,0.7)]" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      )}
                      <span
                        className={`font-black truncate ${
                          isMega ? 'text-yellow-200' : 'text-white'
                        } ${compact ? 'text-[11px]' : 'text-xs sm:text-sm'}`}
                      >
                        {tier.title}
                      </span>
                      {tier.consecutiveRequired && (
                        <span className="rounded bg-orange-500/20 border border-orange-400/40 px-1.5 py-0.5 text-[9px] font-black uppercase text-orange-200 shrink-0">
                          Streak
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-black tabular-nums text-amber-300 shrink-0">
                      {Math.min(tier.currentProgress, tier.requiredReferrals)} / {tier.requiredReferrals}
                    </span>
                  </div>

                  {/* Target Bar Track */}
                  <div className="relative h-3 w-full rounded-full bg-slate-800/95 border border-slate-700/70 overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${barGradient} transition-all duration-500 ${
                        isClaimable || isMega ? 'shadow-[0_0_12px_rgba(251,191,36,0.55)]' : ''
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                    {isClaimable && (
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-pulse" />
                    )}
                  </div>

                  {/* Sub-status line */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                    <span
                      className={
                        isClaimed
                          ? 'font-bold text-emerald-300'
                          : isClaimable
                          ? 'font-black text-yellow-300 animate-pulse'
                          : 'text-slate-400'
                      }
                    >
                      {isClaimed
                        ? `Claimed · ${
                            tier.claimedRemainingMatches !== null && tier.claimedRemainingMatches !== undefined
                              ? `${tier.claimedRemainingMatches} matches left`
                              : 'Active'
                          } · ${formatShortExpiry(tier.claimedExpiresAt)}`
                        : isClaimable
                        ? 'Target completed! Tap reward box to claim now'
                        : tier.consecutiveRequired
                        ? `${tier.remaining} more consecutive verified users needed`
                        : `${tier.remaining} more verified ${tier.remaining === 1 ? 'user' : 'users'} needed`}
                    </span>
                  </div>
                </div>

                {/* Right End of Bar: Glowing / Shining Reward Symbol Box showing what is inside */}
                <div
                  className={`relative shrink-0 rounded-xl border transition-all ${boxStyle} ${
                    compact ? 'sm:w-[142px] p-2' : 'sm:w-[176px] p-2.5'
                  }`}
                >
                  {/* Shining star accent corner */}
                  {!isClaimed && (
                    <span className="pointer-events-none absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-yellow-200 to-amber-500 text-slate-950 shadow-[0_0_12px_rgba(253,224,71,0.9)] animate-pulse">
                      <Sparkles className="w-3 h-3" />
                    </span>
                  )}

                  <div className="flex items-center gap-2">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                        isClaimed
                          ? 'border-emerald-400/45 bg-emerald-500/20 text-emerald-300'
                          : isMega
                          ? 'border-yellow-300/60 bg-gradient-to-br from-yellow-400/35 to-amber-600/35 text-yellow-200 animate-pulse'
                          : 'border-amber-400/45 bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {isClaimed ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : isMega ? (
                        <Crown className="w-5 h-5" />
                      ) : (
                        <Gift className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0 leading-tight">
                      <div className="text-[11px] font-black text-white tabular-nums truncate">
                        {tier.rewardMaxMatches} {tier.rewardMaxMatches === 1 ? 'Match' : 'Matches'}
                      </div>
                      <div className="text-[10px] font-bold text-amber-300 tabular-nums truncate">
                        {tier.rewardDurationDays} Days
                      </div>
                      <div className="text-[9px] font-semibold text-slate-200/90 truncate">
                        {featuresSummary}
                      </div>
                    </div>
                  </div>

                  {/* Action button right inside the reward box at the end of the bar */}
                  <div className="mt-2">
                    {isClaimable ? (
                      <button
                        type="button"
                        disabled={claimingId === tier.id}
                        onClick={() => handleClaim(tier)}
                        className={`w-full inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-black uppercase tracking-wide transition shadow-md disabled:opacity-60 ${
                          isMega
                            ? 'bg-gradient-to-r from-yellow-300 to-amber-400 text-slate-950 hover:from-yellow-200 hover:to-amber-300'
                            : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                        }`}
                      >
                        {claimingId === tier.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Gift className="w-3 h-3" />
                        )}
                        {claimingId === tier.id ? 'Claiming...' : 'Claim Reward'}
                      </button>
                    ) : isClaimed && onOpenBroadcastCenter ? (
                      <button
                        type="button"
                        onClick={() => onOpenBroadcastCenter(tier.rewardFeatures[0] || 'obs_link_only')}
                        className="w-full inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-400/45 bg-emerald-500/20 px-2 py-1 text-[10px] font-bold text-emerald-200 hover:bg-emerald-500/30 transition"
                      >
                        <Radio className="w-3 h-3" />
                        Open OBS Link
                      </button>
                    ) : isClaimed ? (
                      <div className="w-full text-center rounded-lg border border-emerald-400/35 bg-emerald-500/10 py-1 text-[10px] font-bold text-emerald-300">
                        Reward Received
                      </div>
                    ) : (
                      <div className="w-full text-center rounded-lg border border-slate-700/80 bg-slate-950/60 py-1 text-[10px] font-bold text-slate-300 inline-flex items-center justify-center gap-1">
                        <Lock className="w-2.5 h-2.5 text-amber-400/80" />
                        Inside Box
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Anti-fraud status counts (full mode only) */}
      {!compact && access && (
        <div className="grid grid-cols-3 gap-2 text-center text-[11px] tabular-nums">
          <div className="rounded-lg border border-sky-500/30 bg-sky-950/20 px-2 py-1.5">
            <div className="text-sky-300 font-black">{access.referralProgress.pendingCount ?? 0}</div>
            <div className="text-[10px] text-slate-400">Pending</div>
          </div>
          <div className="rounded-lg border border-amber-500/30 bg-amber-950/20 px-2 py-1.5">
            <div className="text-amber-300 font-black">{access.referralProgress.flaggedCount ?? 0}</div>
            <div className="text-[10px] text-slate-400">Under Review</div>
          </div>
          <div className="rounded-lg border border-rose-500/30 bg-rose-950/20 px-2 py-1.5">
            <div className="text-rose-300 font-black">{access.referralProgress.rejectedCount ?? 0}</div>
            <div className="text-[10px] text-slate-400">Not Eligible</div>
          </div>
        </div>
      )}

      {/* Conditions note (full mode only) */}
      {!compact && access?.referralProgress?.rules && (
        <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 space-y-1.5 text-[11px] text-slate-300">
          <div className="font-bold text-emerald-300 flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" /> Conditions for a Valid Referral
          </div>
          <ul className="list-disc pl-4 space-y-0.5 text-slate-400">
            <li>Each invite must be a genuinely new user on a separate phone/browser.</li>
            {access.referralProgress.rules.blockSameNetwork && (
              <li>Same Wi-Fi/network signups or rapid bursts are held for Admin verification.</li>
            )}
            {access.referralProgress.rules.minAccountAgeHours > 0 && (
              <li>Account stays active for at least {access.referralProgress.rules.minAccountAgeHours} hours.</li>
            )}
            {access.referralProgress.rules.requireRealActivity && (
              <li>Invited user must score a match, create a team (2+ players), or start a tournament.</li>
            )}
            <li>
              10-Streak Mega Reward requires clean consecutive verified referrals without fraud rejections.
            </li>
          </ul>
        </div>
      )}

      {/* Share button footer */}
      {onOpenShareApp && (
        <button
          type="button"
          onClick={onOpenShareApp}
          className={`w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 font-black text-white shadow-lg transition ${
            compact ? 'py-2 text-[11px]' : 'py-2.5 text-xs'
          }`}
        >
          <Share2 className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
          Share App Link &amp; Complete Targets
        </button>
      )}
    </div>
  );
};
