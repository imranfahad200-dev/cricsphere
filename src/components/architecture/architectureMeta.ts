import type {
  ArchitectureLayer,
  ArchitectureNodeTelemetry,
  ArchitectureTelemetrySnapshot,
  NodeHealthStatus,
} from '../../types/architecture';

export interface LayerBoundarySpec {
  id: ArchitectureLayer;
  order: number;
  title: string;
  shortTitle: string;
  boundaryScope: string;
  controlSummary: string;
  colorHex: number;
  colorCss: string;
  bgTintCss: string;
  borderCss: string;
}

export const LAYER_BOUNDARY_SPECS: Record<ArchitectureLayer, LayerBoundarySpec> = {
  client_ui: {
    id: 'client_ui',
    order: 1,
    title: '01. Client UI',
    shortTitle: 'Client UI',
    boundaryScope: 'User screens, navigation & input capture',
    controlSummary: 'Route guards, view visibility & device layout',
    colorHex: 0x06b6d4,
    colorCss: '#22d3ee',
    bgTintCss: 'rgba(6, 182, 212, 0.08)',
    borderCss: 'rgba(34, 211, 238, 0.35)',
  },
  app_modules: {
    id: 'app_modules',
    order: 2,
    title: '02. App Modules',
    shortTitle: 'App Modules',
    boundaryScope: 'Feature logic, scoring, broadcast, ads & admin tools',
    controlSummary: 'Feature flags, RBAC roles & module lock/unlock',
    colorHex: 0x10b981,
    colorCss: '#34d399',
    bgTintCss: 'rgba(16, 185, 129, 0.08)',
    borderCss: 'rgba(52, 211, 153, 0.35)',
  },
  api_gateway: {
    id: 'api_gateway',
    order: 3,
    title: '03. API & Auth Core',
    shortTitle: 'API & Auth',
    boundaryScope: 'HTTP endpoints, identity checks & permission enforcement',
    controlSummary: 'Session verification, hierarchy checks & rate protection',
    colorHex: 0x6366f1,
    colorCss: '#818cf8',
    bgTintCss: 'rgba(99, 102, 241, 0.09)',
    borderCss: 'rgba(129, 140, 248, 0.38)',
  },
  realtime_engine: {
    id: 'realtime_engine',
    order: 4,
    title: '04. Real-Time Engine',
    shortTitle: 'Real-Time',
    boundaryScope: 'Live WebSocket streams, scoreboard push & telemetry feed',
    controlSummary: 'Socket auth, channel broadcast & reconnect pacing',
    colorHex: 0x38bdf8,
    colorCss: '#38bdf8',
    bgTintCss: 'rgba(56, 189, 248, 0.08)',
    borderCss: 'rgba(56, 189, 248, 0.38)',
  },
  data_persistence: {
    id: 'data_persistence',
    order: 5,
    title: '05. Data Stores',
    shortTitle: 'Data Stores',
    boundaryScope: 'Persistent records, media, referrals & audit storage',
    controlSummary: 'Schema validation, state recovery & backup hygiene',
    colorHex: 0xa855f7,
    colorCss: '#c084fc',
    bgTintCss: 'rgba(168, 85, 247, 0.08)',
    borderCss: 'rgba(192, 132, 252, 0.35)',
  },
};

export const ORDERED_LAYERS: ArchitectureLayer[] = [
  'client_ui',
  'app_modules',
  'api_gateway',
  'realtime_engine',
  'data_persistence',
];

export interface StatusVisualMeta {
  label: string;
  shortLabel: string;
  colorHex: number;
  emissiveHex: number;
  textCss: string;
  badgeClass: string;
  barClass: string;
}

export const STATUS_VISUAL_META: Record<NodeHealthStatus, StatusVisualMeta> = {
  healthy: {
    label: 'Healthy',
    shortLabel: 'OK',
    colorHex: 0x10b981,
    emissiveHex: 0x059669,
    textCss: '#34d399',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    barClass: 'bg-emerald-400',
  },
  busy: {
    label: 'High Load',
    shortLabel: 'BUSY',
    colorHex: 0x38bdf8,
    emissiveHex: 0x0284c7,
    textCss: '#38bdf8',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
    barClass: 'bg-sky-400',
  },
  weak: {
    label: 'Weak',
    shortLabel: 'WEAK',
    colorHex: 0xf59e0b,
    emissiveHex: 0xd97706,
    textCss: '#fbbf24',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/50',
    barClass: 'bg-amber-400',
  },
  overloaded: {
    label: 'Overloaded',
    shortLabel: 'OVERLOAD',
    colorHex: 0xef4444,
    emissiveHex: 0xdc2626,
    textCss: '#f87171',
    badgeClass: 'bg-rose-500/25 text-rose-200 border-rose-500/60',
    barClass: 'bg-rose-500',
  },
  disabled: {
    label: 'Locked',
    shortLabel: 'LOCKED',
    colorHex: 0x64748b,
    emissiveHex: 0x1e293b,
    textCss: '#94a3b8',
    badgeClass: 'bg-slate-700/60 text-slate-300 border-slate-600',
    barClass: 'bg-slate-500',
  },
};

export function getNodeTrafficPerMin(node: ArchitectureNodeTelemetry): number {
  return node.hitsLastMinute + node.clientViewsLastMinute;
}

export function getNodeBoundaryDetails(node: ArchitectureNodeTelemetry): {
  boundaryName: string;
  scope: string;
  accessLabel: string;
  controls: string;
} {
  const layerSpec = LAYER_BOUNDARY_SPECS[node.layer];
  const accessLabel =
    node.status === 'disabled'
      ? 'Locked by Admin'
      : node.accessLevel
      ? node.accessLevel
      : node.layer === 'api_gateway' || node.layer === 'data_persistence'
      ? 'Server Protected'
      : 'Role Scoped';

  return {
    boundaryName: layerSpec.shortTitle,
    scope: layerSpec.boundaryScope,
    accessLabel,
    controls: layerSpec.controlSummary,
  };
}

export interface LiveWorkflowStep {
  id: string;
  fromNodeId: string;
  fromLabel: string;
  toNodeId: string;
  toLabel: string;
  kind: 'api' | 'ui' | 'error' | 'ws';
  timestamp: string;
  count: number;
}

/**
 * Derives real user-flow transitions strictly from the live recentEvents stream.
 */
export function deriveLiveWorkflowTransitions(
  snapshot: ArchitectureTelemetrySnapshot | null
): LiveWorkflowStep[] {
  if (!snapshot || !snapshot.recentEvents || snapshot.recentEvents.length < 2) {
    return [];
  }

  const events = snapshot.recentEvents; // newest first
  const grouped = new Map<string, LiveWorkflowStep>();

  for (let i = 0; i < events.length - 1; i++) {
    const newer = events[i];
    const older = events[i + 1];
    if (!newer || !older || newer.nodeId === older.nodeId) continue;

    const key = `${older.nodeId}→${newer.nodeId}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      grouped.set(key, {
        id: key,
        fromNodeId: older.nodeId,
        fromLabel: older.nodeLabel,
        toNodeId: newer.nodeId,
        toLabel: newer.nodeLabel,
        kind: newer.kind,
        timestamp: newer.timestamp,
        count: 1,
      });
    }
  }

  return Array.from(grouped.values()).slice(0, 6);
}
