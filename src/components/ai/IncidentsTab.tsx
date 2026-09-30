import React, { useState } from 'react';
import { Incident, IncidentSeverity } from '../../types/aiAgentTypes';
import {
  AlertOctagon,
  CheckCircle2,
  FileCode,
  RotateCcw,
  ShieldCheck,
  Zap,
  Filter,
} from 'lucide-react';

interface IncidentsTabProps {
  incidents: Incident[];
  onResolveIncident: (id: string, notes?: string) => void;
}

export const IncidentsTab: React.FC<IncidentsTabProps> = ({ incidents, onResolveIncident }) => {
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');

  const getSeverityBadge = (sev: IncidentSeverity) => {
    switch (sev) {
      case 'CRITICAL':
        return 'bg-red-950 text-red-400 border-red-800';
      case 'HIGH':
        return 'bg-amber-950 text-amber-400 border-amber-800';
      case 'MEDIUM':
        return 'bg-yellow-950 text-yellow-300 border-yellow-800';
      case 'LOW':
        return 'bg-blue-950 text-blue-300 border-blue-800';
      case 'INFO':
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  const filteredIncidents = incidents.filter((inc) => {
    if (severityFilter === 'ALL') return true;
    return inc.severity === severityFilter;
  });

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <AlertOctagon className="w-5 h-5 text-red-400" />
            <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">
              Bug Detection & Repair Agent (Incident Registry)
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Automated detection of runtime exceptions, scoring anomalies, and UI defects with root-cause fixes.
          </p>
        </div>

        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800 text-xs">
          <Filter className="w-3.5 h-3.5 text-slate-400 ml-1.5" />
          {(['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'INFO'] as const).map((sev) => (
            <button
              key={sev}
              onClick={() => setSeverityFilter(sev)}
              className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                severityFilter === sev
                  ? 'bg-red-500 text-white font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {sev}
            </button>
          ))}
        </div>
      </div>

      {/* Incidents List */}
      <div className="space-y-3">
        {filteredIncidents.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center text-slate-400">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2 opacity-60" />
            <p className="text-sm font-semibold text-slate-200">No active incidents in this category</p>
            <p className="text-xs text-slate-400 mt-1">All monitoring streams are clear.</p>
          </div>
        ) : (
          filteredIncidents.map((inc) => (
            <div
              key={inc.id}
              className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4.5 hover:border-slate-700 transition space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-red-400 border border-slate-700">
                    {inc.id}
                  </span>
                  <h4 className="text-sm font-bold text-slate-100">{inc.title}</h4>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                    Feature: {inc.feature}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${getSeverityBadge(inc.severity)}`}>
                    {inc.severity}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                      inc.status === 'RESOLVED'
                        ? 'bg-emerald-950/80 text-emerald-400 border-emerald-800/60'
                        : 'bg-amber-950/80 text-amber-400 border-amber-800/60'
                    }`}
                  >
                    {inc.status}
                  </span>
                </div>
              </div>

              {/* Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/60">
                  <span className="text-[10px] font-bold text-red-400 uppercase tracking-wider block mb-1">
                    Error & Root Cause:
                  </span>
                  <p className="text-slate-300 mb-1.5"><strong className="text-slate-200">Error:</strong> {inc.error}</p>
                  <p className="text-slate-400"><strong className="text-slate-300">Root Cause:</strong> {inc.rootCause}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/60">
                  <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block mb-1">
                    Proposed Fix & Test Plan:
                  </span>
                  <p className="text-slate-300 mb-1.5"><strong className="text-slate-200">Fix:</strong> {inc.proposedFix}</p>
                  <p className="text-slate-400"><strong className="text-slate-300">Test:</strong> {inc.testPlan}</p>
                </div>
              </div>

              {/* Technical impact metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                <div className="p-2 rounded-lg bg-slate-950 border border-slate-800/80">
                  <span className="text-[10px] text-slate-400 flex items-center gap-1 mb-0.5">
                    <FileCode className="w-3 h-3 text-blue-400" />
                    Files Affected:
                  </span>
                  <span className="font-mono text-slate-300 truncate block">
                    {inc.filesAffected.join(', ') || 'None'}
                  </span>
                </div>
                <div className="p-2 rounded-lg bg-slate-950 border border-slate-800/80">
                  <span className="text-[10px] text-slate-400 block mb-0.5">Data Impact:</span>
                  <span className="text-slate-300 truncate block">{inc.dataImpact}</span>
                </div>
                <div className="p-2 rounded-lg bg-slate-950 border border-slate-800/80">
                  <span className="text-[10px] text-slate-400 flex items-center gap-1 mb-0.5">
                    <ShieldCheck className="w-3 h-3 text-emerald-400" />
                    Security Impact:
                  </span>
                  <span className="text-slate-300 truncate block">{inc.securityImpact}</span>
                </div>
                <div className="p-2 rounded-lg bg-slate-950 border border-slate-800/80">
                  <span className="text-[10px] text-slate-400 flex items-center gap-1 mb-0.5">
                    <RotateCcw className="w-3 h-3 text-amber-400" />
                    Rollback Plan:
                  </span>
                  <span className="text-slate-300 truncate block">{inc.rollbackPlan}</span>
                </div>
              </div>

              {inc.status !== 'RESOLVED' && (
                <div className="pt-2 border-t border-slate-800 flex justify-end">
                  <button
                    onClick={() => onResolveIncident(inc.id, 'Verified resolved by Admin')}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Mark Incident Resolved</span>
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
