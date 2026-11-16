import React, { useState, useEffect } from 'react';
import {
  Globe,
  Radio,
  Search,
  ExternalLink,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  Maximize2,
  Minimize2,
  X,
  FileText,
  ShieldCheck,
  Ban,
  Activity,
  ChevronRight,
  Info
} from 'lucide-react';
import {
  ResearchSession,
  SourceActivity,
  ResearchEvent,
  SourceActivityStatus,
} from '../../types/aiAgentTypes';
import { authService } from '../../services/authService';

interface LiveResearchMonitorProps {
  onViewFullActivity: (session: ResearchSession) => void;
  onSessionUpdated?: (session: ResearchSession) => void;
}

export const LiveResearchMonitor: React.FC<LiveResearchMonitorProps> = ({
  onViewFullActivity,
  onSessionUpdated,
}) => {
  const [session, setSession] = useState<ResearchSession | null>(null);
  const [isMinimized, setIsMinimized] = useState<boolean>(false);
  const [selectedSource, setSelectedSource] = useState<SourceActivity | null>(null);
  const [isCancelling, setIsCancelling] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [isConnected, setIsConnected] = useState<boolean>(false);

  // Poll or SSE/WebSocket connection to backend
  useEffect(() => {
    let isMounted = true;

    // Initial fetch of active session
    const fetchActive = async () => {
      try {
        const res = await fetch('/api/ai/research/active', {
          headers: authService.getAiAuthHeaders(false),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.session && isMounted) {
            setSession(data.session);
            if (onSessionUpdated) onSessionUpdated(data.session);
          }
        }
      } catch (err) {
        // silent fail
      }
    };
    fetchActive();

    // Setup SSE connection (pass short-lived inspectionToken query param if present)
    let eventSource: EventSource | null = null;
    try {
      const inspTok = authService.getInspectionToken();
      const streamUrl = inspTok
        ? `/api/ai/research/stream?inspectionToken=${encodeURIComponent(inspTok)}`
        : '/api/ai/research/stream';
      eventSource = new EventSource(streamUrl);
      eventSource.onopen = () => {
        if (isMounted) setIsConnected(true);
      };

      eventSource.onmessage = (e) => {
        if (!isMounted || !e.data || e.data.startsWith(':')) return;
        try {
          const data = JSON.parse(e.data);
          if (data.type === 'initial_state' && data.payload) {
            setSession(data.payload);
            if (onSessionUpdated) onSessionUpdated(data.payload);
          } else if (data.type && data.sessionId) {
            // Trigger refresh
            fetchActive();
          }
        } catch {
          // ignore
        }
      };

      eventSource.onerror = () => {
        if (isMounted) setIsConnected(false);
      };
    } catch {
      // fallback to polling
    }

    // Secondary short-interval polling fallback (every 2.5 seconds when active)
    const interval = setInterval(() => {
      if (isMounted) {
        fetchActive();
      }
    }, 2500);

    return () => {
      isMounted = false;
      if (eventSource) {
        eventSource.close();
      }
      clearInterval(interval);
    };
  }, [onSessionUpdated]);

  // Live timer calculation
  useEffect(() => {
    if (!session) return;
    const isRunning =
      session.status === 'STARTING' ||
      session.status === 'SEARCHING' ||
      session.status === 'OPENING_SOURCE' ||
      session.status === 'READING' ||
      session.status === 'ANALYZING' ||
      session.status === 'COMPARING' ||
      session.status === 'SAVING';

    if (!isRunning) {
      if (session.elapsedMs) {
        setElapsedSeconds(Math.round(session.elapsedMs / 1000));
      }
      return;
    }

    const startMs = new Date(session.startedAt).getTime();
    const updateTimer = () => {
      const now = Date.now();
      setElapsedSeconds(Math.max(0, Math.floor((now - startMs) / 1000)));
    };
    updateTimer();
    const tInterval = setInterval(updateTimer, 1000);
    return () => clearInterval(tInterval);
  }, [session]);

  const handleCancel = async () => {
    if (!session) return;
    setIsCancelling(true);
    try {
      await fetch('/api/ai/research/cancel', {
        method: 'POST',
        headers: authService.getAiAuthHeaders(true),
        body: JSON.stringify({ sessionId: session.researchSessionId }),
      });
      // reload
      const res = await fetch(`/api/ai/research/session/${session.researchSessionId}`, {
        headers: authService.getAiAuthHeaders(false),
      });
      if (res.ok) {
        const d = await res.json();
        if (d.session) setSession(d.session);
      }
    } catch (err) {
      console.error('Failed to cancel research:', err);
    } finally {
      setIsCancelling(false);
    }
  };

  if (!session) {
    return null;
  }

  const isRunning =
    session.status === 'STARTING' ||
    session.status === 'SEARCHING' ||
    session.status === 'OPENING_SOURCE' ||
    session.status === 'READING' ||
    session.status === 'ANALYZING' ||
    session.status === 'COMPARING' ||
    session.status === 'SAVING';

  const isFailed = session.status === 'FAILED';
  const isCancelled = session.status === 'CANCELLED';
  const isCompleted = session.status === 'COMPLETED';
  const isPartial = session.status === 'PARTIALLY_COMPLETED';

  const renderStatusBadge = () => {
    if (isRunning) {
      return (
        <span id="ai-research-status-active" className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 border border-emerald-500/30">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          AI RESEARCH ACTIVE
        </span>
      );
    }
    if (isFailed) {
      return (
        <span id="ai-research-status-failed" className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-600 border border-rose-500/30">
          <XCircle className="w-3.5 h-3.5 text-rose-600" />
          RESEARCH FAILED
        </span>
      );
    }
    if (isCancelled) {
      return (
        <span id="ai-research-status-cancelled" className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 border border-amber-500/30">
          <Ban className="w-3.5 h-3.5 text-amber-600" />
          RESEARCH CANCELLED
        </span>
      );
    }
    if (isPartial) {
      return (
        <span id="ai-research-status-partial" className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-500/10 text-orange-600 border border-orange-500/30">
          <AlertTriangle className="w-3.5 h-3.5 text-orange-600" />
          PARTIALLY COMPLETED
        </span>
      );
    }
    return (
      <span id="ai-research-status-completed" className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-600 border border-blue-500/30">
        <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
        RESEARCH COMPLETED
      </span>
    );
  };

  const getSourceStatusBadge = (status: SourceActivityStatus) => {
    switch (status) {
      case 'QUEUED':
        return <span className="px-1.5 py-0.5 text-[10px] font-medium bg-slate-100 text-slate-600 rounded">QUEUED</span>;
      case 'OPENING':
        return <span className="px-1.5 py-0.5 text-[10px] font-medium bg-amber-100 text-amber-700 rounded flex items-center gap-1"><Loader2 className="w-2.5 h-2.5 animate-spin" /> OPENING</span>;
      case 'READING':
        return <span className="px-1.5 py-0.5 text-[10px] font-medium bg-blue-100 text-blue-700 rounded flex items-center gap-1"><Loader2 className="w-2.5 h-2.5 animate-spin" /> READING</span>;
      case 'ANALYZING':
        return <span className="px-1.5 py-0.5 text-[10px] font-medium bg-indigo-100 text-indigo-700 rounded flex items-center gap-1"><Loader2 className="w-2.5 h-2.5 animate-spin" /> ANALYZING</span>;
      case 'COMPLETED':
        return <span className="px-1.5 py-0.5 text-[10px] font-medium bg-emerald-100 text-emerald-700 rounded flex items-center gap-1"><CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" /> COMPLETED</span>;
      case 'ACCESS_LIMITED':
        return <span className="px-1.5 py-0.5 text-[10px] font-medium bg-orange-100 text-orange-700 rounded flex items-center gap-1"><AlertTriangle className="w-2.5 h-2.5 text-orange-600" /> ACCESS LIMITED</span>;
      case 'FAILED':
      case 'BLOCKED':
        return <span className="px-1.5 py-0.5 text-[10px] font-medium bg-rose-100 text-rose-700 rounded flex items-center gap-1"><XCircle className="w-2.5 h-2.5 text-rose-600" /> FAILED</span>;
      default:
        return null;
    }
  };

  // If minimized, display a sleek compact floating pill
  if (isMinimized) {
    return (
      <aside
        id="live-research-monitor-minimized"
        aria-label="Live Research Monitor Minimized"
        onClick={() => setIsMinimized(false)}
        className="fixed bottom-5 right-5 z-40 bg-slate-900 text-white rounded-full shadow-2xl border border-slate-700/80 px-4 py-2.5 flex items-center gap-3 cursor-pointer hover:bg-slate-800 transition-all transform hover:scale-105"
      >
        <span className="relative flex h-2.5 w-2.5">
          {isRunning && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>}
          <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${isRunning ? 'bg-emerald-500' : 'bg-blue-400'}`}></span>
        </span>
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-semibold">
            {isRunning ? 'Real Research Active' : 'Research Ready'} ({session.sources.length} sources)
          </span>
        </div>
        <Maximize2 className="w-3.5 h-3.5 text-slate-400" />
      </aside>
    );
  }

  return (
    <>
      <section
        id="live-research-monitor"
        aria-label="Live Internet Research Monitor"
        className="fixed bottom-5 right-5 z-40 w-96 max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-2xl border border-slate-200/90 overflow-hidden flex flex-col font-sans transition-all"
      >
        {/* Header */}
        <header className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-emerald-500/20 text-emerald-400 rounded-lg">
              <Radio className="w-4 h-4 animate-pulse text-emerald-400" />
            </div>
            <div>
              <h2 className="text-xs font-bold tracking-tight uppercase text-slate-100 flex items-center gap-1.5">
                Live Research Monitor
                {isConnected && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" title="Connected via SSE/WS"></span>}
              </h2>
              <p className="text-[10px] text-slate-400 font-mono">
                {elapsedSeconds}s elapsed · {session.researchSessionId.slice(0, 15)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              id="btn-minimize-research-monitor"
              onClick={() => setIsMinimized(true)}
              className="p-1.5 text-slate-400 hover:text-white rounded-md hover:bg-slate-800 transition-colors"
              title="Minimize panel"
            >
              <Minimize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Content Body */}
        <div className="p-3.5 space-y-3 max-h-[420px] overflow-y-auto bg-slate-50/50">
          {/* Status Row */}
          <div className="flex items-center justify-between">
            {renderStatusBadge()}
            <span className="text-[11px] font-mono text-slate-500 font-medium">
              {session.findingsCount} findings · {session.sources.length} sources
            </span>
          </div>

          {/* Active Command / Target */}
          <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-xs">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1">
              <Search className="w-3 h-3 text-slate-400" />
              Research Target
            </div>
            <p className="text-xs text-slate-800 font-medium line-clamp-2">
              "{session.command}"
            </p>
            {session.searchQueries && session.searchQueries.length > 0 && (
              <div className="mt-1.5 pt-1.5 border-t border-slate-100 flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                <Globe className="w-3 h-3 text-emerald-600 shrink-0" />
                <span className="truncate">Google Search: {session.searchQueries[0]}</span>
              </div>
            )}
          </div>

          {/* Error Reason if Failed */}
          {session.errorReason && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-rose-800">Internet Research Notice</p>
                <p className="text-[11px] text-rose-600 mt-0.5">{session.errorReason}</p>
              </div>
            </div>
          )}

          {/* Live Sources Activity Stream */}
          <div>
            <div className="flex items-center justify-between mb-1.5 px-0.5">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <Activity className="w-3 h-3 text-slate-500" />
                Live Source Activity ({session.sources.length})
              </span>
              <span className="text-[10px] text-slate-400">Click source for details</span>
            </div>

            <div className="space-y-1.5">
              {session.sources.length === 0 ? (
                <div className="text-center py-4 bg-white rounded-xl border border-dashed border-slate-200 text-slate-400 text-xs flex flex-col items-center gap-1.5">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                  <span>Connecting to Google Search Grounding...</span>
                </div>
              ) : (
                session.sources.map((src) => (
                  <button
                    key={src.sourceActivityId}
                    id={`source-item-${src.sourceActivityId}`}
                    onClick={() => setSelectedSource(src)}
                    className="w-full text-left p-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/80 hover:border-emerald-300 transition-all group flex items-start justify-between gap-2 shadow-2xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <Globe className="w-3 h-3 text-slate-400 group-hover:text-emerald-600 transition-colors shrink-0" />
                        <span className="text-xs font-semibold text-slate-800 truncate group-hover:text-emerald-700">
                          {src.domain || src.title}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 line-clamp-1">
                        {src.objective || src.title}
                      </p>
                      {src.extractedPoints && src.extractedPoints.length > 0 && (
                        <p className="text-[10px] text-emerald-700 font-medium mt-1 flex items-center gap-1">
                          <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                          {src.extractedPoints.length} points extracted
                        </p>
                      )}
                    </div>
                    <div className="shrink-0 flex flex-col items-end gap-1">
                      {getSourceStatusBadge(src.status)}
                      <ChevronRight className="w-3 h-3 text-slate-300 group-hover:text-slate-600 group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <footer className="p-3 bg-white border-t border-slate-200/80 flex items-center justify-between gap-2">
          {isRunning && (
            <button
              id="btn-cancel-research-monitor"
              onClick={handleCancel}
              disabled={isCancelling}
              className="px-3 py-1.5 text-xs font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors flex items-center gap-1 disabled:opacity-50"
            >
              <Ban className="w-3 h-3" />
              {isCancelling ? 'Cancelling...' : 'Cancel Research'}
            </button>
          )}

          <button
            id="btn-view-full-research"
            onClick={() => onViewFullActivity(session)}
            className="ml-auto px-3.5 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors shadow-xs flex items-center gap-1.5"
          >
            <span>View Full Research</span>
            <ExternalLink className="w-3 h-3" />
          </button>
        </footer>
      </section>

      {/* Source Detail Modal */}
      {selectedSource && (
        <div
          id="source-details-modal-backdrop"
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
        >
          <div
            id="source-details-modal"
            className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[85vh] flex flex-col overflow-hidden border border-slate-200"
          >
            <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg">
                  <Globe className="w-4 h-4 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white truncate max-w-xs">{selectedSource.title}</h3>
                  <p className="text-xs text-slate-400 font-mono truncate">{selectedSource.domain}</p>
                </div>
              </div>
              <button
                id="btn-close-source-details"
                onClick={() => setSelectedSource(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto text-xs">
              <div className="flex flex-wrap items-center gap-2">
                {getSourceStatusBadge(selectedSource.status)}
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                  Reliability: {selectedSource.reliabilityClass}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                  Type: {selectedSource.sourceType}
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Target URL</span>
                <a
                  href={selectedSource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-600 hover:text-emerald-700 font-mono text-[11px] break-all flex items-center gap-1 hover:underline"
                >
                  {selectedSource.url}
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>

              {selectedSource.objective && (
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Research Objective</span>
                  <p className="text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs">
                    {selectedSource.objective}
                  </p>
                </div>
              )}

              {selectedSource.error && (
                <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl">
                  <span className="font-semibold block mb-0.5">Accessibility Status</span>
                  <p className="text-[11px] text-amber-700">{selectedSource.error}</p>
                </div>
              )}

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Discovered Findings ({selectedSource.extractedPoints?.length || 0})
                </span>
                {(!selectedSource.extractedPoints || selectedSource.extractedPoints.length === 0) ? (
                  <p className="text-slate-400 italic">No points extracted yet.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {selectedSource.extractedPoints.map((pt, idx) => (
                      <li key={idx} className="flex items-start gap-2 bg-emerald-50/60 p-2 rounded-lg border border-emerald-100/80 text-emerald-950">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span className="text-xs leading-relaxed">{pt}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {selectedSource.citationReference && (
                <div className="pt-2 border-t border-slate-100 text-[10px] text-slate-400 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-slate-400" />
                  Citation: {selectedSource.citationReference}
                </div>
              )}
            </div>

            <div className="p-3 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setSelectedSource(null)}
                className="px-4 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
