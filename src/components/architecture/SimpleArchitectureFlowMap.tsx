import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Flame,
  Lock,
  Shield,
} from 'lucide-react';
import type {
  ArchitectureLayer,
  ArchitectureNodeTelemetry,
  ArchitectureTelemetrySnapshot,
} from '../../types/architecture';
import {
  LAYER_BOUNDARY_SPECS,
  ORDERED_LAYERS,
  STATUS_VISUAL_META,
  getNodeTrafficPerMin,
} from './architectureMeta';

interface SimpleArchitectureFlowMapProps {
  snapshot: ArchitectureTelemetrySnapshot | null;
  selectedNodeId: string | null;
  layerFilter: ArchitectureLayer | 'all';
  onlyIssuesMode: boolean;
  isolateConnections: boolean;
  onSelectNode: (nodeId: string | null) => void;
  onOpenTarget?: (target: string) => void;
}

interface ComputedSvgEdge {
  id: string;
  from: string;
  to: string;
  path: string;
  stress: 'normal' | 'heavy' | 'overloaded' | 'error';
  active: boolean;
  packetsPerMin: number;
  isHighlighted: boolean;
  isInbound: boolean;
  isDimmed: boolean;
}

export const SimpleArchitectureFlowMap: React.FC<SimpleArchitectureFlowMapProps> = ({
  snapshot,
  selectedNodeId,
  layerFilter,
  onlyIssuesMode,
  isolateConnections,
  onSelectNode,
  onOpenTarget,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [layoutVersion, setLayoutVersion] = useState(0);

  const visibleNodesByLayer = useMemo(() => {
    const map = new Map<ArchitectureLayer, ArchitectureNodeTelemetry[]>();
    ORDERED_LAYERS.forEach((l) => map.set(l, []));
    if (!snapshot) return map;

    for (const node of snapshot.nodes) {
      if (layerFilter !== 'all' && node.layer !== layerFilter) continue;
      if (onlyIssuesMode && !node.isOverloaded && !node.isWeak && node.status !== 'disabled') continue;
      const list = map.get(node.layer);
      if (list) list.push(node);
    }
    return map;
  }, [snapshot, layerFilter, onlyIssuesMode]);

  const registerNodeRef = useCallback((id: string, el: HTMLButtonElement | null) => {
    if (el) {
      nodeRefs.current.set(id, el);
    } else {
      nodeRefs.current.delete(id);
    }
  }, []);

  // Recompute crisp SVG connector curves when size or filtered layout changes
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setLayoutVersion((v) => v + 1));
    ro.observe(el);
    const timer = window.setTimeout(() => setLayoutVersion((v) => v + 1), 60);
    return () => {
      ro.disconnect();
      window.clearTimeout(timer);
    };
  }, [snapshot, layerFilter, onlyIssuesMode]);

  const activeFocusId = hoveredNodeId || selectedNodeId;

  const connectedNodeIds = useMemo(() => {
    const set = new Set<string>();
    if (!snapshot || !activeFocusId) return set;
    set.add(activeFocusId);
    for (const edge of snapshot.edges) {
      if (edge.from === activeFocusId || edge.to === activeFocusId) {
        set.add(edge.from);
        set.add(edge.to);
      }
    }
    return set;
  }, [snapshot, activeFocusId]);

  const svgGeometry = useMemo(() => {
    const container = containerRef.current;
    if (!container || !snapshot || layoutVersion < 0) {
      return { width: 0, height: 0, edges: [] as ComputedSvgEdge[] };
    }

    const baseRect = container.getBoundingClientRect();
    const edges: ComputedSvgEdge[] = [];
    const useIsolation = Boolean(activeFocusId && isolateConnections);

    for (const edge of snapshot.edges) {
      const fromEl = nodeRefs.current.get(edge.from);
      const toEl = nodeRefs.current.get(edge.to);
      if (!fromEl || !toEl) continue;

      const r1 = fromEl.getBoundingClientRect();
      const r2 = toEl.getBoundingClientRect();

      const x1 = r1.left - baseRect.left + r1.width / 2;
      const y1 = r1.top - baseRect.top + r1.height / 2;
      const x2 = r2.left - baseRect.left + r2.width / 2;
      const y2 = r2.top - baseRect.top + r2.height / 2;

      const isSameRow = Math.abs(y1 - y2) < 48;
      let path: string;
      if (isSameRow) {
        const arc = Math.min(48, Math.max(24, Math.abs(x2 - x1) * 0.18));
        const mx = (x1 + x2) / 2;
        const my = Math.min(y1, y2) - arc;
        path = `M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`;
      } else {
        const startY = y1 < y2 ? r1.bottom - baseRect.top : r1.top - baseRect.top;
        const endY = y1 < y2 ? r2.top - baseRect.top : r2.bottom - baseRect.top;
        const midY = (startY + endY) / 2;
        path = `M ${x1} ${startY} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${endY}`;
      }

      const isConnected = Boolean(activeFocusId && (edge.from === activeFocusId || edge.to === activeFocusId));
      edges.push({
        id: edge.id,
        from: edge.from,
        to: edge.to,
        path,
        stress: edge.stress,
        active: edge.active,
        packetsPerMin: edge.packetsPerMin,
        isHighlighted: isConnected,
        isInbound: Boolean(activeFocusId && edge.to === activeFocusId),
        isDimmed: useIsolation && !isConnected,
      });
    }

    return {
      width: Math.ceil(container.scrollWidth),
      height: Math.ceil(container.scrollHeight),
      edges,
    };
  }, [snapshot, layoutVersion, activeFocusId, isolateConnections]);

  const populatedLayers = ORDERED_LAYERS.filter(
    (layer) => (visibleNodesByLayer.get(layer)?.length || 0) > 0
  );

  if (!snapshot) {
    return (
      <div className="flex h-full items-center justify-center bg-[#09111f] text-sm text-slate-400">
        Loading live architecture flow...
      </div>
    );
  }

  if (populatedLayers.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-[#09111f] p-6 text-center">
        <p className="text-sm font-bold text-white">No functions match the current filter</p>
        <p className="mt-1 text-xs text-slate-400">
          Turn off Issues Only or choose All Layers to see the full workflow map.
        </p>
      </div>
    );
  }

  return (
    <div
      className="h-full w-full overflow-y-auto bg-[#09111f] px-3 py-4 sm:px-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onSelectNode(null);
      }}
    >
      <div ref={containerRef} className="relative mx-auto max-w-[1320px] space-y-5 pb-10">
        {/* Crisp High-Contrast SVG Connection Layer */}
        {svgGeometry.width > 0 && svgGeometry.height > 0 && (
          <svg
            className="pointer-events-none absolute inset-0 z-0 overflow-visible"
            width={svgGeometry.width}
            height={svgGeometry.height}
          >
            {svgGeometry.edges.map((e) => {
              const stroke =
                e.stress === 'overloaded'
                  ? '#f87171'
                  : e.stress === 'error'
                  ? '#fb7185'
                  : e.isHighlighted
                  ? e.isInbound
                    ? '#38bdf8'
                    : '#34d399'
                  : e.stress === 'heavy'
                  ? '#fbbf24'
                  : '#38bdf8';
              const strokeWidth = e.isHighlighted
                ? 2.8
                : e.stress === 'overloaded' || e.stress === 'error'
                ? 2.4
                : 1.5;
              const opacity = e.isDimmed ? 0.08 : e.isHighlighted ? 0.96 : e.active ? 0.42 : 0.18;

              return (
                <path
                  key={e.id}
                  d={e.path}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                  strokeOpacity={opacity}
                  strokeDasharray={e.isHighlighted || e.stress === 'overloaded' ? '7 5' : undefined}
                  strokeLinecap="round"
                />
              );
            })}
          </svg>
        )}

        {/* 5 Stratified Working Boundary Swimlanes */}
        {populatedLayers.map((layer) => {
          const spec = LAYER_BOUNDARY_SPECS[layer];
          const nodes = visibleNodesByLayer.get(layer) || [];
          const overloadInLayer = nodes.filter((n) => n.isOverloaded).length;
          const weakInLayer = nodes.filter((n) => n.isWeak).length;

          const borderColor =
            overloadInLayer > 0
              ? 'border-rose-500/55'
              : weakInLayer > 0
              ? 'border-amber-500/45'
              : 'border-slate-700/80';

          return (
            <section
              key={layer}
              className={`relative z-10 rounded-xl border ${borderColor} bg-[#0e192d]/92 p-3.5 sm:p-4`}
            >
              {/* Working Boundary Header */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: spec.colorCss }}
                    />
                    <h3 className="text-sm font-bold text-white">{spec.title}</h3>
                    <span className="hidden sm:inline text-xs text-slate-400">
                      · {spec.boundaryScope}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-400 flex items-center gap-1.5">
                    <Shield className="h-3 w-3 text-slate-500 shrink-0" />
                    <span>Control boundary: {spec.controlSummary}</span>
                  </p>
                </div>

                <div className="flex items-center gap-3 text-[11px] font-semibold tabular-nums">
                  {overloadInLayer > 0 && (
                    <span className="inline-flex items-center gap-1 text-rose-300">
                      <Flame className="h-3.5 w-3.5" /> {overloadInLayer} Overloaded
                    </span>
                  )}
                  {weakInLayer > 0 && (
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <AlertTriangle className="h-3.5 w-3.5" /> {weakInLayer} Weak
                    </span>
                  )}
                  <span className="text-slate-400">{nodes.length} modules</span>
                </div>
              </div>

              {/* Function Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {nodes.map((node) => {
                  const statusMeta = STATUS_VISUAL_META[node.status];
                  const isSelected = selectedNodeId === node.id;
                  const isDimmed = Boolean(
                    activeFocusId && isolateConnections && !connectedNodeIds.has(node.id)
                  );
                  const rpm = getNodeTrafficPerMin(node);

                  return (
                    <button
                      key={node.id}
                      ref={(el) => registerNodeRef(node.id, el)}
                      type="button"
                      onMouseEnter={() => setHoveredNodeId(node.id)}
                      onMouseLeave={() => setHoveredNodeId(null)}
                      onClick={() => onSelectNode(isSelected ? null : node.id)}
                      className={`group text-left rounded-lg border p-3 transition-all ${
                        isSelected
                          ? 'border-sky-400 bg-slate-900 ring-1 ring-sky-400/50'
                          : node.isOverloaded
                          ? 'border-rose-500/60 bg-rose-950/35 hover:border-rose-400'
                          : node.isWeak
                          ? 'border-amber-500/50 bg-amber-950/20 hover:border-amber-400'
                          : 'border-slate-700/80 bg-[#111e34] hover:border-slate-500'
                      } ${isDimmed ? 'opacity-35' : 'opacity-100'}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{node.label}</div>
                          <div className="text-[11px] text-slate-400 truncate mt-0.5">
                            {node.accessLevel || node.category}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-bold ${statusMeta.badgeClass}`}
                        >
                          {node.status === 'disabled' && <Lock className="h-2.5 w-2.5" />}
                          {node.status === 'overloaded' && <Flame className="h-2.5 w-2.5" />}
                          {node.status === 'weak' && <AlertTriangle className="h-2.5 w-2.5" />}
                          {statusMeta.shortLabel}
                        </span>
                      </div>

                      {/* Clear Load Meter */}
                      <div className="mt-2.5">
                        <div className="flex items-center justify-between text-[11px] tabular-nums mb-1">
                          <span className="text-slate-400">Load</span>
                          <span
                            className={`font-bold ${
                              node.isOverloaded
                                ? 'text-rose-300'
                                : node.isWeak
                                ? 'text-amber-300'
                                : 'text-slate-200'
                            }`}
                          >
                            {node.loadScore}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full transition-all ${statusMeta.barClass}`}
                            style={{
                              width:
                                node.status === 'disabled'
                                  ? '0%'
                                  : `${Math.max(4, Math.min(100, node.loadScore))}%`,
                            }}
                          />
                        </div>
                      </div>

                      {/* Compact real-time telemetry figures */}
                      <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-300 tabular-nums">
                        <span>{rpm}/min</span>
                        <span>{node.avgLatencyMs}ms</span>
                        <span className={node.errorRatePct > 3 ? 'text-rose-300 font-semibold' : ''}>
                          {node.errorRatePct}% err
                        </span>
                      </div>

                      {/* Direct Reason if Weak or Overloaded */}
                      {node.isOverloaded && node.overloadReason && (
                        <p className="mt-2 rounded bg-rose-500/15 px-2 py-1 text-[10px] text-rose-200 leading-snug">
                          {node.overloadReason}
                        </p>
                      )}
                      {!node.isOverloaded && node.isWeak && node.weakReasons[0] && (
                        <p className="mt-2 rounded bg-amber-500/15 px-2 py-1 text-[10px] text-amber-200 leading-snug">
                          {node.weakReasons[0]}
                        </p>
                      )}

                      {node.viewTarget && onOpenTarget && (
                        <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px]">
                          <span className="text-slate-400">
                            {node.inFlightRequests} active · {node.activeUsers} users
                          </span>
                          <span
                            role="button"
                            tabIndex={0}
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenTarget(node.viewTarget!);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                e.stopPropagation();
                                onOpenTarget(node.viewTarget!);
                              }
                            }}
                            className="inline-flex items-center gap-0.5 font-bold text-sky-300 hover:text-sky-200"
                          >
                            Open <ArrowUpRight className="h-3 w-3" />
                          </span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}

        {/* Compact Flow Guide */}
        <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-400 pt-1">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-5 bg-sky-400" /> Inbound connection
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-5 bg-emerald-400" /> Outbound connection
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-5 bg-amber-400" /> Heavy / Weak
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-5 bg-rose-400" /> Overloaded / Error
          </span>
        </div>
      </div>
    </div>
  );
};
