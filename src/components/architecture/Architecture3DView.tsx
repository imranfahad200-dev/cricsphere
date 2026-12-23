import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Box,
  Cpu,
  Eye,
  EyeOff,
  Flame,
  Focus,
  GitBranch,
  Layers,
  Lock,
  Orbit,
  RefreshCw,
  Shield,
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
  ArchitectureTelemetrySnapshot,
} from '../../types/architecture';
import { canAccessAdminHub } from '../../utils/rbac';
import { telemetryService, type TelemetrySocketStatus } from '../../services/telemetryService';
import { Back3DButton } from '../common/Back3DButton';
import { Architecture3DCanvas, type CameraPreset } from './Architecture3DCanvas';
import { SimpleArchitectureFlowMap } from './SimpleArchitectureFlowMap';
import {
  LAYER_BOUNDARY_SPECS,
  ORDERED_LAYERS,
  STATUS_VISUAL_META,
  deriveLiveWorkflowTransitions,
  getNodeBoundaryDetails,
  getNodeTrafficPerMin,
} from './architectureMeta';

interface Architecture3DViewProps {
  user: UserAccount | null;
  onBack: () => void;
  onOpenTarget?: (target: string) => void;
  onRequireAuth?: () => void;
}

type ViewMode = '3d' | 'simple';
type InspectorTab = 'issues' | 'controls' | 'workflow' | 'most_used';

const CAMERA_PRESETS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'overview', label: 'Full Deck' },
  { id: 'core', label: 'API Core' },
  { id: 'top', label: 'Top Plan' },
  { id: 'overloads', label: 'Overloads' },
  { id: 'weak', label: 'Weak' },
];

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

  const [viewMode, setViewMode] = useState<ViewMode>('3d');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [focusRequestToken, setFocusRequestToken] = useState<number>(0);
  const [layerFilter, setLayerFilter] = useState<ArchitectureLayer | 'all'>('all');
  const [onlyIssuesMode, setOnlyIssuesMode] = useState<boolean>(false);
  const [isolateConnections, setIsolateConnections] = useState<boolean>(true);
  const [autoOrbit, setAutoOrbit] = useState<boolean>(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [presetTriggerToken, setPresetTriggerToken] = useState<number>(0);

  const [hudHidden, setHudHidden] = useState<boolean>(false);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1100 : true
  );
  const [activeTab, setActiveTab] = useState<InspectorTab>('workflow');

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
      setActiveTab('controls');
      setDrawerOpen(true);
    }
  }, []);

  const handleSelectCameraPreset = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    setPresetTriggerToken((c) => c + 1);
  }, []);

  const nodeLookup = useMemo(() => {
    const map = new Map<string, NonNullable<ArchitectureTelemetrySnapshot['nodes']>[number]>();
    snapshot?.nodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [snapshot]);

  const selectedNode = selectedNodeId ? nodeLookup.get(selectedNodeId) || null : null;

  const selectedNodeEdges = useMemo(() => {
    if (!snapshot || !selectedNodeId) return { inbound: [], outbound: [] };
    return {
      inbound: snapshot.edges.filter((e) => e.to === selectedNodeId),
      outbound: snapshot.edges.filter((e) => e.from === selectedNodeId),
    };
  }, [snapshot, selectedNodeId]);

  const liveTransitions = useMemo(
    () => deriveLiveWorkflowTransitions(snapshot),
    [snapshot]
  );

  if (!isAuthorized) {
    return (
      <div
        data-theme-lock="dark"
        className="min-h-[82vh] bg-[#09111f] text-slate-100 flex flex-col items-center justify-center p-6"
      >
        <div className="max-w-md w-full rounded-2xl border border-rose-500/35 bg-slate-900 p-6 text-center shadow-2xl">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-white">App Admin Authorization Required</h2>
          <p className="mt-2 text-sm text-slate-400">
            Live architecture boundaries, workflow traffic, and overload diagnostics are restricted to App Administrators.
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
  const totalIssues = overloadCount + weakCount;

  return (
    <div
      data-theme-lock="dark"
      className="relative flex flex-col h-[calc(100vh-58px)] min-h-[620px] w-full overflow-hidden bg-[#09111f] text-slate-100"
    >
      {/* Clean Single-Row Top Command Bar */}
      <header className="z-20 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0b1324] px-3 py-2 sm:px-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <Back3DButton onClick={onBack} label="Back" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-sky-400 shrink-0" />
              <h1 className="text-sm sm:text-base font-bold tracking-tight text-white truncate">
                Architecture &amp; Live Workflow
              </h1>
            </div>
            <p className="hidden lg:block text-[11px] text-slate-400 truncate">
              5-tier working boundaries · connection contrast · load alerts · real-time user flow
            </p>
          </div>
        </div>

        {/* Center/Right Compact Live Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Key Live Metrics */}
          <div className="hidden xl:flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-1 text-xs tabular-nums">
            <span className="text-slate-400">
              RPM <strong className="text-white ml-0.5">{snapshot?.requestsPerMinute ?? 0}</strong>
            </span>
            <span className="text-slate-700">·</span>
            <span className="text-slate-400">
              Latency <strong className="text-sky-300 ml-0.5">{snapshot?.avgSystemLatencyMs ?? 0}ms</strong>
            </span>
            <span className="text-slate-700">·</span>
            <span className="text-slate-400">
              WS <strong className="text-emerald-300 ml-0.5">{snapshot?.activeWsClients.total ?? 0}</strong>
            </span>
            <span className="text-slate-700">·</span>
            <span className="text-slate-400">
              Errors{' '}
              <strong className={`ml-0.5 ${(snapshot?.overallErrorRatePct || 0) > 5 ? 'text-rose-400' : 'text-slate-200'}`}>
                {snapshot?.overallErrorRatePct ?? 0}%
              </strong>
            </span>
          </div>

          {/* Clear View Mode Switcher: 3D Map vs Simple Swimlane Flow */}
          <div className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                viewMode === '3d'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              3D Map
            </button>
            <button
              type="button"
              onClick={() => setViewMode('simple')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'simple'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <GitBranch className="h-3.5 w-3.5" />
              Simple Map
            </button>
          </div>

          {/* Live Stream Status */}
          <div
            className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-bold whitespace-nowrap shrink-0 ${
              wsStatus === 'connected'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : wsStatus === 'reconnecting' || wsStatus === 'connecting'
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
            }`}
          >
            {wsStatus === 'connected' ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{wsStatus === 'connected' ? 'Live' : wsStatus}</span>
          </div>

          <button
            type="button"
            onClick={() => void refreshSnapshot()}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0"
            title="Refresh snapshot"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {viewMode === '3d' && (
            <button
              type="button"
              onClick={() => setHudHidden((v) => !v)}
              className="hidden sm:inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0"
              title={hudHidden ? 'Show controls' : 'Clean 3D viewport'}
            >
              {hudHidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            </button>
          )}

          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-bold whitespace-nowrap shrink-0 ${
              drawerOpen
                ? 'border-sky-500/60 bg-sky-500/20 text-sky-200'
                : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Inspector</span>
            {totalIssues > 0 && (
              <span className="rounded bg-rose-500 px-1.5 text-[10px] font-black text-white tabular-nums">
                {totalIssues}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Instant Alert Bar for Overloaded & Weak Functions */}
      {totalIssues > 0 && (
        <div className="z-20 flex flex-wrap items-center gap-2 border-b border-slate-800 bg-[#14111b] px-3 py-1.5 text-[11px] sm:px-4">
          <span className="font-bold text-slate-200 shrink-0">
            Attention needed:
          </span>
          {snapshot?.overloadedNodes.slice(0, 3).map((alert) => (
            <button
              key={`ov-${alert.id}`}
              type="button"
              onClick={() => handleSelectAndFocusNode(alert.id)}
              className="inline-flex items-center gap-1 rounded-md border border-rose-500/50 bg-rose-500/20 px-2 py-0.5 font-semibold text-rose-200 hover:bg-rose-500/30 tabular-nums whitespace-nowrap shrink-0"
            >
              <Flame className="h-3 w-3" />
              {alert.label} · {alert.loadScore}% load
            </button>
          ))}
          {snapshot?.weakFunctions.slice(0, 3).map((weak) => (
            <button
              key={`wk-${weak.id}`}
              type="button"
              onClick={() => handleSelectAndFocusNode(weak.id)}
              className="inline-flex items-center gap-1 rounded-md border border-amber-500/45 bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-200 hover:bg-amber-500/25 tabular-nums whitespace-nowrap shrink-0"
            >
              <AlertTriangle className="h-3 w-3" />
              {weak.label} · {weak.healthScorePct}% health
            </button>
          ))}
          {totalIssues > 6 && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('issues');
                setDrawerOpen(true);
              }}
              className="font-semibold text-sky-300 hover:underline whitespace-nowrap shrink-0"
            >
              View all ({totalIssues})
            </button>
          )}
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="relative flex-1 flex overflow-hidden">
        <div className="relative flex-1 h-full min-w-0 flex flex-col">
          {/* Compact Filter Toolbar for Simple Map */}
          {viewMode === 'simple' && (
            <div className="z-10 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0b1324] px-3 py-2 sm:px-5">
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setLayerFilter('all')}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                    layerFilter === 'all'
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  All Tiers
                </button>
                {ORDERED_LAYERS.map((layer) => (
                  <button
                    key={layer}
                    type="button"
                    onClick={() => setLayerFilter(layer)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                      layerFilter === layer
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {LAYER_BOUNDARY_SPECS[layer].shortTitle}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsolateConnections((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                    isolateConnections
                      ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
                      : 'border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Focus className="h-3 w-3" /> Spotlight Links
                </button>
                <button
                  type="button"
                  onClick={() => setOnlyIssuesMode((v) => !v)}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${
                    onlyIssuesMode
                      ? 'border-amber-400 bg-amber-500 text-slate-950'
                      : 'border-amber-500/35 text-amber-300 hover:bg-amber-500/10'
                  }`}
                >
                  Issues Only ({totalIssues})
                </button>
              </div>
            </div>
          )}

          {/* Active Canvas Viewport */}
          <div className="relative flex-1 min-h-0">
            {viewMode === '3d' ? (
              <Architecture3DCanvas
                snapshot={snapshot}
                selectedNodeId={selectedNodeId}
                layerFilter={layerFilter}
                onlyIssuesMode={onlyIssuesMode}
                isolateConnections={isolateConnections}
                autoOrbit={autoOrbit}
                cameraPreset={cameraPreset}
                presetTriggerToken={presetTriggerToken}
                focusRequestToken={focusRequestToken}
                onSelectNode={handleSelectAndFocusNode}
              />
            ) : (
              <SimpleArchitectureFlowMap
                snapshot={snapshot}
                selectedNodeId={selectedNodeId}
                layerFilter={layerFilter}
                onlyIssuesMode={onlyIssuesMode}
                isolateConnections={isolateConnections}
                onSelectNode={handleSelectAndFocusNode}
                onOpenTarget={onOpenTarget}
              />
            )}

            {/* Minimal Non-Blocking Legend on 3D View */}
            {viewMode === '3d' && !hudHidden && (
              <div className="pointer-events-none absolute left-3 top-3 z-10 hidden md:flex flex-col gap-1 rounded-lg border border-slate-700/80 bg-[#0b1324] px-3 py-2 text-[11px] text-slate-200 shadow-lg">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" /> OK
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-sky-400" /> Busy
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" /> Weak
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" /> Overloaded
                  </span>
                </div>
                <p className="text-[10px] text-slate-400">
                  Hover or click any module to spotlight its exact inbound (blue) &amp; outbound (green) links
                </p>
              </div>
            )}

            {errorMsg && (
              <div className="absolute left-3 bottom-16 z-20 max-w-md rounded-lg border border-rose-500/40 bg-[#0b1324] px-3 py-2 text-xs text-rose-300 shadow-xl">
                {errorMsg}
              </div>
            )}

            {/* Unified Collapsible Bottom Dock for 3D Mode */}
            {viewMode === '3d' && !hudHidden && (
              <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-center justify-center gap-2">
                <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 rounded-xl border border-slate-700/80 bg-[#0b1324] p-1.5 shadow-2xl max-w-full">
                  <span className="px-1.5 text-[10px] font-bold text-slate-400 hidden sm:inline-flex items-center gap-1">
                    <Layers className="h-3 w-3" /> Tier
                  </span>
                  <button
                    type="button"
                    onClick={() => setLayerFilter('all')}
                    className={`rounded-md px-2 py-1 text-[11px] font-semibold whitespace-nowrap ${
                      layerFilter === 'all'
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    All
                  </button>
                  {ORDERED_LAYERS.map((layer) => (
                    <button
                      key={layer}
                      type="button"
                      onClick={() => setLayerFilter(layer)}
                      className={`rounded-md px-2 py-1 text-[11px] font-semibold whitespace-nowrap ${
                        layerFilter === layer
                          ? 'bg-sky-600 text-white'
                          : 'text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {LAYER_BOUNDARY_SPECS[layer].shortTitle}
                    </button>
                  ))}

                  <span className="mx-1 h-4 w-px bg-slate-700 hidden sm:inline-block" />

                  <button
                    type="button"
                    onClick={() => setIsolateConnections((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold whitespace-nowrap ${
                      isolateConnections
                        ? 'bg-sky-500/20 text-sky-200 border border-sky-500/40'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Focus className="h-3 w-3" /> Links
                  </button>

                  <button
                    type="button"
                    onClick={() => setOnlyIssuesMode((v) => !v)}
                    className={`rounded-md px-2 py-1 text-[11px] font-bold whitespace-nowrap ${
                      onlyIssuesMode
                        ? 'bg-amber-500 text-slate-950'
                        : 'border border-amber-500/35 text-amber-300 hover:bg-amber-500/10'
                    }`}
                  >
                    Issues ({totalIssues})
                  </button>

                  <span className="mx-1 h-4 w-px bg-slate-700 hidden lg:inline-block" />

                  {CAMERA_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectCameraPreset(p.id)}
                      className={`rounded-md px-2 py-1 text-[11px] font-semibold whitespace-nowrap ${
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
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold whitespace-nowrap ${
                      autoOrbit ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Orbit className="h-3 w-3" /> Orbit
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Collapsible Right Inspector, Boundaries, Controls & Real-Time User Flow Drawer */}
        {drawerOpen && (
          <aside className="z-20 w-full sm:w-[390px] lg:w-[420px] shrink-0 h-full border-l border-slate-800 bg-[#0b1324] flex flex-col overflow-hidden">
            <div className="border-b border-slate-800 px-3 pt-2.5 pb-2">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-sky-400" />
                  <h2 className="text-xs font-bold tracking-wide text-white">
                    Live Inspector &amp; Workflow
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                  aria-label="Close inspector drawer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-4 gap-1 rounded-lg bg-slate-900 p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('workflow')}
                  className={`rounded-md py-1.5 text-[11px] font-bold whitespace-nowrap ${
                    activeTab === 'workflow'
                      ? 'bg-sky-600/25 text-sky-200'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  User Flow
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('controls')}
                  className={`rounded-md py-1.5 text-[11px] font-bold whitespace-nowrap ${
                    activeTab === 'controls'
                      ? 'bg-emerald-600/25 text-emerald-200'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Controls
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('issues')}
                  className={`rounded-md py-1.5 text-[11px] font-bold whitespace-nowrap ${
                    activeTab === 'issues'
                      ? 'bg-amber-500/25 text-amber-200'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Issues ({totalIssues})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('most_used')}
                  className={`rounded-md py-1.5 text-[11px] font-bold whitespace-nowrap ${
                    activeTab === 'most_used'
                      ? 'bg-indigo-500/25 text-indigo-200'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Top Load
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              {/* TAB 1: Real-Time User Workflow */}
              {activeTab === 'workflow' && (
                <>
                  {/* Real-time System Vitals Strip */}
                  <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-800 bg-slate-900/75 p-2.5 text-center tabular-nums">
                    <div>
                      <div className="text-[10px] text-slate-400">Active Users</div>
                      <div className="text-sm font-bold text-white">{snapshot?.activeSessionsCount ?? 0}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Actions/min</div>
                      <div className="text-sm font-bold text-emerald-300">{snapshot?.clientActionsPerMinute ?? 0}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Live WS</div>
                      <div className="text-sm font-bold text-sky-300">{snapshot?.activeWsClients.total ?? 0}</div>
                    </div>
                  </div>

                  {/* Active Transition Paths (Derived from live events) */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold text-slate-200">
                      Live User Paths
                    </h3>
                    {liveTransitions.length === 0 ? (
                      <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-xs text-slate-400">
                        Waiting for consecutive user navigation or API events to show active workflow paths.
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {liveTransitions.map((step) => (
                          <button
                            key={step.id}
                            type="button"
                            onClick={() => handleSelectAndFocusNode(step.toNodeId)}
                            className="w-full text-left rounded-lg border border-slate-800 bg-slate-900/75 px-3 py-2 hover:border-sky-500/50 transition-colors"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="flex items-center gap-1.5 min-w-0 font-semibold text-white">
                                <span className="truncate text-slate-300">{step.fromLabel}</span>
                                <ArrowRight className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                                <span className="truncate text-white">{step.toLabel}</span>
                              </span>
                              <span className="shrink-0 text-[10px] font-bold text-sky-300 tabular-nums">
                                {step.count}x
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Live Event Stream */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold text-slate-200">
                        Real-Time Event Stream
                      </h3>
                      <span className="text-[11px] text-slate-400">
                        {snapshot?.recentEvents.length ?? 0} recent
                      </span>
                    </div>
                    {(!snapshot || snapshot.recentEvents.length === 0) ? (
                      <div className="rounded-lg border border-slate-800 bg-slate-900 p-4 text-xs text-slate-400">
                        Navigate across app modules or perform live actions to watch real-time workflow events here.
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {snapshot.recentEvents.map((evt) => (
                          <button
                            key={evt.id}
                            type="button"
                            onClick={() => handleSelectAndFocusNode(evt.nodeId)}
                            className="w-full text-left rounded-lg border border-slate-800 bg-slate-900/75 px-2.5 py-2 hover:border-slate-600 transition-colors"
                          >
                            <div className="flex items-center justify-between gap-2 text-[10px]">
                              <span
                                className={`font-bold uppercase ${
                                  evt.kind === 'error'
                                    ? 'text-rose-300'
                                    : evt.kind === 'ws'
                                    ? 'text-sky-300'
                                    : evt.kind === 'ui'
                                    ? 'text-emerald-300'
                                    : 'text-indigo-300'
                                }`}
                              >
                                {evt.kind}
                                {evt.statusCode ? ` · ${evt.statusCode}` : ''}
                              </span>
                              <span className="text-slate-400 tabular-nums">
                                {new Date(evt.timestamp).toLocaleTimeString()}
                              </span>
                            </div>
                            <div className="mt-0.5 text-xs font-semibold text-white truncate">
                              {evt.nodeLabel}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate tabular-nums">
                              {evt.detail}
                              {typeof evt.latencyMs === 'number' ? ` · ${evt.latencyMs}ms` : ''}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* TAB 2: Selected Function Working Boundary, Controls & Connections */}
              {activeTab === 'controls' && (
                <div>
                  {!selectedNode ? (
                    <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 text-xs text-slate-300 space-y-2">
                      <p className="font-bold text-white">Select any module on the map</p>
                      <p className="text-slate-400 leading-relaxed">
                        Click a module in 3D Map or Simple Map to inspect its working boundary, access controls, real-time load, health warnings, and exact inbound/outbound connections.
                      </p>
                    </div>
                  ) : (
                    (() => {
                      const statusMeta = STATUS_VISUAL_META[selectedNode.status];
                      const boundary = getNodeBoundaryDetails(selectedNode);
                      const rpm = getNodeTrafficPerMin(selectedNode);
                      return (
                        <div className="space-y-3">
                          {/* Module Title & Status */}
                          <div className="rounded-lg border border-slate-700 bg-slate-900 p-3">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-[11px] font-semibold text-sky-300">
                                  {boundary.boundaryName} · {selectedNode.category}
                                </div>
                                <h3 className="text-sm font-bold text-white mt-0.5">
                                  {selectedNode.label}
                                </h3>
                              </div>
                              <span
                                className={`shrink-0 inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-bold ${statusMeta.badgeClass}`}
                              >
                                {selectedNode.status === 'disabled' && <Lock className="h-3 w-3" />}
                                {statusMeta.label}
                              </span>
                            </div>
                            <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                              {selectedNode.description}
                            </p>

                            {/* Direct Actions / Controls */}
                            <div className="mt-3 flex flex-wrap gap-2">
                              {selectedNode.viewTarget && onOpenTarget && (
                                <button
                                  type="button"
                                  onClick={() => onOpenTarget(selectedNode.viewTarget!)}
                                  className="inline-flex items-center gap-1 rounded-md bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-500"
                                >
                                  Open Module <ArrowUpRight className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {selectedNode.functionId && onOpenTarget && (
                                <button
                                  type="button"
                                  onClick={() => onOpenTarget('app_functions')}
                                  className="inline-flex items-center gap-1 rounded-md border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:bg-slate-700"
                                >
                                  Manage Control <ArrowUpRight className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Explicit Working Boundary & Control Scope Card */}
                          <div className="rounded-lg border border-slate-800 bg-slate-900/75 p-3 space-y-2 text-xs">
                            <div className="flex items-center gap-1.5 font-bold text-white">
                              <Shield className="h-3.5 w-3.5 text-emerald-400" />
                              Working Boundary &amp; Control Scope
                            </div>
                            <div className="space-y-1.5 text-[11px]">
                              <div className="flex justify-between gap-2">
                                <span className="text-slate-400">Layer Zone</span>
                                <span className="font-semibold text-white text-right">{boundary.boundaryName}</span>
                              </div>
                              <div className="flex justify-between gap-2">
                                <span className="text-slate-400">Access Rule</span>
                                <span className="font-semibold text-sky-300 text-right">{boundary.accessLabel}</span>
                              </div>
                              <div className="pt-1 border-t border-slate-800 text-slate-300 leading-snug">
                                <span className="text-slate-400">Scope: </span>
                                {boundary.scope}
                              </div>
                              <div className="text-slate-300 leading-snug">
                                <span className="text-slate-400">Controls: </span>
                                {boundary.controls}
                              </div>
                            </div>
                          </div>

                          {/* Live Load Meter */}
                          <div className="rounded-lg border border-slate-800 bg-slate-900/75 p-3 space-y-2.5 tabular-nums">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-white">Live Load</span>
                              <span className="font-bold" style={{ color: statusMeta.textCss }}>
                                {selectedNode.loadScore}% · {selectedNode.inFlightRequests} active
                              </span>
                            </div>
                            <div className="h-2 w-full rounded bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full ${statusMeta.barClass}`}
                                style={{
                                  width:
                                    selectedNode.status === 'disabled'
                                      ? '0%'
                                      : `${Math.max(4, Math.min(100, selectedNode.loadScore))}%`,
                                }}
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-[11px]">
                              <div className="rounded bg-slate-950/80 px-2.5 py-1.5 border border-slate-800">
                                <span className="text-slate-400 block">Traffic / min</span>
                                <span className="font-bold text-white">{rpm}</span>
                              </div>
                              <div className="rounded bg-slate-950/80 px-2.5 py-1.5 border border-slate-800">
                                <span className="text-slate-400 block">Users / Records</span>
                                <span className="font-bold text-white">
                                  {selectedNode.activeUsers} / {selectedNode.entityCount ?? '—'}
                                </span>
                              </div>
                              <div className="rounded bg-slate-950/80 px-2.5 py-1.5 border border-slate-800">
                                <span className="text-slate-400 block">Latency (avg / p95)</span>
                                <span className="font-bold text-sky-300">
                                  {selectedNode.avgLatencyMs} / {selectedNode.p95LatencyMs}ms
                                </span>
                              </div>
                              <div className="rounded bg-slate-950/80 px-2.5 py-1.5 border border-slate-800">
                                <span className="text-slate-400 block">Error Rate</span>
                                <span className={`font-bold ${selectedNode.errorRatePct > 3 ? 'text-rose-300' : 'text-emerald-300'}`}>
                                  {selectedNode.errorRatePct}% ({selectedNode.errorCount})
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Overload / Weak Diagnosis */}
                          {selectedNode.isOverloaded && (
                            <div className="rounded-lg border border-rose-500/50 bg-rose-950/35 p-3 space-y-1 text-xs">
                              <div className="flex items-center gap-1.5 font-bold text-rose-300">
                                <Flame className="h-3.5 w-3.5" /> Overloaded Alert
                              </div>
                              <p className="text-rose-100 leading-snug">
                                {selectedNode.overloadReason || 'High concurrency or latency detected.'}
                              </p>
                            </div>
                          )}

                          {selectedNode.isWeak && (
                            <div className="rounded-lg border border-amber-500/45 bg-amber-950/25 p-3 space-y-1.5 text-xs">
                              <div className="flex items-center gap-1.5 font-bold text-amber-300">
                                <AlertTriangle className="h-3.5 w-3.5" /> Weak Function ({selectedNode.weakSeverity})
                              </div>
                              {selectedNode.weakReasons.map((r, i) => (
                                <p key={i} className="text-amber-100 leading-snug">
                                  • {r}
                                </p>
                              ))}
                              {selectedNode.remediation && (
                                <p className="pt-1 border-t border-amber-500/20 text-emerald-300 leading-snug">
                                  Fix: {selectedNode.remediation}
                                </p>
                              )}
                            </div>
                          )}

                          {/* Interactive Connected Workflow List */}
                          <div className="rounded-lg border border-slate-800 bg-slate-900/75 p-3 space-y-2">
                            <h4 className="text-xs font-bold text-slate-200">
                              Connected Links ({selectedNodeEdges.inbound.length + selectedNodeEdges.outbound.length})
                            </h4>
                            {selectedNodeEdges.inbound.length === 0 && selectedNodeEdges.outbound.length === 0 ? (
                              <p className="text-xs text-slate-400">No direct connections mapped.</p>
                            ) : (
                              <div className="space-y-1.5">
                                {selectedNodeEdges.inbound.map((edge) => {
                                  const fromNode = nodeLookup.get(edge.from);
                                  return (
                                    <button
                                      key={edge.id}
                                      type="button"
                                      onClick={() => handleSelectAndFocusNode(edge.from)}
                                      className="w-full flex items-center justify-between gap-2 rounded-md border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-[11px] hover:border-sky-500/50"
                                    >
                                      <span className="truncate text-slate-200">
                                        <span className="text-sky-400 font-bold">IN</span> · {fromNode?.shortLabel || edge.from} ({edge.label})
                                      </span>
                                      <span className="shrink-0 font-semibold text-sky-300 tabular-nums">
                                        {edge.packetsPerMin}/m
                                      </span>
                                    </button>
                                  );
                                })}
                                {selectedNodeEdges.outbound.map((edge) => {
                                  const toNode = nodeLookup.get(edge.to);
                                  return (
                                    <button
                                      key={edge.id}
                                      type="button"
                                      onClick={() => handleSelectAndFocusNode(edge.to)}
                                      className="w-full flex items-center justify-between gap-2 rounded-md border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-[11px] hover:border-emerald-500/50"
                                    >
                                      <span className="truncate text-slate-200">
                                        <span className="text-emerald-400 font-bold">OUT</span> · {toNode?.shortLabel || edge.to} ({edge.label})
                                      </span>
                                      <span className="shrink-0 font-semibold text-emerald-300 tabular-nums">
                                        {edge.packetsPerMin}/m
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()
                  )}
                </div>
              )}

              {/* TAB 3: Overloaded & Weak Issues */}
              {activeTab === 'issues' && (
                <>
                  <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-800 bg-slate-900/75 p-2.5 text-center tabular-nums">
                    <div>
                      <div className="text-[10px] text-slate-400">Requests</div>
                      <div className="text-sm font-bold text-white">{snapshot?.totalRequestsTracked ?? 0}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Loop Lag</div>
                      <div className="text-sm font-bold text-sky-300">{snapshot?.eventLoopLagMs ?? 0}ms</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Memory</div>
                      <div className="text-sm font-bold text-emerald-300">{snapshot?.serverMemoryMb ?? 0} MB</div>
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-rose-300">
                      <Flame className="h-3.5 w-3.5" /> Overloaded ({overloadCount})
                    </h3>
                    {overloadCount === 0 ? (
                      <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3 text-xs text-emerald-300">
                        No module is currently overloaded.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {snapshot!.overloadedNodes.map((alert) => (
                          <div
                            key={alert.id}
                            className="rounded-lg border border-rose-500/45 bg-rose-950/30 p-3 space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="text-xs font-bold text-white">{alert.label}</div>
                                <div className="text-[11px] text-rose-200">{alert.reason}</div>
                              </div>
                              <span className="shrink-0 rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                                {alert.loadScore}%
                              </span>
                            </div>
                            <div className="flex items-center gap-3 text-[11px] text-slate-300 tabular-nums">
                              <span>{alert.hitsLastMinute} rpm</span>
                              <span>{alert.inFlightRequests} active</span>
                              <span>p95 {alert.p95LatencyMs}ms</span>
                            </div>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleSelectAndFocusNode(alert.id)}
                                className="rounded-md bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-500"
                              >
                                Locate &amp; Inspect
                              </button>
                              {alert.viewTarget && onOpenTarget && (
                                <button
                                  type="button"
                                  onClick={() => onOpenTarget(alert.viewTarget!)}
                                  className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-800"
                                >
                                  Open <ArrowUpRight className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-amber-300">
                      <AlertTriangle className="h-3.5 w-3.5" /> Weak Functions ({weakCount})
                    </h3>
                    {weakCount === 0 ? (
                      <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-xs text-slate-400">
                        All modules are operating normally without weak warnings.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {snapshot!.weakFunctions.map((weak) => (
                          <div
                            key={weak.id}
                            className="rounded-lg border border-amber-500/40 bg-slate-900 p-3 space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="text-xs font-bold text-white">{weak.label}</div>
                                <div className="text-[11px] text-slate-400 tabular-nums">
                                  Health {weak.healthScorePct}% · {weak.metrics.hitsTotal} hits · {weak.metrics.errorRatePct}% err
                                </div>
                              </div>
                              <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                                {weak.severity}
                              </span>
                            </div>
                            <ul className="space-y-1 text-[11px] text-amber-100">
                              {weak.reasons.map((r, i) => (
                                <li key={i}>• {r}</li>
                              ))}
                            </ul>
                            <p className="rounded bg-slate-950 px-2.5 py-1.5 text-[11px] text-slate-300 border border-slate-800">
                              <strong className="text-emerald-300">Fix:</strong> {weak.recommendation}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => handleSelectAndFocusNode(weak.id)}
                                className="rounded-md bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-amber-400"
                              >
                                Locate &amp; Inspect
                              </button>
                              {weak.functionId && onOpenTarget && (
                                <button
                                  type="button"
                                  onClick={() => onOpenTarget('app_functions')}
                                  className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-800"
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

              {/* TAB 4: Most Used / Top Load */}
              {activeTab === 'most_used' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                      <TrendingUp className="h-3.5 w-3.5" /> Most Used Functions
                    </h3>
                    <span className="text-[11px] text-slate-400">Live traffic share</span>
                  </div>

                  {(!snapshot || snapshot.mostUsed.length === 0) ? (
                    <div className="rounded-lg border border-slate-800 bg-slate-900 p-4 text-xs text-slate-400">
                      No module usage recorded yet. Navigate across app views to populate live distribution.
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
                            : 'border-slate-800 bg-slate-900/75 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-white truncate">
                            {idx + 1}. {item.label}
                          </span>
                          <span className="font-bold text-emerald-300 tabular-nums shrink-0">
                            {item.sharePct}%
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded bg-slate-800">
                          <div
                            className="h-full bg-emerald-400"
                            style={{ width: `${Math.max(4, item.sharePct)}%` }}
                          />
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
                          <span>{item.totalTraffic} total</span>
                          <span>{item.hitsLastMinute + item.clientViewsLastMinute}/min</span>
                          <span>{item.avgLatencyMs}ms</span>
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
