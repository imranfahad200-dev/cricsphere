import React from 'react';
import { AgentTask, TaskQueueStatus } from '../../types/aiAgentTypes';
import {
  ListTodo,
  CheckCircle2,
  Clock,
  XCircle,
  RotateCcw,
  Zap,
  Terminal,
} from 'lucide-react';

interface TaskQueueTabProps {
  tasks: AgentTask[];
}

export const TaskQueueTab: React.FC<TaskQueueTabProps> = ({ tasks }) => {
  const getStatusBadge = (status: TaskQueueStatus) => {
    switch (status) {
      case 'COMPLETED':
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-800/60">
            <CheckCircle2 className="w-3 h-3" /> COMPLETED
          </span>
        );
      case 'RUNNING':
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-950/80 text-blue-400 border border-blue-800/60 animate-pulse">
            <Zap className="w-3 h-3" /> RUNNING
          </span>
        );
      case 'WAITING_APPROVAL':
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-950/80 text-amber-400 border border-amber-800/60">
            <Clock className="w-3 h-3" /> WAITING APPROVAL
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
              AI Task Queue (Real-Time Workload Orchestration)
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Monitoring active workflows, agent execution duration, and background task progress.
          </p>
        </div>
        <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-slate-950 text-emerald-400 border border-slate-800">
          {tasks.length} Total Tasks
        </span>
      </div>

      {/* Task Cards */}
      <div className="space-y-3">
        {tasks.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center text-slate-400">
            <p className="text-xs">Task queue is currently empty.</p>
          </div>
        ) : (
          tasks.map((task) => (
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
                </div>
                <div className="flex items-center gap-2">
                  {task.durationMs && (
                    <span className="text-[10px] font-mono text-slate-400">
                      {task.durationMs}ms
                    </span>
                  )}
                  {getStatusBadge(task.status)}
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
          ))
        )}
      </div>
    </div>
  );
};
