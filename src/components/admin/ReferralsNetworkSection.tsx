import React, { useEffect, useMemo, useState } from 'react';
import {
  Share2,
  MousePointerClick,
  UserPlus,
  Users,
  Link2,
  ShieldAlert,
  Snowflake,
  Ban,
  CheckCircle2,
  RefreshCw,
  Search,
  ChevronDown,
  ChevronUp,
  Download,
  Smartphone,
  Clock,
  Activity,
  X,
  AlertTriangle,
  Copy,
  Check,
  Shield,
} from 'lucide-react';
import {
  AdminReferralsOverview,
  ReferralMiniUser,
  ReferrerNetworkRecord,
  referralService,
} from '../../services/referralService';

interface ReferralsNetworkSectionProps {
  onSuccess?: (message: string) => void;
  onError?: (message: string) => void;
}

type NetworkTab = 'SHARERS' | 'CLUSTERS' | 'MODERATED' | 'ACTIVITY';

function formatRelative(iso?: string | null): string {
  if (!iso) return '—';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return iso;
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const m = Math.floor(diffSec / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(ms).toLocaleDateString();
}

function sanitizeCsvCell(value: unknown): string {
  const raw = String(value ?? '').replace(/\r?\n/g, ' ').trim();
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export const ReferralsNetworkSection: React.FC<ReferralsNetworkSectionProps> = ({
  onSuccess,
  onError,
}) => {
  const [data, setData] = useState<AdminReferralsOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<NetworkTab>('SHARERS');
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'ALL' | 'ACTIVE_SHARERS' | 'HIGH_RISK' | 'BLOCKED_FROZEN'>('ALL');
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Block / Freeze Action Modal State
  const [actionModal, setActionModal] = useState<{
    user: ReferralMiniUser;
    action: 'BLOCK' | 'FREEZE';
    linkedCount: number;
  } | null>(null);
  const [actionReason, setActionReason] = useState('');
  const [freezeHours, setFreezeHours] = useState<number>(24);
  const [applyToLinked, setApplyToLinked] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadOverview = async () => {
    setLoading(true);
    try {
      const res = await referralService.fetchAdminOverview();
      setData(res);
    } catch (err: any) {
      onError?.(err?.message || 'Failed to load referral & linked accounts data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const filteredReferrers = useMemo(() => {
    const list = data?.referrers || [];
    const q = search.trim().toLowerCase();
    return list.filter((r) => {
      if (filterMode === 'ACTIVE_SHARERS' && r.sharesCount === 0 && r.clicksCount === 0 && r.joinedCount === 0) {
        return false;
      }
      if (filterMode === 'HIGH_RISK' && r.linkedDeviceCount === 0) return false;
      if (filterMode === 'BLOCKED_FROZEN' && r.accountState === 'ACTIVE') return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.referralCode.toLowerCase().includes(q) ||
        (r.phone || '').toLowerCase().includes(q) ||
        (r.email || '').toLowerCase().includes(q) ||
        (r.city || '').toLowerCase().includes(q) ||
        r.referredUsers.some((u) => u.name.toLowerCase().includes(q) || (u.phone || '').toLowerCase().includes(q)) ||
        r.linkedSameDeviceAccounts.some((u) => u.name.toLowerCase().includes(q))
      );
    });
  }, [data, search, filterMode]);

  const filteredEvents = useMemo(() => {
    const list = data?.recentEvents || [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (e) =>
        e.details.toLowerCase().includes(q) ||
        (e.actorName || '').toLowerCase().includes(q) ||
        (e.targetName || '').toLowerCase().includes(q) ||
        (e.referralCode || '').toLowerCase().includes(q) ||
        e.type.toLowerCase().includes(q)
    );
  }, [data, search]);

  const handleCopyCode = (code: string) => {
    try {
      navigator.clipboard?.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 1800);
    } catch {}
  };

  const openActionModal = (user: ReferralMiniUser, action: 'BLOCK' | 'FREEZE', linkedCount = 0) => {
    setActionModal({ user, action, linkedCount });
    setActionReason('');
    setFreezeHours(24);
    setApplyToLinked(false);
  };

  const handleConfirmAction = async () => {
    if (!actionModal) return;
    setIsSubmitting(true);
    try {
      const res = await referralService.applyModerationAction({
        userId: actionModal.user.id,
        action: actionModal.action,
        reason: actionReason.trim(),
        freezeHours: actionModal.action === 'FREEZE' ? freezeHours : 0,
        applyToLinked,
      });
      onSuccess?.(res.message);
      setActionModal(null);
      await loadOverview();
    } catch (err: any) {
      onError?.(err?.message || 'Could not complete moderation action.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRestoreUser = async (user: ReferralMiniUser) => {
    setIsSubmitting(true);
    try {
      const action = user.accountState === 'FROZEN' ? 'UNFREEZE' : 'UNBLOCK';
      const res = await referralService.applyModerationAction({
        userId: user.id,
        action,
        reason: 'Restored by App Admin',
      });
      onSuccess?.(res.message);
      await loadOverview();
    } catch (err: any) {
      onError?.(err?.message || 'Could not restore account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReviewReferral = async (child: ReferralMiniUser, decision: 'VERIFY' | 'REJECT') => {
    setIsSubmitting(true);
    try {
      const res = await referralService.reviewReferralEligibility({
        userId: child.id,
        decision,
        reason: decision === 'VERIFY' ? 'Verified genuine player by Admin' : 'Flagged as invalid/duplicate referral by Admin',
      });
      onSuccess?.(res.message);
      await loadOverview();
    } catch (err: any) {
      onError?.(err?.message || 'Could not update referral status.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderVerificationBadge = (status?: ReferralMiniUser['verificationStatus']) => {
    if (status === 'VERIFIED') {
      return (
        <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-black">
          VERIFIED
        </span>
      );
    }
    if (status === 'FLAGGED') {
      return (
        <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-black">
          FLAGGED
        </span>
      );
    }
    if (status === 'REJECTED') {
      return (
        <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 font-black">
          REJECTED
        </span>
      );
    }
    return (
      <span className="text-[9px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/40 font-black">
        PENDING
      </span>
    );
  };

  const handleExportCsv = () => {
    if (!filteredReferrers.length) return;
    const headers = [
      'User ID',
      'Name',
      'Referral Code',
      'Phone',
      'Email',
      'Status',
      'City',
      'Shares',
      'Clicks',
      'Joined Users',
      'Conversion %',
      'Linked Device Accounts',
      'Risk Level',
      'Last Shared',
      'Moderation Reason',
    ];
    const rows = filteredReferrers.map((r) =>
      [
        r.id,
        r.name,
        r.referralCode,
        r.phone,
        r.email,
        r.accountState,
        r.city,
        r.sharesCount,
        r.clicksCount,
        r.joinedCount,
        r.conversionRate,
        r.linkedDeviceCount,
        r.riskLevel,
        r.lastSharedAt || '',
        r.moderationReason || '',
      ]
        .map(sanitizeCsvCell)
        .join(',')
    );
    const csv = [headers.map(sanitizeCsvCell).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cricsphere-referrals-network-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const renderStateBadge = (state: ReferralMiniUser['accountState']) => {
    if (state === 'BLOCKED') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500/20 text-rose-300 border border-rose-500/40">
          <Ban className="w-3 h-3" />
          BLOCKED
        </span>
      );
    }
    if (state === 'FROZEN') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-sky-500/20 text-sky-300 border border-sky-500/40">
          <Snowflake className="w-3 h-3" />
          FROZEN
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/15 text-emerald-300 border border-emerald-500/35">
        <CheckCircle2 className="w-3 h-3" />
        ACTIVE
      </span>
    );
  };

  const renderAccountActions = (u: ReferralMiniUser, linkedCount = 0) => {
    if (u.isAppAdmin) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-[10px] font-bold text-amber-300">
          <Shield className="w-3 h-3" />
          Admin Protected
        </span>
      );
    }
    if (u.accountState === 'BLOCKED' || u.accountState === 'FROZEN') {
      return (
        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => handleRestoreUser(u)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-[11px] font-black transition"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          {u.accountState === 'FROZEN' ? 'Unfreeze' : 'Unblock'}
        </button>
      );
    }
    return (
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => openActionModal(u, 'FREEZE', linkedCount)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-200 text-[11px] font-bold transition"
          title="Temporarily Freeze Account"
        >
          <Snowflake className="w-3.5 h-3.5" />
          Freeze
        </button>
        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => openActionModal(u, 'BLOCK', linkedCount)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 text-[11px] font-bold transition"
          title="Block Account"
        >
          <Ban className="w-3.5 h-3.5" />
          Block
        </button>
      </div>
    );
  };

  const summary = data?.summary;

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
            <Share2 className="w-5 h-5 text-emerald-400" />
            <span>App Share, Referrals &amp; Linked Accounts</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Track users who share the app link, invite new accounts, detect multi-account devices, and freeze or block accounts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredReferrers.length === 0}
            className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-950 hover:bg-slate-800 disabled:opacity-40 text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={loadOverview}
            disabled={loading}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Link Shares / Clicks</span>
            <MousePointerClick className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-black text-white font-mono">
            {summary ? `${summary.totalShares} / ${summary.totalClicks}` : '—'}
          </div>
          <div className="text-[10px] text-cyan-300 font-semibold">
            {summary?.totalSharers ?? 0} active sharers
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Verified / Total Joins</span>
            <UserPlus className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-300 font-mono">
            {summary ? `${summary.verifiedReferralsCount ?? 0} / ${summary.totalReferredJoins}` : '—'}
          </div>
          <div className="text-[10px] text-slate-400">
            Pending: <strong className="text-sky-300">{summary?.pendingReferralsCount ?? 0}</strong> · Flagged: <strong className="text-amber-300">{summary?.flaggedReferralsCount ?? 0}</strong>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/90 border border-amber-500/30 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-amber-300">
            <span>Linked Multi-Accounts</span>
            <Smartphone className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-amber-300 font-mono">
            {summary?.linkedAccountClusters ?? '—'}
          </div>
          <div className="text-[10px] text-slate-400">
            {summary?.multiAccountUsers ?? 0} users sharing devices
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/90 border border-rose-500/30 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-rose-300">
            <span>Blocked / Frozen</span>
            <ShieldAlert className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-black text-white font-mono">
            {summary ? `${summary.blockedUsersCount} / ${summary.frozenUsersCount}` : '—'}
          </div>
          <div className="text-[10px] text-slate-400">
            Enforced on all active sessions
          </div>
        </div>
      </div>

      {/* Sub-Navigation + Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {([
            { id: 'SHARERS', label: 'Sharers & Referrers', icon: Users, count: data?.referrers.length },
            { id: 'CLUSTERS', label: 'Linked Devices', icon: Link2, count: data?.deviceClusters.length },
            { id: 'MODERATED', label: 'Blocked & Frozen', icon: Ban, count: data?.moderatedUsers.length },
            { id: 'ACTIVITY', label: 'Activity Log', icon: Activity, count: data?.recentEvents.length },
          ] as const).map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition ${
                  active
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
                {typeof t.count === 'number' && (
                  <span className="px-1.5 py-0.5 rounded bg-slate-950 text-[10px] font-mono text-slate-200">
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'SHARERS' && (
            <select
              value={filterMode}
              onChange={(e) => setFilterMode(e.target.value as any)}
              className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-200 focus:outline-none focus:border-emerald-400"
            >
              <option value="ALL">All Users</option>
              <option value="ACTIVE_SHARERS">Active Sharers</option>
              <option value="HIGH_RISK">Multi-Account Flagged</option>
              <option value="BLOCKED_FROZEN">Blocked / Frozen</option>
            </select>
          )}
          <div className="relative flex-1 sm:w-60">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, code, phone..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
            />
          </div>
        </div>
      </div>

      {/* TAB 1: SHARERS & REFERRERS (Expandable with Linked Accounts Tree) */}
      {activeTab === 'SHARERS' && (
        <div className="space-y-3">
          {filteredReferrers.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-900/60 border border-dashed border-slate-700 text-center text-xs text-slate-400">
              No matching users found.
            </div>
          ) : (
            filteredReferrers.map((r: ReferrerNetworkRecord) => {
              const isExpanded = expandedUserId === r.id;
              const totalLinked = r.referredUsers.length + r.linkedSameDeviceAccounts.length;
              return (
                <div
                  key={r.id}
                  className={`rounded-2xl border overflow-hidden transition ${
                    r.riskLevel === 'HIGH'
                      ? 'bg-slate-900/95 border-amber-500/45'
                      : r.accountState !== 'ACTIVE'
                      ? 'bg-slate-900/80 border-rose-500/35'
                      : 'bg-slate-900/90 border-slate-800'
                  }`}
                >
                  <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* User Identity */}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-black text-sm text-white truncate">{r.name}</span>
                        {renderStateBadge(r.accountState)}
                        {r.onlineNow && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/20 text-emerald-300">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            ONLINE
                          </span>
                        )}
                        {r.linkedDeviceCount > 0 && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black ${
                              r.riskLevel === 'HIGH'
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            }`}
                          >
                            <AlertTriangle className="w-3 h-3" />
                            {r.linkedDeviceCount} Same-Device
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                        <button
                          type="button"
                          onClick={() => handleCopyCode(r.referralCode)}
                          className="inline-flex items-center gap-1 font-mono font-bold text-emerald-300 hover:text-emerald-200"
                        >
                          <span>Code: {r.referralCode}</span>
                          {copiedCode === r.referralCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        </button>
                        {r.phone && <span className="font-mono">{r.phone}</span>}
                        {r.email && <span className="truncate max-w-[200px]">{r.email}</span>}
                        {r.city && <span>{r.city}</span>}
                      </div>

                      {r.moderationReason && (
                        <div className="text-[11px] text-rose-300 pt-0.5">
                          Reason: {r.moderationReason}
                        </div>
                      )}
                    </div>

                    {/* Metrics */}
                    <div className="grid grid-cols-4 gap-3 text-center bg-slate-950/70 rounded-xl p-2.5 border border-slate-800/80 shrink-0">
                      <div>
                        <div className="text-[9px] uppercase text-slate-400">Shares</div>
                        <div className="text-sm font-black font-mono text-white">{r.sharesCount}</div>
                      </div>
                      <div>
                        <div className="text-[9px] uppercase text-slate-400">Clicks</div>
                        <div className="text-sm font-black font-mono text-cyan-300">{r.clicksCount}</div>
                      </div>
                      <div>
                        <div className="text-[9px] uppercase text-slate-400">Joined</div>
                        <div className="text-sm font-black font-mono text-emerald-300">{r.joinedCount}</div>
                      </div>
                      <div>
                        <div className="text-[9px] uppercase text-slate-400">Linked</div>
                        <div className="text-sm font-black font-mono text-amber-300">{totalLinked}</div>
                      </div>
                    </div>

                    {/* Controls */}
                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      {renderAccountActions(r, totalLinked)}
                      <button
                        type="button"
                        onClick={() => setExpandedUserId(isExpanded ? null : r.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition"
                      >
                        <span>Details</span>
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Details: Share Channels + Referred Accounts + Same-Device Siblings */}
                  {isExpanded && (
                    <div className="border-t border-slate-800 bg-slate-950/75 p-4 space-y-4">
                      {/* Channel Breakdown */}
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="font-bold text-slate-400">Share Channels:</span>
                        {Object.keys(r.channelBreakdown).length === 0 ? (
                          <span className="text-slate-500">No shares recorded yet</span>
                        ) : (
                          Object.entries(r.channelBreakdown).map(([ch, cnt]) => (
                            <span
                              key={ch}
                              className="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 font-mono"
                            >
                              {ch}: <strong className="text-emerald-300">{cnt}</strong>
                            </span>
                          ))
                        )}
                        {r.lastSharedAt && (
                          <span className="text-slate-500 ml-auto">
                            Last shared {formatRelative(r.lastSharedAt)}
                          </span>
                        )}
                      </div>

                      {/* Referred Users */}
                      <div className="space-y-2">
                        <div className="text-xs font-black text-emerald-300 flex items-center gap-1.5">
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Users Joined via This Account ({r.referredUsers.length})</span>
                        </div>
                        {r.referredUsers.length === 0 ? (
                          <div className="text-[11px] text-slate-500">No users have joined through this invite link yet.</div>
                        ) : (
                          <div className="grid grid-cols-1 gap-2">
                            {r.referredUsers.map((child) => (
                              <div
                                key={child.id}
                                className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                                  child.verificationStatus === 'FLAGGED'
                                    ? 'bg-amber-950/15 border-amber-500/35'
                                    : child.verificationStatus === 'REJECTED'
                                    ? 'bg-rose-950/15 border-rose-500/35'
                                    : 'bg-slate-900 border-slate-800'
                                }`}
                              >
                                <div className="min-w-0 space-y-1">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-xs font-bold text-white truncate">{child.name}</span>
                                    {renderVerificationBadge(child.verificationStatus)}
                                    {renderStateBadge(child.accountState)}
                                    {child.linkType === 'BOTH' && (
                                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-black">
                                        SAME DEVICE
                                      </span>
                                    )}
                                    {child.linkType === 'SAME_NETWORK' && (
                                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-black">
                                        SAME WI-FI
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[10px] text-slate-400 font-mono">
                                    {child.phone || child.email || child.id.slice(0, 10)} · Joined {formatRelative(child.createdAt)}
                                    {child.activitySummary && (
                                      <> · Activity: {child.activitySummary.matchesCount}M / {child.activitySummary.teamsCount}T / {child.activitySummary.tournamentsCount}Tr</>
                                    )}
                                  </div>
                                  {child.verificationReasons && child.verificationReasons.length > 0 && (
                                    <div className="flex flex-wrap gap-1">
                                      {child.verificationReasons.map((reason, ri) => (
                                        <span
                                          key={ri}
                                          className="text-[10px] px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700 text-slate-300"
                                        >
                                          {reason}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                                <div className="shrink-0 flex flex-wrap items-center gap-1.5">
                                  {child.verificationStatus !== 'VERIFIED' && (
                                    <button
                                      type="button"
                                      disabled={isSubmitting}
                                      onClick={() => handleReviewReferral(child, 'VERIFY')}
                                      className="px-2 py-1 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-[10px] font-bold text-emerald-200"
                                    >
                                      Approve
                                    </button>
                                  )}
                                  {child.verificationStatus !== 'REJECTED' && (
                                    <button
                                      type="button"
                                      disabled={isSubmitting}
                                      onClick={() => handleReviewReferral(child, 'REJECT')}
                                      className="px-2 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-[10px] font-bold text-rose-200"
                                    >
                                      Reject
                                    </button>
                                  )}
                                  {renderAccountActions(child, 0)}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Additional Same-Device Linked Accounts */}
                      {r.linkedSameDeviceAccounts.length > 0 && (
                        <div className="space-y-2">
                          <div className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                            <Smartphone className="w-3.5 h-3.5" />
                            <span>Other Accounts on Same Device ({r.linkedSameDeviceAccounts.length})</span>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {r.linkedSameDeviceAccounts.map((sib) => (
                              <div
                                key={sib.id}
                                className="p-3 rounded-xl bg-amber-950/20 border border-amber-500/30 flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-bold text-white truncate">{sib.name}</span>
                                    {renderStateBadge(sib.accountState)}
                                  </div>
                                  <div className="text-[10px] text-slate-400 font-mono">
                                    {sib.phone || sib.email || sib.id.slice(0, 10)} · Last seen {formatRelative(sib.lastLoginAt)}
                                  </div>
                                </div>
                                <div className="shrink-0">{renderAccountActions(sib, 0)}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: LINKED MULTI-ACCOUNT DEVICE CLUSTERS */}
      {activeTab === 'CLUSTERS' && (
        <div className="space-y-3">
          {!data?.deviceClusters.length ? (
            <div className="p-8 rounded-2xl bg-slate-900/60 border border-dashed border-slate-700 text-center space-y-1.5">
              <CheckCircle2 className="w-7 h-7 text-emerald-400 mx-auto" />
              <div className="text-sm font-bold text-white">No multi-account device clusters detected yet</div>
              <p className="text-xs text-slate-400">
                When two or more accounts log in or join from the same device, they will automatically appear grouped here.
              </p>
            </div>
          ) : (
            data.deviceClusters.map((cl) => (
              <div
                key={cl.clusterId}
                className={`rounded-2xl border p-4 space-y-3 ${
                  cl.riskLevel === 'HIGH'
                    ? 'bg-rose-950/20 border-rose-500/40'
                    : 'bg-amber-950/15 border-amber-500/35'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Smartphone className={`w-4 h-4 ${cl.riskLevel === 'HIGH' ? 'text-rose-400' : 'text-amber-400'}`} />
                    <span className="text-sm font-black text-white">
                      {cl.clusterType === 'NETWORK'
                        ? 'Same Wi-Fi / Network'
                        : cl.clusterType === 'HARDWARE'
                        ? 'Same Phone / Browser'
                        : 'Device Group'}{' '}
                      #{cl.deviceHashShort}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-950 text-amber-300 border border-amber-500/40">
                      {cl.accountsCount} Linked Accounts
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                      cl.riskLevel === 'HIGH'
                        ? 'bg-rose-500/25 text-rose-200'
                        : 'bg-amber-500/25 text-amber-200'
                    }`}
                  >
                    {cl.riskLevel} RISK
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {cl.accounts.map((acc) => (
                    <div
                      key={acc.id}
                      className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-white truncate">{acc.name}</span>
                          {renderStateBadge(acc.accountState)}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {acc.phone || acc.email || acc.id.slice(0, 10)} · {acc.city || 'Unknown'}
                        </div>
                      </div>
                      <div className="shrink-0">
                        {renderAccountActions(acc, cl.accountsCount - 1)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: BLOCKED & FROZEN MODERATION QUEUE */}
      {activeTab === 'MODERATED' && (
        <div className="space-y-2.5">
          {!data?.moderatedUsers.length ? (
            <div className="p-8 rounded-2xl bg-slate-900/60 border border-dashed border-slate-700 text-center space-y-1.5">
              <CheckCircle2 className="w-7 h-7 text-emerald-400 mx-auto" />
              <div className="text-sm font-bold text-white">No blocked or frozen accounts</div>
              <p className="text-xs text-slate-400">All user accounts are currently active.</p>
            </div>
          ) : (
            data.moderatedUsers.map((u) => (
              <div
                key={u.id}
                className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-black text-white">{u.name}</span>
                    {renderStateBadge(u.accountState)}
                    {u.lockedUntil && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono text-sky-300">
                        <Clock className="w-3 h-3" />
                        Until {new Date(u.lockedUntil).toLocaleString()}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {u.phone || u.email || u.id}
                    {u.referredByName ? ` · Invited by ${u.referredByName}` : ''}
                    {u.moderatedByName ? ` · By ${u.moderatedByName}` : ''}
                  </div>
                  {u.moderationReason && (
                    <div className="text-xs text-rose-300">{u.moderationReason}</div>
                  )}
                </div>
                <div className="shrink-0">{renderAccountActions(u, 0)}</div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: CHRONOLOGICAL ACTIVITY LOG */}
      {activeTab === 'ACTIVITY' && (
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 divide-y divide-slate-800 overflow-hidden">
          {!filteredEvents.length ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No referral, share, or moderation activity recorded yet.
            </div>
          ) : (
            filteredEvents.map((ev) => (
              <div key={ev.id} className="p-3.5 flex items-start justify-between gap-3 text-xs hover:bg-slate-800/30">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase ${
                        ev.type === 'BLOCK'
                          ? 'bg-rose-500/20 text-rose-300'
                          : ev.type === 'FREEZE'
                          ? 'bg-sky-500/20 text-sky-300'
                          : ev.type === 'JOIN'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : ev.type === 'LINKED_DEVICE'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {ev.type.replace('_', ' ')}
                    </span>
                    <span className="font-semibold text-white truncate">{ev.details}</span>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-slate-400 shrink-0">
                  {formatRelative(ev.createdAt)}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {/* BLOCK / FREEZE CONFIRMATION MODAL */}
      {actionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-700 p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-black text-white flex items-center gap-2">
                  {actionModal.action === 'FREEZE' ? (
                    <Snowflake className="w-5 h-5 text-sky-400" />
                  ) : (
                    <Ban className="w-5 h-5 text-rose-400" />
                  )}
                  <span>
                    {actionModal.action === 'FREEZE' ? 'Freeze Account' : 'Block Account'}
                  </span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Target: <strong className="text-white">{actionModal.user.name}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {actionModal.action === 'FREEZE' && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300">Freeze Duration</label>
                <select
                  value={freezeHours}
                  onChange={(e) => setFreezeHours(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-400"
                >
                  <option value={24}>24 Hours</option>
                  <option value={72}>3 Days</option>
                  <option value={168}>7 Days</option>
                  <option value={720}>30 Days</option>
                  <option value={0}>Indefinite (Until manually unfrozen)</option>
                </select>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">Reason (Optional)</label>
              <input
                type="text"
                maxLength={220}
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                placeholder="e.g. Duplicate fake accounts / suspicious referrals"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
              />
            </div>

            {actionModal.linkedCount > 0 && (
              <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-amber-950/25 border border-amber-500/35 cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyToLinked}
                  onChange={(e) => setApplyToLinked(e.target.checked)}
                  className="mt-0.5 rounded"
                />
                <span className="text-xs text-amber-200 leading-snug">
                  Also apply {actionModal.action.toLowerCase()} to{' '}
                  <strong>{actionModal.linkedCount} linked/referred account(s)</strong>{' '}
                  <span className="text-amber-300/80">(admin accounts remain protected)</span>
                </span>
              </label>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmAction}
                className={`px-4 py-2 rounded-xl text-xs font-black text-slate-950 transition disabled:opacity-50 ${
                  actionModal.action === 'FREEZE'
                    ? 'bg-sky-400 hover:bg-sky-300'
                    : 'bg-rose-500 hover:bg-rose-400 text-white'
                }`}
              >
                {isSubmitting
                  ? 'Applying...'
                  : actionModal.action === 'FREEZE'
                  ? 'Confirm Freeze'
                  : 'Confirm Block'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
