import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  CloudOff,
  DatabaseBackup,
  Download,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import {
  connectVaultCloudBackup,
  createFullBackupNow,
  fetchVaultOverview,
  isVaultCloudAdminSignedIn,
  restoreFromCloudVault,
  restoreFromUploadedSnapshot,
  triggerDownloadBackupFile,
  type VaultOverview,
} from '../../services/platformVaultService';

interface AdminSecurityVaultModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminSecurityVaultModal: React.FC<AdminSecurityVaultModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [overview, setOverview] = useState<VaultOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cloudConnected, setCloudConnected] = useState<boolean>(() => isVaultCloudAdminSignedIn());
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadOverview = async () => {
    setLoading(true);
    setCloudConnected(isVaultCloudAdminSignedIn());
    try {
      const ov = await fetchVaultOverview();
      setOverview(ov);
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Could not load vault overview.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setNotice(null);
      void loadOverview();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleConnect = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const ok = await connectVaultCloudBackup();
      setCloudConnected(isVaultCloudAdminSignedIn());
      if (ok) {
        setNotice({ type: 'ok', text: 'Google Cloud Vault connected successfully.' });
      }
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Google Cloud sign-in failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleBackupAll = async (downloadFile: boolean) => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await createFullBackupNow();
      setOverview(res.overview);
      setCloudConnected(isVaultCloudAdminSignedIn());
      if (downloadFile) {
        triggerDownloadBackupFile(res.exportPayload);
      }
      const parts = [`Server snapshot saved (${res.overview.localBackupCount} rolling copies)`];
      if (res.cloudSyncedModules > 0) {
        parts.push(`${res.cloudSyncedModules} cloud modules synced`);
      }
      if (res.skippedOversizedModules.length > 0) {
        parts.push(`downloaded file recommended for: ${res.skippedOversizedModules.join(', ')}`);
      }
      setNotice({ type: 'ok', text: `${parts.join(' · ')}.` });
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Backup failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreCloud = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await restoreFromCloudVault();
      setOverview(res.overview);
      const r = res.restored;
      setNotice({
        type: 'ok',
        text: `Cloud restore finished (${res.cloudModulesFound} modules): +${r.usersAdded} users, +${r.broadcastRestoredCount} broadcast records, +${r.entitlementsAdded} activations, +${r.ordersAdded} orders, +${r.adCampaignsAdded} ad campaigns, +${r.matchesAdded} matches.`,
      });
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Cloud restore failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleUploadRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setNotice(null);
    try {
      const text = await file.text();
      const res = await restoreFromUploadedSnapshot(text);
      setOverview(res.overview);
      const r = res.restored;
      setNotice({
        type: 'ok',
        text: `Backup file merged safely: +${r.usersAdded} users, +${r.broadcastRestoredCount} broadcast records, +${r.entitlementsAdded} activations, +${r.ordersAdded} orders, +${r.matchesAdded} matches.`,
      });
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Could not restore uploaded backup file.' });
    } finally {
      setBusy(false);
    }
  };

  const postureItems = overview
    ? [
        { label: 'Database Default-Deny & Admin-Only PII Rules', ok: overview.securityPosture.firestoreDefaultDenyEnabled },
        { label: 'Cross-Origin CSRF Request Protection', ok: overview.securityPosture.csrfOriginGuard },
        { label: 'Auth & Payment Rate Limiting', ok: overview.securityPosture.rateLimitingActive },
        { label: 'Protected Live Match & Broadcast Sync', ok: overview.securityPosture.liveMatchAuthProtected && overview.securityPosture.broadcastSyncTokenProtected },
        { label: 'Protected Ad Wallets & Campaigns', ok: overview.securityPosture.adWalletAuthProtected },
        { label: 'Salted Scrypt Password Hashing', ok: overview.securityPosture.passwordHashingScrypt },
        { label: 'Payment Webhook Signature Secret', ok: overview.securityPosture.webhookSignatureRequired },
      ]
    : [];

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-3 sm:p-5 overflow-y-auto">
      <div className="relative w-full max-w-4xl max-h-[92vh] rounded-2xl border border-slate-700 bg-[#0b1324] text-slate-100 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 bg-slate-950/80 px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white">
                Platform Security &amp; Full Data Vault
              </h2>
              <p className="text-xs text-slate-400">
                Complete protection &amp; update-safe backups for all users, payments, active packages, ads &amp; settings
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

        {/* Cloud Connection Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/60 px-5 py-2.5 text-xs">
          <div className="flex items-center gap-2">
            {cloudConnected ? (
              <Cloud className="h-4 w-4 text-emerald-400 shrink-0" />
            ) : (
              <CloudOff className="h-4 w-4 text-amber-400 shrink-0" />
            )}
            <span className="text-slate-200">
              {cloudConnected
                ? 'Google Cloud Vault connected — encrypted admin-only backup enabled.'
                : 'Connect Google Cloud Vault to store backups outside server restarts & updates.'}
            </span>
          </div>
          {!cloudConnected && (
            <button
              type="button"
              disabled={busy}
              onClick={handleConnect}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1 font-bold text-amber-200 hover:bg-amber-500/25 disabled:opacity-50"
            >
              <Cloud className="h-3.5 w-3.5" /> Connect Cloud Vault
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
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

          {/* Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleBackupAll(false)}
              className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <DatabaseBackup className="h-4 w-4" />}
              Backup All Now
            </button>
            <button
              type="button"
              disabled={busy || !cloudConnected}
              onClick={handleRestoreCloud}
              className="flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-sky-500 disabled:opacity-50"
            >
              <RefreshCw className="h-4 w-4" />
              Restore from Cloud
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleBackupAll(true)}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-600 bg-slate-900 px-3 py-2.5 text-xs font-bold text-slate-100 hover:bg-slate-800 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              Download .JSON
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-600 bg-slate-900 px-3 py-2.5 text-xs font-bold text-slate-100 hover:bg-slate-800 disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              Restore File
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleUploadRestore}
            />
          </div>

          {loading && !overview ? (
            <div className="flex items-center justify-center py-10 gap-2 text-xs text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin" /> Checking backup vault &amp; security posture...
            </div>
          ) : overview ? (
            <>
              {/* Backup Coverage Counts */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wide">
                    Protected Data Coverage
                  </h3>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    Rolling server copies: {overview.localBackupCount}
                    {overview.latestLocalBackupAt
                      ? ` · Last: ${new Date(overview.latestLocalBackupAt).toLocaleString()}`
                      : ''}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs tabular-nums">
                  <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3">
                    <div className="text-[10px] text-slate-400">Users Accounts</div>
                    <div className="text-base font-black text-white">{overview.counts.users}</div>
                  </div>
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                    <div className="text-[10px] text-emerald-300">Active Broadcast Pkgs</div>
                    <div className="text-base font-black text-white">{overview.counts.broadcastActiveGrants}</div>
                    <div className="text-[10px] text-slate-400">{overview.counts.broadcastTotalGrants} total grants</div>
                  </div>
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
                    <div className="text-[10px] text-amber-300">Wallet Requests</div>
                    <div className="text-base font-black text-white">{overview.counts.broadcastPaymentRequests}</div>
                    <div className="text-[10px] text-slate-400">
                      P:{overview.counts.broadcastPending} · C:{overview.counts.broadcastConfirmed} · R:{overview.counts.broadcastRejected}
                    </div>
                  </div>
                  <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3">
                    <div className="text-[10px] text-sky-300">Orders / Activations</div>
                    <div className="text-base font-black text-white">
                      {overview.counts.legacyOrders} / {overview.counts.legacyEntitlements}
                    </div>
                    <div className="text-[10px] text-slate-400">{overview.counts.legacySubscriptions} subscriptions</div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3">
                    <div className="text-[10px] text-slate-400">Ad Campaigns / Offers</div>
                    <div className="text-base font-black text-white">
                      {overview.counts.adCampaigns} / {overview.counts.adOffers}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3">
                    <div className="text-[10px] text-slate-400">Ad Wallets</div>
                    <div className="text-base font-black text-white">{overview.counts.adWallets}</div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3">
                    <div className="text-[10px] text-slate-400">Linked Clubs / Functions</div>
                    <div className="text-base font-black text-white">
                      {overview.counts.linkedClubs} / {overview.counts.appFunctions}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3">
                    <div className="text-[10px] text-slate-400">Stored Matches</div>
                    <div className="text-base font-black text-white">{overview.counts.matches}</div>
                  </div>
                </div>
              </div>

              {/* Security Posture Checklist */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-2.5">
                <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-emerald-400" /> Active Platform Safeguards
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {postureItems.map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2"
                    >
                      {item.ok ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                      ) : (
                        <AlertCircle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                      )}
                      <span className={item.ok ? 'text-slate-200' : 'text-amber-200'}>
                        {item.label}
                        {!item.ok ? ' (Set secret in Settings)' : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
