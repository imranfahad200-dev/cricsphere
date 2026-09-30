import React, { useState, useEffect } from 'react';
import {
  ResearchCategory,
  ResearchRecord,
  AdminDecision,
} from '../../types/aiAgentTypes';
import { aiCommandCenterService } from '../../services/aiCommandCenterService';
import {
  BookOpen,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  GitCompare,
  FileText,
  ChevronDown,
  ChevronUp,
  Tag,
  ShieldCheck,
  Zap,
  ExternalLink,
  Cpu,
  Layers,
  Sparkles
} from 'lucide-react';

interface ResearchLibraryTabProps {
  adminName?: string;
  onRunLearningCycle?: (researchIds: string[]) => void;
  onDiscoverFeatures?: (researchId: string) => void;
}

export const ResearchLibraryTab: React.FC<ResearchLibraryTabProps> = ({
  adminName = 'Super Admin',
  onRunLearningCycle,
  onDiscoverFeatures,
}) => {
  const [library, setLibrary] = useState<ResearchRecord[]>(() =>
    aiCommandCenterService.getResearchLibrary()
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [decisionFilter, setDecisionFilter] = useState<string>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Comparison State
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);

  const refreshLibrary = () => {
    setLibrary(aiCommandCenterService.getResearchLibrary());
  };

  const handleDecision = (id: string, decision: AdminDecision) => {
    try {
      aiCommandCenterService.decideResearch(
        id,
        decision,
        `Decided ${decision} in Research Library view.`,
        adminName
      );
      refreshLibrary();
    } catch (e) {
      console.error('Failed to set decision', e);
    }
  };

  const toggleSelectForCompare = (id: string) => {
    if (selectedForCompare.includes(id)) {
      setSelectedForCompare(selectedForCompare.filter((item) => item !== id));
    } else {
      if (selectedForCompare.length >= 2) {
        setSelectedForCompare([selectedForCompare[1], id]);
      } else {
        setSelectedForCompare([...selectedForCompare, id]);
      }
    }
  };

  const filtered = library.filter((r) => {
    const matchesSearch =
      r.topic.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.researchId.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = categoryFilter === 'ALL' || r.category === categoryFilter;
    const matchesDecision = decisionFilter === 'ALL' || r.adminDecision === decisionFilter;

    return matchesSearch && matchesCategory && matchesDecision;
  });

  const recordA = library.find((r) => r.researchId === selectedForCompare[0]);
  const recordB = library.find((r) => r.researchId === selectedForCompare[1]);

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                Permanent Research Library
                <span className="text-[10px] font-mono font-bold text-purple-400 px-2 py-0.5 rounded bg-purple-950 border border-purple-800">
                  {library.length} RECORDS STORED
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Immutable, versioned repository of all approved cricket sports tech, UX benchmarks, and scoring standards.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {selectedForCompare.length === 2 && (
              <button
                onClick={() => setIsCompareModalOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-1.5 shadow transition animate-pulse"
              >
                <GitCompare className="w-3.5 h-3.5" />
                <span>Compare Selected (2)</span>
              </button>
            )}
          </div>
        </div>

        {/* Filters and Search Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by topic, keyword, or research ID..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-purple-500 shadow-inner"
            />
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
          </div>

          <div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:border-purple-500"
            >
              <option value="ALL">All Categories</option>
              <option value="SCORING_SYSTEMS">Scoring Systems &amp; Extras</option>
              <option value="BROADCAST_SYSTEMS">Broadcast Systems &amp; Overlays</option>
              <option value="TOURNAMENT_PLATFORMS">Tournament &amp; Walkover Rules</option>
              <option value="LEAGUE_SYSTEMS">League Systems &amp; Role Access</option>
              <option value="SPONSORSHIP_SYSTEMS">Sponsorship Systems</option>
              <option value="MOBILE_UX">Mobile UX &amp; Voice</option>
            </select>
          </div>

          <div>
            <select
              value={decisionFilter}
              onChange={(e) => setDecisionFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:border-purple-500"
            >
              <option value="ALL">All Admin Decisions</option>
              <option value="APPROVED">Approved Only</option>
              <option value="PENDING">Pending Review</option>
              <option value="REJECTED">Rejected / Archived</option>
            </select>
          </div>
        </div>
      </div>

      {/* Research Records List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center text-slate-400 space-y-2">
            <BookOpen className="w-8 h-8 mx-auto text-slate-600" />
            <p className="text-xs">No research records found matching the current filters.</p>
          </div>
        ) : (
          filtered.map((item) => {
            const isExpanded = expandedId === item.researchId;
            const isSelected = selectedForCompare.includes(item.researchId);

            return (
              <div
                key={item.researchId}
                className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4 shadow-md transition hover:border-slate-700 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-mono font-bold uppercase text-purple-400 px-2 py-0.5 rounded bg-purple-950 border border-purple-800">
                        {item.category}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400 font-mono">
                        {item.researchId} • v{item.version}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1 ${
                          item.adminDecision === 'APPROVED'
                            ? 'bg-emerald-950 border border-emerald-800 text-emerald-400'
                            : item.adminDecision === 'REJECTED'
                            ? 'bg-red-950 border border-red-800 text-red-400'
                            : 'bg-amber-950 border border-amber-800 text-amber-400'
                        }`}
                      >
                        {item.adminDecision === 'APPROVED' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : item.adminDecision === 'REJECTED' ? (
                          <XCircle className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        {item.adminDecision}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400 px-2 py-0.5 rounded bg-slate-950 border border-slate-800">
                        Complexity: {item.complexity}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-100">{item.topic}</h3>
                    <p className="text-xs text-slate-400">
                      Source: {item.sourceName} • Discovered: {new Date(item.dateDiscovered).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-start">
                    <button
                      onClick={() => toggleSelectForCompare(item.researchId)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition flex items-center gap-1 ${
                        isSelected
                          ? 'bg-purple-950 border-purple-600 text-purple-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <GitCompare className="w-3 h-3" />
                      <span>{isSelected ? 'Selected' : 'Select'}</span>
                    </button>

                    <button
                      onClick={() => setExpandedId(isExpanded ? null : item.researchId)}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200 text-xs font-semibold flex items-center gap-1 transition"
                    >
                      <span>{isExpanded ? 'Hide' : 'Details'}</span>
                      {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                  {item.summary}
                </p>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="space-y-3 pt-2 border-t border-slate-800/80 text-xs">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                        <span className="text-[10px] font-bold text-emerald-400 uppercase block mb-1.5">
                          Important Features:
                        </span>
                        <ul className="list-disc pl-4 space-y-1 text-slate-300">
                          {item.importantFeatures.map((f, idx) => (
                            <li key={idx}>{f}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                        <span className="text-[10px] font-bold text-cyan-400 uppercase block mb-1.5">
                          Technical Architecture:
                        </span>
                        <ul className="list-disc pl-4 space-y-1 text-slate-300">
                          {item.technicalFindings.map((tf, idx) => (
                            <li key={idx}>{tf}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                        <span className="text-[10px] font-bold text-purple-400 uppercase block mb-1.5">
                          UX &amp; Mobile Standards:
                        </span>
                        <ul className="list-disc pl-4 space-y-1 text-slate-300">
                          {item.UXFindings.map((ux, idx) => (
                            <li key={idx}>{ux}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                        <span className="text-[10px] font-bold text-amber-400 uppercase block mb-1.5">
                          Cricket Rules &amp; MCC Compliance:
                        </span>
                        <ul className="list-disc pl-4 space-y-1 text-slate-300">
                          {item.cricketFindings.map((cf, idx) => (
                            <li key={idx}>{cf}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Admin Action Gates */}
                    <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">
                          App Admin Authority Gate:
                        </span>
                        <span className="text-xs text-slate-300">
                          Status: {item.adminDecision} {item.adminNotes ? `• ${item.adminNotes}` : ''}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {item.adminDecision !== 'APPROVED' && (
                          <button
                            onClick={() => handleDecision(item.researchId, 'APPROVED')}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1 shadow transition"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approve Research</span>
                          </button>
                        )}

                        {item.adminDecision !== 'REJECTED' && (
                          <button
                            onClick={() => handleDecision(item.researchId, 'REJECTED')}
                            className="px-3 py-1.5 rounded-xl bg-red-950 hover:bg-red-900 border border-red-800 text-red-300 font-bold text-xs flex items-center gap-1 transition"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject / Archive</span>
                          </button>
                        )}

                        {onDiscoverFeatures && item.adminDecision === 'APPROVED' && (
                          <button
                            onClick={() => onDiscoverFeatures(item.researchId)}
                            className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1 shadow transition"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Extract Features</span>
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

      {/* Side-by-side Compare Modal */}
      {isCompareModalOpen && recordA && recordB && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <GitCompare className="w-5 h-5 text-purple-400" />
                <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider">
                  Side-by-Side Research Comparison
                </h3>
              </div>
              <button
                onClick={() => setIsCompareModalOpen(false)}
                className="p-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {/* Record A */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
                <span className="text-[10px] font-mono font-bold text-purple-400 px-2 py-0.5 rounded bg-purple-950 border border-purple-800">
                  {recordA.category} • v{recordA.version}
                </span>
                <h4 className="font-bold text-slate-100 text-sm">{recordA.topic}</h4>
                <p className="text-slate-400">{recordA.summary}</p>

                <div className="pt-2 border-t border-slate-800/80">
                  <strong className="text-slate-300 block mb-1">Key Features:</strong>
                  <ul className="list-disc pl-4 space-y-1 text-slate-300">
                    {recordA.importantFeatures.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Record B */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
                <span className="text-[10px] font-mono font-bold text-cyan-400 px-2 py-0.5 rounded bg-cyan-950 border border-cyan-800">
                  {recordB.category} • v{recordB.version}
                </span>
                <h4 className="font-bold text-slate-100 text-sm">{recordB.topic}</h4>
                <p className="text-slate-400">{recordB.summary}</p>

                <div className="pt-2 border-t border-slate-800/80">
                  <strong className="text-slate-300 block mb-1">Key Features:</strong>
                  <ul className="list-disc pl-4 space-y-1 text-slate-300">
                    {recordB.importantFeatures.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                onClick={() => setIsCompareModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition"
              >
                Close Comparison
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
