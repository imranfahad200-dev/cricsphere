import React, { useState } from 'react';
import {
  FeatureDiscoveryRecord,
  FeatureDiscoveryStatus,
} from '../../types/aiAgentTypes';
import { aiCommandCenterService } from '../../services/aiCommandCenterService';
import {
  Sparkles,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Layers,
  Cpu,
  Zap,
  ChevronDown,
  ChevronUp,
  Tag,
  GitBranch
} from 'lucide-react';

interface FeatureDiscoveryTabProps {
  adminName?: string;
}

export const FeatureDiscoveryTab: React.FC<FeatureDiscoveryTabProps> = ({
  adminName = 'Super Admin',
}) => {
  const [features, setFeatures] = useState<FeatureDiscoveryRecord[]>(() =>
    aiCommandCenterService.getFeatureDiscoveryPipeline()
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refreshList = () => {
    setFeatures(aiCommandCenterService.getFeatureDiscoveryPipeline());
  };

  const handleUpdateStatus = (id: string, newStatus: FeatureDiscoveryStatus) => {
    try {
      setError(null);
      aiCommandCenterService.updateFeatureStatus(
        id,
        newStatus,
        `Status updated to ${newStatus} by ${adminName}`,
        adminName
      );
      refreshList();
    } catch (e: any) {
      setError(e.message || 'Failed to update feature status');
    }
  };

  const filtered = features.filter((f) => {
    const matchesSearch =
      f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.source.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.userBenefit.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'ALL' || f.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                Feature Discovery &amp; Capability Pipeline
                <span className="text-[10px] font-mono font-bold text-emerald-400 px-2 py-0.5 rounded bg-emerald-950 border border-emerald-800">
                  {features.length} FEATURES TRACKED
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Continuous identification of innovative cricket software capabilities, verified against CricSphere architecture.
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-2xl bg-red-950/60 border border-red-800/80 text-red-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Search & Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="relative sm:col-span-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search discovered features by title, capability, or user benefit..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500 shadow-inner"
            />
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:border-emerald-500"
            >
              <option value="ALL">All Pipeline Stages</option>
              <option value="DISCOVERED">DISCOVERED</option>
              <option value="PROPOSED">PROPOSED</option>
              <option value="APPROVED">APPROVED</option>
              <option value="STAGING">STAGING</option>
              <option value="DEPLOYED">DEPLOYED</option>
            </select>
          </div>
        </div>
      </div>

      {/* Features List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center text-slate-400 text-xs space-y-2">
            <Sparkles className="w-8 h-8 mx-auto text-slate-600" />
            <p>No features found matching the current search criteria.</p>
          </div>
        ) : (
          filtered.map((item) => {
            const isExpanded = expandedId === item.featureId;

            return (
              <div
                key={item.featureId}
                className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4 shadow-md transition hover:border-slate-700 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-mono font-bold uppercase text-emerald-400 px-2 py-0.5 rounded bg-emerald-950 border border-emerald-800">
                        {item.source}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {item.featureId}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                          item.status === 'DEPLOYED'
                            ? 'bg-emerald-950 border border-emerald-800 text-emerald-400'
                            : item.status === 'STAGING'
                            ? 'bg-blue-950 border border-blue-800 text-blue-400'
                            : item.status === 'APPROVED'
                            ? 'bg-purple-950 border border-purple-800 text-purple-400'
                            : 'bg-amber-950 border border-amber-800 text-amber-400'
                        }`}
                      >
                        {item.status}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400 px-2 py-0.5 rounded bg-slate-950 border border-slate-800">
                        Stage: {item.recommendedStage}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-100">{item.name}</h3>
                    <p className="text-xs text-slate-400">
                      User Benefit: <span className="text-slate-300">{item.userBenefit}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-start">
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : item.featureId)}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200 text-xs font-semibold flex items-center gap-1 transition"
                    >
                      <span>{isExpanded ? 'Hide' : 'Specification'}</span>
                      {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs space-y-1">
                  <span className="text-[10px] font-bold uppercase text-amber-400 block">
                    Cricket Governance &amp; Scoring Impact:
                  </span>
                  <p className="text-slate-300">{item.cricketBenefit}</p>
                </div>

                {/* Expanded Technical Specification */}
                {isExpanded && (
                  <div className="space-y-3 pt-2 border-t border-slate-800/80 text-xs">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                        <span className="text-[10px] font-bold text-cyan-400 uppercase block mb-1">
                          Technical Requirements:
                        </span>
                        <ul className="list-disc pl-4 space-y-1 text-slate-300">
                          {item.technicalRequirements.map((tr, i) => (
                            <li key={i}>{tr}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                        <span className="text-[10px] font-bold text-purple-400 uppercase block mb-1">
                          System Dependencies:
                        </span>
                        <ul className="list-disc pl-4 space-y-1 text-slate-300">
                          {item.dependencies.map((dep, i) => (
                            <li key={i}>{dep}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                        <span className="text-[10px] font-bold text-red-400 uppercase block mb-1">
                          Security &amp; RBAC Boundaries:
                        </span>
                        <p className="text-slate-300">
                          {item.securityConsiderations}
                        </p>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                        <span className="text-[10px] font-bold text-emerald-400 uppercase block mb-1">
                          UI &amp; API Integration Points:
                        </span>
                        <p className="text-slate-300 mb-1">{item.UIRequirements}</p>
                        <p className="text-slate-400 font-mono text-[11px]">{item.APIRequirements}</p>
                      </div>
                    </div>

                    {/* Stage Advancement Action Bar */}
                    <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">
                          Current Pipeline Stage: <strong className="text-emerald-400">{item.status}</strong>
                        </span>
                        <span className="text-slate-400 text-[11px]">
                          Advance through verification gates before production deployment.
                        </span>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {item.status === 'DISCOVERED' && (
                          <button
                            onClick={() => handleUpdateStatus(item.featureId, 'PROPOSED')}
                            className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1 shadow transition"
                          >
                            <span>Propose Feature</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {item.status === 'PROPOSED' && (
                          <button
                            onClick={() => handleUpdateStatus(item.featureId, 'APPROVED')}
                            className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-1 shadow transition"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approve for Dev</span>
                          </button>
                        )}

                        {item.status === 'APPROVED' && (
                          <button
                            onClick={() => handleUpdateStatus(item.featureId, 'STAGING')}
                            className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-slate-950 font-black text-xs flex items-center gap-1 shadow transition"
                          >
                            <GitBranch className="w-3.5 h-3.5" />
                            <span>Deploy to Staging</span>
                          </button>
                        )}

                        {item.status === 'STAGING' && (
                          <button
                            onClick={() => handleUpdateStatus(item.featureId, 'DEPLOYED')}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1 shadow transition"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Deploy to Production (Admin Sign-off)</span>
                          </button>
                        )}
                      </div>
                    </div>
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
