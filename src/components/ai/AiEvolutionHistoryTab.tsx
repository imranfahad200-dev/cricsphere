import React, { useState } from 'react';
import { LearningCycleRecord } from '../../types/aiAgentTypes';
import { aiCommandCenterService } from '../../services/aiCommandCenterService';
import {
  History,
  GitBranch,
  Search,
  CheckCircle2,
  Cpu,
  Layers,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Calendar,
  UserCheck
} from 'lucide-react';

export const AiEvolutionHistoryTab: React.FC = () => {
  const [history, setHistory] = useState<LearningCycleRecord[]>(() =>
    aiCommandCenterService.getEvolutionHistory()
  );
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = history.filter((h) => {
    return (
      h.learningCycleId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      h.whatWasLearned.toLowerCase().includes(searchQuery.toLowerCase()) ||
      h.whatChanged.toLowerCase().includes(searchQuery.toLowerCase()) ||
      h.newKnowledgeVersion.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                AI Evolution History &amp; Knowledge Lineage
                <span className="text-[10px] font-mono font-bold text-cyan-400 px-2 py-0.5 rounded bg-cyan-950 border border-cyan-800">
                  {history.length} CYCLES COMPLETED
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Transparent, immutable audit trail of how the AI has grown, learned, and refined its cricket intelligence.
              </p>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="relative text-xs">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search evolution timeline by cycle ID, knowledge version, or learned concept..."
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 shadow-inner"
          />
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
        </div>
      </div>

      {/* Timeline List */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center text-slate-400 text-xs space-y-2">
            <History className="w-8 h-8 mx-auto text-slate-600" />
            <p>No evolution records matching your search query.</p>
          </div>
        ) : (
          filtered.map((cycle, idx) => (
            <div
              key={cycle.learningCycleId}
              className="bg-slate-900/90 rounded-3xl border border-slate-800 p-5 shadow-xl space-y-3.5 transition hover:border-slate-700"
            >
              {/* Header info */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-mono font-bold text-cyan-400 px-2 py-0.5 rounded bg-cyan-950 border border-cyan-800">
                      {cycle.learningCycleId}
                    </span>
                    <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5 font-mono">
                      <span>{cycle.previousKnowledgeVersion}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-cyan-400" />
                      <span className="text-amber-400">{cycle.newKnowledgeVersion}</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> {new Date(cycle.timestamp).toLocaleString()}
                    </span>
                    <span className="flex items-center gap-1">
                      <UserCheck className="w-3 h-3 text-emerald-400" /> Authorized By: {cycle.adminAuthorization.authorizedBy}
                    </span>
                  </div>
                </div>

                <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-300">
                  <span className="text-slate-400 block text-[10px]">Research Absorbed:</span>
                  <strong>{cycle.researchUsed.length} Records</strong>
                </div>
              </div>

              {/* What was learned */}
              <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1 text-xs">
                <span className="text-[10px] uppercase font-bold text-cyan-400 block">
                  What Was Learned:
                </span>
                <p className="text-slate-200 leading-relaxed">{cycle.whatWasLearned}</p>
              </div>

              {/* What changed & why */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-emerald-400 block">
                    What Changed in Knowledge Base:
                  </span>
                  <p className="text-slate-300">{cycle.whatChanged}</p>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-purple-400 block">
                    Why It Changed:
                  </span>
                  <p className="text-slate-300">{cycle.whyItChanged}</p>
                </div>
              </div>

              {/* Architecture & Design Impact */}
              {(cycle.architecturePatternsAffected.length > 0 || cycle.designPrinciplesAffected.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
                  {cycle.architecturePatternsAffected.length > 0 && (
                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                      <span className="text-[10px] font-bold text-cyan-400 uppercase block mb-1">
                        Architecture Patterns Affected:
                      </span>
                      <ul className="list-disc pl-4 space-y-0.5 text-slate-300 text-[11px]">
                        {cycle.architecturePatternsAffected.slice(0, 3).map((ap, i) => (
                          <li key={i}>{ap}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {cycle.designPrinciplesAffected.length > 0 && (
                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                      <span className="text-[10px] font-bold text-purple-400 uppercase block mb-1">
                        Design Principles Affected:
                      </span>
                      <ul className="list-disc pl-4 space-y-0.5 text-slate-300 text-[11px]">
                        {cycle.designPrinciplesAffected.slice(0, 3).map((dp, i) => (
                          <li key={i}>{dp}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
