import React, { useState, useEffect } from 'react';
import {
  ResearchCategory,
  ResearchRecord,
  ResearchComparisonResult,
  ResearchSession,
} from '../../types/aiAgentTypes';
import { aiCommandCenterService } from '../../services/aiCommandCenterService';
import { authService } from '../../services/authService';
import {
  Search,
  Sparkles,
  BookOpen,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Cpu,
  Layers,
  Zap,
  Globe,
  RefreshCw,
  ExternalLink,
  Flame,
  AlertCircle,
  FileCheck,
  Radio,
  Loader2,
  Maximize2
} from 'lucide-react';
import { FullResearchActivityModal } from './FullResearchActivityModal';

interface ResearchEngineTabProps {
  onResearchSaved?: () => void;
  adminName?: string;
}

export const ResearchEngineTab: React.FC<ResearchEngineTabProps> = ({
  onResearchSaved,
  adminName = 'Super Admin',
}) => {
  const [topic, setTopic] = useState('');
  const [category, setCategory] = useState<ResearchCategory>('SCORING_SYSTEMS');
  const [sourceURL, setSourceURL] = useState('');
  const [isResearching, setIsResearching] = useState(false);
  const [activeSession, setActiveSession] = useState<ResearchSession | null>(null);
  const [showFullModal, setShowFullModal] = useState(false);
  const [currentResult, setCurrentResult] = useState<{
    record: ResearchRecord;
    comparison: ResearchComparisonResult;
  } | null>(null);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<'FEATURES' | 'TECH' | 'UX' | 'CRICKET' | 'SECURITY' | 'COMPARISON'>('FEATURES');

  const popularTopics = [
    { title: 'Modern cricket scoring and broadcast platforms', cat: 'SCORING_SYSTEMS' as ResearchCategory },
    { title: 'Sub-50ms Offline Cricket Scoring Sync', cat: 'SCORING_SYSTEMS' as ResearchCategory },
    { title: 'Television Broadcast Lower-Thirds & OBS Integration', cat: 'BROADCAST_SYSTEMS' as ResearchCategory },
    { title: 'Tournament Pool Walkover & NRR Average Regulations', cat: 'TOURNAMENT_PLATFORMS' as ResearchCategory },
    { title: 'Grassroots Cricket League Role Access & Officials Authorization', cat: 'LEAGUE_SYSTEMS' as ResearchCategory },
    { title: 'Autonomous In-Match Sponsor Spotlight Graphics', cat: 'SPONSORSHIP_SYSTEMS' as ResearchCategory },
    { title: 'Bilingual Urdu & English Voice Scorer Commands', cat: 'MOBILE_UX' as ResearchCategory },
  ];

  // Poll active session if running
  useEffect(() => {
    let interval: any;
    if (activeSession && (activeSession.status === 'STARTING' || activeSession.status === 'SEARCHING' || activeSession.status === 'READING' || activeSession.status === 'ANALYZING')) {
      interval = setInterval(async () => {
        try {
          const token = authService.getToken();
          const authHeaders: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
          const res = await fetch(`/api/ai/research/session/${activeSession.researchSessionId}`, { headers: authHeaders });
          if (res.ok) {
            const data = await res.json();
            if (data.session) {
              setActiveSession(data.session);
              if (data.session.status === 'COMPLETED' || data.session.status === 'PARTIALLY_COMPLETED') {
                setIsResearching(false);
                // Also fetch library to find latest record
                const libRes = await fetch('/api/ai/research/library', { headers: authHeaders });
                if (libRes.ok) {
                  const libData = await libRes.json();
                  if (libData.research && libData.research.length > 0) {
                    const latest = libData.research[0];
                    const library = aiCommandCenterService.getResearchLibrary();
                    const comparison = aiCommandCenterService.compareNewResearchWithExisting(latest, library);
                    setCurrentResult({
                      record: latest,
                      comparison,
                    });
                  }
                }
              }
            }
          }
        } catch {
          // ignore
        }
      }, 2000);
    }
    return () => clearInterval(interval);
  }, [activeSession]);

  const handleRunResearch = async (overrideTopic?: string, overrideCat?: ResearchCategory) => {
    const targetTopic = overrideTopic || topic;
    const targetCat = overrideCat || category;

    if (!targetTopic.trim() && !sourceURL.trim()) {
      setError('Please specify a research topic or public URL.');
      return;
    }

    const token = authService.getToken();
    const postHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) postHeaders.Authorization = `Bearer ${token}`;

    // SSRF URL validation check
    if (sourceURL.trim()) {
      try {
        const valRes = await fetch('/api/ai/research/validate-url', {
          method: 'POST',
          headers: postHeaders,
          body: JSON.stringify({ url: sourceURL.trim() }),
        });
        const valData = await valRes.json();
        if (!valRes.ok) {
          setError(valData.error || `URL Validation rejected (HTTP ${valRes.status})`);
          return;
        }
        if (!valData.valid) {
          setError(`URL Security Check Failed: ${valData.reason}`);
          return;
        }
      } catch (e: any) {
        setError('Failed to validate URL safety.');
        return;
      }
    }

    setError(null);
    setSaveStatus(null);
    setIsResearching(true);

    try {
      const res = await fetch('/api/ai/research/start', {
        method: 'POST',
        headers: postHeaders,
        body: JSON.stringify({
          command: targetTopic,
          targetUrl: sourceURL.trim() || undefined,
          user: adminName,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to start research session');
      }

      const data = await res.json();
      if (data.session) {
        setActiveSession(data.session);
        if (overrideTopic) setTopic(overrideTopic);
        if (overrideCat) setCategory(overrideCat);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to execute real internet research.');
      setIsResearching(false);
    }
  };

  const handleApproveAndSave = () => {
    if (!currentResult) return;
    try {
      aiCommandCenterService.decideResearch(
        currentResult.record.researchId,
        'APPROVED',
        'Directly approved and stored from Research Engine console.',
        adminName
      );
      setSaveStatus('Research record permanently stored and approved in Research Library.');
      if (onResearchSaved) onResearchSaved();
    } catch (err: any) {
      setError(err.message || 'Failed to approve research.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Research Query Builder */}
      <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400">
              <Search className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                AI Research Engine
                <span className="text-[10px] font-mono font-bold text-blue-400 px-2 py-0.5 rounded bg-blue-950 border border-blue-800">
                  MODE B: ACTIVE
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Explore cutting-edge cricket technology, tournament rules, broadcast overlays, and UX patterns.
              </p>
            </div>
          </div>
        </div>

        {activeSession && (
          <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/70 to-slate-900 border border-emerald-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
                <Radio className="w-5 h-5 animate-pulse text-emerald-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white uppercase tracking-wider">
                    Live Internet Research: {activeSession.status}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-900/60 text-emerald-300 border border-emerald-700">
                    {activeSession.sources.length} sources · {activeSession.findings.length} findings
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5 truncate max-w-lg">
                  "{activeSession.command}"
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowFullModal(true)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md transition shrink-0"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Open Live Inspector & Matrix</span>
            </button>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-2xl bg-red-950/60 border border-red-800/80 text-red-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2 space-y-1">
            <label className="text-xs font-semibold text-slate-300">Research Topic or Search Query</label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Modern Cricket Scoring Platforms, Walkover Standings, Broadcast Overlays..."
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 shadow-inner"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Research Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ResearchCategory)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value="SCORING_SYSTEMS">Scoring Systems &amp; Extras</option>
              <option value="BROADCAST_SYSTEMS">Broadcast Systems &amp; Overlays</option>
              <option value="TOURNAMENT_PLATFORMS">Tournament &amp; Pool Management</option>
              <option value="LEAGUE_SYSTEMS">League Systems &amp; Role Access</option>
              <option value="SPONSORSHIP_SYSTEMS">Sponsorship Automation</option>
              <option value="LIVE_SCORING">Live Scoring &amp; Undo Stack</option>
              <option value="CRICKET_ANALYTICS">Cricket Analytics &amp; NRR</option>
              <option value="MOBILE_UX">Mobile UX &amp; Voice Commands</option>
              <option value="SECURITY">Security &amp; RBAC Boundaries</option>
              <option value="PERFORMANCE">Performance &amp; Offline Sync</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
          <div className="relative flex-1 w-full">
            <input
              type="url"
              value={sourceURL}
              onChange={(e) => setSourceURL(e.target.value)}
              placeholder="Optional: Enter a specific public URL or documentation link to analyze..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
            <Globe className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
          </div>

          <button
            onClick={() => handleRunResearch()}
            disabled={isResearching || !topic.trim()}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-950/40 transition shrink-0"
          >
            {isResearching ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Analyzing Platform Standards...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Execute Deep Research</span>
              </>
            )}
          </button>
        </div>

        {/* Quick Topics */}
        <div className="pt-2 border-t border-slate-800/80">
          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-2">
            Trending Cricket Technology Topics:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {popularTopics.map((pt, i) => (
              <button
                key={i}
                onClick={() => handleRunResearch(pt.title, pt.cat)}
                className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 text-[11px] text-slate-300 border border-slate-800 transition flex items-center gap-1.5"
              >
                <Flame className="w-3 h-3 text-amber-400" />
                <span>{pt.title}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Research Output Display */}
      {currentResult && (
        <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-5 shadow-2xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold uppercase text-blue-400 px-2 py-0.5 rounded bg-blue-950 border border-blue-800">
                  {currentResult.record.category}
                </span>
                <span className="text-[10px] font-bold text-slate-400">
                  ID: {currentResult.record.researchId}
                </span>
                <span className="text-[10px] font-bold text-amber-400 px-2 py-0.5 rounded bg-amber-950/60 border border-amber-800/60">
                  Complexity: {currentResult.record.complexity}
                </span>
              </div>
              <h3 className="text-base font-black text-slate-100 mt-1">
                {currentResult.record.topic}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Source: {currentResult.record.sourceName} • Discovered: {new Date(currentResult.record.dateDiscovered).toLocaleString()}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleApproveAndSave}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-950/40 transition"
              >
                <FileCheck className="w-4 h-4" />
                <span>Approve &amp; Save to Library</span>
              </button>
            </div>
          </div>

          {saveStatus && (
            <div className="p-3 rounded-2xl bg-emerald-950/80 border border-emerald-800 text-emerald-200 text-xs flex items-center gap-2 shadow">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{saveStatus}</span>
            </div>
          )}

          {/* Research Summary Card */}
          <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-slate-800/80">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Executive Research Summary
            </span>
            <p className="text-xs text-slate-200 leading-relaxed">
              {currentResult.record.summary}
            </p>
          </div>

          {/* Findings Subtabs */}
          <div className="flex items-center gap-1 border-b border-slate-800 pb-1 overflow-x-auto text-xs">
            {[
              { id: 'FEATURES', label: 'Important Features', count: currentResult.record.importantFeatures.length },
              { id: 'TECH', label: 'Technical Architecture', count: currentResult.record.technicalFindings.length },
              { id: 'UX', label: 'UX & Mobile', count: currentResult.record.UXFindings.length },
              { id: 'CRICKET', label: 'Cricket Rules', count: currentResult.record.cricketFindings.length },
              { id: 'SECURITY', label: 'Security & Perf', count: currentResult.record.securityFindings.length },
              { id: 'COMPARISON', label: 'Cumulative Comparison', count: currentResult.comparison.newFeatures.length },
            ].map((st) => (
              <button
                key={st.id}
                onClick={() => setActiveSubTab(st.id as any)}
                className={`px-3 py-1.5 rounded-xl font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
                  activeSubTab === st.id
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                <span>{st.label}</span>
                <span className="px-1.5 py-0.2 rounded-full bg-slate-950 text-[10px] font-mono">
                  {st.count}
                </span>
              </button>
            ))}
          </div>

          {/* Subtab Content */}
          <div className="space-y-2 pt-1 text-xs">
            {activeSubTab === 'FEATURES' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {currentResult.record.importantFeatures.map((f, i) => (
                  <div key={i} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-slate-200">{f}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeSubTab === 'TECH' && (
              <div className="space-y-2">
                {currentResult.record.technicalFindings.map((tf, i) => (
                  <div key={i} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-start gap-2.5">
                    <Cpu className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <span className="text-slate-300">{tf}</span>
                  </div>
                ))}
              </div>
            )}

            {activeSubTab === 'UX' && (
              <div className="space-y-2">
                {currentResult.record.UXFindings.map((ux, i) => (
                  <div key={i} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-start gap-2.5">
                    <Layers className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                    <span className="text-slate-300">{ux}</span>
                  </div>
                ))}
              </div>
            )}

            {activeSubTab === 'CRICKET' && (
              <div className="space-y-2">
                {currentResult.record.cricketFindings.map((cf, i) => (
                  <div key={i} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-start gap-2.5">
                    <Zap className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span className="text-slate-300">{cf}</span>
                  </div>
                ))}
              </div>
            )}

            {activeSubTab === 'SECURITY' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
                  <span className="text-[10px] font-bold text-red-400 uppercase flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> Security Impact
                  </span>
                  <p className="text-slate-300">{currentResult.record.securityImpact}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
                  <span className="text-[10px] font-bold text-emerald-400 uppercase flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5" /> Performance Impact
                  </span>
                  <p className="text-slate-300">{currentResult.record.performanceFindings.join('; ')}</p>
                </div>
              </div>
            )}

            {activeSubTab === 'COMPARISON' && (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-blue-950/40 border border-blue-800/60 text-slate-300">
                  <p className="font-semibold text-blue-300">{currentResult.comparison.summary}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-900/60">
                    <span className="text-[10px] font-bold uppercase text-emerald-400 block mb-1">
                      New Features Detected ({currentResult.comparison.newFeatures.length}):
                    </span>
                    <ul className="list-disc pl-4 space-y-1 text-slate-300">
                      {currentResult.comparison.newFeatures.map((nf, i) => (
                        <li key={i}>{nf}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-900/60">
                    <span className="text-[10px] font-bold uppercase text-amber-400 block mb-1">
                      Improved Approaches Over Existing:
                    </span>
                    <ul className="list-disc pl-4 space-y-1 text-slate-300">
                      {currentResult.comparison.improvedApproaches.map((ia, i) => (
                        <li key={i}>{ia}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {showFullModal && activeSession && (
        <FullResearchActivityModal
          session={activeSession}
          onClose={() => setShowFullModal(false)}
          onSaveToLibrary={() => {
            if (onResearchSaved) onResearchSaved();
          }}
        />
      )}
    </div>
  );
};
