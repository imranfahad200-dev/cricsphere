import React from 'react';
import { AgentStatus } from '../../types/aiAgentTypes';
import {
  Bot,
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldAlert,
  ShieldCheck,
  Lock,
  Play,
  Zap,
} from 'lucide-react';

interface AgentFleetGridProps {
  agents: AgentStatus[];
  onTriggerAgent?: (agentId: string) => void;
}

export const AgentFleetGrid: React.FC<AgentFleetGridProps> = ({ agents, onTriggerAgent }) => {
  const getPermissionBadge = (level: string) => {
    switch (level) {
      case 'LEVEL_1_AUTO':
        return {
          label: 'Level 1: Auto Exec',
          bg: 'bg-emerald-950/60 text-emerald-300 border-emerald-800/40',
          icon: <CheckCircle2 className="w-2.5 h-2.5" />
        };
      case 'LEVEL_2_ADMIN_APPROVAL':
        return {
          label: 'Level 2: Admin Approval',
          bg: 'bg-amber-950/60 text-amber-300 border-amber-800/40',
          icon: <ShieldAlert className="w-2.5 h-2.5" />
        };
      case 'LEVEL_3_SUPER_ADMIN_ONLY':
        return {
          label: 'Level 3: Super Admin Only',
          bg: 'bg-red-950/60 text-red-300 border-red-800/40',
          icon: <Lock className="w-2.5 h-2.5" />
        };
      default:
        return {
          label: 'Protected',
          bg: 'bg-slate-800 text-slate-300 border-slate-700',
          icon: <ShieldCheck className="w-2.5 h-2.5" />
        };
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <Bot className="w-4 h-4 text-emerald-400" />
            Engineering Agent Fleet (8 Autonomous Specialists)
          </h3>
          <p className="text-xs text-slate-400">
            Least-privilege permission matrix enforced. Agents cannot modify their own permissions.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {agents.map((agent) => {
          const perm = getPermissionBadge(agent.permissionLevel);
          const isWorking = agent.state === 'WORKING';
          const isError = agent.state === 'ERROR';

          return (
            <div
              key={agent.id}
              className={`rounded-xl border p-4 bg-slate-900/90 transition flex flex-col justify-between ${
                isWorking
                  ? 'border-emerald-500/60 shadow-lg shadow-emerald-950/40 ring-1 ring-emerald-500/30'
                  : isError
                  ? 'border-red-500/60'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <div className="relative p-2 rounded-xl bg-slate-800 border border-slate-700 text-emerald-400">
                      <Bot className="w-4 h-4" />
                      <span
                        className={`absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full ${
                          agent.online ? 'bg-emerald-400 animate-ping' : 'bg-slate-500'
                        }`}
                      />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-100 leading-tight">
                        {agent.name}
                      </h4>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span
                          className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase ${
                            isWorking
                              ? 'bg-emerald-500 text-slate-950 animate-pulse'
                              : isError
                              ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {agent.state}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {agent.tasksCompleted} tasks
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Role Description */}
                <p className="text-[11px] text-slate-400 leading-relaxed mb-3">
                  {agent.roleDescription}
                </p>

                {/* Current Task if any */}
                {agent.currentTask && (
                  <div className="p-2 rounded-lg bg-slate-950 border border-emerald-900/40 text-[11px] text-emerald-300 font-mono mb-3 flex items-start gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5 animate-bounce" />
                    <span className="truncate">{agent.currentTask}</span>
                  </div>
                )}

                {/* Capabilities pills */}
                <div className="space-y-1 mb-3">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Core Capabilities:
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {agent.capabilities.slice(0, 3).map((cap, i) => (
                      <span
                        key={i}
                        className="text-[9px] px-1.5 py-0.5 rounded bg-slate-950 text-slate-300 border border-slate-800"
                      >
                        {cap}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="pt-2.5 border-t border-slate-800/80 flex items-center justify-between gap-1.5">
                <span
                  className={`text-[9px] px-2 py-0.5 rounded-full border font-semibold flex items-center gap-1 ${perm.bg}`}
                >
                  {perm.icon}
                  {perm.label}
                </span>

                {onTriggerAgent && (
                  <button
                    onClick={() => onTriggerAgent(agent.id)}
                    className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
                    title={`Run verification on ${agent.name}`}
                  >
                    <Play className="w-3 h-3 text-emerald-400" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
