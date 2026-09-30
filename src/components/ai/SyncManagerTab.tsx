import React, { useState, useEffect } from 'react';
import { SyncTelemetry, SyncQueueItem, SyncConflict } from '../../types/aiAgentTypes';
import { aiAgentService } from '../../services/aiAgentService';
import {
  Wifi,
  WifiOff,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRightLeft,
  Database,
  ShieldCheck,
  Check,
  Split,
  Server,
  Smartphone,
} from 'lucide-react';

export const SyncManagerTab: React.FC = () => {
  const [telemetry, setTelemetry] = useState<SyncTelemetry>(() => aiAgentService.getSyncTelemetry());
  const [isSyncing, setIsSyncing] = useState(false);
  const [resolvedNotice, setResolvedNotice] = useState('');

  const refreshData = () => {
    setTelemetry(aiAgentService.getSyncTelemetry());
  };

  useEffect(() => {
    refreshData();
    const unsub = aiAgentService.subscribe(refreshData);
    return () => unsub();
  }, []);

  const handleForceSync = async () => {
    setIsSyncing(true);
    setResolvedNotice('');
    try {
      const res = await aiAgentService.processSyncQueue();
      setResolvedNotice(`Sync complete: ${res.synced} deliveries sent to central server. ${res.conflicts} conflicts detected.`);
      refreshData();
    } catch (e) {
      console.error(e);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleResolveConflict = (
    conflictId: string,
    strategy: 'ACCEPT_LOCAL' | 'ACCEPT_SERVER' | 'MERGE'
  ) => {
    const ok = aiAgentService.resolveSyncConflict(conflictId, strategy, 'Resolved by Super Admin via AI Command Center');
    if (ok) {
      setResolvedNotice(`Conflict ${conflictId} successfully resolved using strategy: ${strategy}. Authorized score state broadcast.`);
      refreshData();
    }
  };

  return (
    <div className="space-y-6" id="sync-manager-tab">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-5 rounded-xl">
        <div>
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="w-5 h-5 text-cyan-400" />
            <h3 className="text-lg font-bold text-white tracking-tight">Offline &amp; Live Synchronization Center</h3>
            <span
              className={`px-2.5 py-0.5 rounded text-xs font-mono font-semibold flex items-center gap-1.5 ${
                telemetry.currentState === 'ONLINE_SYNCED'
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
              }`}
            >
              {telemetry.currentState === 'ONLINE_SYNCED' ? (
                <>
                  <Wifi className="w-3.5 h-3.5" /> ONLINE &amp; SYNCED
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5" /> PENDING SYNC
                </>
              )}
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Pitch-side zero-loss scoring buffer. Queues ball events locally during network dropouts and reconciles with central database.
          </p>
        </div>
        <button
          id="btn-force-sync-queue"
          onClick={handleForceSync}
          disabled={isSyncing}
          className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold rounded-lg transition-all shadow-md disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
          {isSyncing ? 'Syncing Queue...' : 'Force Flush Queue'}
        </button>
      </div>

      {resolvedNotice && (
        <div className="flex items-center gap-3 p-3.5 bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 rounded-lg text-sm">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{resolvedNotice}</span>
        </div>
      )}

      {/* Telemetry Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-xl text-center">
          <div className="text-slate-400 text-xs mb-1">Queue Total</div>
          <div className="text-3xl font-black text-white font-mono">{telemetry.queue.length}</div>
          <span className="text-[10px] text-slate-500">Stored Locally</span>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-xl text-center">
          <div className="text-slate-400 text-xs mb-1">Pending Delivery Actions</div>
          <div className="text-3xl font-black text-cyan-400 font-mono">{telemetry.pendingCount}</div>
          <span className="text-[10px] text-cyan-400/80">Awaiting Upload</span>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-xl text-center">
          <div className="text-slate-400 text-xs mb-1">Synced to Cloud</div>
          <div className="text-3xl font-black text-emerald-400 font-mono">{telemetry.syncedCount}</div>
          <span className="text-[10px] text-emerald-400/80">Confirmed Deliveries</span>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-xl text-center">
          <div className="text-slate-400 text-xs mb-1">Active Conflicts</div>
          <div className="text-3xl font-black text-amber-400 font-mono">{telemetry.conflictCount}</div>
          <span className="text-[10px] text-amber-400/80">Requires Review</span>
        </div>
      </div>

      {/* Active Sync Conflicts (if any) */}
      {telemetry.conflicts && telemetry.conflicts.length > 0 && (
        <div className="bg-slate-900/80 border border-amber-500/40 rounded-xl p-5">
          <h4 className="text-sm font-bold text-amber-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            Detected Score State Inconsistencies ({telemetry.conflicts.length})
          </h4>
          <div className="space-y-4">
            {telemetry.conflicts.map((conf) => (
              <div
                key={conf.id}
                className="bg-slate-950/80 border border-slate-800 p-4 rounded-lg space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-amber-500/20 text-amber-300">
                      {conf.id}
                    </span>
                    <span className="text-sm font-semibold text-white">Match ID: {conf.matchId}</span>
                  </div>
                  <span className="text-xs text-slate-400">
                    Status: <span className="font-semibold text-amber-400">{conf.status}</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-slate-900/60 rounded border border-slate-800/80 space-y-1">
                    <div className="flex items-center gap-1.5 text-cyan-400 font-semibold">
                      <Smartphone className="w-3.5 h-3.5" /> Pitch-Side Scorer (Local Device)
                    </div>
                    <p className="text-slate-300">
                      Score: <span className="font-mono text-white font-bold">{conf.localScore.totalRuns}/{conf.localScore.wickets}</span> ({conf.localScore.overs} ov)
                    </p>
                    <p className="text-slate-400 text-[11px]">Timestamp: {new Date(conf.localTimestamp).toLocaleTimeString()}</p>
                  </div>

                  <div className="p-3 bg-slate-900/60 rounded border border-slate-800/80 space-y-1">
                    <div className="flex items-center gap-1.5 text-indigo-400 font-semibold">
                      <Server className="w-3.5 h-3.5" /> Central Broadcast Server
                    </div>
                    <p className="text-slate-300">
                      Score: <span className="font-mono text-white font-bold">{conf.serverScore.totalRuns}/{conf.serverScore.wickets}</span> ({conf.serverScore.overs} ov)
                    </p>
                    <p className="text-slate-400 text-[11px]">Timestamp: {new Date(conf.serverTimestamp).toLocaleTimeString()}</p>
                  </div>
                </div>

                {conf.status === 'PENDING' && (
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                    <span className="text-xs text-slate-400 mr-2">Resolution Strategy:</span>
                    <button
                      onClick={() => handleResolveConflict(conf.id, 'ACCEPT_LOCAL')}
                      className="px-3 py-1.5 bg-cyan-600/20 hover:bg-cyan-600 text-cyan-300 hover:text-white text-xs font-semibold rounded border border-cyan-500/30 transition-all"
                    >
                      Accept Local Scorer
                    </button>
                    <button
                      onClick={() => handleResolveConflict(conf.id, 'ACCEPT_SERVER')}
                      className="px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white text-xs font-semibold rounded border border-indigo-500/30 transition-all"
                    >
                      Accept Server
                    </button>
                    <button
                      onClick={() => handleResolveConflict(conf.id, 'MERGE')}
                      className="px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white text-xs font-semibold rounded border border-emerald-500/30 transition-all"
                    >
                      Merge &amp; Recalculate
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Delta Action Queue */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5">
        <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-cyan-400" />
            Pitch-Side Delivery Buffer &amp; Delta Stream
          </div>
          <span className="text-xs font-normal text-slate-400">
            Auto-retry policy: Exponential Backoff (max 5 retries)
          </span>
        </h4>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-2.5 px-3">Item ID</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Match ID</th>
                <th className="py-2.5 px-3">Payload Details</th>
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3 text-right">Sync Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {telemetry.queue.map((item) => (
                <tr key={item.id} className="hover:bg-slate-800/30">
                  <td className="py-2.5 px-3 text-slate-300">{item.id}</td>
                  <td className="py-2.5 px-3">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-200">
                      {item.type}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-400">{item.matchId}</td>
                  <td className="py-2.5 px-3 text-slate-300 font-sans">
                    {item.payload.runs !== undefined
                      ? `Runs: ${item.payload.runs}, Extra: ${item.payload.extra || 'None'}, Over: ${item.payload.over}`
                      : JSON.stringify(item.payload).slice(0, 45)}
                  </td>
                  <td className="py-2.5 px-3 text-slate-400">
                    {new Date(item.timestamp).toLocaleTimeString()}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                        item.status === 'SYNCED'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : item.status === 'PENDING'
                          ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                          : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
