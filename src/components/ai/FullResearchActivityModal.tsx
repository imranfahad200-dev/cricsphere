import React, { useState } from 'react';
import {
  Globe,
  Radio,
  Search,
  ExternalLink,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  X,
  FileText,
  ShieldCheck,
  Ban,
  Layers,
  Sparkles,
  BookOpen,
  ArrowRight,
  TrendingUp,
  Cpu,
  Bookmark,
  Share2,
  Check,
  Copy
} from 'lucide-react';
import {
  ResearchSession,
  SourceActivity,
  CricSphereComparisonFeature,
  CricSphereFeatureStatus,
} from '../../types/aiAgentTypes';

interface FullResearchActivityModalProps {
  session: ResearchSession;
  onClose: () => void;
  onSaveToLibrary?: () => void;
  onTriggerLearning?: () => void;
}

export const FullResearchActivityModal: React.FC<FullResearchActivityModalProps> = ({
  session,
  onClose,
  onSaveToLibrary,
  onTriggerLearning,
}) => {
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'SOURCES' | 'FINDINGS' | 'COMPARISON' | 'REPORT'>('OVERVIEW');
  const [comparisonFilter, setComparisonFilter] = useState<string>('ALL');
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  const isRunning =
    session.status === 'STARTING' ||
    session.status === 'SEARCHING' ||
    session.status === 'OPENING_SOURCE' ||
    session.status === 'READING' ||
    session.status === 'ANALYZING' ||
    session.status === 'COMPARING' ||
    session.status === 'SAVING';

  const handleCopyReport = () => {
    const text = session.summaryReport || `Research session ${session.researchSessionId} on "${session.command}". Found ${session.findings.length} findings across ${session.sources.length} sources.`;
    navigator.clipboard.writeText(text);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const getStatusBadge = (status: CricSphereFeatureStatus) => {
    switch (status) {
      case 'AVAILABLE_IN_CRICSPHERE':
        return <span className="px-2 py-0.5 text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full">AVAILABLE IN CRICSPHERE</span>;
      case 'MISSING_FROM_CRICSPHERE':
        return <span className="px-2 py-0.5 text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 rounded-full">MISSING FROM CRICSPHERE</span>;
      case 'PARTIALLY_IMPLEMENTED':
        return <span className="px-2 py-0.5 text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 rounded-full">PARTIALLY IMPLEMENTED</span>;
      case 'CAN_BE_IMPROVED':
        return <span className="px-2 py-0.5 text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-full">CAN BE IMPROVED</span>;
      case 'DUPLICATE':
        return <span className="px-2 py-0.5 text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 rounded-full">DUPLICATE</span>;
      case 'NOT_RELEVANT':
        return <span className="px-2 py-0.5 text-xs font-semibold bg-slate-100 text-slate-500 border border-slate-200 rounded-full">NOT RELEVANT</span>;
      default:
        return null;
    }
  };

  const filteredComparisons = session.comparisons.filter((c) => {
    if (comparisonFilter === 'ALL') return true;
    return c.statusInCricSphere === comparisonFilter;
  });

  return (
    <div
      id="full-research-activity-modal-backdrop"
      className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in"
    >
      <div
        id="full-research-activity-modal"
        className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full h-[90vh] flex flex-col overflow-hidden border border-slate-200"
      >
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/20 text-emerald-400 rounded-xl">
              <Globe className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white">Full Research Activity & Diagnostic Matrix</h2>
                <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-slate-800 text-slate-300 border border-slate-700">
                  {session.researchMode}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono">
                Session ID: {session.researchSessionId} · Started: {new Date(session.startedAt).toLocaleTimeString()}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyReport}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5 transition-colors"
            >
              {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{isCopied ? 'Copied' : 'Copy Report'}</span>
            </button>
            <button
              id="btn-close-full-research"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Top Summary Bar */}
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-3 shrink-0 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="text-xs font-semibold text-slate-500">Query Target:</div>
            <div className="text-xs font-bold text-slate-900 bg-white px-3 py-1 rounded-lg border border-slate-200 truncate max-w-md">
              "{session.command}"
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono">
            <span className="text-slate-600">
              <strong className="text-slate-900">{session.sources.length}</strong> Sources
            </span>
            <span className="text-slate-600">
              <strong className="text-slate-900">{session.findings.length}</strong> Findings
            </span>
            <span className="text-slate-600">
              <strong className="text-slate-900">{session.comparisons.length}</strong> Benchmarks
            </span>
            <span className="text-slate-600">
              <strong className="text-slate-900">{session.elapsedMs ? `${Math.round(session.elapsedMs / 1000)}s` : 'active'}</strong> Duration
            </span>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white border-b border-slate-200 px-6 flex items-center gap-1 shrink-0 overflow-x-auto">
          {[
            { id: 'OVERVIEW', label: 'Overview & Diagnostics' },
            { id: 'SOURCES', label: `Sources (${session.sources.length})` },
            { id: 'FINDINGS', label: `Extracted Findings (${session.findings.length})` },
            { id: 'COMPARISON', label: `CricSphere Comparison (${session.comparisons.length})` },
            { id: 'REPORT', label: 'Synthesized Synthesis & Citations' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content Body */}
        <div className="p-6 flex-1 overflow-y-auto bg-slate-50/50">
          {/* OVERVIEW TAB */}
          {activeTab === 'OVERVIEW' && (
            <div className="space-y-6">
              {/* Progress Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                  <div className="text-[11px] font-bold uppercase text-slate-400 mb-1">Research Status</div>
                  <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    {isRunning ? (
                      <span className="flex items-center gap-1.5 text-emerald-600">
                        <Loader2 className="w-4 h-4 animate-spin" /> In Progress
                      </span>
                    ) : session.status === 'COMPLETED' ? (
                      <span className="flex items-center gap-1.5 text-emerald-600">
                        <CheckCircle2 className="w-4 h-4" /> Completed
                      </span>
                    ) : (
                      <span className="text-slate-700">{session.status}</span>
                    )}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                  <div className="text-[11px] font-bold uppercase text-slate-400 mb-1">Target Queries</div>
                  <div className="text-sm font-bold text-slate-900">
                    {session.searchQueries?.length || 1} Queries Run
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                  <div className="text-[11px] font-bold uppercase text-slate-400 mb-1">Feature Opportunities</div>
                  <div className="text-sm font-bold text-emerald-600">
                    +{session.featureSuggestions} CricSphere Upgrades
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                  <div className="text-[11px] font-bold uppercase text-slate-400 mb-1">Admin Authorization</div>
                  <div className="text-sm font-bold text-slate-900">
                    {session.adminUserId}
                  </div>
                </div>
              </div>

              {/* Google Search Grounding Queries */}
              {session.searchQueries && session.searchQueries.length > 0 && (
                <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3 flex items-center gap-2">
                    <Search className="w-4 h-4 text-emerald-600" />
                    Google Search Grounding Queries
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {session.searchQueries.map((q, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1.5 rounded-xl text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1.5"
                      >
                        <Globe className="w-3.5 h-3.5 text-emerald-600" />
                        "{q}"
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Knowledge Base Integration Notes */}
              {session.knowledgeNotes && session.knowledgeNotes.length > 0 && (
                <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-indigo-600" />
                    Knowledge Base Updates
                  </h3>
                  <ul className="space-y-2">
                    {session.knowledgeNotes.map((note, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{note}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* SOURCES TAB */}
          {activeTab === 'SOURCES' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                <span>Verified Public Sources Visited by AI Research Service</span>
                <span>{session.sources.length} Total Targets</span>
              </div>
              {session.sources.map((src) => (
                <div
                  key={src.sourceActivityId}
                  className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1 max-w-2xl">
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-emerald-600" />
                      <h4 className="text-sm font-bold text-slate-900">{src.title}</h4>
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                        {src.reliabilityClass}
                      </span>
                    </div>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-emerald-600 hover:underline font-mono flex items-center gap-1"
                    >
                      {src.url}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    {src.objective && (
                      <p className="text-xs text-slate-600 mt-1">{src.objective}</p>
                    )}
                    {src.error && (
                      <p className="text-xs text-amber-700 bg-amber-50 p-2 rounded-lg mt-1 border border-amber-200">
                        {src.error}
                      </p>
                    )}
                  </div>

                  <div className="flex md:flex-col items-center md:items-end gap-2 shrink-0">
                    <span className="text-xs font-mono text-slate-500">
                      {src.duration ? `${src.duration}ms` : 'active'}
                    </span>
                    <span className="px-2.5 py-1 text-xs font-semibold bg-emerald-100 text-emerald-800 rounded-lg">
                      {src.findingsCount} findings discovered
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* FINDINGS TAB */}
          {activeTab === 'FINDINGS' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                <span>Direct Technical & Cricket Governance Findings Discovered</span>
                <span>{session.findings.length} Items</span>
              </div>
              {session.findings.map((fnd) => (
                <div
                  key={fnd.findingId}
                  className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-600" />
                      <span className="text-xs font-bold text-slate-900">{fnd.topic}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {fnd.confidence}% confidence
                    </span>
                  </div>
                  <p className="text-xs text-slate-800 leading-relaxed font-medium">
                    {fnd.finding}
                  </p>
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-slate-500">Related Subsystems:</span>
                      {fnd.relatedModules.map((m, i) => (
                        <span key={i} className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px]">
                          {m}
                        </span>
                      ))}
                    </div>
                    <span className="font-mono text-[10px]">{fnd.sourceURL}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* COMPARISON TAB */}
          {activeTab === 'COMPARISON' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-slate-500">
                  Real-time Comparison Matrix: Researched Features vs CricSphere Core Platform
                </div>
                {/* Filter Pills */}
                <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 text-xs">
                  {['ALL', 'AVAILABLE_IN_CRICSPHERE', 'MISSING_FROM_CRICSPHERE', 'CAN_BE_IMPROVED', 'PARTIALLY_IMPLEMENTED'].map((f) => (
                    <button
                      key={f}
                      onClick={() => setComparisonFilter(f)}
                      className={`px-2.5 py-1 rounded-lg font-medium transition-colors text-[11px] ${
                        comparisonFilter === f
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {f.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {filteredComparisons.map((comp) => (
                  <div
                    key={comp.comparisonId}
                    className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">{comp.featureName}</h4>
                        <p className="text-xs text-slate-500 font-mono">
                          Category: {comp.category} · Researched Benchmark: {comp.researchedSystem}
                        </p>
                      </div>
                      <div>{getStatusBadge(comp.statusInCricSphere)}</div>
                    </div>

                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs text-slate-700 leading-relaxed">
                      <span className="font-bold text-slate-900 block mb-1">Current CricSphere Analysis:</span>
                      {comp.comparisonDetails}
                    </div>

                    <div className="bg-emerald-50/70 p-3 rounded-xl border border-emerald-100 text-xs text-emerald-950 leading-relaxed">
                      <span className="font-bold text-emerald-900 block mb-1 flex items-center gap-1.5">
                        <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                        AI Recommendation for CricSphere:
                      </span>
                      {comp.recommendation}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* REPORT TAB */}
          {activeTab === 'REPORT' && (
            <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-600" />
                  Synthesized Research Dossier & Official Citations
                </h3>
                <span className="text-xs text-slate-400 font-mono">
                  Grounded by Google Search & Gemini Flash
                </span>
              </div>
              <div className="prose prose-slate max-w-none text-xs leading-relaxed whitespace-pre-line text-slate-800">
                {session.summaryReport || 'No synthesized report text available.'}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-white border-t border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>All research verified server-side with zero client secret leakage.</span>
          </div>
          <div className="flex items-center gap-2">
            {onTriggerLearning && (
              <button
                onClick={onTriggerLearning}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-colors flex items-center gap-1.5"
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>Run Self-Learning Cycle</span>
              </button>
            )}

            {onSaveToLibrary && (
              <button
                onClick={() => {
                  onSaveToLibrary();
                  setSavedSuccess(true);
                  setTimeout(() => setSavedSuccess(false), 3000);
                }}
                disabled={savedSuccess}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors flex items-center gap-1.5 shadow-xs disabled:opacity-50"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>{savedSuccess ? 'Saved in Research Library' : 'Save in Research Library'}</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white transition-colors"
            >
              Close Activity View
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
