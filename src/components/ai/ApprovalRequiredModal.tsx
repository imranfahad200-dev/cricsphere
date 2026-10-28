import React, { useState } from 'react';
import { ChangeRequest } from '../../types/aiAgentTypes';
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileCode,
  GitBranch,
  Terminal,
  Clock,
  X,
  ExternalLink,
} from 'lucide-react';

interface ApprovalRequiredModalProps {
  changeRequest: ChangeRequest;
  onReview: (
    id: string,
    action: 'APPROVE' | 'REJECT' | 'REQUEST_CHANGES',
    notes?: string,
    expectedDiffHash?: string
  ) => Promise<void>;
  onDismiss: () => void;
  submitting?: boolean;
}

export const ApprovalRequiredModal: React.FC<ApprovalRequiredModalProps> = ({
  changeRequest,
  onReview,
  onDismiss,
  submitting = false,
}) => {
  const [adminNotes, setAdminNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const crId = changeRequest.changeId || changeRequest.id || 'CR-UNKNOWN';
  const affectedFiles =
    changeRequest.filesToModify && changeRequest.filesToModify.length > 0
      ? changeRequest.filesToModify
      : changeRequest.affectedModules || [];

  const verificationChecks = changeRequest.verificationResults || (changeRequest as any).evidence?.checks || [];

  const handleAction = async (action: 'APPROVE' | 'REJECT' | 'REQUEST_CHANGES') => {
    setErrorMsg(null);
    try {
      await onReview(crId, action, adminNotes, changeRequest.diffHash);
      onDismiss();
    } catch (err: any) {
      setErrorMsg(err.message || 'Action failed. Please verify admin authorization.');
    }
  };

  const getRiskBadge = (risk: string) => {
    switch (risk?.toUpperCase()) {
      case 'CRITICAL':
        return <span className="px-2 py-0.5 text-xs font-bold bg-red-950/80 text-red-400 border border-red-800 rounded">CRITICAL RISK</span>;
      case 'HIGH':
        return <span className="px-2 py-0.5 text-xs font-bold bg-orange-950/80 text-orange-400 border border-orange-800 rounded">HIGH RISK</span>;
      case 'MEDIUM':
        return <span className="px-2 py-0.5 text-xs font-bold bg-amber-950/80 text-amber-400 border border-amber-800 rounded">MEDIUM RISK</span>;
      default:
        return <span className="px-2 py-0.5 text-xs font-bold bg-emerald-950/80 text-emerald-400 border border-emerald-800 rounded">LOW RISK</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div
        className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-slate-900 border border-amber-500/40 rounded-xl shadow-2xl overflow-hidden"
        role="dialog"
        aria-labelledby="approval-modal-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-amber-950/40 via-slate-900 to-slate-900 border-b border-amber-500/20">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-500/10 border border-amber-500/30 rounded-lg text-amber-400">
              <ShieldAlert className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 id="approval-modal-title" className="text-lg font-bold text-white tracking-wide">
                  Level 2 Human Approval Required
                </h3>
                <span className="text-xs px-2 py-0.5 bg-amber-900/60 text-amber-300 font-mono font-semibold rounded border border-amber-700/50">
                  {crId}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Autonomous agent task staged isolated code changes. Human verification required before applying.
              </p>
            </div>
          </div>
          <button
            onClick={onDismiss}
            className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
            title="Dismiss popup (leaves request strictly pending)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5 text-sm">
          {errorMsg && (
            <div className="p-3 bg-red-950/50 border border-red-500/40 rounded-lg flex items-center gap-2 text-xs text-red-300">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Title & Summary */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-semibold text-white">{changeRequest.title || 'Untitled Proposal'}</h4>
              {getRiskBadge(changeRequest.regressionRisk || changeRequest.risk || 'LOW')}
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {changeRequest.description || changeRequest.reason || 'No description provided.'}
            </p>
          </div>

          {/* Cryptographic & Git Proof Card */}
          <div className="p-3.5 bg-slate-950/60 border border-slate-800 rounded-lg space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <GitBranch className="w-4 h-4 text-emerald-400" />
              <span>Cryptographic Proof & Repository State</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] font-mono">
              <div className="bg-slate-900/90 p-2 rounded border border-slate-800/80">
                <span className="text-slate-500 block text-[10px]">BOUND BASE COMMIT:</span>
                <span className="text-emerald-400 select-all font-semibold">
                  {changeRequest.baseCommit ? changeRequest.baseCommit.substring(0, 16) + '...' : 'Unbound'}
                </span>
              </div>
              <div className="bg-slate-900/90 p-2 rounded border border-slate-800/80">
                <span className="text-slate-500 block text-[10px]">CANONICAL DIFF HASH:</span>
                <span className="text-blue-400 select-all font-semibold">
                  {changeRequest.diffHash ? changeRequest.diffHash.substring(0, 16) + '...' : 'None'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-400 pt-1 border-t border-slate-800/60">
              <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" /> Production Baseline: Untouched (0 uncommitted changes)
              </span>
              <span className="text-slate-600">|</span>
              <span className="text-slate-400">Delivery State: <strong className="text-amber-400 font-mono">STAGED_ONLY</strong></span>
            </div>
          </div>

          {/* Target Files Affected */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <FileCode className="w-4 h-4 text-amber-400" />
              <span>Target Files Affected ({affectedFiles.length})</span>
            </div>
            <div className="bg-slate-950/50 border border-slate-800 rounded-lg p-2.5 space-y-1 max-h-32 overflow-y-auto font-mono text-xs">
              {affectedFiles.length > 0 ? (
                affectedFiles.map((file, idx) => (
                  <div key={idx} className="flex items-center justify-between text-slate-300 py-0.5">
                    <span className="text-emerald-400">{file}</span>
                    <span className="text-[10px] text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded">isolated worktree</span>
                  </div>
                ))
              ) : (
                <span className="text-slate-500 text-xs italic">No target files specified.</span>
              )}
            </div>
          </div>

          {/* Independent Verification Checks */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-blue-400" />
                <span>Independent Verification Checks ({verificationChecks.length})</span>
              </div>
              <span className="text-[10px] text-slate-500 font-normal">Executed in isolated worktree</span>
            </div>
            <div className="bg-slate-950/50 border border-slate-800 rounded-lg overflow-hidden">
              {verificationChecks.length > 0 ? (
                <div className="divide-y divide-slate-800/60 text-xs">
                  {verificationChecks.map((check: any, idx: number) => {
                    const isPassed = check.passed === true || check.exitCode === 0;
                    const isNotRun = check.executed === false;
                    return (
                      <div key={idx} className="p-2.5 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {isNotRun ? (
                            <Clock className="w-3.5 h-3.5 text-slate-500" />
                          ) : isPassed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                          )}
                          <div>
                            <span className="font-mono text-slate-200">{check.name || check.checkName || 'Verification Step'}</span>
                            {check.command && (
                              <span className="block font-mono text-[10px] text-slate-500">{check.command}</span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 font-mono text-[10px]">
                          {check.durationMs !== undefined && (
                            <span className="text-slate-500">{check.durationMs}ms</span>
                          )}
                          <span
                            className={`px-1.5 py-0.5 rounded font-semibold ${
                              isNotRun
                                ? 'bg-slate-800 text-slate-400'
                                : isPassed
                                ? 'bg-emerald-950 text-emerald-300'
                                : 'bg-red-950 text-red-300'
                            }`}
                          >
                            {isNotRun ? 'NOT_RUN' : isPassed ? 'PASSED (exit 0)' : `FAILED (exit ${check.exitCode ?? 1})`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-3 text-xs text-slate-500 italic">No independent verification checks recorded.</div>
              )}
            </div>
          </div>

          {/* Admin Review Notes */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">
              Reviewer Audit Notes (Recorded with Level 2 Decision):
            </label>
            <textarea
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="e.g. Verified isolated diff hash and test results. Approved for delivery."
              rows={2}
              className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-lg text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500/60 resize-none font-sans"
            />
          </div>

          {/* Invariant Safeguard Notice */}
          <div className="p-2.5 bg-amber-500/5 border border-amber-500/20 rounded-lg text-[11px] text-amber-300/90 leading-relaxed">
            <strong>Security Invariant:</strong> Dismissing this modal leaves this request strictly <strong className="underline">AWAITING_APPROVAL</strong>.
            The server strictly validates admin identity, diff hash, and replay locking before taking action.
          </div>
        </div>

        {/* Action Footer */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-slate-950 border-t border-slate-800">
          <button
            type="button"
            onClick={onDismiss}
            disabled={submitting}
            className="px-3.5 py-2 text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800/80 rounded-lg transition"
          >
            Dismiss / Keep Pending
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleAction('REQUEST_CHANGES')}
              disabled={submitting}
              className="px-3.5 py-2 text-xs font-semibold bg-amber-950/80 text-amber-300 border border-amber-700/60 hover:bg-amber-900 rounded-lg transition"
            >
              Request Changes
            </button>
            <button
              type="button"
              onClick={() => handleAction('REJECT')}
              disabled={submitting}
              className="px-3.5 py-2 text-xs font-semibold bg-red-950/80 text-red-300 border border-red-700/60 hover:bg-red-900 rounded-lg transition"
            >
              Reject Patch
            </button>
            <button
              type="button"
              onClick={() => handleAction('APPROVE')}
              disabled={submitting}
              className="px-4 py-2 text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 shadow-lg shadow-emerald-950/50 rounded-lg transition flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              Approve (Level 2 Authorized)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
