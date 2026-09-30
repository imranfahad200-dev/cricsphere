import React from 'react';
import { SubsystemHealth } from '../../types/aiAgentTypes';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Activity,
  Server,
  Database,
  ShieldCheck,
  Radio,
  Wifi,
  Globe,
  HardDrive,
  Cpu,
  RefreshCw,
} from 'lucide-react';

interface SystemHealthGridProps {
  subsystems: SubsystemHealth[];
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export const SystemHealthGrid: React.FC<SystemHealthGridProps> = ({
  subsystems,
  onRefresh,
  isRefreshing = false,
}) => {
  const getSubsystemIcon = (key: string) => {
    switch (key) {
      case 'frontend':
        return <Cpu className="w-4 h-4 text-emerald-400" />;
      case 'backend':
        return <Server className="w-4 h-4 text-blue-400" />;
      case 'database':
        return <Database className="w-4 h-4 text-cyan-400" />;
      case 'authentication':
        return <ShieldCheck className="w-4 h-4 text-amber-400" />;
      case 'live_scoring':
        return <Radio className="w-4 h-4 text-red-400 animate-pulse" />;
      case 'offline_sync':
        return <Wifi className="w-4 h-4 text-emerald-300" />;
      case 'apis':
        return <Globe className="w-4 h-4 text-indigo-400" />;
      case 'storage':
        return <HardDrive className="w-4 h-4 text-purple-400" />;
      case 'security':
        return <ShieldCheck className="w-4 h-4 text-emerald-400" />;
      case 'build_status':
        return <Activity className="w-4 h-4 text-teal-400" />;
      default:
        return <Activity className="w-4 h-4 text-slate-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'HEALTHY':
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-800/60">
            <CheckCircle2 className="w-3 h-3" />
            OPERATIONAL
          </span>
        );
      case 'DEGRADED':
      case 'WARNING':
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-950/80 text-amber-400 border border-amber-800/60">
            <AlertTriangle className="w-3 h-3" />
            DEGRADED
          </span>
        );
      case 'ERROR':
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-950/80 text-red-400 border border-red-800/60">
            <XCircle className="w-3 h-3" />
            CRITICAL
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4.5 shadow-xl">
      <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-3.5">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-emerald-400" />
          <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider">
            Subsystem Health Matrix (10 Core Layers)
          </h3>
        </div>
        {onRefresh && (
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-medium text-slate-300 border border-slate-700 transition"
          >
            <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin text-emerald-400' : ''}`} />
            <span>{isRefreshing ? 'Checking...' : 'Run Diagnostics'}</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {subsystems.map((sub) => (
          <div
            key={sub.key}
            className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-slate-700 transition flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-1 mb-2">
                <div className="flex items-center gap-2">
                  <div className="p-1 rounded-md bg-slate-900 border border-slate-800">
                    {getSubsystemIcon(sub.key)}
                  </div>
                  <span className="text-xs font-semibold text-slate-200">{sub.name}</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed mb-2.5">
                {sub.message}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-900">
              {getStatusBadge(sub.status)}
              <span className="text-[10px] font-mono text-slate-400">
                {sub.latencyMs}ms
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
