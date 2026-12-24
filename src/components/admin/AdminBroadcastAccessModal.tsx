import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Cloud,
  CloudOff,
  Crown,
  Gift,
  Loader2,
  Plus,
  Radio,
  RefreshCw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  UserPlus,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import type { UserAccount } from '../../types';
import {
  ALL_BROADCAST_FEATURES,
  BROADCAST_FEATURE_LABELS,
  type AdminBroadcastAccessOverview,
  type BroadcastAccessConfig,
  type BroadcastFeatureKey,
  type ReferralRewardTier,
  type WalletProviderId,
} from '../../types/broadcastAccess';
import {
  broadcastAccessService,
  type BroadcastCloudSyncStatus,
} from '../../services/broadcastAccessService';
import { securityService } from '../../services/securityService';
import { AdminSecurityVaultModal } from './AdminSecurityVaultModal';

interface AdminBroadcastAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserAccount | null;
}

type AdminTab = 'confirmations' | 'grants' | 'pricing' | 'referral';

export const AdminBroadcastAccessModal: React.FC<AdminBroadcastAccessModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [tab, setTab] = useState<AdminTab>('confirmations');
  const [overview, setOverview] = useState<AdminBroadcastAccessOverview | null>(null);
  const [configDraft, setConfigDraft] = useState<BroadcastAccessConfig | null>(null);
  const [usersList, setUsersList] = useState<UserAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [syncStatus, setSyncStatus] = useState<BroadcastCloudSyncStatus>(() =>
    broadcastAccessService.getCloudSyncStatus()
  );
  const [showVaultModal, setShowVaultModal] = useState(false);

  // Payment review filter
  const [reqFilter, setReqFilter] = useState<'PENDING' | 'ALL' | 'CONFIRMED' | 'REJECTED'>('PENDING');
  const [grantFilter, setGrantFilter] = useState<'ACTIVE' | 'ALL' | 'EXPIRED' | 'REVOKED'>('ACTIVE');
  const [reviewNoteMap, setReviewNoteMap] = useState<Record<string, string>>({});

  // Grant form state
  const [userSearch, setUserSearch] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [grantType, setGrantType] = useState<'FULL' | 'LIMITED'>('FULL');
  const [grantFeatures, setGrantFeatures] = useState<BroadcastFeatureKey[]>([
    'live_overlay',
    'graphics_library',
  ]);
  const [grantDurationDays, setGrantDurationDays] = useState<string>('30');
  const [grantMaxMatches, setGrantMaxMatches] = useState<string>('');
  const [grantNote, setGrantNote] = useState('');

  useEffect(() => {
    return broadcastAccessService.subscribeSyncStatus(setSyncStatus);
  }, []);

  const loadAll = async () => {
    setLoading(true);
    setNotice(null);
    try {
      const [ov, users] = await Promise.all([
        broadcastAccessService.fetchAdminOverview(),
        securityService.getAdminUsers().catch(() => [] as UserAccount[]),
      ]);
      setOverview(ov);
      setConfigDraft(JSON.parse(JSON.stringify(ov.config)));
      setUsersList(users);
      const latestSync = broadcastAccessService.getCloudSyncStatus();
      if (latestSync.restoredCount > 0) {
        setNotice({
          type: 'ok',
          text: `Auto-restored ${latestSync.restoredCount} saved Broadcast record(s) from permanent backup.`,
        });
      }
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Could not load Broadcast Access admin panel.' });
    } finally {
      setLoading(false);
    }
  };

  const handleConnectGoogleBackup = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const ok = await broadcastAccessService.connectGoogleBackupForAdmin();
      if (ok) {
        await loadAll();
        setNotice({
          type: 'ok',
          text: 'Cloud backup connected. All Pending, Confirmed, Rejected payments & Active packages are permanently synced.',
        });
      }
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Could not connect Google Cloud backup.' });
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      void loadAll();
    }
  }, [isOpen]);

  const filteredRequests = useMemo(() => {
    if (!overview) return [];
    if (reqFilter === 'ALL') return overview.paymentRequests;
    return overview.paymentRequests.filter((r) => r.status === reqFilter);
  }, [overview, reqFilter]);

  const packageBreakdown = useMemo(() => {
    const grants = overview?.grants || [];
    const active = grants.filter((g) => g.status === 'ACTIVE');
    const expired = grants.filter((g) => g.status === 'EXPIRED');
    const revoked = grants.filter((g) => g.status === 'REVOKED');
    const fullUsers = new Set<string>();
    const obsOnlyUsers = new Set<string>();
    const customUsers = new Set<string>();
    const walletUsers = new Set<string>();
    const referralUsers = new Set<string>();
    const adminUsers = new Set<string>();

    for (const g of active) {
      if (g.grantType === 'FULL') {
        fullUsers.add(g.userId);
      } else if (g.allowedFeatures.length === 1 && g.allowedFeatures[0] === 'obs_link_only') {
        obsOnlyUsers.add(g.userId);
      } else {
        customUsers.add(g.userId);
      }
      if (g.source === 'WALLET_PAYMENT') walletUsers.add(g.userId);
      else if (g.source === 'REFERRAL_REWARD') referralUsers.add(g.userId);
      else adminUsers.add(g.userId);
    }

    return {
      activeCount: active.length,
      expiredCount: expired.length,
      revokedCount: revoked.length,
      fullUsersCount: fullUsers.size,
      obsOnlyUsersCount: obsOnlyUsers.size,
      customUsersCount: customUsers.size,
      walletUsersCount: walletUsers.size,
      referralUsersCount: referralUsers.size,
      adminUsersCount: adminUsers.size,
    };
  }, [overview]);

  const filteredGrants = useMemo(() => {
    if (!overview) return [];
    if (grantFilter === 'ALL') return overview.grants;
    return overview.grants.filter((g) => g.status === grantFilter);
  }, [overview, grantFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return usersList.slice(0, 25);
    return usersList
      .filter(
        (u) =>
          (u.name || '').toLowerCase().includes(q) ||
          (u.email || '').toLowerCase().includes(q) ||
          (u.phone || '').toLowerCase().includes(q)
      )
      .slice(0, 25);
  }, [usersList, userSearch]);

  if (!isOpen) return null;

  const handleReviewPayment = async (reqId: string, decision: 'CONFIRM' | 'REJECT') => {
    setSaving(true);
    setNotice(null);
    try {
      await broadcastAccessService.reviewPaymentRequest(reqId, decision, reviewNoteMap[reqId] || '');
      setNotice({
        type: 'ok',
        text: decision === 'CONFIRM' ? 'Payment confirmed and Broadcast access activated!' : 'Payment request rejected.',
      });
      await loadAll();
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Action failed.' });
    } finally {
      setSaving(false);
    }
  };

  const handleGrantAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) {
      setNotice({ type: 'err', text: 'Please select a user to grant Broadcaster access.' });
      return;
    }
    if (grantType === 'LIMITED' && grantFeatures.length === 0) {
      setNotice({ type: 'err', text: 'Select at least one Broadcast feature.' });
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const dur = grantDurationDays.trim() === '' ? null : Math.max(1, Number(grantDurationDays) || 30);
      const maxM = grantMaxMatches.trim() === '' ? null : Math.max(1, Number(grantMaxMatches) || 1);
      await broadcastAccessService.grantBroadcasterAccess({
        targetUserId: selectedUserId,
        grantType,
        allowedFeatures: grantType === 'FULL' ? ALL_BROADCAST_FEATURES : grantFeatures,
        durationDays: dur,
        maxMatches: maxM,
        note: grantNote.trim() || undefined,
      });
      setNotice({ type: 'ok', text: 'Broadcaster permission granted successfully.' });
      setGrantNote('');
      await loadAll();
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Could not grant permission.' });
    } finally {
      setSaving(false);
    }
  };

  const handleRevokeGrant = async (grantId: string) => {
    setSaving(true);
    setNotice(null);
    try {
      await broadcastAccessService.revokeGrant(grantId, 'Revoked by Admin');
      setNotice({ type: 'ok', text: 'Broadcaster access revoked.' });
      await loadAll();
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Could not revoke grant.' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveConfig = async () => {
    if (!configDraft) return;
    setSaving(true);
    setNotice(null);
    try {
      const rawMilestones: ReferralRewardTier[] =
        configDraft.referralReward.milestones && configDraft.referralReward.milestones.length > 0
          ? configDraft.referralReward.milestones
          : [
              {
                id: 'tier_starter',
                title: configDraft.referralReward.rewardLabel || 'Starter OBS Reward',
                requiredReferrals: Math.max(1, Math.round(Number(configDraft.referralReward.requiredReferrals) || 2)),
                rewardMaxMatches: Math.max(1, Math.round(Number(configDraft.referralReward.rewardMaxMatches) || 2)),
                rewardDurationDays: Math.max(1, Math.round(Number(configDraft.referralReward.rewardDurationDays) || 7)),
                rewardFeatures: ['obs_link_only'],
                isMega: false,
                consecutiveRequired: false,
                enabled: true,
              },
            ];
      const cleanedMilestones: ReferralRewardTier[] = rawMilestones
        .map((m) => ({
          ...m,
          title: (m.title || `Target ${m.requiredReferrals}`).trim(),
          requiredReferrals: Math.max(1, Math.round(Number(m.requiredReferrals) || 1)),
          rewardMaxMatches: Math.max(1, Math.round(Number(m.rewardMaxMatches) || 1)),
          rewardDurationDays: Math.max(1, Math.round(Number(m.rewardDurationDays) || 7)),
          rewardFeatures:
            Array.isArray(m.rewardFeatures) && m.rewardFeatures.length > 0
              ? m.rewardFeatures
              : (['obs_link_only'] as BroadcastFeatureKey[]),
        }))
        .sort((a, b) => a.requiredReferrals - b.requiredReferrals);
      const primaryTier = cleanedMilestones.find((m) => m.enabled) || cleanedMilestones[0];

      const normalizedDraft: BroadcastAccessConfig = {
        ...configDraft,
        featureRates: configDraft.featureRates.map((r) =>
          r.key === 'obs_link_only'
            ? { ...r, maxMatches: Math.max(1, Math.floor(Number(r.maxMatches) || 3)) }
            : r
        ),
        referralReward: {
          ...configDraft.referralReward,
          requiredReferrals: primaryTier?.requiredReferrals ?? configDraft.referralReward.requiredReferrals,
          rewardMaxMatches: primaryTier?.rewardMaxMatches ?? configDraft.referralReward.rewardMaxMatches,
          rewardDurationDays: primaryTier?.rewardDurationDays ?? configDraft.referralReward.rewardDurationDays,
          rewardLabel: primaryTier?.title ?? configDraft.referralReward.rewardLabel,
          rewardFeatures: primaryTier?.rewardFeatures ?? ['obs_link_only'],
          milestones: cleanedMilestones,
        },
      };
      await broadcastAccessService.updateConfig(normalizedDraft);
      setNotice({ type: 'ok', text: 'Broadcast pricing, wallets, reward targets & referral rules saved.' });
      await loadAll();
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Could not save settings.' });
    } finally {
      setSaving(false);
    }
  };

  const toggleGrantFeature = (key: BroadcastFeatureKey) => {
    setGrantFeatures((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5 overflow-y-auto">
      <div className="relative w-full max-w-5xl max-h-[92vh] rounded-2xl border border-slate-700 bg-[#0b1324] text-slate-100 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 bg-slate-950/80 px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/40">
              <Radio className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white">
                Broadcast Access &amp; Wallet Control Center
              </h2>
              <p className="text-xs text-slate-400">
                Confirm JazzCash / SadaPay / Easypaisa payments · Grant broadcaster permissions · Set prices &amp; referral rewards
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Durable Backup Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/60 px-5 py-2 text-[11px]">
          <div className="flex items-center gap-2 min-w-0">
            {syncStatus.isAuthorizedAdmin ? (
              <Cloud className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            ) : (
              <CloudOff className="h-3.5 w-3.5 text-amber-400 shrink-0" />
            )}
            <span className="text-slate-300 truncate">
              {syncStatus.isAuthorizedAdmin ? (
                <>
                  Permanent Cloud Backup active ({syncStatus.syncedRequestsCount} payments,{' '}
                  {syncStatus.syncedGrantsCount} packages synced)
                </>
              ) : (
                <>
                  Local browser vault only ({syncStatus.vaultRequestsCount} payments,{' '}
                  {syncStatus.vaultGrantsCount} packages cached) — connect Google Backup to survive every update
                </>
              )}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!syncStatus.isAuthorizedAdmin && (
              <button
                type="button"
                disabled={saving || loading}
                onClick={handleConnectGoogleBackup}
                className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 font-bold text-amber-200 hover:bg-amber-500/25 disabled:opacity-50"
              >
                <Cloud className="h-3 w-3" /> Connect Google Backup
              </button>
            )}
            <button
              type="button"
              disabled={loading || saving || syncStatus.syncing}
              onClick={() => void loadAll()}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 font-bold text-slate-200 hover:bg-slate-800 disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${syncStatus.syncing || loading ? 'animate-spin' : ''}`} />
              Sync &amp; Restore
            </button>
            <button
              type="button"
              onClick={() => setShowVaultModal(true)}
              className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 font-bold text-emerald-200 hover:bg-emerald-500/25"
            >
              <ShieldCheck className="h-3 w-3" />
              Full Vault &amp; Security
            </button>
          </div>
        </div>

        {/* Summary KPIs */}
        {overview && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-b border-slate-800 bg-slate-950/40 px-5 py-3 text-xs tabular-nums">
            <div className="rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2">
              <div className="text-[10px] text-slate-400">Confirmed Revenue</div>
              <div className="text-sm font-black text-emerald-300">
                PKR {overview.metrics.totalConfirmedPKR.toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-500">
                {overview.metrics.confirmedRequestsCount} confirmed · {overview.metrics.rejectedRequestsCount} rejected
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2">
              <div className="text-[10px] text-slate-400">Pending Confirmations</div>
              <div className="text-sm font-black text-amber-300">
                {overview.metrics.pendingRequestsCount}
              </div>
              <div className="text-[10px] text-slate-500">
                Total requests: {overview.paymentRequests.length}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2">
              <div className="text-[10px] text-slate-400">Active Broadcasters</div>
              <div className="text-sm font-black text-sky-300">
                {overview.metrics.activeBroadcastersCount}
              </div>
              <div className="text-[10px] text-slate-500">
                Full: {packageBreakdown.fullUsersCount} · OBS: {packageBreakdown.obsOnlyUsersCount} · Custom: {packageBreakdown.customUsersCount}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2">
              <div className="text-[10px] text-slate-400">Active by Source</div>
              <div className="text-sm font-black text-white">
                W:{packageBreakdown.walletUsersCount} · A:{overview.metrics.adminGrantsCount} · R:{overview.metrics.referralGrantsCount}
              </div>
              <div className="text-[10px] text-slate-500">
                Expired: {overview.metrics.expiredGrantsCount} · Revoked: {packageBreakdown.revokedCount}
              </div>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-slate-800 bg-slate-950/30 px-5 py-2">
          <button
            type="button"
            onClick={() => setTab('confirmations')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
              tab === 'confirmations' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Wallet className="h-3.5 w-3.5" /> Payments
            {overview && overview.metrics.pendingRequestsCount > 0 && (
              <span className="rounded bg-rose-600 px-1.5 text-[10px] text-white">
                {overview.metrics.pendingRequestsCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab('grants')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
              tab === 'grants' ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" /> Broadcaster Permissions
          </button>
          <button
            type="button"
            onClick={() => setTab('pricing')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
              tab === 'pricing' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Settings className="h-3.5 w-3.5" /> Pricing &amp; Wallets
          </button>
          <button
            type="button"
            onClick={() => setTab('referral')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
              tab === 'referral' ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Gift className="h-3.5 w-3.5" /> Referral Rewards
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {notice && (
            <div
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                notice.type === 'ok'
                  ? 'border-emerald-500/40 bg-emerald-950/35 text-emerald-200'
                  : 'border-rose-500/40 bg-rose-950/35 text-rose-200'
              }`}
            >
              {notice.type === 'ok' ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
              )}
              <span>{notice.text}</span>
            </div>
          )}

          {loading && !overview ? (
            <div className="flex items-center justify-center py-12 text-slate-400 gap-2 text-sm">
              <Loader2 className="h-5 w-5 animate-spin" /> Loading...
            </div>
          ) : (
            <>
              {/* TAB 1: PAYMENT CONFIRMATIONS */}
              {tab === 'confirmations' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5 tabular-nums">
                    {(['PENDING', 'CONFIRMED', 'REJECTED', 'ALL'] as const).map((st) => {
                      const count =
                        !overview
                          ? 0
                          : st === 'ALL'
                          ? overview.paymentRequests.length
                          : overview.paymentRequests.filter((r) => r.status === st).length;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setReqFilter(st)}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-bold ${
                            reqFilter === st
                              ? 'bg-sky-600 text-white'
                              : 'bg-slate-900 border border-slate-700 text-slate-300'
                          }`}
                        >
                          {st} ({count})
                        </button>
                      );
                    })}
                  </div>

                  {filteredRequests.length === 0 ? (
                    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-8 text-center text-xs text-slate-400">
                      No {reqFilter.toLowerCase()} wallet payment requests right now.
                    </div>
                  ) : (
                    filteredRequests.map((req) => (
                      <div
                        key={req.id}
                        className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-bold text-white">
                              {req.userName}{' '}
                              <span className="text-xs font-normal text-slate-400">
                                ({req.userPhone || req.userEmail || req.userId})
                              </span>
                            </div>
                            <div className="text-xs text-slate-300 mt-0.5 tabular-nums">
                              <strong className="text-emerald-300">PKR {req.amountPKR.toLocaleString()}</strong> ·{' '}
                              {req.walletProvider} · From: <span className="font-mono">{req.senderAccountNumber}</span> · TID:{' '}
                              <span className="font-mono font-bold text-white">{req.transactionId}</span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              {req.planType === 'FULL_BUNDLE' ? 'Full Broadcast Bundle' : `${req.requestedFeatures.length} selected features`} · Valid {req.durationDays} days
                              {req.note ? ` · "${req.note}"` : ''}
                            </div>
                          </div>
                          <span
                            className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${
                              req.status === 'CONFIRMED'
                                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                                : req.status === 'REJECTED'
                                ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                                : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                            }`}
                          >
                            {req.status}
                          </span>
                        </div>

                        {req.status === 'PENDING' && (
                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800">
                            <input
                              type="text"
                              value={reviewNoteMap[req.id] || ''}
                              onChange={(e) =>
                                setReviewNoteMap((prev) => ({ ...prev, [req.id]: e.target.value }))
                              }
                              placeholder="Optional note (e.g. verified in JazzCash)"
                              className="flex-1 min-w-[180px] rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                            />
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleReviewPayment(req.id, 'CONFIRM')}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Confirm &amp; Activate
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleReviewPayment(req.id, 'REJECT')}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50"
                            >
                              <XCircle className="h-3.5 w-3.5" /> Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 2: GRANT BROADCASTER PERMISSIONS */}
              {tab === 'grants' && (
                <div className="space-y-5">
                  <form
                    onSubmit={handleGrantAccess}
                    className="rounded-xl border border-slate-700 bg-slate-900/75 p-4 space-y-3"
                  >
                    <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-emerald-400" />
                      Grant Broadcaster Access to Any User
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <div className="relative">
                          <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                          <input
                            type="text"
                            value={userSearch}
                            onChange={(e) => setUserSearch(e.target.value)}
                            placeholder="Search user by name, phone, or email..."
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 pl-8 pr-3 py-1.5 text-xs text-white"
                          />
                        </div>
                        <select
                          required
                          value={selectedUserId}
                          onChange={(e) => setSelectedUserId(e.target.value)}
                          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                        >
                          <option value="">-- Select User --</option>
                          {filteredUsers.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name} ({u.phone || u.email || u.role})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <label className="block space-y-1">
                          <span className="text-[11px] text-slate-300">Duration (Days)</span>
                          <input
                            type="number"
                            min={1}
                            value={grantDurationDays}
                            onChange={(e) => setGrantDurationDays(e.target.value)}
                            placeholder="Blank = Permanent"
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-[11px] text-slate-300">Match Limit</span>
                          <input
                            type="number"
                            min={1}
                            value={grantMaxMatches}
                            onChange={(e) => setGrantMaxMatches(e.target.value)}
                            placeholder="Blank = Unlimited"
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                          />
                        </label>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setGrantType('FULL')}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                          grantType === 'FULL'
                            ? 'bg-emerald-600 text-white'
                            : 'border border-slate-700 bg-slate-950 text-slate-300'
                        }`}
                      >
                        All Broadcast Features
                      </button>
                      <button
                        type="button"
                        onClick={() => setGrantType('LIMITED')}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                          grantType === 'LIMITED'
                            ? 'bg-sky-600 text-white'
                            : 'border border-slate-700 bg-slate-950 text-slate-300'
                        }`}
                      >
                        Selected Limited Features
                      </button>
                    </div>

                    {grantType === 'LIMITED' && (
                      <div className="flex flex-wrap gap-2">
                        {ALL_BROADCAST_FEATURES.map((key) => {
                          const on = grantFeatures.includes(key);
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => toggleGrantFeature(key)}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                                on
                                  ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                                  : 'border-slate-700 bg-slate-950 text-slate-400'
                              }`}
                            >
                              {on && <Check className="h-3 w-3" />}
                              {BROADCAST_FEATURE_LABELS[key].shortLabel}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={grantNote}
                        onChange={(e) => setGrantNote(e.target.value)}
                        placeholder="Optional note (e.g. Official league broadcaster)"
                        className="flex-1 min-w-[200px] rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                      />
                      <button
                        type="submit"
                        disabled={saving}
                        className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                      >
                        Grant Access
                      </button>
                    </div>
                  </form>

                  {/* Active & Historical Grants Breakdown + Filter */}
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs tabular-nums">
                      <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2">
                        <div className="text-[10px] text-emerald-300 font-semibold">Full Studio Pass (Active)</div>
                        <div className="text-base font-black text-white">{packageBreakdown.fullUsersCount} users</div>
                      </div>
                      <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2">
                        <div className="text-[10px] text-sky-300 font-semibold">OBS Link Only (Active)</div>
                        <div className="text-base font-black text-white">{packageBreakdown.obsOnlyUsersCount} users</div>
                      </div>
                      <div className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3 py-2">
                        <div className="text-[10px] text-indigo-300 font-semibold">Custom Features (Active)</div>
                        <div className="text-base font-black text-white">{packageBreakdown.customUsersCount} users</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-bold text-slate-200">
                        Broadcaster Grants ({filteredGrants.length} shown / {overview?.grants.length || 0} total)
                      </h3>
                      <div className="flex flex-wrap gap-1.5 tabular-nums">
                        {(['ACTIVE', 'EXPIRED', 'REVOKED', 'ALL'] as const).map((st) => {
                          const count =
                            st === 'ALL'
                              ? overview?.grants.length || 0
                              : st === 'ACTIVE'
                              ? packageBreakdown.activeCount
                              : st === 'EXPIRED'
                              ? packageBreakdown.expiredCount
                              : packageBreakdown.revokedCount;
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setGrantFilter(st)}
                              className={`rounded-md px-2.5 py-1 text-[11px] font-bold ${
                                grantFilter === st
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-900 border border-slate-700 text-slate-300'
                              }`}
                            >
                              {st} ({count})
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {filteredGrants.length === 0 ? (
                      <p className="rounded-lg border border-slate-800 bg-slate-900/50 p-4 text-xs text-slate-400">
                        No {grantFilter.toLowerCase()} broadcaster grants found.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {filteredGrants.map((g) => {
                          const pkgLabel =
                            g.grantType === 'FULL'
                              ? 'Full Studio Pass'
                              : g.allowedFeatures.length === 1 && g.allowedFeatures[0] === 'obs_link_only'
                              ? 'OBS Link Only'
                              : 'Custom Features';
                          return (
                            <div
                              key={g.id}
                              className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0 space-y-0.5">
                                <div className="flex flex-wrap items-center gap-1.5 font-bold text-white">
                                  <span>{g.userName}</span>
                                  {(g.userPhone || g.userEmail) && (
                                    <span className="font-normal text-[11px] text-slate-400">
                                      ({g.userPhone || g.userEmail})
                                    </span>
                                  )}
                                  <span className="rounded border border-sky-500/35 bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-200">
                                    {pkgLabel}
                                  </span>
                                  <span className="font-normal text-[11px] text-slate-400">
                                    · {g.source.replace('_', ' ')}
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-300">
                                  {g.allowedFeatures.map((k) => BROADCAST_FEATURE_LABELS[k]?.shortLabel || k).join(', ')}
                                </div>
                                <div className="text-[11px] text-slate-500 tabular-nums">
                                  Expires: {g.expiresAt ? new Date(g.expiresAt).toLocaleString() : 'Never'} · Matches:{' '}
                                  {g.maxMatches === null ? 'Unlimited' : `${g.usedMatchIds.length}/${g.maxMatches}`}
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <span
                                  className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${
                                    g.status === 'ACTIVE'
                                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                                      : g.status === 'EXPIRED'
                                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                                      : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                                  }`}
                                >
                                  {g.status}
                                </span>
                                {g.status === 'ACTIVE' && (
                                  <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => handleRevokeGrant(g.id)}
                                    className="rounded-md border border-rose-500/40 px-2 py-1 text-[11px] font-bold text-rose-300 hover:bg-rose-500/15"
                                  >
                                    Revoke
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: PRICING & WALLETS */}
              {tab === 'pricing' && configDraft && (
                <div className="space-y-5">
                  {/* Full Bundle Rate */}
                  <div className="rounded-xl border border-slate-700 bg-slate-900/75 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold text-white">Full Broadcast Bundle Rate</h3>
                      <label className="inline-flex items-center gap-1.5 text-xs text-slate-300">
                        <input
                          type="checkbox"
                          checked={configDraft.fullAccessBundle.enabled}
                          onChange={(e) =>
                            setConfigDraft({
                              ...configDraft,
                              fullAccessBundle: {
                                ...configDraft.fullAccessBundle,
                                enabled: e.target.checked,
                              },
                            })
                          }
                        />
                        Enabled
                      </label>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <label className="space-y-1">
                        <span className="text-slate-400">Bundle Price (PKR)</span>
                        <input
                          type="number"
                          min={0}
                          value={configDraft.fullAccessBundle.pricePKR}
                          onChange={(e) =>
                            setConfigDraft({
                              ...configDraft,
                              fullAccessBundle: {
                                ...configDraft.fullAccessBundle,
                                pricePKR: Number(e.target.value) || 0,
                              },
                            })
                          }
                          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white font-mono"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-slate-400">Validity (Days)</span>
                        <input
                          type="number"
                          min={1}
                          value={configDraft.fullAccessBundle.durationDays}
                          onChange={(e) =>
                            setConfigDraft({
                              ...configDraft,
                              fullAccessBundle: {
                                ...configDraft.fullAccessBundle,
                                durationDays: Math.max(1, Number(e.target.value) || 30),
                              },
                            })
                          }
                          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white font-mono"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-slate-400">Max Matches (blank = unlimited)</span>
                        <input
                          type="number"
                          min={1}
                          value={configDraft.fullAccessBundle.maxMatches ?? ''}
                          onChange={(e) =>
                            setConfigDraft({
                              ...configDraft,
                              fullAccessBundle: {
                                ...configDraft.fullAccessBundle,
                                maxMatches: e.target.value === '' ? null : Number(e.target.value),
                              },
                            })
                          }
                          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white font-mono"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Individual Feature Rates */}
                  <div className="rounded-xl border border-slate-700 bg-slate-900/75 p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-bold text-white">Individual Feature Prices &amp; Limits</h3>
                      <span className="text-[11px] text-slate-400">
                        Active user packages are preserved across updates until each limit expires.
                      </span>
                    </div>
                    {configDraft.featureRates.map((rate, idx) => {
                      const isLinkOnly = rate.key === 'obs_link_only';
                      return (
                        <div
                          key={rate.key}
                          className={`grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-lg border p-2.5 text-xs ${
                            isLinkOnly
                              ? 'border-amber-500/40 bg-amber-950/15'
                              : 'border-slate-800 bg-slate-950/60'
                          }`}
                        >
                          <label className="sm:col-span-4 flex items-center gap-2 font-semibold text-white">
                            <input
                              type="checkbox"
                              checked={rate.enabled}
                              onChange={(e) => {
                                const next = [...configDraft.featureRates];
                                next[idx] = { ...rate, enabled: e.target.checked };
                                setConfigDraft({ ...configDraft, featureRates: next });
                              }}
                            />
                            <span className="truncate">
                              {rate.label}
                              {isLinkOnly && (
                                <span className="block text-[10px] font-normal text-amber-300/90">
                                  Link only · Match limit mandatory
                                </span>
                              )}
                            </span>
                          </label>
                          <label className="sm:col-span-3 flex items-center gap-1.5">
                            <span className="text-slate-400 text-[11px]">PKR</span>
                            <input
                              type="number"
                              min={0}
                              value={rate.pricePKR}
                              onChange={(e) => {
                                const next = [...configDraft.featureRates];
                                next[idx] = { ...rate, pricePKR: Number(e.target.value) || 0 };
                                setConfigDraft({ ...configDraft, featureRates: next });
                              }}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-white font-mono"
                            />
                          </label>
                          <label className="sm:col-span-2 flex items-center gap-1">
                            <span className="text-slate-400 text-[11px]">Days</span>
                            <input
                              type="number"
                              min={1}
                              value={rate.durationDays}
                              onChange={(e) => {
                                const next = [...configDraft.featureRates];
                                next[idx] = { ...rate, durationDays: Math.max(1, Number(e.target.value) || 30) };
                                setConfigDraft({ ...configDraft, featureRates: next });
                              }}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-white font-mono"
                            />
                          </label>
                          <label className="sm:col-span-3 flex items-center gap-1.5">
                            <span className={`text-[11px] shrink-0 ${isLinkOnly ? 'text-amber-300 font-bold' : 'text-slate-400'}`}>
                              {isLinkOnly ? 'Matches*' : 'Matches'}
                            </span>
                            <input
                              type="number"
                              min={1}
                              required={isLinkOnly}
                              value={rate.maxMatches ?? ''}
                              placeholder={isLinkOnly ? 'Required' : 'Unlimited'}
                              onChange={(e) => {
                                const next = [...configDraft.featureRates];
                                const val = e.target.value === ''
                                  ? (isLinkOnly ? 1 : null)
                                  : Math.max(1, Math.floor(Number(e.target.value) || 1));
                                next[idx] = { ...rate, maxMatches: val };
                                setConfigDraft({ ...configDraft, featureRates: next });
                              }}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-white font-mono"
                            />
                          </label>
                        </div>
                      );
                    })}
                  </div>

                  {/* JazzCash / SadaPay / Easypaisa Account Details */}
                  <div className="rounded-xl border border-slate-700 bg-slate-900/75 p-4 space-y-3">
                    <h3 className="text-xs font-bold text-white">Online Wallet Accounts (JazzCash, SadaPay, Easypaisa)</h3>
                    {(['JazzCash', 'SadaPay', 'Easypaisa'] as WalletProviderId[]).map((provider) => {
                      const w = configDraft.wallets[provider];
                      return (
                        <div key={provider} className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 space-y-2 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-white">{provider}</span>
                            <label className="inline-flex items-center gap-1.5 text-slate-300">
                              <input
                                type="checkbox"
                                checked={w.enabled}
                                onChange={(e) =>
                                  setConfigDraft({
                                    ...configDraft,
                                    wallets: {
                                      ...configDraft.wallets,
                                      [provider]: { ...w, enabled: e.target.checked },
                                    },
                                  })
                                }
                              />
                              Enabled
                            </label>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={w.accountTitle}
                              onChange={(e) =>
                                setConfigDraft({
                                  ...configDraft,
                                  wallets: {
                                    ...configDraft.wallets,
                                    [provider]: { ...w, accountTitle: e.target.value },
                                  },
                                })
                              }
                              placeholder="Account Title"
                              className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white"
                            />
                            <input
                              type="text"
                              value={w.accountNumber}
                              onChange={(e) =>
                                setConfigDraft({
                                  ...configDraft,
                                  wallets: {
                                    ...configDraft.wallets,
                                    [provider]: { ...w, accountNumber: e.target.value },
                                  },
                                })
                              }
                              placeholder="Wallet Mobile / IBAN Number"
                              className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white font-mono"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveConfig}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" /> Save Pricing &amp; Wallet Settings
                  </button>
                </div>
              )}

              {/* TAB 4: REFERRAL REWARD RULES */}
              {tab === 'referral' && configDraft && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-700 bg-slate-900/75 p-4 space-y-4 text-xs">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-white">Referral Broadcast Reward Rules</h3>
                      <label className="inline-flex items-center gap-1.5 text-slate-300">
                        <input
                          type="checkbox"
                          checked={configDraft.referralReward.enabled}
                          onChange={(e) =>
                            setConfigDraft({
                              ...configDraft,
                              referralReward: {
                                ...configDraft.referralReward,
                                enabled: e.target.checked,
                              },
                            })
                          }
                        />
                        Enabled
                      </label>
                    </div>

                    {/* Configurable Milestone Reward Targets & Glowing Boxes */}
                    {(() => {
                      const tiers: ReferralRewardTier[] =
                        configDraft.referralReward.milestones && configDraft.referralReward.milestones.length > 0
                          ? configDraft.referralReward.milestones
                          : [
                              {
                                id: 'tier_starter',
                                title: configDraft.referralReward.rewardLabel || 'Starter OBS Reward',
                                requiredReferrals: configDraft.referralReward.requiredReferrals,
                                rewardMaxMatches: configDraft.referralReward.rewardMaxMatches,
                                rewardDurationDays: configDraft.referralReward.rewardDurationDays,
                                rewardFeatures: ['obs_link_only'],
                                isMega: false,
                                consecutiveRequired: false,
                                enabled: true,
                              },
                              {
                                id: 'tier_mega_10',
                                title: 'Mega 10-Streak OBS Box',
                                requiredReferrals: 10,
                                rewardMaxMatches: 12,
                                rewardDurationDays: 30,
                                rewardFeatures: ['obs_link_only'],
                                isMega: true,
                                consecutiveRequired: true,
                                enabled: true,
                              },
                            ];

                      const updateMilestones = (next: ReferralRewardTier[]) => {
                        setConfigDraft({
                          ...configDraft,
                          referralReward: {
                            ...configDraft.referralReward,
                            milestones: next,
                          },
                        });
                      };

                      const updateTier = (idx: number, patch: Partial<ReferralRewardTier>) => {
                        updateMilestones(
                          tiers.map((t, i) => (i === idx ? { ...t, ...patch } : t))
                        );
                      };

                      const toggleTierFeature = (idx: number, key: BroadcastFeatureKey) => {
                        const curr = tiers[idx].rewardFeatures || ['obs_link_only'];
                        const has = curr.includes(key);
                        const nextFeatures = has
                          ? curr.filter((k) => k !== key)
                          : [...curr, key];
                        updateTier(idx, {
                          rewardFeatures: nextFeatures.length > 0 ? nextFeatures : ['obs_link_only'],
                        });
                      };

                      const addNewTier = () => {
                        const nextTarget =
                          Math.max(...tiers.map((t) => t.requiredReferrals || 0), 0) + 5;
                        updateMilestones([
                          ...tiers,
                          {
                            id: `tier_${Date.now().toString(36)}`,
                            title: `Target ${nextTarget} OBS Reward Box`,
                            requiredReferrals: nextTarget,
                            rewardMaxMatches: Math.max(2, Math.round(nextTarget)),
                            rewardDurationDays: 14,
                            rewardFeatures: ['obs_link_only'],
                            isMega: nextTarget >= 10,
                            consecutiveRequired: nextTarget >= 10,
                            enabled: true,
                          },
                        ]);
                      };

                      return (
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h4 className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                                <Gift className="h-4 w-4" />
                                Reward Targets &amp; Shining Boxes (Milestones)
                              </h4>
                              <p className="text-[11px] text-slate-400">
                                Every user sees these target bars on their profile and can claim each glowing box as soon as they hit the target. Increase, decrease, add, or remove any reward below.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={addNewTier}
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-500/45 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-500/25 transition"
                            >
                              <Plus className="h-3.5 w-3.5" /> Add Reward Target
                            </button>
                          </div>

                          <div className="space-y-3">
                            {tiers.map((tier, idx) => (
                              <div
                                key={tier.id}
                                className={`rounded-xl border p-3.5 space-y-3 ${
                                  tier.isMega
                                    ? 'border-amber-400/50 bg-amber-950/20'
                                    : 'border-slate-700 bg-slate-950/70'
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    {tier.isMega ? (
                                      <Crown className="h-4 w-4 text-yellow-300" />
                                    ) : (
                                      <Gift className="h-4 w-4 text-amber-400" />
                                    )}
                                    <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-200 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={tier.enabled !== false}
                                        onChange={(e) => updateTier(idx, { enabled: e.target.checked })}
                                      />
                                      Active
                                    </label>
                                    <label className="inline-flex items-center gap-1.5 text-[11px] text-amber-200 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={Boolean(tier.isMega)}
                                        onChange={(e) => updateTier(idx, { isMega: e.target.checked })}
                                      />
                                      Big Mega Box
                                    </label>
                                    <label className="inline-flex items-center gap-1.5 text-[11px] text-orange-200 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={Boolean(tier.consecutiveRequired)}
                                        onChange={(e) =>
                                          updateTier(idx, { consecutiveRequired: e.target.checked })
                                        }
                                      />
                                      Consecutive Streak
                                    </label>
                                  </div>
                                  {tiers.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => updateMilestones(tiers.filter((_, i) => i !== idx))}
                                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2 py-1 text-[10px] font-bold text-rose-300 hover:bg-rose-500/20"
                                    >
                                      <Trash2 className="h-3 w-3" /> Delete
                                    </button>
                                  )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                                  <label className="space-y-1 sm:col-span-2">
                                    <span className="text-[10px] text-slate-400">Box Title</span>
                                    <input
                                      type="text"
                                      value={tier.title}
                                      onChange={(e) => updateTier(idx, { title: e.target.value })}
                                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white text-xs"
                                    />
                                  </label>
                                  <label className="space-y-1">
                                    <span className="text-[10px] text-slate-400">Users Required</span>
                                    <input
                                      type="number"
                                      min={1}
                                      max={500}
                                      value={tier.requiredReferrals}
                                      onChange={(e) =>
                                        updateTier(idx, {
                                          requiredReferrals: Math.max(1, Math.min(500, Math.round(Number(e.target.value) || 1))),
                                        })
                                      }
                                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white font-mono text-xs"
                                    />
                                  </label>
                                  <label className="space-y-1">
                                    <span className="text-[10px] text-slate-400">OBS Matches</span>
                                    <input
                                      type="number"
                                      min={1}
                                      max={500}
                                      value={tier.rewardMaxMatches}
                                      onChange={(e) =>
                                        updateTier(idx, {
                                          rewardMaxMatches: Math.max(1, Math.min(500, Math.round(Number(e.target.value) || 1))),
                                        })
                                      }
                                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-amber-300 font-mono text-xs font-bold"
                                    />
                                  </label>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-start">
                                  <label className="space-y-1">
                                    <span className="text-[10px] text-slate-400">Validity (Days)</span>
                                    <input
                                      type="number"
                                      min={1}
                                      max={3650}
                                      value={tier.rewardDurationDays}
                                      onChange={(e) =>
                                        updateTier(idx, {
                                          rewardDurationDays: Math.max(1, Math.min(3650, Math.round(Number(e.target.value) || 1))),
                                        })
                                      }
                                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-emerald-300 font-mono text-xs font-bold"
                                    />
                                  </label>
                                  <div className="sm:col-span-3 space-y-1">
                                    <span className="text-[10px] text-slate-400 block">
                                      Unlocked Inside This Box (Admin Controlled)
                                    </span>
                                    <div className="flex flex-wrap gap-1.5">
                                      {ALL_BROADCAST_FEATURES.map((fk) => {
                                        const selected = (tier.rewardFeatures || ['obs_link_only']).includes(fk);
                                        return (
                                          <button
                                            key={fk}
                                            type="button"
                                            onClick={() => toggleTierFeature(idx, fk)}
                                            className={`rounded-md border px-2 py-1 text-[10px] font-bold transition ${
                                              selected
                                                ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                                                : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
                                            }`}
                                          >
                                            {BROADCAST_FEATURE_LABELS[fk]?.shortLabel || fk}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Anti-Fraud & Genuine User Verification Rules */}
                    <div className="rounded-lg border border-emerald-500/35 bg-slate-950/70 p-3.5 space-y-3">
                      <div>
                        <h4 className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                          <ShieldCheck className="h-4 w-4" />
                          Anti-Fraud &amp; Genuine User Rules
                        </h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Prevents fake self-referrals from the same phone, Incognito mode, same Wi-Fi, or empty second-phone accounts.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <label className="space-y-1">
                          <span className="text-slate-400">Min Account Age (Hours)</span>
                          <input
                            type="number"
                            min={0}
                            max={720}
                            value={configDraft.referralReward.minAccountAgeHours ?? 24}
                            onChange={(e) =>
                              setConfigDraft({
                                ...configDraft,
                                referralReward: {
                                  ...configDraft.referralReward,
                                  minAccountAgeHours: Math.max(0, Math.min(720, Math.round(Number(e.target.value) || 0))),
                                },
                              })
                            }
                            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-white font-mono"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-slate-400">Max Verified / Day</span>
                          <input
                            type="number"
                            min={1}
                            max={50}
                            value={configDraft.referralReward.maxDailyVerifiedPerReferrer ?? 3}
                            onChange={(e) =>
                              setConfigDraft({
                                ...configDraft,
                                referralReward: {
                                  ...configDraft.referralReward,
                                  maxDailyVerifiedPerReferrer: Math.max(1, Math.min(50, Math.round(Number(e.target.value) || 3))),
                                },
                              })
                            }
                            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-white font-mono"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-slate-400">Max Rewards / 30 Days</span>
                          <input
                            type="number"
                            min={1}
                            max={20}
                            value={configDraft.referralReward.maxRewardsPerMonth ?? 2}
                            onChange={(e) =>
                              setConfigDraft({
                                ...configDraft,
                                referralReward: {
                                  ...configDraft.referralReward,
                                  maxRewardsPerMonth: Math.max(1, Math.min(20, Math.round(Number(e.target.value) || 2))),
                                },
                              })
                            }
                            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-white font-mono"
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px]">
                        <label className="flex items-start gap-2 rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            className="mt-0.5"
                            checked={configDraft.referralReward.requireRealActivity ?? true}
                            onChange={(e) =>
                              setConfigDraft({
                                ...configDraft,
                                referralReward: {
                                  ...configDraft.referralReward,
                                  requireRealActivity: e.target.checked,
                                },
                              })
                            }
                          />
                          <span>
                            <strong className="text-white block">Require Real Cricket Activity</strong>
                            <span className="text-slate-400">
                              Invited user must score a real match, create a team (2+ players), or create a tournament.
                            </span>
                          </span>
                        </label>
                        <label className="flex items-start gap-2 rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            className="mt-0.5"
                            checked={configDraft.referralReward.blockSameDevice ?? true}
                            onChange={(e) =>
                              setConfigDraft({
                                ...configDraft,
                                referralReward: {
                                  ...configDraft.referralReward,
                                  blockSameDevice: e.target.checked,
                                },
                              })
                            }
                          />
                          <span>
                            <strong className="text-white block">Block Same Phone / Browser</strong>
                            <span className="text-slate-400">
                              Auto-rejects same device ID or hardware fingerprint (including Incognito &amp; cleared data).
                            </span>
                          </span>
                        </label>
                        <label className="flex items-start gap-2 rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            className="mt-0.5"
                            checked={configDraft.referralReward.blockSameNetwork ?? true}
                            onChange={(e) =>
                              setConfigDraft({
                                ...configDraft,
                                referralReward: {
                                  ...configDraft.referralReward,
                                  blockSameNetwork: e.target.checked,
                                },
                              })
                            }
                          />
                          <span>
                            <strong className="text-white block">Flag Same Wi-Fi / Network</strong>
                            <span className="text-slate-400">
                              Two different phones on the same Wi-Fi/subnet are held for Admin review automatically.
                            </span>
                          </span>
                        </label>
                        <label className="flex items-start gap-2 rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            className="mt-0.5"
                            checked={configDraft.referralReward.requirePhoneOrEmail ?? true}
                            onChange={(e) =>
                              setConfigDraft({
                                ...configDraft,
                                referralReward: {
                                  ...configDraft.referralReward,
                                  requirePhoneOrEmail: e.target.checked,
                                },
                              })
                            }
                          />
                          <span>
                            <strong className="text-white block">Require Real Mobile / Email</strong>
                            <span className="text-slate-400">
                              Excludes guest accounts and anonymous logins from counting.
                            </span>
                          </span>
                        </label>
                        <label className="sm:col-span-2 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-950/15 p-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            className="mt-0.5"
                            checked={configDraft.referralReward.requireAdminApproval ?? false}
                            onChange={(e) =>
                              setConfigDraft({
                                ...configDraft,
                                referralReward: {
                                  ...configDraft.referralReward,
                                  requireAdminApproval: e.target.checked,
                                },
                              })
                            }
                          />
                          <span>
                            <strong className="text-amber-200 block">Strict Manual Admin Approval Mode</strong>
                            <span className="text-amber-100/70">
                              When enabled, every referral stays Pending until you manually approve it in Referrals &amp; Network.
                            </span>
                          </span>
                        </label>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveConfig}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" /> Save Referral Reward Rules
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <AdminSecurityVaultModal
        isOpen={showVaultModal}
        onClose={() => {
          setShowVaultModal(false);
          void loadAll();
        }}
      />
    </div>
  );
};
