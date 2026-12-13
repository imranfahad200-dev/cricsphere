import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Fingerprint,
  Globe,
  Lock,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Shuffle,
  Unlock,
} from 'lucide-react';
import type { AdaptiveShieldStatusSnapshot, ShieldPostureLevel } from '../../types/shield';
import { shieldDefenseService } from '../../services/shieldDefenseService';

interface AdaptiveShieldPanelProps {
  compact?: boolean;
}

function postureStyle(posture: ShieldPostureLevel): string {
  switch (posture) {
    case 'LOCKDOWN':
      return 'border-rose-500/50 bg-rose-500/15 text-rose-300';
    case 'HIGH_ALERT':
      return 'border-amber-500/50 bg-amber-500/15 text-amber-300';
    case 'ELEVATED':
      return 'border-sky-500/50 bg-sky-500/15 text-sky-300';
    default:
      return 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300';
  }
}

export const AdaptiveShieldPanel: React.FC<AdaptiveShieldPanelProps> = ({ compact = false }) => {
  const [status, setStatus] = useState<AdaptiveShieldStatusSnapshot | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [rotating, setRotating] = useState<boolean>(false);
  const [unblockingIp, setUnblockingIp] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    try {
      setErrorMsg(null);
      const data = await shieldDefenseService.getAdminShieldStatus();
      setStatus(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load Adaptive Multi-Shield status.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
    const timer = window.setInterval(() => {
      void loadStatus();
    }, 10000);
    return () => window.clearInterval(timer);
  }, [loadStatus]);

  const handleForceRotate = async () => {
    try {
      setRotating(true);
      setErrorMsg(null);
      setNoticeMsg(null);
      const next = await shieldDefenseService.rotateShieldMatrix('App Admin triggered polymorphic shield permutation');
      setStatus(next);
      setNoticeMsg(`Shield topology shifted to Epoch #${next.mutationEpoch} with fresh polymorphic keys.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to rotate shields.');
    } finally {
      setRotating(false);
    }
  };

  const handleUnblockIp = async (ipAddress: string) => {
    try {
      setUnblockingIp(ipAddress);
      setErrorMsg(null);
      setNoticeMsg(null);
      const next = await shieldDefenseService.unblockQuarantinedIp(ipAddress);
      setStatus(next);
      setNoticeMsg(`Released ${ipAddress} from quarantine.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to release IP.');
    } finally {
      setUnblockingIp(null);
    }
  };

  if (loading && !status) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 text-xs text-slate-400">
        Loading 7-Shield Moving-Target Defense &amp; Digital Forensics...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header Strip */}
      <div className="rounded-2xl border border-emerald-500/35 bg-slate-900/95 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-black text-white">
                Moving-Target 7-Shield Defense Matrix
              </h3>
              {status && (
                <span className={`rounded border px-2 py-0.5 text-[10px] font-black uppercase ${postureStyle(status.posture)}`}>
                  {status.posture.replace('_', ' ')}
                </span>
              )}
              {status && (
                <span className="rounded border border-sky-500/40 bg-sky-500/15 px-2 py-0.5 text-[10px] font-mono font-bold text-sky-300">
                  EPOCH #{status.mutationEpoch}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Outer breach triggers immediate polymorphic cipher key rotation, coordinate shuffling &amp; attacker digital fingerprinting.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void loadStatus()}
            className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync</span>
          </button>
          <button
            type="button"
            onClick={() => void handleForceRotate()}
            disabled={rotating}
            className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-xs font-bold text-white inline-flex items-center gap-1.5"
          >
            <Shuffle className={`w-3.5 h-3.5 ${rotating ? 'animate-spin' : ''}`} />
            <span>{rotating ? 'Shifting...' : 'Rotate All Shields'}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-200">
          {errorMsg}
        </div>
      )}
      {noticeMsg && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-200">
          {noticeMsg}
        </div>
      )}

      {/* KPI Metrics Bar */}
      {status && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
            <div className="text-[10px] uppercase text-slate-500">Topology Digest</div>
            <div className="mt-0.5 font-mono font-bold text-sky-300 truncate">{status.topologyDigest}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
            <div className="text-[10px] uppercase text-slate-500">Attacks Intercepted</div>
            <div className="mt-0.5 text-base font-black text-white">{status.totalAttacksBlocked}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
            <div className="text-[10px] uppercase text-slate-500">Shield Permutations</div>
            <div className="mt-0.5 text-base font-black text-emerald-300">{status.totalRotations}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
            <div className="text-[10px] uppercase text-slate-500">Active IP Quarantines</div>
            <div className="mt-0.5 text-base font-black text-rose-300">{status.activeQuarantineCount}</div>
          </div>
        </div>
      )}

      {/* Live Shifting 7-Shield Lattice */}
      {status && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-sky-400" />
              Active Shifting Shield Coordinates (Live Execution Order)
            </h4>
            <span className="text-[11px] font-mono text-slate-500">
              Decoy Prefix: {status.activeDecoyPrefix}
            </span>
          </div>

          <div className={`grid grid-cols-1 ${compact ? 'sm:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-4'} gap-2.5`}>
            {status.shields.map((sh) => (
              <div
                key={sh.id}
                className={`rounded-xl border p-3 space-y-1.5 ${
                  sh.status === 'ENGAGED'
                    ? 'border-rose-500/45 bg-rose-950/20'
                    : sh.status === 'SHIFTED'
                    ? 'border-sky-500/40 bg-sky-950/20'
                    : 'border-slate-800 bg-slate-950/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono font-bold text-slate-200">
                    RANK #{sh.executionRank}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[9px] font-black uppercase ${
                      sh.status === 'ENGAGED'
                        ? 'bg-rose-500/20 text-rose-300'
                        : sh.status === 'SHIFTED'
                        ? 'bg-sky-500/20 text-sky-300'
                        : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {sh.status}
                  </span>
                </div>
                <div className="text-xs font-bold text-white leading-snug">{sh.name}</div>
                <div className="text-[10px] font-mono text-sky-300 truncate">{sh.polymorphicCode}</div>
                <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono pt-1 border-t border-slate-800/80">
                  <span>Slot: {sh.slotCoordinate}</span>
                  <span>Hits: {sh.blocksCount}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quarantined IP Addresses */}
      {status && status.quarantinedIps.length > 0 && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-950/20 p-4 space-y-2.5">
          <h4 className="text-xs font-black uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            Quarantined Attacking Sources ({status.quarantinedIps.length})
          </h4>
          <div className="space-y-2">
            {status.quarantinedIps.map((q) => (
              <div
                key={q.ipAddress}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-rose-500/30 bg-slate-950/90 px-3 py-2.5 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-white">{q.ipAddress}</span>
                    <span className="text-[11px] text-slate-400">
                      {q.city}, {q.country}
                    </span>
                    <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                      {q.lastVector} · {q.strikes} strikes
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    Fingerprint: <span className="font-mono text-slate-300">{q.fingerprintHash}</span> ·{' '}
                    Expires: {new Date(q.expiresAt).toLocaleTimeString()}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={unblockingIp === q.ipAddress}
                  onClick={() => void handleUnblockIp(q.ipAddress)}
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/25"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>{unblockingIp === q.ipAddress ? 'Releasing...' : 'Release IP'}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Detailed Attacker Digital Forensics Dossiers */}
      {status && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              Attacker Intrusion Forensics (IP, Origin &amp; Method)
            </h4>
            {status.topSourceCountries.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                {status.topSourceCountries.slice(0, 4).map((c) => (
                  <span
                    key={c.countryCode}
                    className="rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-slate-300"
                  >
                    <Globe className="inline h-3 w-3 mr-1 text-sky-400" />
                    {c.country} ({c.count})
                  </span>
                ))}
              </div>
            )}
          </div>

          {status.recentIncidents.length === 0 ? (
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4 text-xs text-emerald-300">
              No intrusion attempts captured yet. All 7 defense shields are operating in verified clean posture.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {status.recentIncidents.slice(0, 25).map((inc) => (
                <div
                  key={inc.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/90 p-3 space-y-2 text-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-black uppercase ${
                          inc.severity === 'CRITICAL'
                            ? 'bg-rose-500/25 text-rose-300'
                            : 'bg-amber-500/25 text-amber-300'
                        }`}
                      >
                        {inc.attackVector}
                      </span>
                      <span className="font-mono font-bold text-white">{inc.footprint.ipAddress}</span>
                      <span className="text-[11px] text-sky-300 font-semibold">
                        {inc.footprint.city}, {inc.footprint.country}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-500">
                      {new Date(inc.detectedAt).toLocaleString()}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-200 leading-snug">
                    <span className="font-bold text-amber-300">How: </span>
                    {inc.howItHappened} ({inc.method} {inc.targetPath})
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 rounded-lg bg-slate-900 px-2.5 py-2 text-[10px] text-slate-300 font-mono">
                    <div className="flex items-center gap-1.5 truncate">
                      <Fingerprint className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="truncate">Print: {inc.footprint.fingerprintHash}</span>
                    </div>
                    <div className="flex items-center gap-1.5 truncate">
                      <Activity className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <span className="truncate">
                        {inc.footprint.os} · {inc.footprint.browser} ({inc.footprint.deviceType})
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                    <span className="font-mono text-emerald-300">
                      Epoch #{inc.epochBefore} → #{inc.epochAfter} ({inc.shiftedCoordinatesSummary})
                    </span>
                    <span className="font-semibold text-rose-300">{inc.actionTaken}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
