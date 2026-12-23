import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Gift,
  Loader2,
  Lock,
  Radio,
  ShieldCheck,
  Smartphone,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type { UserAccount } from '../../types';
import {
  BROADCAST_FEATURE_LABELS,
  WALLET_PROVIDER_META,
  type BroadcastAccessConfig,
  type BroadcastFeatureKey,
  type UserBroadcastAccessSummary,
  type WalletProviderId,
} from '../../types/broadcastAccess';
import { broadcastAccessService } from '../../services/broadcastAccessService';
import { ReferralRewardTargetsCard } from './ReferralRewardTargetsCard';

interface BroadcastAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserAccount | null;
  initialTab?: 'buy' | 'status' | 'referral';
  onOpenAuth?: (mode: 'login' | 'signup') => void;
  onOpenShareApp?: () => void;
  onOpenBroadcastCenter?: (featureKey?: BroadcastFeatureKey) => void;
  onAccessUpdated?: () => void;
}

function formatExpiry(iso: string | null): string {
  if (!iso) return 'No expiry (Permanent)';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const diffMs = d.getTime() - Date.now();
  if (diffMs <= 0) return 'Expired';
  const days = Math.floor(diffMs / 86400000);
  const hours = Math.floor((diffMs % 86400000) / 3600000);
  if (days > 0) return `${days}d ${hours}h left (${d.toLocaleDateString()})`;
  return `${Math.max(1, hours)}h left`;
}

export const BroadcastAccessModal: React.FC<BroadcastAccessModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  initialTab = 'buy',
  onOpenAuth,
  onOpenShareApp,
  onOpenBroadcastCenter,
  onAccessUpdated,
}) => {
  const [activeTab, setActiveTab] = useState<'buy' | 'status' | 'referral'>(initialTab);
  const [config, setConfig] = useState<BroadcastAccessConfig | null>(null);
  const [access, setAccess] = useState<UserBroadcastAccessSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Purchase state
  const [planMode, setPlanMode] = useState<'FULL_BUNDLE' | 'CUSTOM_FEATURES'>('FULL_BUNDLE');
  const [selectedFeatures, setSelectedFeatures] = useState<BroadcastFeatureKey[]>([
    'live_overlay',
    'graphics_library',
  ]);
  const [walletProvider, setWalletProvider] = useState<WalletProviderId>('JazzCash');
  const [senderAccountNumber, setSenderAccountNumber] = useState(
    currentUser?.normalizedPhone || currentUser?.phone || ''
  );
  const [transactionId, setTransactionId] = useState('');
  const [paymentNote, setPaymentNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedWallet, setCopiedWallet] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const cfg = await broadcastAccessService.fetchPublicConfig();
      setConfig(cfg);
      if (!cfg.fullAccessBundle.enabled) {
        setPlanMode('CUSTOM_FEATURES');
      }
      const firstEnabledWallet = (['JazzCash', 'SadaPay', 'Easypaisa'] as WalletProviderId[]).find(
        (w) => cfg.wallets[w]?.enabled
      );
      if (firstEnabledWallet) setWalletProvider(firstEnabledWallet);

      if (currentUser) {
        const me = await broadcastAccessService.fetchMyAccess();
        setAccess(me);
      } else {
        setAccess(null);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not load Broadcast Access details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setSuccessMsg(null);
    setErrorMsg(null);
    setSenderAccountNumber(currentUser?.normalizedPhone || currentUser?.phone || '');
    void loadData();
  }, [isOpen, currentUser?.id, initialTab]);

  const computedTotal = useMemo(() => {
    if (!config) return { amountPKR: 0, durationDays: 30, maxMatches: null as number | null };
    if (planMode === 'FULL_BUNDLE') {
      return {
        amountPKR: config.fullAccessBundle.pricePKR,
        durationDays: config.fullAccessBundle.durationDays,
        maxMatches: config.fullAccessBundle.maxMatches,
      };
    }
    let total = 0;
    let maxDur = 0;
    let tightestMatches: number | null = null;
    for (const key of selectedFeatures) {
      const rate = config.featureRates.find((r) => r.key === key && r.enabled);
      if (rate) {
        total += rate.pricePKR;
        maxDur = Math.max(maxDur, rate.durationDays);
        const cap =
          rate.key === 'obs_link_only'
            ? Math.max(1, Number(rate.maxMatches) || 3)
            : rate.maxMatches && rate.maxMatches > 0
            ? Math.floor(rate.maxMatches)
            : null;
        if (cap !== null) {
          tightestMatches = tightestMatches === null ? cap : Math.min(tightestMatches, cap);
        }
      }
    }
    return { amountPKR: total, durationDays: maxDur || 30, maxMatches: tightestMatches };
  }, [config, planMode, selectedFeatures]);

  if (!isOpen) return null;

  const toggleFeature = (key: BroadcastFeatureKey) => {
    setSelectedFeatures((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleCopyWalletNumber = async (num: string) => {
    if (!num) return;
    try {
      await navigator.clipboard.writeText(num);
      setCopiedWallet(true);
      setTimeout(() => setCopiedWallet(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onClose();
      onOpenAuth?.('login');
      return;
    }
    if (planMode === 'CUSTOM_FEATURES' && selectedFeatures.length === 0) {
      setErrorMsg('Please select at least one Broadcast feature.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await broadcastAccessService.submitWalletPaymentRequest({
        planType: planMode,
        requestedFeatures:
          planMode === 'FULL_BUNDLE'
            ? config?.featureRates.map((r) => r.key) || []
            : selectedFeatures,
        walletProvider,
        senderAccountNumber: senderAccountNumber.trim(),
        transactionId: transactionId.trim(),
        note: paymentNote.trim() || undefined,
      });
      setSuccessMsg(res.message);
      setTransactionId('');
      setPaymentNote('');
      await loadData();
      onAccessUpdated?.();
      setActiveTab('status');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not submit payment confirmation.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedWalletCfg = config?.wallets[walletProvider];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Broadcast Access & Online Wallet"
    >
      <div className="relative w-full max-w-3xl max-h-[92vh] rounded-2xl border border-slate-700/80 bg-[#0b1324] text-slate-100 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-5 py-4 bg-slate-950/70">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-600 to-amber-500 text-white shadow-lg">
              <Radio className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-white truncate">
                Broadcast Access &amp; Wallet
              </h2>
              <p className="text-xs text-slate-400">
                Unlock via JazzCash, SadaPay, Easypaisa, Admin permission, or Referral rewards
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Clean Tab Bar */}
        <div className="grid grid-cols-3 gap-1.5 border-b border-slate-800 bg-slate-950/40 px-4 py-2">
          <button
            type="button"
            onClick={() => setActiveTab('buy')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              activeTab === 'buy'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Wallet className="h-3.5 w-3.5" /> Pay via Wallet
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('status')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              activeTab === 'status'
                ? 'bg-sky-600 text-white'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" /> My Access
            {access && access.paymentRequests.some((r) => r.status === 'PENDING') && (
              <span className="rounded bg-amber-400 px-1 text-[10px] font-black text-slate-950">
                {access.paymentRequests.filter((r) => r.status === 'PENDING').length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('referral')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              activeTab === 'referral'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Gift className="h-3.5 w-3.5" /> Free via Referrals
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/35 px-3.5 py-2.5 text-xs text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/35 px-3.5 py-2.5 text-xs text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-400" />
              <span>{successMsg}</span>
            </div>
          )}

          {loading && !config ? (
            <div className="flex items-center justify-center py-12 text-slate-400 text-sm gap-2">
              <Loader2 className="h-5 w-5 animate-spin" /> Loading Broadcast plans...
            </div>
          ) : (
            <>
              {/* TAB 1: PAY VIA WALLET */}
              {activeTab === 'buy' && config && (
                <form onSubmit={handleSubmitPayment} className="space-y-4">
                  {/* Step 1: Select Full Bundle or Custom Features */}
                  <div className="space-y-2.5">
                    <div className="text-xs font-bold text-white">1. Choose Broadcast Access</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {config.fullAccessBundle.enabled && (
                        <button
                          type="button"
                          onClick={() => setPlanMode('FULL_BUNDLE')}
                          className={`rounded-xl border p-3.5 text-left transition ${
                            planMode === 'FULL_BUNDLE'
                              ? 'border-emerald-400 bg-emerald-950/30'
                              : 'border-slate-700 bg-slate-900/70 hover:border-slate-500'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-white">
                              {config.fullAccessBundle.label}
                            </span>
                            <span className="text-sm font-black text-emerald-300 tabular-nums">
                              PKR {config.fullAccessBundle.pricePKR.toLocaleString()}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-400">
                            Full Broadcast Studio (all features) · Valid {config.fullAccessBundle.durationDays} days
                            {config.fullAccessBundle.maxMatches
                              ? ` · Up to ${config.fullAccessBundle.maxMatches} matches`
                              : ' · Unlimited matches'}
                          </p>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setPlanMode('CUSTOM_FEATURES')}
                        className={`rounded-xl border p-3.5 text-left transition ${
                          planMode === 'CUSTOM_FEATURES'
                            ? 'border-sky-400 bg-sky-950/30'
                            : 'border-slate-700 bg-slate-900/70 hover:border-slate-500'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white">Pick Limited Features</span>
                          <span className="text-xs font-bold text-sky-300">Custom</span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-400">
                          Pay only for the exact Broadcast features you need
                        </p>
                      </button>
                    </div>

                    {planMode === 'CUSTOM_FEATURES' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {config.featureRates
                          .filter((r) => r.enabled)
                          .map((rate) => {
                            const checked = selectedFeatures.includes(rate.key);
                            return (
                              <button
                                key={rate.key}
                                type="button"
                                onClick={() => toggleFeature(rate.key)}
                                className={`flex items-start justify-between gap-2 rounded-lg border p-3 text-left transition ${
                                  checked
                                    ? 'border-sky-400 bg-sky-950/25'
                                    : 'border-slate-800 bg-slate-900/60 hover:border-slate-600'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                                    <span
                                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                        checked
                                          ? 'border-sky-400 bg-sky-500 text-slate-950'
                                          : 'border-slate-600'
                                      }`}
                                    >
                                      {checked && <Check className="h-3 w-3" />}
                                    </span>
                                    <span className="truncate">{rate.label}</span>
                                  </div>
                                  <p className="mt-1 text-[11px] text-slate-400 leading-snug">
                                    {rate.durationDays} days validity
                                    {rate.key === 'obs_link_only'
                                      ? ` · Up to ${Math.max(1, Number(rate.maxMatches) || 3)} matches · No graphics included`
                                      : rate.maxMatches && rate.maxMatches > 0
                                      ? ` · Up to ${rate.maxMatches} matches`
                                      : ' · Unlimited matches'}
                                  </p>
                                </div>
                                <span className="shrink-0 text-xs font-bold text-emerald-300 tabular-nums">
                                  PKR {rate.pricePKR.toLocaleString()}
                                </span>
                              </button>
                            );
                          })}
                      </div>
                    )}
                  </div>

                  {/* Step 2: Select Wallet (JazzCash / SadaPay / Easypaisa) */}
                  <div className="space-y-2.5">
                    <div className="text-xs font-bold text-white">
                      2. Select Online Wallet &amp; Send{' '}
                      <span className="text-emerald-300 tabular-nums">
                        PKR {computedTotal.amountPKR.toLocaleString()}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {(['JazzCash', 'SadaPay', 'Easypaisa'] as WalletProviderId[]).map((provider) => {
                        const cfg = config.wallets[provider];
                        const meta = WALLET_PROVIDER_META[provider];
                        const active = walletProvider === provider;
                        return (
                          <button
                            key={provider}
                            type="button"
                            disabled={!cfg?.enabled}
                            onClick={() => setWalletProvider(provider)}
                            className={`rounded-xl border py-2.5 px-2 text-center text-xs font-bold transition ${
                              !cfg?.enabled
                                ? 'border-slate-800 bg-slate-900/40 text-slate-600 cursor-not-allowed'
                                : active
                                ? `bg-gradient-to-br ${meta.colorClass} border-white/40 text-white shadow-md`
                                : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500'
                            }`}
                          >
                            <Smartphone className="h-4 w-4 mx-auto mb-1" />
                            {provider}
                          </button>
                        );
                      })}
                    </div>

                    {selectedWalletCfg && (
                      <div className="rounded-xl border border-slate-700 bg-slate-900/80 p-3.5 space-y-2 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-[11px] text-slate-400">Send to {walletProvider} Account</div>
                            <div className="text-sm font-bold text-white">
                              {selectedWalletCfg.accountTitle || 'Admin Account'}
                            </div>
                          </div>
                          {selectedWalletCfg.accountNumber ? (
                            <button
                              type="button"
                              onClick={() => handleCopyWalletNumber(selectedWalletCfg.accountNumber)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-mono font-bold text-emerald-300 hover:bg-emerald-500/25"
                            >
                              <span>{selectedWalletCfg.accountNumber}</span>
                              {copiedWallet ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                            </button>
                          ) : (
                            <span className="text-[11px] text-amber-300">
                              Account number not yet configured by Admin
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          {selectedWalletCfg.instructions}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Step 3: Enter Payment Confirmation Details */}
                  <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/50 p-3.5">
                    <div className="text-xs font-bold text-white">3. Submit Payment Confirmation</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="block space-y-1">
                        <span className="text-[11px] font-semibold text-slate-300">
                          Your {walletProvider} Mobile / Account #
                        </span>
                        <input
                          type="text"
                          required
                          value={senderAccountNumber}
                          onChange={(e) => setSenderAccountNumber(e.target.value)}
                          placeholder="03XX-XXXXXXX"
                          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-[11px] font-semibold text-slate-300">
                          Transaction ID (TID / Reference #)
                        </span>
                        <input
                          type="text"
                          required
                          value={transactionId}
                          onChange={(e) => setTransactionId(e.target.value)}
                          placeholder="e.g. 1234567890"
                          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white font-mono focus:border-emerald-400 focus:outline-none"
                        />
                      </label>
                    </div>
                    <label className="block space-y-1">
                      <span className="text-[11px] font-semibold text-slate-300">
                        Optional Note (Tournament / Match Name)
                      </span>
                      <input
                        type="text"
                        value={paymentNote}
                        onChange={(e) => setPaymentNote(e.target.value)}
                        placeholder="Optional details for faster confirmation"
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none"
                      />
                    </label>
                  </div>

                  {/* Summary & Submit */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="text-xs tabular-nums">
                      <div className="text-slate-400">
                        Valid for <strong className="text-white">{computedTotal.durationDays} days</strong> after confirmation
                        {computedTotal.maxMatches ? ` · ${computedTotal.maxMatches} matches` : ''}
                      </div>
                      <div className="text-base font-black text-emerald-300">
                        Total: PKR {computedTotal.amountPKR.toLocaleString()}
                      </div>
                    </div>

                    {currentUser ? (
                      <button
                        type="submit"
                        disabled={submitting || computedTotal.amountPKR <= 0}
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                      >
                        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                        Submit for Confirmation
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenAuth?.('login');
                        }}
                        className="rounded-xl bg-sky-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-500"
                      >
                        Sign In to Pay
                      </button>
                    )}
                  </div>
                </form>
              )}

              {/* TAB 2: MY ACCESS & HISTORY */}
              {activeTab === 'status' && (
                <div className="space-y-4">
                  {!currentUser ? (
                    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 text-center space-y-3">
                      <Lock className="h-8 w-8 mx-auto text-slate-500" />
                      <p className="text-sm font-bold text-white">Sign in to view your Broadcast access</p>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenAuth?.('login');
                        }}
                        className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                      >
                        Sign In
                      </button>
                    </div>
                  ) : access ? (
                    <>
                      {/* Live Access Banner */}
                      <div
                        className={`rounded-xl border p-4 ${
                          access.hasAnyAccess
                            ? 'border-emerald-500/45 bg-emerald-950/25'
                            : access.hasExpiredGrant
                            ? 'border-amber-500/45 bg-amber-950/25'
                            : 'border-slate-700 bg-slate-900/70'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold uppercase tracking-wide text-slate-300">
                              {access.isAdmin
                                ? 'App Admin — Full Access'
                                : access.hasAnyAccess
                                ? access.isFullAccess
                                  ? 'Active Full Broadcast Access'
                                  : 'Active Limited Broadcast Access'
                                : access.hasExpiredGrant
                                ? 'Broadcast Access Expired — Renew Required'
                                : 'No Active Broadcast Access'}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-300 tabular-nums">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5 text-sky-400" />
                                {access.hasAnyAccess ? formatExpiry(access.latestExpiresAt) : 'Inactive'}
                              </span>
                              {access.hasAnyAccess && (
                                <span>
                                  Matches left:{' '}
                                  <strong className="text-white">
                                    {access.remainingMatches === null ? 'Unlimited' : access.remainingMatches}
                                  </strong>
                                </span>
                              )}
                            </div>
                          </div>
                          {!access.isAdmin && !access.hasAnyAccess && (
                            <button
                              type="button"
                              onClick={() => setActiveTab('buy')}
                              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                            >
                              Renew / Buy Access
                            </button>
                          )}
                          {access.hasAnyAccess && onOpenBroadcastCenter && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenBroadcastCenter(access.allowedFeatures[0]);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-black text-slate-950 hover:bg-emerald-400 transition shadow-md"
                            >
                              <Radio className="h-3.5 w-3.5" />
                              {access.allowedFeatures.length === 1 && access.allowedFeatures[0] === 'obs_link_only'
                                ? 'Create Match OBS Link'
                                : access.allowedFeatures.includes('live_overlay') ||
                                  access.allowedFeatures.includes('obs_link_only')
                                ? 'Open Broadcast & Create Link'
                                : 'Open Broadcast Center'}
                            </button>
                          )}
                        </div>

                        {access.allowedFeatures.length > 0 && (
                          <div className="mt-3 space-y-1.5">
                            {onOpenBroadcastCenter && (
                              <div className="text-[11px] text-emerald-200/80 font-semibold">
                                Approved features (tap any feature to open):
                              </div>
                            )}
                            <div className="flex flex-wrap gap-1.5">
                              {access.allowedFeatures.map((key) =>
                                onOpenBroadcastCenter ? (
                                  <button
                                    key={key}
                                    type="button"
                                    onClick={() => {
                                      onClose();
                                      onOpenBroadcastCenter(key);
                                    }}
                                    className="rounded-md border border-emerald-400/50 bg-emerald-500/20 hover:bg-emerald-500/35 px-2.5 py-1 text-[11px] font-bold text-emerald-100 transition"
                                  >
                                    {BROADCAST_FEATURE_LABELS[key]?.shortLabel || key} →
                                  </button>
                                ) : (
                                  <span
                                    key={key}
                                    className="rounded-md border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-200"
                                  >
                                    {BROADCAST_FEATURE_LABELS[key]?.shortLabel || key}
                                  </span>
                                )
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Payment Requests */}
                      <div className="space-y-2">
                        <h3 className="text-xs font-bold text-white">Wallet Payment Requests</h3>
                        {access.paymentRequests.length === 0 ? (
                          <p className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 text-xs text-slate-400">
                            No wallet payment requests submitted yet.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {access.paymentRequests.map((req) => (
                              <div
                                key={req.id}
                                className="rounded-lg border border-slate-800 bg-slate-900/75 p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                              >
                                <div>
                                  <div className="font-bold text-white">
                                    {req.walletProvider} · PKR {req.amountPKR.toLocaleString()} ({req.durationDays}d)
                                  </div>
                                  <div className="text-[11px] text-slate-400 font-mono">
                                    {req.id} · TID: {req.transactionId}
                                  </div>
                                  {req.reviewNote && (
                                    <div className="text-[11px] text-amber-300 mt-0.5">{req.reviewNote}</div>
                                  )}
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
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Grants History */}
                      {access.grantHistory.length > 0 && (
                        <div className="space-y-2">
                          <h3 className="text-xs font-bold text-slate-300">Past / Expired Access</h3>
                          <div className="space-y-1.5">
                            {access.grantHistory.map((g) => (
                              <div
                                key={g.id}
                                className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 flex items-center justify-between text-[11px] text-slate-400"
                              >
                                <span>
                                  {g.source.replace('_', ' ')} · {g.allowedFeatures.length} features
                                </span>
                                <span className="font-bold uppercase">{g.status}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  ) : !loading ? (
                    <div className="rounded-xl border border-amber-500/35 bg-amber-950/20 p-6 text-center space-y-3">
                      <Lock className="h-8 w-8 mx-auto text-amber-400" />
                      <p className="text-sm font-bold text-white">Session expired — please sign in again</p>
                      <p className="text-xs text-slate-300">
                        Sign in to view your approved Broadcast features, active expiry timer, and payment requests.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenAuth?.('login');
                        }}
                        className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                      >
                        Sign In
                      </button>
                    </div>
                  ) : null}
                </div>
              )}

              {/* TAB 3: FREE VIA REFERRALS */}
              {activeTab === 'referral' && config && (
                <ReferralRewardTargetsCard
                  user={currentUser}
                  access={access}
                  config={config}
                  onAccessUpdated={(next) => {
                    setAccess(next);
                    onAccessUpdated?.();
                  }}
                  onOpenAuth={(mode) => {
                    onClose();
                    onOpenAuth?.(mode || 'login');
                  }}
                  onOpenShareApp={
                    onOpenShareApp
                      ? () => {
                          onClose();
                          onOpenShareApp();
                        }
                      : undefined
                  }
                  onOpenBroadcastCenter={
                    onOpenBroadcastCenter
                      ? (featureKey) => {
                          onClose();
                          onOpenBroadcastCenter(featureKey);
                        }
                      : undefined
                  }
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
