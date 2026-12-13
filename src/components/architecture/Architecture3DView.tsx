import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Cpu,
  Eye,
  EyeOff,
  Flame,
  Layers,
  Orbit,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
  TrendingUp,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type { UserAccount } from '../../types';
import type {
  ArchitectureLayer,
  ArchitectureNodeTelemetry,
  ArchitectureTelemetrySnapshot,
} from '../../types/architecture';
import { canAccessAdminHub } from '../../utils/rbac';
import { telemetryService, type TelemetrySocketStatus } from '../../services/telemetryService';
import { Back3DButton } from '../common/Back3DButton';
import { Architecture3DCanvas, type CameraPreset } from './Architecture3DCanvas';

interface Architecture3DViewProps {
  user: UserAccount | null;
  onBack: () => void;
  onOpenTarget?: (target: string) => void;
  onRequireAuth?: () => void;
}

type InspectorTab = 'overview' | 'diagnostics' | 'inspector' | 'events';

const LAYER_LABELS: Array<{ id: ArchitectureLayer | 'all'; label: string }> = [
  { id: 'all', label: 'All Layers' },
  { id: 'client_ui', label: 'Client UI' },
  { id: 'app_modules', label: 'App Modules' },
  { id: 'api_gateway', label: 'API & Auth' },
  { id: 'realtime_engine', label: 'WebSockets' },
  { id: 'data_persistence', label: 'Stores' },
];

const CAMERA_PRESETS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'overview', label: 'Stadium View' },
  { id: 'core', label: 'Core Gateway' },
  { id: 'top', label: 'Top Map' },
  { id: 'overloads', label: 'Overloads' },
  { id: 'weak', label: 'Weak Spot' },
];

function statusBadgeStyle(status: ArchitectureNodeTelemetry['status']): string {
  switch (status) {
    case 'overloaded':
      return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
    case 'weak':
      return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
    case 'busy':
      return 'bg-sky-500/20 text-sky-300 border-sky-500/40';
    case 'disabled':
      return 'bg-slate-700/60 text-slate-300 border-slate-600';
    default:
      return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
  }
}

export const Architecture3DView: React.FC<Architecture3DViewProps> = ({
  user,
  onBack,
  onOpenTarget,
  onRequireAuth,
}) => {
  const isAuthorized = canAccessAdminHub(user);

  const [snapshot, setSnapshot] = useState<ArchitectureTelemetrySnapshot | null>(null);
  const [wsStatus, setWsStatus] = useState<TelemetrySocketStatus>('connecting');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [focusRequestToken, setFocusRequestToken] = useState<number>(0);
  const [layerFilter, setLayerFilter] = useState<ArchitectureLayer | 'all'>('all');
  const [onlyIssuesMode, setOnlyIssuesMode] = useState<boolean>(false);
  const [autoOrbit, setAutoOrbit] = useState<boolean>(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [presetTriggerToken, setPresetTriggerToken] = useState<number>(0);

  const [hudHidden, setHudHidden] = useState<boolean>(false);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1180 : true
  );
  const [activeTab, setActiveTab] = useState<InspectorTab>('diagnostics');

  const refreshSnapshot = useCallback(async () => {
    if (!isAuthorized) return;
    try {
      setErrorMsg(null);
      const latest = await telemetryService.fetchArchitectureSnapshot();
      setSnapshot(latest);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to refresh live architecture telemetry.');
    } finally {
      setLoading(false);
    }
  }, [isAuthorized]);

  useEffect(() => {
    if (!isAuthorized) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    void refreshSnapshot();

    const unsubscribe = telemetryService.subscribeLiveSnapshot(
      (liveSnap) => {
        if (cancelled) return;
        setSnapshot(liveSnap);
        setLoading(false);
        setErrorMsg(null);
      },
      (status, message) => {
        if (cancelled) return;
        setWsStatus(status);
        if (message && status === 'disconnected') {
          setErrorMsg(message);
        }
      }
    );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [isAuthorized, refreshSnapshot]);

  const handleSelectAndFocusNode = useCallback((nodeId: string | null) => {
    setSelectedNodeId(nodeId);
    if (nodeId) {
      setFocusRequestToken((c) => c + 1);
      setActiveTab('inspector');
      setDrawerOpen(true);
    }
  }, []);

  const handleSelectCameraPreset = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    setPresetTriggerToken((c) => c + 1);
  }, []);

  const selectedNode = useMemo(() => {
    if (!snapshot || !selectedNodeId) return null;
    return snapshot.nodes.find((n) => n.id === selectedNodeId) || null;
  }, [snapshot, selectedNodeId]);

  const selectedNodeEdges = useMemo(() => {
    if (!snapshot || !selectedNodeId) return { inbound: [], outbound: [] };
    return {
      inbound: snapshot.edges.filter((e) => e.to === selectedNodeId),
      outbound: snapshot.edges.filter((e) => e.from === selectedNodeId),
    };
  }, [snapshot, selectedNodeId]);

  if (!isAuthorized) {
    return (
      <div className="min-h-[82vh] bg-[#050a14] text-slate-100 flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-rose-500/30 bg-slate-900 p-6 text-center shadow-2xl">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-black text-white">App Admin Authorization Required</h2>
          <p className="mt-2 text-sm text-slate-400">
            Live 3D Architecture, runtime workflow traffic, and overload diagnostics are restricted to App Administrators.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Back3DButton onClick={onBack} label="Back" />
            {onRequireAuth && !user && (
              <button
                type="button"
                onClick={onRequireAuth}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
              >
                Sign In as Admin
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const overloadCount = snapshot?.overloadedNodes.length || 0;
  const weakCount = snapshot?.weakFunctions.length || 0;

  return (
    <div className="relative flex flex-col h-[calc(100vh-58px)] min-h-[600px] w-full overflow-hidden bg-[#050a14] text-slate-100">
      {/* Slim Top Command Bar */}
      <header className="z-20 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-slate-950 px-3 py-2 sm:px-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <Back3DButton onClick={onBack} label="Back" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-sky-400 shrink-0" />
              <h1 className="text-sm sm:text-base font-black tracking-tight text-white truncate">
                3D Architecture &amp; Live Workflow
              </h1>
            </div>
            <p className="hidden sm:block text-[11px] text-slate-400 truncate">
              Real-time system topology, usage velocity, overload alerts &amp; weak-function diagnostics
            </p>
          </div>
        </div>

        {/* Live Telemetry Summary Counters */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="hidden md:flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1 text-xs tabular-nums">
            <div>
              <span className="text-slate-500 mr-1">RPM:</span>
              <span className="font-bold text-white">{snapshot?.requestsPerMinute ?? 0}</span>
            </div>
            <span className="text-slate-700">|</span>
            <div>
              <span className="text-slate-500 mr-1">Latency:</span>
              <span className="font-bold text-sky-300">{snapshot?.avgSystemLatencyMs ?? 0}ms</span>
            </div>
            <span className="text-slate-700">|</span>
            <div>
              <span className="text-slate-500 mr-1">Active WS:</span>
              <span className="font-bold text-emerald-300">{snapshot?.activeWsClients.total ?? 0}</span>
            </div>
            <span className="text-slate-700">|</span>
            <div>
              <span className="text-slate-500 mr-1">Errors:</span>
              <span className={`font-bold ${(snapshot?.overallErrorRatePct || 0) > 5 ? 'text-rose-400' : 'text-slate-200'}`}>
                {snapshot?.overallErrorRatePct ?? 0}%
              </span>
            </div>
          </div>

          {/* Static Crisp WebSocket Status Badge */}
          <div
            className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-bold ${
              wsStatus === 'connected'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : wsStatus === 'reconnecting' || wsStatus === 'connecting'
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
            }`}
          >
            {wsStatus === 'connected' ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            <span>{wsStatus === 'connected' ? 'LIVE STREAM' : wsStatus.toUpperCase()}</span>
          </div>

          <button
            type="button"
            onClick={() => void refreshSnapshot()}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            title="Refresh snapshot"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setHudHidden((v) => !v)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            {hudHidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{hudHidden ? 'Show HUD' : 'Clean 3D'}</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-bold ${
              drawerOpen
                ? 'border-sky-500/60 bg-sky-500/20 text-sky-200'
                : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Diagnostics</span>
            {(overloadCount > 0 || weakCount > 0) && (
              <span className="rounded bg-amber-500 px-1.5 py-0.2 text-[10px] font-black text-slate-950">
                {overloadCount + weakCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Main Split Workspace: Full-Bleed 3D Canvas + Collapsible Diagnostics Drawer */}
      <div className="relative flex-1 flex overflow-hidden">
        <div className="relative flex-1 h-full min-w-0">
          <Architecture3DCanvas
            snapshot={snapshot}
            selectedNodeId={selectedNodeId}
            layerFilter={layerFilter}
            onlyIssuesMode={onlyIssuesMode}
            autoOrbit={autoOrbit}
            cameraPreset={cameraPreset}
            presetTriggerToken={presetTriggerToken}
            focusRequestToken={focusRequestToken}
            onSelectNode={handleSelectAndFocusNode}
          />

          {/* Compact Corner Legend when HUD visible */}
          {!hudHidden && (
            <div className="pointer-events-none absolute left-3 top-3 z-10 hidden sm:flex flex-col gap-1.5 rounded-lg border border-slate-800 bg-slate-950/90 px-3 py-2 text-[11px] text-slate-300 shadow-lg">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" /> Healthy
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-sky-400" /> High Traffic
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" /> Weak Function
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" /> Overloaded
                </span>
              </div>
              <p className="text-[10px] text-slate-500">
                Drag to orbit • Scroll to zoom • Click any 3D tower to inspect workflow
              </p>
            </div>
          )}

          {/* Error Banner if API unreachable */}
          {errorMsg && (
            <div className="absolute left-3 bottom-16 z-20 max-w-md rounded-lg border border-rose-500/40 bg-slate-950 px-3 py-2 text-xs text-rose-300 shadow-xl">
              {errorMsg}
            </div>
          )}

          {/* Bottom Floating Control Dock */}
          {!hudHidden && (
            <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              {/* Layer Filter Group */}
              <div className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-slate-950/95 p-1 shadow-xl">
                <span className="px-1.5 text-[10px] font-bold uppercase text-slate-500 flex items-center gap-1">
                  <Layers className="h-3 w-3" /> Layer
                </span>
                {LAYER_LABELS.map((layer) => (
                  <button
                    key={layer.id}
                    type="button"
                    onClick={() => setLayerFilter(layer.id)}
                    className={`rounded px-2 py-1 text-[11px] font-semibold transition-colors ${
                      layerFilter === layer.id
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {layer.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setOnlyIssuesMode((v) => !v)}
                  className={`ml-1 rounded px-2 py-1 text-[11px] font-bold transition-colors ${
                    onlyIssuesMode
                      ? 'bg-amber-500 text-slate-950'
                      : 'border border-amber-500/30 text-amber-300 hover:bg-amber-500/10'
                  }`}
                >
                  Issues Only ({overloadCount + weakCount})
                </button>
              </div>

              {/* Camera Presets & Orbit Toggle */}
              <div className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-slate-950/95 p-1 shadow-xl">
                {CAMERA_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectCameraPreset(p.id)}
                    className={`rounded px-2 py-1 text-[11px] font-semibold transition-colors ${
                      cameraPreset === p.id
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setAutoOrbit((v) => !v)}
                  className={`ml-1 inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold ${
                    autoOrbit
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Orbit className="h-3 w-3" /> Orbit
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Collapsible Right Diagnostics & Pinpoint Drawer */}
        {drawerOpen && (
          <aside className="z-20 w-full sm:w-[390px] lg:w-[420px] shrink-0 h-full border-l border-slate-800 bg-slate-950 flex flex-col overflow-hidden">
            {/* Drawer Header & Tab Strip */}
            <div className="border-b border-slate-800 px-3 pt-2.5 pb-2">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-emerald-400" />
                  <h2 className="text-xs font-black uppercase tracking-wider text-white">
                    Live System Inspector
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                  aria-label="Close diagnostics drawer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-4 gap-1 rounded-lg bg-slate-900 p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('diagnostics')}
                  className={`rounded py-1.5 text-[11px] font-bold ${
                    activeTab === 'diagnostics' ? 'bg-slate-800 text-amber-300' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Issues ({overloadCount + weakCount})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('overview')}
                  className={`rounded py-1.5 text-[11px] font-bold ${
                    activeTab === 'overview' ? 'bg-slate-800 text-emerald-300' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Most Used
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('inspector')}
                  className={`rounded py-1.5 text-[11px] font-bold ${
                    activeTab === 'inspector' ? 'bg-slate-800 text-sky-300' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Node
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('events')}
                  className={`rounded py-1.5 text-[11px] font-bold ${
                    activeTab === 'events' ? 'bg-slate-800 text-indigo-300' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Feed
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              {/* TAB 1: Overloaded & Weak Functions Pinpoint */}
              {activeTab === 'diagnostics' && (
                <>
                  {/* Real-time Server Vital Bar */}
                  <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 text-center tabular-nums">
                    <div>
                      <div className="text-[10px] uppercase text-slate-500">Requests Tracked</div>
                      <div className="text-sm font-black text-white">{snapshot?.totalRequestsTracked ?? 0}</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-slate-500">Event Loop Lag</div>
                      <div className="text-sm font-black text-sky-300">{snapshot?.eventLoopLagMs ?? 0}ms</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-slate-500">Memory RSS</div>
                      <div className="text-sm font-black text-emerald-300">{snapshot?.serverMemoryMb ?? 0} MB</div>
                    </div>
                  </div>

                  {/* Overloaded Functions Alert Section */}
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-rose-400">
                        <Flame className="h-3.5 w-3.5" /> Overloaded Functions ({overloadCount})
                      </h3>
                    </div>
                    {overloadCount === 0 ? (
                      <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3 text-xs text-emerald-300">
                        No module is currently overloaded. Real-time latency and concurrency are within healthy bounds.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {snapshot!.overloadedNodes.map((alert) => (
                          <div
                            key={alert.id}
                            className="rounded-lg border border-rose-500/40 bg-rose-950/30 p-3 space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="text-xs font-bold text-white">{alert.label}</div>
                                <div className="text-[11px] text-rose-300">{alert.reason}</div>
                              </div>
                              <span className="shrink-0 rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-black text-white tabular-nums">
                                LOAD {alert.loadScore}%
                              </span>
                            </div>
                            <div className="grid grid-cols-3 gap-1 text-[11px] text-slate-300 tabular-nums">
                              <span>RPM: {alert.hitsLastMinute}</span>
                              <span>In-Flight: {alert.inFlightRequests}</span>
                              <span>p95: {alert.p95LatencyMs}ms</span>
                            </div>
                            <div className="flex items-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => handleSelectAndFocusNode(alert.id)}
                                className="rounded bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-500"
                              >
                                Focus in 3D
                              </button>
                              {alert.viewTarget && onOpenTarget && (
                                <button
                                  type="button"
                                  onClick={() => onOpenTarget(alert.viewTarget!)}
                                  className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-800"
                                >
                                  Open Module <ArrowUpRight className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Weak / Underperforming Functions Pinpoint */}
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-400">
                        <AlertTriangle className="h-3.5 w-3.5" /> Weak Functions Pinpoint ({weakCount})
                      </h3>
                    </div>
                    {weakCount === 0 ? (
                      <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-xs text-slate-400">
                        All core gateways and app modules are operating without weak diagnostics.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {snapshot!.weakFunctions.map((weak) => (
                          <div
                            key={weak.id}
                            className="rounded-lg border border-amber-500/35 bg-slate-900/90 p-3 space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="text-xs font-bold text-white">{weak.label}</div>
                                <div className="text-[11px] text-slate-400 tabular-nums">
                                  Health {weak.healthScorePct}% • Hits {weak.metrics.hitsTotal} • Errors{' '}
                                  {weak.metrics.errorRatePct}%
                                </div>
                              </div>
                              <span
                                className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-black uppercase ${
                                  weak.severity === 'high'
                                    ? 'bg-rose-500/25 text-rose-300'
                                    : weak.severity === 'medium'
                                    ? 'bg-amber-500/25 text-amber-300'
                                    : 'bg-yellow-500/20 text-yellow-200'
                                }`}
                              >
                                {weak.severity}
                              </span>
                            </div>

                            <ul className="space-y-1 text-[11px] text-amber-200/90">
                              {weak.reasons.map((r, i) => (
                                <li key={i} className="leading-snug">
                                  • {r}
                                </li>
                              ))}
                            </ul>

                            <p className="rounded bg-slate-950/90 px-2.5 py-1.5 text-[11px] text-slate-300 border border-slate-800">
                              <span className="font-bold text-emerald-300">Fix: </span>
                              {weak.recommendation}
                            </p>

                            <div className="flex flex-wrap items-center gap-2 pt-0.5">
                              <button
                                type="button"
                                onClick={() => handleSelectAndFocusNode(weak.id)}
                                className="rounded bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-amber-400"
                              >
                                Pinpoint in 3D
                              </button>
                              {weak.functionId && onOpenTarget && (
                                <button
                                  type="button"
                                  onClick={() => onOpenTarget('app_functions')}
                                  className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-800"
                                >
                                  Functions Control <ArrowUpRight className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* TAB 2: Most Used Functions Ranked by Live Telemetry */}
              {activeTab === 'overview' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-400">
                      <TrendingUp className="h-3.5 w-3.5" /> Most Used App Functions
                    </h3>
                    <span className="text-[11px] text-slate-500">Live hits &amp; user views</span>
                  </div>

                  {(!snapshot || snapshot.mostUsed.length === 0) ? (
                    <div className="rounded-lg border border-slate-800 bg-slate-900 p-4 text-xs text-slate-400">
                      No module usage recorded yet. Navigate across app views or run live scoring actions to observe real-time distribution.
                    </div>
                  ) : (
                    snapshot.mostUsed.map((item, idx) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectAndFocusNode(item.id)}
                        className={`w-full text-left rounded-lg border p-2.5 transition-colors ${
                          selectedNodeId === item.id
                            ? 'border-sky-500 bg-sky-950/30'
                            : 'border-slate-800 bg-slate-900/75 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-white truncate">
                            #{idx + 1} {item.label}
                          </span>
                          <span className="font-black text-emerald-300 tabular-nums shrink-0">
                            {item.sharePct}%
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded bg-slate-800">
                          <div
                            className="h-full bg-emerald-500"
                            style={{ width: `${Math.max(4, item.sharePct)}%` }}
                          />
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
                          <span>Total ops: {item.totalTraffic}</span>
                          <span>Last min: {item.hitsLastMinute + item.clientViewsLastMinute}</span>
                          <span>Avg: {item.avgLatencyMs}ms</span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}

              {/* TAB 3: Selected Node Inspector */}
              {activeTab === 'inspector' && (
                <div>
                  {!selectedNode ? (
                    <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 text-xs text-slate-400 text-center">
                      Click any 3D tower, gateway reactor, client portal, or data vault in the viewport to inspect its real-time metrics and connected workflow paths.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="rounded-lg border border-slate-800 bg-slate-900 p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                              {selectedNode.layer.replace('_', ' ')} • {selectedNode.category}
                            </span>
                            <h3 className="text-sm font-black text-white mt-0.5">{selectedNode.label}</h3>
                          </div>
                          <span
                            className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${statusBadgeStyle(
                              selectedNode.status
                            )}`}
                          >
                            {selectedNode.status}
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                          {selectedNode.description}
                        </p>
                        {selectedNode.viewTarget && onOpenTarget && (
                          <button
                            type="button"
                            onClick={() => onOpenTarget(selectedNode.viewTarget!)}
                            className="mt-3 inline-flex items-center gap-1 rounded bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-500"
                          >
                            Open Module <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                        <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
                          <span className="text-[10px] uppercase text-slate-500">API Hits (Total / 1m)</span>
                          <div className="mt-0.5 text-sm font-black text-white">
                            {selectedNode.hitsTotal} / <span className="text-sky-300">{selectedNode.hitsLastMinute}</span>
                          </div>
                        </div>
                        <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
                          <span className="text-[10px] uppercase text-slate-500">User Views (Total / 1m)</span>
                          <div className="mt-0.5 text-sm font-black text-white">
                            {selectedNode.clientViewsTotal} /{' '}
                            <span className="text-emerald-300">{selectedNode.clientViewsLastMinute}</span>
                          </div>
                        </div>
                        <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
                          <span className="text-[10px] uppercase text-slate-500">Load Score / Concurrency</span>
                          <div className="mt-0.5 text-sm font-black text-white">
                            {selectedNode.loadScore}%{' '}
                            <span className="text-xs font-semibold text-slate-400">
                              ({selectedNode.inFlightRequests} active)
                            </span>
                          </div>
                        </div>
                        <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
                          <span className="text-[10px] uppercase text-slate-500">Latency (Avg / p95)</span>
                          <div className="mt-0.5 text-sm font-black text-white">
                            {selectedNode.avgLatencyMs}ms /{' '}
                            <span className="text-amber-300">{selectedNode.p95LatencyMs}ms</span>
                          </div>
                        </div>
                        <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
                          <span className="text-[10px] uppercase text-slate-500">Errors (Rate / Count)</span>
                          <div className="mt-0.5 text-sm font-black text-rose-300">
                            {selectedNode.errorRatePct}% ({selectedNode.errorCount})
                          </div>
                        </div>
                        <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
                          <span className="text-[10px] uppercase text-slate-500">Records / Active Sessions</span>
                          <div className="mt-0.5 text-sm font-black text-white">
                            {selectedNode.entityCount ?? '—'} / {selectedNode.activeUsers}
                          </div>
                        </div>
                      </div>

                      {selectedNode.isWeak && (
                        <div className="rounded-lg border border-amber-500/40 bg-amber-950/30 p-3 space-y-1.5">
                          <div className="text-xs font-black uppercase text-amber-300">
                            Diagnostic Warnings ({selectedNode.weakSeverity})
                          </div>
                          {selectedNode.weakReasons.map((r, i) => (
                            <p key={i} className="text-xs text-amber-200/90">
                              • {r}
                            </p>
                          ))}
                          {selectedNode.remediation && (
                            <p className="pt-1 text-xs text-emerald-300">
                              Recommended: {selectedNode.remediation}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Connected Workflow Pipelines */}
                      <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 space-y-2">
                        <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                          Connected Workflows ({selectedNodeEdges.inbound.length + selectedNodeEdges.outbound.length})
                        </h4>
                        {[...selectedNodeEdges.inbound, ...selectedNodeEdges.outbound].length === 0 ? (
                          <p className="text-xs text-slate-500">No direct workflow edges mapped.</p>
                        ) : (
                          <div className="space-y-1.5">
                            {selectedNodeEdges.inbound.map((edge) => (
                              <div
                                key={edge.id}
                                className="flex items-center justify-between text-[11px] rounded bg-slate-950 px-2.5 py-1.5 border border-slate-800"
                              >
                                <span className="text-slate-300 truncate">
                                  IN ← <strong className="text-white">{edge.from}</strong> ({edge.label})
                                </span>
                                <span className="tabular-nums text-sky-300 font-semibold shrink-0 ml-2">
                                  {edge.packetsPerMin}/m
                                </span>
                              </div>
                            ))}
                            {selectedNodeEdges.outbound.map((edge) => (
                              <div
                                key={edge.id}
                                className="flex items-center justify-between text-[11px] rounded bg-slate-950 px-2.5 py-1.5 border border-slate-800"
                              >
                                <span className="text-slate-300 truncate">
                                  OUT → <strong className="text-white">{edge.to}</strong> ({edge.label})
                                </span>
                                <span className="tabular-nums text-emerald-300 font-semibold shrink-0 ml-2">
                                  {edge.packetsPerMin}/m
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: Live Event Stream */}
              {activeTab === 'events' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black uppercase tracking-wider text-indigo-300">
                      Real-Time Telemetry Stream
                    </h3>
                    <span className="text-[10px] text-slate-500">Latest 25 events</span>
                  </div>
                  {(!snapshot || snapshot.recentEvents.length === 0) ? (
                    <div className="rounded-lg border border-slate-800 bg-slate-900 p-4 text-xs text-slate-400">
                      Waiting for live API requests, scoring updates, or UI navigation events.
                    </div>
                  ) : (
                    snapshot.recentEvents.map((evt) => (
                      <button
                        key={evt.id}
                        type="button"
                        onClick={() => handleSelectAndFocusNode(evt.nodeId)}
                        className="w-full text-left rounded-lg border border-slate-800 bg-slate-900/75 px-2.5 py-2 hover:border-slate-700"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[9px] font-black uppercase ${
                              evt.kind === 'error'
                                ? 'bg-rose-500/20 text-rose-300'
                                : evt.kind === 'ws'
                                ? 'bg-sky-500/20 text-sky-300'
                                : evt.kind === 'ui'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-indigo-500/20 text-indigo-300'
                            }`}
                          >
                            {evt.kind}
                          </span>
                          <span className="text-[10px] text-slate-500 tabular-nums">
                            {new Date(evt.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                        <div className="mt-1 text-xs font-bold text-white truncate">{evt.nodeLabel}</div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {evt.detail}
                          {typeof evt.latencyMs === 'number' ? ` • ${evt.latencyMs}ms` : ''}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
