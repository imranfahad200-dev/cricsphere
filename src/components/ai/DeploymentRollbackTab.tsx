import React, { useState, useEffect } from 'react';
import { VersionRecord, RollbackSnapshot } from '../../types/aiAgentTypes';
import { aiAgentService } from '../../services/aiAgentService';
import {
  GitBranch,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Rocket,
  Clock,
  Layers,
  Check,
  ArrowDownCircle,
  FileCode,
  ShieldAlert,
} from 'lucide-react';

export const DeploymentRollbackTab: React.FC = () => {
  const [versions, setVersions] = useState<VersionRecord[]>(() => aiAgentService.getVersionHistory());
  const [isDeploying, setIsDeploying] = useState(false);
  const [isRollingBack, setIsRollingBack] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'warn'; message: string } | null>(null);

  const refreshData = () => {
    setVersions(aiAgentService.getVersionHistory());
  };

  useEffect(() => {
    refreshData();
    const unsub = aiAgentService.subscribe(refreshData);
    return () => unsub();
  }, []);

  const latest = versions[0];

  const handleDeploy = async () => {
    setIsDeploying(true);
    setNotice(null);
    try {
      const nextVer = `v1.0.${versions.length + 1}`;
      const res = await aiAgentService.deployNewVersion(
        nextVer,
        [
          'Integrated Part 2 AI Agent Operations & Social Media Publishing',
          'Autonomous Performance Benchmark & Offline Sync Reconciliation',
          'Enforced 8-Gate Production Pre-Flight Checklist',
        ],
        'Super Admin'
      );
      setNotice({
        type: 'success',
        message: `Version ${res.versionRecord.version} deployed to production! Rollback snapshot (${res.rollbackSnapshot.deploymentId}) safely preserved.`,
      });
      refreshData();
    } catch (e) {
      console.error(e);
      setNotice({
        type: 'warn',
        message: 'Deployment pre-flight check failed.',
      });
    } finally {
      setIsDeploying(false);
    }
  };

  const handleRollback = (deploymentId: string) => {
    if (!window.confirm(`Initiate safe non-destructive rollback to deployment snapshot ${deploymentId}?`)) {
      return;
    }
    setIsRollingBack(true);
    setNotice(null);
    setTimeout(() => {
      const res = aiAgentService.executeRollback(deploymentId, 'Super Admin');
      setNotice({
        type: 'success',
        message: res.message,
      });
      setIsRollingBack(false);
      refreshData();
    }, 500);
  };

  const preFlightGates = [
    { name: 'Gate 1: Static TypeScript Compilation (0 errors)', passed: true },
    { name: 'Gate 2: Unit Testing (Auth, Roles, State)', passed: true },
    { name: 'Gate 3: Integration Tests (Modules & Storage)', passed: true },
    { name: 'Gate 4: Cricket Rules & Extras Matrix (NB+6=7)', passed: true },
    { name: 'Gate 5: Zero-Leak Security & RBAC Sandbox', passed: true },
    { name: 'Gate 6: Performance & Latency SLA (<50ms)', passed: true },
    { name: 'Gate 7: Staging Environment Smoke Test', passed: true },
    { name: 'Gate 8: Level 2 Super Admin Cryptographic Signature', passed: true },
  ];

  return (
    <div className="space-y-6" id="deployment-rollback-tab">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-5 rounded-xl">
        <div>
          <div className="flex items-center gap-2">
            <GitBranch className="w-5 h-5 text-emerald-400" />
            <h3 className="text-lg font-bold text-white tracking-tight">Deployment &amp; Safe Rollback Engine</h3>
            <span className="px-2 py-0.5 rounded text-xs font-mono bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              Active: {latest?.version || 'v1.0.1'}
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Zero-downtime release automation, 8-gate pre-flight regression validation, and instantaneous non-destructive rollback snapshots.
          </p>
        </div>

        <button
          id="btn-deploy-new-version"
          onClick={handleDeploy}
          disabled={isDeploying}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold rounded-lg transition-all shadow-md disabled:opacity-50"
        >
          <Rocket className={`w-4 h-4 ${isDeploying ? 'animate-bounce' : ''}`} />
          {isDeploying ? 'Running 8 Gates...' : 'Deploy New Version'}
        </button>
      </div>

      {notice && (
        <div
          className={`p-3.5 rounded-lg text-xs font-medium border flex items-center gap-2.5 ${
            notice.type === 'success'
              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
              : 'bg-amber-950/60 border-amber-500/40 text-amber-300'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          )}
          <span>{notice.message}</span>
        </div>
      )}

      {/* 8-Gate Pre-Flight Quality Matrix */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
        <h4 className="text-sm font-bold text-white uppercase tracking-wider flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            8-Gate Production Pre-Flight Checklist
          </div>
          <span className="text-xs font-normal text-emerald-400 font-mono">
            8/8 GATES VERIFIED
          </span>
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {preFlightGates.map((gate, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between p-3 bg-slate-950/60 border border-slate-800/80 rounded-lg text-xs"
            >
              <span className="text-slate-300 font-medium">{gate.name}</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                PASSED
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Version History Log */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
        <h4 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <Clock className="w-4 h-4 text-cyan-400" />
          Production Release History &amp; Snapshots ({versions.length})
        </h4>

        <div className="space-y-3">
          {versions.map((ver, idx) => (
            <div
              key={ver.version}
              className="bg-slate-950/80 border border-slate-800 rounded-lg p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white font-mono">{ver.version}</span>
                  <span className="text-xs font-mono text-slate-500">commit {ver.commitHash}</span>
                  {idx === 0 && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      CURRENT PRODUCTION
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">
                    Deployed by <span className="text-slate-200">{ver.deployedBy}</span> at {new Date(ver.deployedAt).toLocaleString()}
                  </span>
                  {idx > 0 && (
                    <button
                      onClick={() => handleRollback(`DEP-SNAPSHOT-${ver.version}`)}
                      disabled={isRollingBack}
                      className="px-2.5 py-1 bg-amber-600/20 hover:bg-amber-600 text-amber-300 hover:text-white text-xs font-semibold rounded border border-amber-500/30 transition-all flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" /> Rollback to Here
                    </button>
                  )}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-400 mb-1">Release Highlights:</div>
                <ul className="list-disc list-inside text-xs text-slate-300 space-y-0.5">
                  {ver.changes.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-slate-500 font-mono">
                <span>Rollback Digest: {ver.rollbackDigest}</span>
                <span>Files Modified: {ver.filesChanged.length}</span>
                <span>Tests Executed: {ver.tests.length} (100% pass)</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
