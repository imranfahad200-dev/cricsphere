import React, { useState } from 'react';
import { AgentTask, TaskQueueStatus } from '../../types/aiAgentTypes';
import {
  ListTodo,
  CheckCircle2,
  Clock,
  XCircle,
  RotateCcw,
  Zap,
  Terminal,
  ShieldCheck,
  AlertOctagon,
  AlertTriangle,
  GitBranch,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface TaskQueueTabProps {
  tasks: AgentTask[];
}

export const TaskQueueTab: React.FC<TaskQueueTabProps> = ({ tasks }) => {
  const [expandedTaskIds, setExpandedTaskIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedTaskIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const getStatusBadge = (status: TaskQueueStatus | string) => {
    switch (status) {
      case 'COMPLETED':
      case 'SUCCEEDED':
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-800/60">
            <CheckCircle2 className="w-3 h-3" /> SUCCEEDED
          </span>
        );
      case 'RUNNING':
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-950/80 text-blue-400 border border-blue-800/60 animate-pulse">
            <Zap className="w-3 h-3" /> RUNNING
          </span>
        );
      case 'VERIFYING':
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-cyan-950/80 text-cyan-300 border border-cyan-800/60 animate-pulse">
            <ShieldCheck className="w-3 h-3" /> VERIFYING
          </span>
        );
      case 'WAITING_APPROVAL':
      case 'STAGED_AWAITING_APPROVAL':
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-950/80 text-amber-400 border border-amber-800/60">
            <Clock className="w-3 h-3" /> AWAITING APPROVAL
          </span>
        );
      case 'BLOCKED':
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-rose-950/80 text-rose-400 border border-rose-800/60">
            <AlertOctagon className="w-3 h-3" /> BLOCKED
          </span>
        );
      case 'UNVERIFIED':
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-yellow-950/80 text-yellow-400 border border-yellow-800/60">
            <AlertTriangle className="w-3 h-3" /> UNVERIFIED
          </span>
        );
      case 'FAILED':
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-red-950/80 text-red-400 border border-red-800/60">
            <XCircle className="w-3 h-3" /> FAILED
          </span>
        );
      case 'ROLLED_BACK':
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-purple-950/80 text-purple-400 border border-purple-800/60">
            <RotateCcw className="w-3 h-3" /> ROLLED BACK
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-400">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4.5 flex items-center justify-between shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <ListTodo className="w-5 h-5 text-emerald-400" />
            <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">
              AI Task Queue (Truthful Execution Telemetry)
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Server-authoritative execution evidence with isolated worktree verification and zero self-reported claims.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
            Authoritative Server Sync
          </span>
          <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-slate-950 text-emerald-400 border border-slate-800">
            {tasks.length} Total Tasks
          </span>
        </div>
      </div>

      {/* Task Cards */}
      <div className="space-y-3">
        {tasks.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center text-slate-400">
            <p className="text-xs">Task queue is currently empty.</p>
          </div>
        ) : (
          tasks.map((task) => {
            const isExpanded = !!expandedTaskIds[task.id];
            const evidence = (task as any).evidence;
            const effectiveStatus = (task as any).executionStatus || task.status;

            return (
              <div
                key={task.id}
                className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4 hover:border-slate-700 transition space-y-2.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-700">
                      {task.id}
                    </span>
                    <h4 className="text-xs font-bold text-slate-100">{task.title}</h4>
                    <span className="text-[10px] font-mono text-emerald-400">
                      Agent: {task.agentId}
                    </span>
                    {(task as any).approvalStatus && (
                      <span className="text-[9px] font-mono font-semibold px-2 py-0.5 rounded bg-slate-950 text-amber-300 border border-slate-800">
                        Approval: {(task as any).approvalStatus}
                      </span>
                    )}
                    {(task as any).deliveryStatus && (
                      <span className="text-[9px] font-mono font-semibold px-2 py-0.5 rounded bg-slate-950 text-blue-300 border border-slate-800">
                        Delivery: {(task as any).deliveryStatus}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {task.durationMs && (
                      <span className="text-[10px] font-mono text-slate-400">
                        {task.durationMs}ms
                      </span>
                    )}
                    {getStatusBadge(effectiveStatus)}
                    {evidence && (
                      <button
                        onClick={() => toggleExpand(task.id)}
                        className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition text-[10px] flex items-center gap-0.5"
                        title="Toggle Execution Evidence"
                      >
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        Evidence
                      </button>
                    )}
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-300"
                    style={{ width: `${task.progress}%` }}
                  />
                </div>

                {/* Result summary */}
                {task.result && (
                  <p className="text-xs text-slate-300 font-sans leading-relaxed">
                    {task.result}
                  </p>
                )}

                {/* Structured Evidence Card */}
                {evidence && (
                  <div className="mt-2 p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 border-b border-slate-800/60 pb-1.5">
                      <div className="flex items-center gap-2">
                        <GitBranch className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Worktree Proof</span>
                        {evidence.baseCommit && (
                          <span className="text-slate-400">
                            Base: <strong className="text-emerald-400">{evidence.baseCommit.substring(0, 10)}...</strong>
                          </span>
                        )}
                        {evidence.diffHash && (
                          <span className="text-slate-400">
                            Diff: <strong className="text-blue-400">{evidence.diffHash.substring(0, 10)}...</strong>
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-emerald-400 font-bold">
                        {evidence.productionClean ? '✓ Production Clean' : 'Production Check Pending'}
                      </span>
                    </div>

                    {/* Checks detail (when expanded) */}
                    {isExpanded && evidence.checks && evidence.checks.length > 0 && (
                      <div className="space-y-1 pt-1">
                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                          <Terminal className="w-3 h-3 text-blue-400" />
                          Independent Subprocess Verification Checks:
                        </div>
                        <div className="divide-y divide-slate-800/50 bg-slate-900/60 rounded-lg overflow-hidden text-[10px] font-mono">
                          {evidence.checks.map((chk: any, idx: number) => (
                            <div key={idx} className="p-2 flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                {chk.executed === false ? (
                                  <Clock className="w-3 h-3 text-slate-500" />
                                ) : chk.passed ? (
                                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                ) : (
                                  <XCircle className="w-3 h-3 text-red-400" />
                                )}
                                <div>
                                  <span className="text-slate-200">{chk.name}</span>
                                  {chk.command && (
                                    <span className="block text-[9px] text-slate-500">{chk.command}</span>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-slate-400">{chk.durationMs}ms</span>
                                <span
                                  className={`px-1.5 py-0.5 rounded font-bold ${
                                    chk.executed === false
                                      ? 'bg-slate-800 text-slate-400'
                                      : chk.passed
                                      ? 'bg-emerald-950 text-emerald-300'
                                      : 'bg-red-950 text-red-300'
                                  }`}
                                >
                                  {chk.executed === false ? 'NOT_RUN' : chk.passed ? 'PASSED (0)' : `FAILED (${chk.exitCode})`}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Execution logs */}
                {task.logs && task.logs.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80 text-[11px] font-mono text-slate-400 space-y-1">
                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                      <Terminal className="w-3 h-3 text-emerald-400" />
                      Agent Trace Logs:
                    </div>
                    {task.logs.map((log, idx) => (
                      <div key={idx} className="flex items-start gap-1 text-slate-300">
                        <span className="text-emerald-500 select-none">&gt;</span>
                        <span>{log}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
