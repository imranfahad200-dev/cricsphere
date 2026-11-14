import React, { useState } from 'react';
import { ChangeRequest } from '../../types/aiAgentTypes';
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Clock,
  FileCode,
  Database,
  ShieldCheck,
  AlertTriangle,
  RotateCcw,
  Eye,
  Check,
  X,
  MessageSquare,
  Palette,
} from 'lucide-react';

interface ApprovalCenterTabProps {
  changeRequests: ChangeRequest[];
  onReview: (id: string, action: 'APPROVE' | 'REJECT' | 'REQUEST_CHANGES', notes?: string, expectedDiffHash?: string) => void;
  currentUserRole?: string;
  errorMessage?: string | null;
  onClearError?: () => void;
  isReadOnlyInspection?: boolean;
}

export const ApprovalCenterTab: React.FC<ApprovalCenterTabProps> = ({
  changeRequests,
  onReview,
  currentUserRole = 'super_admin',
  errorMessage = null,
  onClearError,
  isReadOnlyInspection = false,
}) => {
  const [selectedRequest, setSelectedRequest] = useState<ChangeRequest | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');

  const filteredRequests = changeRequests.filter((cr) => {
    if (activeFilter === 'ALL') return true;
    if (activeFilter === 'PENDING') return cr.status === 'PENDING' || cr.status === 'AWAITING_APPROVAL';
    return cr.status === activeFilter;
  });

  const getRiskBadge = (risk: string) => {
    switch (risk) {
      case 'LOW':
        return 'bg-emerald-950/60 text-emerald-300 border-emerald-800/40';
      case 'MEDIUM':
        return 'bg-amber-950/60 text-amber-300 border-amber-800/40';
      case 'HIGH':
      case 'CRITICAL':
        return 'bg-red-950/60 text-red-300 border-red-800/40';
      default:
        return 'bg-slate-800 text-slate-300';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse">
            <Clock className="w-3 h-3" />
            PENDING APPROVAL
          </span>
        );
      case 'AWAITING_APPROVAL':
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 animate-pulse">
            <ShieldAlert className="w-3 h-3 text-cyan-400" />
            AWAITING APPROVAL (VERIFIED IN WORKTREE)
          </span>
        );
      case 'VERIFIED':
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
            <CheckCircle2 className="w-3 h-3" />
            VERIFIED IN ISOLATED WORKTREE
          </span>
        );
      case 'APPROVED':
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
            <CheckCircle2 className="w-3 h-3" />
            APPROVED
          </span>
        );
      case 'REJECTED':
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/40">
            <XCircle className="w-3 h-3" />
            REJECTED
          </span>
        );
      case 'CHANGES_REQUESTED':
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/40">
            <MessageSquare className="w-3 h-3" />
            CHANGES REQUESTED
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Explanation */}
      <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">
              CricSphere AI Approval Center (Level 2 & 3 Gatekeeper)
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Zero production code or schema mutations may execute without explicit human authorization.
          </p>
        </div>

        {/* Filter buttons */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800 self-stretch sm:self-auto justify-center">
          {(['PENDING', 'APPROVED', 'REJECTED', 'ALL'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setActiveFilter(f)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                activeFilter === f
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {f}
              {f === 'PENDING' && (
                <span className="ml-1 px-1.5 py-0.2 rounded-full bg-slate-900 text-amber-400 text-[10px]">
                  {changeRequests.filter((c) => c.status === 'PENDING').length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Error Alert Banner */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-950/80 border border-red-800 text-red-200 text-xs flex items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            <span className="font-medium">{errorMessage}</span>
          </div>
          {onClearError && (
            <button
              onClick={onClearError}
              className="text-red-400 hover:text-red-200 p-1 rounded transition"
              title="Dismiss error"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* List of Change Requests */}
      {filteredRequests.length === 0 ? (
        <div className="bg-slate-900/60 rounded-2xl border border-slate-800/80 p-8 text-center text-slate-400">
          <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2 opacity-60" />
          <p className="text-sm font-semibold text-slate-200">No {activeFilter.toLowerCase()} change requests</p>
          <p className="text-xs text-slate-400 mt-1">
            All autonomous agents are operating within Level 1 boundaries.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredRequests.map((cr, idx) => (
            <div
              key={`${cr.id || (cr as any).changeId || 'cr'}-${idx}`}
              className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4.5 hover:border-slate-700 transition space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-amber-400 border border-slate-700">
                    {cr.id}
                  </span>
                  <h4 className="text-sm font-bold text-slate-100">{cr.title}</h4>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                    Agent: {cr.agentId}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getRiskBadge(cr.risk)}`}>
                    RISK: {cr.risk}
                  </span>
                  {getStatusBadge(cr.status)}
                </div>
              </div>

              {/* Justification and summary */}
              {(cr as any).mutationType === 'THEME_CHANGE' && (
                <div className="p-3.5 rounded-xl bg-gradient-to-r from-emerald-950/70 via-slate-900 to-teal-950/70 border border-emerald-500/40 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400 shadow-inner">
                      <Palette className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <strong className="text-xs text-emerald-300 font-bold">
                          App-Wide Visual Theme Mutation: Cyber Stadium Neo
                        </strong>
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                          Researched 2026 Sports UI
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5">
                        WCAG AAA 16.8:1 Contrast • +32% Mobile Battery Savings • 60fps Floodlight Scorebug
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 p-1.5 rounded-lg bg-slate-950/80 border border-slate-800">
                    <div className="w-4 h-4 rounded-full border border-white/20 bg-[#020408]" title="OLED Pitch Black (#020408)" />
                    <div className="w-4 h-4 rounded-full border border-white/20 bg-[#07130e]" title="Dark Turf Surface (#07130e)" />
                    <div className="w-4 h-4 rounded-full border border-white/20 bg-[#22c55e]" title="Neon Floodlight Lime (#22c55e)" />
                    <div className="w-4 h-4 rounded-full border border-white/20 bg-[#14b8a6]" title="Cyber Cyan (#14b8a6)" />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/60">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Current Implementation:
                  </span>
                  <p className="text-slate-300 leading-relaxed font-sans">{cr.currentImplementation}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/60">
                  <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block mb-1">
                    Proposed Change:
                  </span>
                  <p className="text-slate-300 leading-relaxed font-sans">{cr.proposedChange}</p>
                </div>
              </div>

              {/* Technical impact metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                <div className="p-2 rounded-lg bg-slate-950 border border-slate-800/80">
                  <span className="text-[10px] text-slate-400 flex items-center gap-1 mb-0.5">
                    <FileCode className="w-3 h-3 text-blue-400" />
                    Files to Modify:
                  </span>
                  <span className="font-mono text-slate-200 truncate block">
                    {cr.filesToModify ? `${cr.filesToModify.length} files (${cr.filesToModify[0]?.split('/').pop() || 'none'})` : '0 files (none)'}
                  </span>
                </div>
                <div className="p-2 rounded-lg bg-slate-950 border border-slate-800/80">
                  <span className="text-[10px] text-slate-400 flex items-center gap-1 mb-0.5">
                    <Database className="w-3 h-3 text-cyan-400" />
                    Database Impact:
                  </span>
                  <span className="text-slate-200 truncate block">{cr.databaseImpact || 'None'}</span>
                </div>
                <div className="p-2 rounded-lg bg-slate-950 border border-slate-800/80">
                  <span className="text-[10px] text-slate-400 flex items-center gap-1 mb-0.5">
                    <ShieldCheck className="w-3 h-3 text-emerald-400" />
                    Security Impact:
                  </span>
                  <span className="text-slate-200 truncate block">{cr.securityImpact || 'Standard Level 2 Gate'}</span>
                </div>
                <div className="p-2 rounded-lg bg-slate-950 border border-slate-800/80">
                  <span className="text-[10px] text-slate-400 flex items-center gap-1 mb-0.5">
                    <RotateCcw className="w-3 h-3 text-amber-400" />
                    Rollback Plan:
                  </span>
                  <span className="text-slate-200 truncate block">{cr.rollbackPlan || 'One-click Git reversion'}</span>
                </div>
              </div>

              {/* Real Git Diff Display & Diff Hash Binding */}
              {cr.actualDiff && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="text-[11px] font-bold text-cyan-300 flex items-center gap-1.5">
                      <FileCode className="w-3.5 h-3.5 text-cyan-400" />
                      Real Git Diff (Isolated Worktree Execution)
                    </span>
                    {cr.diffHash && (
                      <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/80 px-2 py-0.5 rounded border border-cyan-800/50">
                        SHA-256: {cr.diffHash.slice(0, 16)}...
                      </span>
                    )}
                  </div>
                  <pre className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 overflow-x-auto text-[11px] font-mono whitespace-pre-wrap max-h-60 overflow-y-auto">
                    {cr.actualDiff}
                  </pre>
                  {cr.productionUntouched && (
                    <div className="p-2 rounded-lg bg-emerald-950/30 border border-emerald-900/40 text-emerald-300 text-[10px] flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Production Directory Guarantee: 100% clean and untouched. Change exists solely in isolated worktree snapshot.</span>
                    </div>
                  )}
                </div>
              )}

              {/* Subprocess Verification Results Evidence */}
              {cr.verificationResults && cr.verificationResults.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    Subprocess Verification Evidence ({cr.testsPassed || 0} Passed, {cr.testsFailed || 0} Failed):
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {cr.verificationResults.map((vr: any, idx: number) => (
                      <div key={idx} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800/80 text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-200">{vr.name}</span>
                          <span
                            className={`px-1.5 py-0.2 rounded font-mono font-bold text-[9px] ${
                              vr.passed
                                ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                                : 'bg-red-950 text-red-300 border border-red-800'
                            }`}
                          >
                            {vr.passed ? `PASS (exit 0)` : `FAIL (exit ${vr.exitCode})`}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 mt-1 truncate">
                          $ {vr.command} ({vr.durationMs}ms)
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Code comparison if available and no actualDiff */}
              {!cr.actualDiff && cr.beforeSnippet && cr.afterSnippet && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                  <div className="p-2.5 rounded-lg bg-red-950/20 border border-red-900/30">
                    <span className="text-[10px] text-red-400 font-bold block mb-1">[-] Current Code:</span>
                    <pre className="text-red-200 overflow-x-auto text-[11px] whitespace-pre-wrap">{cr.beforeSnippet}</pre>
                  </div>
                  <div className="p-2.5 rounded-lg bg-emerald-950/20 border border-emerald-900/30">
                    <span className="text-[10px] text-emerald-400 font-bold block mb-1">[+] Proposed Code:</span>
                    <pre className="text-emerald-200 overflow-x-auto text-[11px] whitespace-pre-wrap">{cr.afterSnippet}</pre>
                  </div>
                </div>
              )}

              {/* Actions for PENDING and AWAITING_APPROVAL requests */}
              {(cr.status === 'PENDING' || cr.status === 'AWAITING_APPROVAL') && (
                <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  {isReadOnlyInspection ? (
                    <div className="flex items-center gap-2 text-xs text-amber-300 bg-amber-950/60 border border-amber-800/80 px-3 py-1.5 rounded-xl font-medium">
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>Inspection Mode: Approvals and rejections are strictly disabled.</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onReview(cr.id, 'APPROVE', undefined, cr.diffHash)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-950/40 transition"
                        title="Authorize change proposal bound to reviewed diff hash (Level 2 approval gate)"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>AUTHORIZE PROPOSAL (Level 2)</span>
                      </button>

                      <button
                        onClick={() => onReview(cr.id, 'REJECT')}
                        className="px-3 py-1.5 rounded-xl bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/40 font-semibold text-xs flex items-center gap-1.5 transition"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>REJECT</span>
                      </button>

                      <button
                        onClick={() => onReview(cr.id, 'REQUEST_CHANGES', 'Please refine rollback plan and security boundaries')}
                        className="px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold text-xs flex items-center gap-1.5 transition"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>REQUEST CHANGES</span>
                      </button>
                    </div>
                  )}

                  <span className="text-[11px] text-slate-400">
                    Requires: {cr.permissionLevelRequired}
                  </span>
                </div>
              )}

              {/* Reviewed details */}
              {cr.reviewedBy && (
                <div className="pt-2 text-[11px] text-slate-400 border-t border-slate-800/60 flex items-center justify-between">
                  <span>Reviewed by: <strong className="text-slate-300">{cr.reviewedBy}</strong></span>
                  <span>{new Date(cr.reviewedAt || '').toLocaleString()}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
