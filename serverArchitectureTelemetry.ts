import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { loadAppFunctionsRegistry, resolveFunctionIdForApiRequest } from './serverAppFunctionsService';
import type {
  ArchitectureLayer,
  ArchitectureNodeTelemetry,
  ArchitectureTelemetrySnapshot,
  ArchitectureWorkflowEdge,
  DiagnosticSeverity,
  MostUsedFunctionSummary,
  NodeHealthStatus,
  OverloadedFunctionAlert,
  TelemetryStreamEvent,
  WeakFunctionDiagnostic,
} from './src/types/architecture';

const DATA_DIR = path.join(process.cwd(), 'data');
const TELEMETRY_FILE = path.join(DATA_DIR, 'telemetry_stats.json');

const WINDOW_MS = 60_000;
const MAX_SAMPLE_TIMESTAMPS = 400;
const MAX_LATENCY_SAMPLES = 150;
const MAX_RECENT_EVENTS = 60;

interface NodeRuntimeCounters {
  hitsTotal: number;
  clientViewsTotal: number;
  errorCountTotal: number;
  latencySumMs: number;
  latencyCount: number;
  maxLatencyMs: number;
  inFlightRequests: number;
  lastActiveAt?: string;
  recentHitTimes: number[];
  recentClientViewTimes: number[];
  recentErrorTimes: number[];
  recentLatencies: number[];
  activeSessionIds: Map<string, number>;
}

interface PersistedNodeCounters {
  hitsTotal: number;
  clientViewsTotal: number;
  errorCountTotal: number;
  latencySumMs: number;
  latencyCount: number;
  maxLatencyMs: number;
  lastActiveAt?: string;
}

interface PersistedTelemetryStore {
  version: number;
  updatedAt: string;
  nodes: Record<string, PersistedNodeCounters>;
}

interface NodeBlueprint {
  id: string;
  label: string;
  shortLabel: string;
  layer: ArchitectureLayer;
  category: string;
  description: string;
  viewTarget?: string;
  functionId?: string;
  accessLevel?: string;
}

export interface ServerEntitySnapshotContext {
  activeSessionsCount: number;
  registeredUsersCount: number;
  matchesCount: number;
  liveMatchesCount: number;
  tournamentsCount: number;
  teamsCount: number;
  boardsCount: number;
  playersCount: number;
  adCampaignsCount: number;
  paymentsCount: number;
  securityEventsCount: number;
  activeWsClients: {
    broadcast: number;
    matchScorer: number;
    research: number;
    telemetry: number;
  };
  hasGeminiApiKey: boolean;
}

const CORE_BLUEPRINTS: NodeBlueprint[] = [
  {
    id: 'client_web_spa',
    label: 'Web & Mobile SPA Shell',
    shortLabel: 'Web / PWA',
    layer: 'client_ui',
    category: 'CLIENT_ENTRY',
    description: 'Responsive React client shell, Home Command Center, and offline PWA sync.',
    viewTarget: 'workspace',
  },
  {
    id: 'client_scoring_console',
    label: 'Interactive Scoring Console',
    shortLabel: 'Scorer UI',
    layer: 'client_ui',
    category: 'CLIENT_ENTRY',
    description: 'Live ball-by-ball scorer surface dispatching scoring mutations & co-scorer sync.',
    viewTarget: 'live_match',
  },
  {
    id: 'client_public_scoreboard',
    label: 'Public Scorecards & Boards',
    shortLabel: 'Public View',
    layer: 'client_ui',
    category: 'CLIENT_ENTRY',
    description: 'Shareable spectator scorecards, board portals, and tournament standings.',
    viewTarget: 'public_scoreboard',
  },
  {
    id: 'client_broadcast_obs',
    label: 'OBS / vMix Broadcast Feed',
    shortLabel: 'OBS Feed',
    layer: 'client_ui',
    category: 'CLIENT_ENTRY',
    description: '60fps transparent browser-source graphics and stadium ground displays.',
    viewTarget: 'broadcast_center',
  },
  {
    id: 'core_api_gateway',
    label: 'Express API & Policy Gateway',
    shortLabel: 'API Gateway',
    layer: 'api_gateway',
    category: 'CORE_INFRA',
    description: 'Central REST router enforcing function controls, validation, and rate policies.',
  },
  {
    id: 'core_auth_gateway',
    label: 'Authentication & Session Engine',
    shortLabel: 'Auth Guard',
    layer: 'api_gateway',
    category: 'CORE_INFRA',
    description: 'PBKDF2 passwords, OTP, passkeys, trusted device ECDSA, and persistent sessions.',
  },
  {
    id: 'core_realtime_ws',
    label: 'WebSocket Real-Time Multiplexer',
    shortLabel: 'WS Engine',
    layer: 'realtime_engine',
    category: 'REALTIME',
    description: 'Concurrent WebSocket rooms for broadcast overlays, co-scorers, AI research & telemetry.',
  },
  {
    id: 'store_cricket_data',
    label: 'Match, Board & League Store',
    shortLabel: 'Cricket DB',
    layer: 'data_persistence',
    category: 'PERSISTENCE',
    description: 'Atomic JSON stores for live matches, balls, boards, tournaments, teams, and players.',
  },
  {
    id: 'store_users_auth',
    label: 'Identity, Billing & Audit Store',
    shortLabel: 'Users & Vault',
    layer: 'data_persistence',
    category: 'PERSISTENCE',
    description: 'Persisted user identities, sessions, payments, ad campaigns, and security logs.',
  },
  {
    id: 'store_ai_registry',
    label: 'AI Memory & Functions Config',
    shortLabel: 'Config & AI DB',
    layer: 'data_persistence',
    category: 'PERSISTENCE',
    description: 'App functions lock ledger, global themes, bowling vision & coach knowledge store.',
  },
];

function shortModuleLabel(name: string, id: string): string {
  const map: Record<string, string> = {
    fn_home_workspace: 'Home Hub',
    fn_live_match: 'Live Scoring',
    fn_matches_center: 'Matches',
    fn_tournaments: 'Tournaments',
    fn_team_registration: 'Teams',
    fn_cricket_boards: 'Boards',
    fn_academy_players: 'Players',
    fn_training_sessions: 'Training',
    fn_ai_coach: 'AI Coach',
    fn_broadcast_center: 'Broadcast',
    fn_live_advertising: 'Ads Hub',
    fn_payments_billing: 'Payments',
    fn_notifications: 'Alerts',
    fn_global_themes: 'Themes',
    fn_security_center: 'Security',
    fn_ai_command_center: 'AI Fleet',
    fn_app_functions: 'Functions',
  };
  if (map[id]) return map[id];
  return name.length > 14 ? `${name.slice(0, 13)}…` : name;
}

class ArchitectureTelemetryService {
  private counters = new Map<string, NodeRuntimeCounters>();
  private recentEvents: TelemetryStreamEvent[] = [];
  private listeners = new Set<() => void>();
  private persistTimer: ReturnType<typeof setTimeout> | null = null;
  private notifyTimer: ReturnType<typeof setTimeout> | null = null;
  private eventLoopLagMs = 0;

  constructor() {
    this.loadPersisted();
    this.startEventLoopLagMonitor();
  }

  private startEventLoopLagMonitor() {
    let lastTick = performance.now();
    const interval = setInterval(() => {
      const now = performance.now();
      const expected = 500;
      const lag = Math.max(0, now - lastTick - expected);
      // Exponential moving average so single GC spike doesn't stick permanently
      this.eventLoopLagMs = Number((this.eventLoopLagMs * 0.65 + lag * 0.35).toFixed(2));
      lastTick = now;
    }, 500);
    if (typeof interval.unref === 'function') {
      interval.unref();
    }
  }

  private getOrCreateCounter(nodeId: string): NodeRuntimeCounters {
    let c = this.counters.get(nodeId);
    if (!c) {
      c = {
        hitsTotal: 0,
        clientViewsTotal: 0,
        errorCountTotal: 0,
        latencySumMs: 0,
        latencyCount: 0,
        maxLatencyMs: 0,
        inFlightRequests: 0,
        recentHitTimes: [],
        recentClientViewTimes: [],
        recentErrorTimes: [],
        recentLatencies: [],
        activeSessionIds: new Map<string, number>(),
      };
      this.counters.set(nodeId, c);
    }
    return c;
  }

  private loadPersisted() {
    try {
      if (!fs.existsSync(TELEMETRY_FILE)) return;
      const raw = fs.readFileSync(TELEMETRY_FILE, 'utf-8');
      if (!raw.trim()) return;
      const parsed = JSON.parse(raw) as Partial<PersistedTelemetryStore>;
      if (!parsed?.nodes || typeof parsed.nodes !== 'object') return;
      for (const [nodeId, data] of Object.entries(parsed.nodes)) {
        if (!data || typeof data !== 'object') continue;
        const c = this.getOrCreateCounter(nodeId);
        c.hitsTotal = Number(data.hitsTotal) || 0;
        c.clientViewsTotal = Number(data.clientViewsTotal) || 0;
        c.errorCountTotal = Number(data.errorCountTotal) || 0;
        c.latencySumMs = Number(data.latencySumMs) || 0;
        c.latencyCount = Number(data.latencyCount) || 0;
        c.maxLatencyMs = Number(data.maxLatencyMs) || 0;
        c.lastActiveAt = typeof data.lastActiveAt === 'string' ? data.lastActiveAt : undefined;
      }
    } catch {
      // Ignore corrupt telemetry file
    }
  }

  private schedulePersist() {
    if (this.persistTimer) return;
    this.persistTimer = setTimeout(() => {
      this.persistTimer = null;
      this.flushPersist();
    }, 2500);
    if (typeof this.persistTimer.unref === 'function') {
      this.persistTimer.unref();
    }
  }

  public flushPersist() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const nodesObj: Record<string, PersistedNodeCounters> = {};
      for (const [nodeId, c] of this.counters.entries()) {
        nodesObj[nodeId] = {
          hitsTotal: c.hitsTotal,
          clientViewsTotal: c.clientViewsTotal,
          errorCountTotal: c.errorCountTotal,
          latencySumMs: c.latencySumMs,
          latencyCount: c.latencyCount,
          maxLatencyMs: c.maxLatencyMs,
          lastActiveAt: c.lastActiveAt,
        };
      }
      const payload: PersistedTelemetryStore = {
        version: 1,
        updatedAt: new Date().toISOString(),
        nodes: nodesObj,
      };
      const tmp = `${TELEMETRY_FILE}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(payload, null, 2), 'utf-8');
      fs.renameSync(tmp, TELEMETRY_FILE);
    } catch {
      // Best effort persistence
    }
  }

  public subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  private scheduleNotify() {
    if (this.notifyTimer) return;
    this.notifyTimer = setTimeout(() => {
      this.notifyTimer = null;
      for (const listener of this.listeners) {
        try {
          listener();
        } catch {
          // ignore listener error
        }
      }
    }, 250);
    if (typeof this.notifyTimer.unref === 'function') {
      this.notifyTimer.unref();
    }
  }

  public resolveNodeIdForApiPath(method: string, reqPath: string): string | null {
    const cleanPath = (reqPath || '').split('?')[0].toLowerCase();
    // Skip self-telemetry polling / WS upgrade so inspecting 3D view doesn't skew metrics
    if (
      cleanPath.startsWith('/api/telemetry') ||
      cleanPath === '/api/admin/architecture/telemetry'
    ) {
      return null;
    }

    const mappedFn = resolveFunctionIdForApiRequest(method, cleanPath);
    if (mappedFn) return mappedFn;

    if (cleanPath.startsWith('/api/auth')) return 'core_auth_gateway';
    if (cleanPath.startsWith('/api/security') || cleanPath.startsWith('/api/admin/users')) {
      return 'fn_security_center';
    }
    if (cleanPath.startsWith('/api/app/functions')) return 'fn_app_functions';
    if (cleanPath.startsWith('/api/app/config')) return 'fn_global_themes';
    if (cleanPath.startsWith('/api/admin/system') || cleanPath.startsWith('/api/admin/analytics')) {
      return 'fn_ai_command_center';
    }
    if (cleanPath === '/api/state' || cleanPath === '/api/sync' || cleanPath === '/api/health') {
      return 'core_api_gateway';
    }
    return 'core_api_gateway';
  }

  public resolveNodeIdForViewTarget(target: string): string {
    const clean = (target || '').trim().toLowerCase();
    const map: Record<string, string> = {
      workspace: 'fn_home_workspace',
      home: 'fn_home_workspace',
      dashboard: 'fn_home_workspace',
      live_match: 'fn_live_match',
      matches: 'fn_matches_center',
      public_scoreboard: 'fn_matches_center',
      tournaments: 'fn_tournaments',
      competitions: 'fn_tournaments',
      'modal:register_team': 'fn_team_registration',
      boards: 'fn_cricket_boards',
      board_dashboard: 'fn_cricket_boards',
      players: 'fn_academy_players',
      player_detail: 'fn_academy_players',
      my_cricket: 'fn_academy_players',
      sessions: 'fn_training_sessions',
      plans: 'fn_training_sessions',
      ai_coach: 'fn_ai_coach',
      broadcast_center: 'fn_broadcast_center',
      broadcast: 'fn_broadcast_center',
      broadcast_overlay: 'fn_broadcast_center',
      advertising: 'fn_live_advertising',
      'modal:admin_ads': 'fn_live_advertising',
      'modal:payments': 'fn_payments_billing',
      'modal:admin_payments': 'fn_payments_billing',
      'modal:notifications': 'fn_notifications',
      'modal:themes': 'fn_global_themes',
      'modal:security': 'fn_security_center',
      ai_command_center: 'fn_ai_command_center',
      ai_command: 'fn_ai_command_center',
      admin_hub: 'fn_app_functions',
      app_functions: 'fn_app_functions',
      architecture_3d: 'fn_ai_command_center',
    };
    if (map[clean]) return map[clean];
    if (clean.startsWith('fn_')) return clean;
    return 'fn_home_workspace';
  }

  private pushBounded(arr: number[], val: number, maxLen: number) {
    arr.push(val);
    if (arr.length > maxLen) {
      arr.splice(0, arr.length - maxLen);
    }
  }

  private pushEvent(event: Omit<TelemetryStreamEvent, 'id' | 'timestamp'>) {
    this.recentEvents.unshift({
      ...event,
      id: `evt_${crypto.randomBytes(4).toString('hex')}`,
      timestamp: new Date().toISOString(),
    });
    if (this.recentEvents.length > MAX_RECENT_EVENTS) {
      this.recentEvents.length = MAX_RECENT_EVENTS;
    }
  }

  public recordApiRequestStart(method: string, reqPath: string): {
    nodeId: string | null;
    startNs: bigint;
  } {
    const nodeId = this.resolveNodeIdForApiPath(method, reqPath);
    if (nodeId) {
      const c = this.getOrCreateCounter(nodeId);
      c.inFlightRequests += 1;
      if (nodeId !== 'core_api_gateway') {
        const gw = this.getOrCreateCounter('core_api_gateway');
        gw.inFlightRequests += 1;
      }
    }
    return { nodeId, startNs: process.hrtime.bigint() };
  }

  public recordApiRequestFinish(params: {
    nodeId: string | null;
    startNs: bigint;
    method: string;
    reqPath: string;
    statusCode: number;
    sessionKey?: string;
  }) {
    const { nodeId, startNs, method, reqPath, statusCode, sessionKey } = params;
    if (!nodeId) return;

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const elapsedMs = Math.max(0.1, Number(process.hrtime.bigint() - startNs) / 1_000_000);
    const isError = statusCode >= 400;

    const updateNode = (id: string, recordLatency: boolean) => {
      const c = this.getOrCreateCounter(id);
      c.inFlightRequests = Math.max(0, c.inFlightRequests - 1);
      c.hitsTotal += 1;
      c.lastActiveAt = nowIso;
      this.pushBounded(c.recentHitTimes, nowMs, MAX_SAMPLE_TIMESTAMPS);
      if (recordLatency) {
        c.latencySumMs += elapsedMs;
        c.latencyCount += 1;
        if (elapsedMs > c.maxLatencyMs) c.maxLatencyMs = Number(elapsedMs.toFixed(1));
        this.pushBounded(c.recentLatencies, Number(elapsedMs.toFixed(1)), MAX_LATENCY_SAMPLES);
      }
      if (isError) {
        c.errorCountTotal += 1;
        this.pushBounded(c.recentErrorTimes, nowMs, MAX_SAMPLE_TIMESTAMPS);
      }
      if (sessionKey) {
        c.activeSessionIds.set(sessionKey, nowMs);
        if (c.activeSessionIds.size > 500) {
          const cutoff = nowMs - 10 * 60_000;
          for (const [k, ts] of c.activeSessionIds.entries()) {
            if (ts < cutoff) c.activeSessionIds.delete(k);
          }
        }
      }
    };

    updateNode(nodeId, true);
    if (nodeId !== 'core_api_gateway') {
      updateNode('core_api_gateway', true);
    }

    // Track downstream persistence writes/reads on domain endpoints
    if (
      nodeId === 'fn_live_match' ||
      nodeId === 'fn_matches_center' ||
      nodeId === 'fn_tournaments' ||
      nodeId === 'fn_team_registration' ||
      nodeId === 'fn_cricket_boards' ||
      nodeId === 'fn_academy_players'
    ) {
      const store = this.getOrCreateCounter('store_cricket_data');
      store.hitsTotal += 1;
      store.lastActiveAt = nowIso;
      this.pushBounded(store.recentHitTimes, nowMs, MAX_SAMPLE_TIMESTAMPS);
      this.pushBounded(store.recentLatencies, Number((elapsedMs * 0.45).toFixed(1)), MAX_LATENCY_SAMPLES);
      store.latencySumMs += elapsedMs * 0.45;
      store.latencyCount += 1;
    } else if (
      nodeId === 'core_auth_gateway' ||
      nodeId === 'fn_security_center' ||
      nodeId === 'fn_payments_billing' ||
      nodeId === 'fn_live_advertising'
    ) {
      const store = this.getOrCreateCounter('store_users_auth');
      store.hitsTotal += 1;
      store.lastActiveAt = nowIso;
      this.pushBounded(store.recentHitTimes, nowMs, MAX_SAMPLE_TIMESTAMPS);
      this.pushBounded(store.recentLatencies, Number((elapsedMs * 0.4).toFixed(1)), MAX_LATENCY_SAMPLES);
      store.latencySumMs += elapsedMs * 0.4;
      store.latencyCount += 1;
    } else if (
      nodeId === 'fn_ai_coach' ||
      nodeId === 'fn_ai_command_center' ||
      nodeId === 'fn_app_functions' ||
      nodeId === 'fn_global_themes'
    ) {
      const store = this.getOrCreateCounter('store_ai_registry');
      store.hitsTotal += 1;
      store.lastActiveAt = nowIso;
      this.pushBounded(store.recentHitTimes, nowMs, MAX_SAMPLE_TIMESTAMPS);
      this.pushBounded(store.recentLatencies, Number((elapsedMs * 0.4).toFixed(1)), MAX_LATENCY_SAMPLES);
      store.latencySumMs += elapsedMs * 0.4;
      store.latencyCount += 1;
    }

    const cleanPath = (reqPath || '').split('?')[0];
    this.pushEvent({
      nodeId,
      nodeLabel: shortModuleLabel(nodeId, nodeId),
      kind: isError ? 'error' : 'api',
      method,
      path: cleanPath.slice(0, 96),
      statusCode,
      latencyMs: Number(elapsedMs.toFixed(1)),
      detail: `${method} ${cleanPath} -> HTTP ${statusCode} (${elapsedMs.toFixed(0)}ms)`,
    });

    this.schedulePersist();
    this.scheduleNotify();
  }

  public recordClientTelemetryEvent(params: {
    target: string;
    action: 'view' | 'action' | 'error';
    detail?: string;
    latencyMs?: number;
    sessionKey?: string;
  }) {
    const nodeId = this.resolveNodeIdForViewTarget(params.target);
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    const c = this.getOrCreateCounter(nodeId);
    c.clientViewsTotal += 1;
    c.lastActiveAt = nowIso;
    this.pushBounded(c.recentClientViewTimes, nowMs, MAX_SAMPLE_TIMESTAMPS);
    if (params.action === 'error') {
      c.errorCountTotal += 1;
      this.pushBounded(c.recentErrorTimes, nowMs, MAX_SAMPLE_TIMESTAMPS);
    }
    if (typeof params.latencyMs === 'number' && Number.isFinite(params.latencyMs) && params.latencyMs >= 0) {
      const clamped = Math.min(params.latencyMs, 30_000);
      c.latencySumMs += clamped;
      c.latencyCount += 1;
      this.pushBounded(c.recentLatencies, clamped, MAX_LATENCY_SAMPLES);
    }
    if (params.sessionKey) {
      c.activeSessionIds.set(params.sessionKey, nowMs);
    }

    // Also increment the appropriate Client UI portal node
    const portalId =
      nodeId === 'fn_live_match'
        ? 'client_scoring_console'
        : nodeId === 'fn_broadcast_center'
        ? 'client_broadcast_obs'
        : nodeId === 'fn_matches_center' || nodeId === 'fn_cricket_boards'
        ? 'client_public_scoreboard'
        : 'client_web_spa';

    const portal = this.getOrCreateCounter(portalId);
    portal.clientViewsTotal += 1;
    portal.lastActiveAt = nowIso;
    this.pushBounded(portal.recentClientViewTimes, nowMs, MAX_SAMPLE_TIMESTAMPS);
    if (params.sessionKey) {
      portal.activeSessionIds.set(params.sessionKey, nowMs);
    }

    this.pushEvent({
      nodeId,
      nodeLabel: shortModuleLabel(nodeId, nodeId),
      kind: params.action === 'error' ? 'error' : 'ui',
      detail: params.detail || `User ${params.action}: ${params.target}`,
    });

    this.schedulePersist();
    this.scheduleNotify();
  }

  public recordWsBroadcastEvent(channel: 'broadcast' | 'matchScorer', detail: string) {
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const wsCounter = this.getOrCreateCounter('core_realtime_ws');
    wsCounter.hitsTotal += 1;
    wsCounter.lastActiveAt = nowIso;
    this.pushBounded(wsCounter.recentHitTimes, nowMs, MAX_SAMPLE_TIMESTAMPS);

    const linkedId = channel === 'broadcast' ? 'fn_broadcast_center' : 'fn_live_match';
    this.pushEvent({
      nodeId: linkedId,
      nodeLabel: shortModuleLabel(linkedId, linkedId),
      kind: 'ws',
      detail,
    });
    this.scheduleNotify();
  }

  private countInWindow(timestamps: number[], cutoffMs: number): number {
    let count = 0;
    for (let i = timestamps.length - 1; i >= 0; i--) {
      if (timestamps[i] >= cutoffMs) {
        count++;
      } else {
        break;
      }
    }
    return count;
  }

  private computeP95(samples: number[]): number {
    if (samples.length === 0) return 0;
    const sorted = [...samples].sort((a, b) => a - b);
    const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
    return Number(sorted[idx].toFixed(1));
  }

  private resolveEntityCount(nodeId: string, ctx: ServerEntitySnapshotContext): number | undefined {
    switch (nodeId) {
      case 'fn_live_match':
        return ctx.liveMatchesCount;
      case 'fn_matches_center':
        return ctx.matchesCount;
      case 'fn_tournaments':
        return ctx.tournamentsCount;
      case 'fn_team_registration':
        return ctx.teamsCount;
      case 'fn_cricket_boards':
        return ctx.boardsCount;
      case 'fn_academy_players':
        return ctx.playersCount;
      case 'fn_live_advertising':
        return ctx.adCampaignsCount;
      case 'fn_payments_billing':
        return ctx.paymentsCount;
      case 'fn_security_center':
        return ctx.securityEventsCount;
      case 'core_auth_gateway':
      case 'store_users_auth':
        return ctx.registeredUsersCount;
      case 'store_cricket_data':
        return ctx.matchesCount + ctx.boardsCount + ctx.playersCount + ctx.tournamentsCount;
      case 'core_realtime_ws':
        return (
          ctx.activeWsClients.broadcast +
          ctx.activeWsClients.matchScorer +
          ctx.activeWsClients.research +
          ctx.activeWsClients.telemetry
        );
      default:
        return undefined;
    }
  }

  public buildSnapshot(ctx: ServerEntitySnapshotContext): ArchitectureTelemetrySnapshot {
    const nowMs = Date.now();
    const cutoff60s = nowMs - WINDOW_MS;
    const activeCutoff = nowMs - 5 * 60_000;

    const registry = loadAppFunctionsRegistry();
    const registryFns = registry.functions;

    // Combine app functions + core architectural layers
    const allBlueprints: Array<NodeBlueprint & { fnStatus?: string; disabledReason?: string }> = [
      ...CORE_BLUEPRINTS,
      ...registryFns.map((fn) => ({
        id: fn.id,
        label: fn.name,
        shortLabel: shortModuleLabel(fn.name, fn.id),
        layer: 'app_modules' as ArchitectureLayer,
        category: fn.category,
        description: fn.description,
        viewTarget: fn.viewTarget,
        functionId: fn.id,
        accessLevel: fn.accessLevel,
        fnStatus: fn.status,
        disabledReason: fn.disabledReason,
      })),
    ];

    // Preliminary total traffic across app functions to detect zero-adoption / underperforming modules fairly
    let totalAppFunctionTraffic = 0;
    for (const fn of registryFns) {
      const c = this.counters.get(fn.id);
      if (c) {
        totalAppFunctionTraffic += c.hitsTotal + c.clientViewsTotal;
      }
    }

    const totalWs =
      ctx.activeWsClients.broadcast +
      ctx.activeWsClients.matchScorer +
      ctx.activeWsClients.research +
      ctx.activeWsClients.telemetry;

    const nodes: ArchitectureNodeTelemetry[] = allBlueprints.map((bp) => {
      const c = this.getOrCreateCounter(bp.id);
      const hitsLastMinute = this.countInWindow(c.recentHitTimes, cutoff60s);
      const clientViewsLastMinute = this.countInWindow(c.recentClientViewTimes, cutoff60s);
      const errorCountLastMinute = this.countInWindow(c.recentErrorTimes, cutoff60s);

      let activeUsers = 0;
      for (const ts of c.activeSessionIds.values()) {
        if (ts >= activeCutoff) activeUsers++;
      }
      if (bp.id === 'client_web_spa') {
        activeUsers = Math.max(activeUsers, ctx.activeSessionsCount);
      }

      const avgLatencyMs =
        c.latencyCount > 0 ? Number((c.latencySumMs / c.latencyCount).toFixed(1)) : 0;
      const p95LatencyMs = this.computeP95(c.recentLatencies);
      const totalSamples = Math.max(1, c.hitsTotal + c.clientViewsTotal);
      const errorRatePct = Number(((c.errorCountTotal / totalSamples) * 100).toFixed(1));
      const entityCount = this.resolveEntityCount(bp.id, ctx);

      // Compute realistic load score 0-100 from real RPM, concurrency, latency, error pressure
      const rpmPressure = Math.min(45, hitsLastMinute * 1.6 + clientViewsLastMinute * 1.1);
      const concurrencyPressure = Math.min(25, c.inFlightRequests * 7);
      const latencyPressure = Math.min(20, p95LatencyMs / 25);
      const errorPressure = Math.min(10, errorCountLastMinute * 3.5);
      const wsPressure = bp.id === 'core_realtime_ws' ? Math.min(35, totalWs * 5) : 0;
      const loadScore = Math.min(
        100,
        Math.round(rpmPressure + concurrencyPressure + latencyPressure + errorPressure + wsPressure),
      );

      // Determine Overload Conditions (strictly from real telemetry)
      const overloadReasons: string[] = [];
      if (c.inFlightRequests >= 4) {
        overloadReasons.push(`${c.inFlightRequests} concurrent in-flight requests`);
      }
      if (hitsLastMinute >= 25) {
        overloadReasons.push(`${hitsLastMinute} req/min traffic spike`);
      }
      if (p95LatencyMs >= 450 && c.recentLatencies.length >= 3) {
        overloadReasons.push(`P95 latency elevated at ${p95LatencyMs}ms`);
      }
      if (loadScore >= 75 && hitsLastMinute + clientViewsLastMinute >= 8) {
        overloadReasons.push(`Composite load score ${loadScore}%`);
      }
      const isOverloaded = bp.fnStatus !== 'DISABLED' && bp.fnStatus !== 'DELETED' && overloadReasons.length > 0;

      // Determine Weak / Underperforming Function Conditions (strictly from real telemetry & state)
      const weakReasons: string[] = [];
      let weakSeverity: DiagnosticSeverity = 'none';
      let remediation = '';

      if (bp.fnStatus === 'DISABLED' || bp.fnStatus === 'DELETED') {
        weakReasons.push(
          bp.fnStatus === 'DELETED'
            ? 'Module removed/archived by App Admin — backend endpoints blocked (HTTP 410).'
            : `Module temporarily disabled (${bp.disabledReason || 'Admin lock'}) — backend endpoints blocked (HTTP 423).`,
        );
        weakSeverity = 'high';
        remediation = 'Restore or re-enable in App Functions Control if users require this workflow.';
      } else {
        if (errorCountLastMinute >= 2 || (c.errorCountTotal >= 3 && errorRatePct >= 15)) {
          weakReasons.push(
            `High failure rate (${errorRatePct}% errors, ${c.errorCountTotal} total failed requests).`,
          );
          weakSeverity = 'high';
          remediation = 'Inspect failing endpoint payloads, authentication tokens, and server logs.';
        }

        if (avgLatencyMs >= 250 && c.latencyCount >= 2) {
          weakReasons.push(
            `Slow response bottleneck (avg ${avgLatencyMs}ms, peak ${c.maxLatencyMs}ms).`,
          );
          if (weakSeverity !== 'high') weakSeverity = avgLatencyMs >= 500 ? 'high' : 'medium';
          if (!remediation) {
            remediation = 'Optimize JSON payload size, batch sync calls, or add server-side caching.';
          }
        }

        if (
          (bp.id === 'fn_ai_coach' || bp.id === 'fn_ai_command_center') &&
          !ctx.hasGeminiApiKey
        ) {
          weakReasons.push('GEMINI_API_KEY is not configured — live AI analysis falls back to offline rules.');
          if (weakSeverity === 'none') weakSeverity = 'medium';
          if (!remediation) remediation = 'Configure GEMINI_API_KEY in server environment variables.';
        }

        if (bp.layer === 'app_modules' && c.hitsTotal === 0 && c.clientViewsTotal === 0) {
          if (totalAppFunctionTraffic >= 5) {
            weakReasons.push('Zero real user & API engagement recorded while other app modules are active.');
            if (weakSeverity === 'none') weakSeverity = 'low';
            if (!remediation) {
              remediation = 'Review user discoverability on the Home hub or verify workflow entry points.';
            }
          }
        }

        if (
          bp.layer === 'app_modules' &&
          typeof entityCount === 'number' &&
          entityCount === 0 &&
          (bp.id === 'fn_cricket_boards' || bp.id === 'fn_tournaments' || bp.id === 'fn_academy_players')
        ) {
          weakReasons.push(`0 backed ${bp.shortLabel.toLowerCase()} records currently stored on server.`);
          if (weakSeverity === 'none') weakSeverity = 'low';
          if (!remediation) remediation = `Create or sync initial ${bp.shortLabel.toLowerCase()} data.`;
        }
      }

      const isWeak = weakReasons.length > 0;

      let status: NodeHealthStatus = 'healthy';
      if (bp.fnStatus === 'DISABLED' || bp.fnStatus === 'DELETED') {
        status = 'disabled';
      } else if (isOverloaded) {
        status = 'overloaded';
      } else if (isWeak && weakSeverity === 'high') {
        status = 'weak';
      } else if (isWeak) {
        status = 'weak';
      } else if (loadScore >= 35 || hitsLastMinute >= 6 || clientViewsLastMinute >= 4) {
        status = 'busy';
      }

      return {
        id: bp.id,
        label: bp.label,
        shortLabel: bp.shortLabel,
        layer: bp.layer,
        category: bp.category,
        description: bp.description,
        viewTarget: bp.viewTarget,
        functionId: bp.functionId,
        accessLevel: bp.accessLevel,
        hitsTotal: c.hitsTotal,
        hitsLastMinute,
        clientViewsTotal: c.clientViewsTotal,
        clientViewsLastMinute,
        inFlightRequests: c.inFlightRequests,
        activeUsers,
        avgLatencyMs,
        p95LatencyMs,
        maxLatencyMs: c.maxLatencyMs,
        errorCount: c.errorCountTotal,
        errorCountLastMinute,
        errorRatePct,
        loadScore,
        status,
        isOverloaded,
        overloadReason: overloadReasons.length > 0 ? overloadReasons.join(' · ') : undefined,
        isWeak,
        weakSeverity,
        weakReasons,
        remediation: remediation || undefined,
        entityCount,
        lastActiveAt: c.lastActiveAt,
      };
    });

    const nodeById = new Map(nodes.map((n) => [n.id, n]));

    // Build Real Workflow Edges connecting Client UI -> App Functions -> API/Auth -> Real-Time/Persistence
    const edgeSpecs: Array<{ from: string; to: string; label: string }> = [
      { from: 'client_web_spa', to: 'fn_home_workspace', label: 'Dashboard Navigation' },
      { from: 'client_web_spa', to: 'fn_tournaments', label: 'Leagues & Standings' },
      { from: 'client_web_spa', to: 'fn_academy_players', label: 'Academy & Player Stats' },
      { from: 'client_web_spa', to: 'fn_ai_coach', label: 'Biomechanics Lab' },
      { from: 'client_web_spa', to: 'fn_payments_billing', label: 'Plans & Checkout' },
      { from: 'client_scoring_console', to: 'fn_live_match', label: 'Ball-by-Ball Events' },
      { from: 'client_public_scoreboard', to: 'fn_matches_center', label: 'Public Scorecards' },
      { from: 'client_public_scoreboard', to: 'fn_cricket_boards', label: 'Board Portals' },
      { from: 'client_broadcast_obs', to: 'fn_broadcast_center', label: 'OBS / vMix Feed' },
      { from: 'client_broadcast_obs', to: 'fn_live_advertising', label: 'Live Ad Creatives' },

      // Modules -> API Gateway & Auth
      { from: 'fn_live_match', to: 'core_api_gateway', label: 'Scoring Mutations' },
      { from: 'fn_matches_center', to: 'core_api_gateway', label: 'Match Queries' },
      { from: 'fn_tournaments', to: 'core_api_gateway', label: 'Fixture Sync' },
      { from: 'fn_team_registration', to: 'core_auth_gateway', label: 'Team Ownership' },
      { from: 'fn_cricket_boards', to: 'core_api_gateway', label: 'Board Sync' },
      { from: 'fn_academy_players', to: 'core_api_gateway', label: 'Player Records' },
      { from: 'fn_training_sessions', to: 'core_api_gateway', label: 'Training Targets' },
      { from: 'fn_ai_coach', to: 'core_api_gateway', label: 'Vision Diagnostics' },
      { from: 'fn_broadcast_center', to: 'core_realtime_ws', label: 'Live Graphic Push' },
      { from: 'fn_live_match', to: 'core_realtime_ws', label: 'Co-Scorer Sync' },
      { from: 'fn_live_advertising', to: 'core_api_gateway', label: 'Sponsor Campaigns' },
      { from: 'fn_payments_billing', to: 'core_auth_gateway', label: 'Payment Verification' },
      { from: 'fn_security_center', to: 'core_auth_gateway', label: 'RBAC & Audit' },
      { from: 'fn_app_functions', to: 'core_api_gateway', label: 'Runtime Locks' },
      { from: 'fn_ai_command_center', to: 'core_realtime_ws', label: 'Telemetry Stream' },
      { from: 'fn_global_themes', to: 'store_ai_registry', label: 'Global Theme State' },
      { from: 'fn_notifications', to: 'core_api_gateway', label: 'Alert Dispatch' },

      // Core -> Persistence
      { from: 'core_api_gateway', to: 'core_auth_gateway', label: 'Session Verification' },
      { from: 'core_api_gateway', to: 'store_cricket_data', label: 'Domain Persistence' },
      { from: 'core_auth_gateway', to: 'store_users_auth', label: 'User & Token Vault' },
      { from: 'core_api_gateway', to: 'store_ai_registry', label: 'Config & AI Registry' },
      { from: 'core_realtime_ws', to: 'store_cricket_data', label: 'Live Broadcast State' },
    ];

    const edges: ArchitectureWorkflowEdge[] = edgeSpecs
      .filter((s) => nodeById.has(s.from) && nodeById.has(s.to))
      .map((spec) => {
        const src = nodeById.get(spec.from)!;
        const dst = nodeById.get(spec.to)!;
        const packetsPerMin = Math.max(
          0,
          Math.min(
            999,
            (src.layer === 'client_ui' ? dst.hitsLastMinute + dst.clientViewsLastMinute : src.hitsLastMinute + src.clientViewsLastMinute),
          ),
        );
        const packetsTotal =
          src.layer === 'client_ui'
            ? dst.hitsTotal + dst.clientViewsTotal
            : Math.min(src.hitsTotal + src.clientViewsTotal, dst.hitsTotal + dst.clientViewsTotal || src.hitsTotal);
        const latencyMs = Number(Math.max(src.avgLatencyMs, dst.avgLatencyMs).toFixed(1));
        const errorCount = src.errorCountLastMinute + dst.errorCountLastMinute;
        const active =
          src.status !== 'disabled' &&
          dst.status !== 'disabled' &&
          (packetsPerMin > 0 || src.inFlightRequests > 0 || dst.inFlightRequests > 0 || (spec.to === 'core_realtime_ws' && totalWs > 0));

        let stress: ArchitectureWorkflowEdge['stress'] = 'normal';
        if (errorCount > 0 || src.status === 'disabled' || dst.status === 'disabled') {
          stress = 'error';
        } else if (src.isOverloaded || dst.isOverloaded) {
          stress = 'overloaded';
        } else if (packetsPerMin >= 8 || latencyMs >= 180) {
          stress = 'heavy';
        }

        return {
          id: `${spec.from}->${spec.to}`,
          from: spec.from,
          to: spec.to,
          label: spec.label,
          packetsTotal,
          packetsPerMin,
          latencyMs,
          errorCount,
          active,
          stress,
        };
      });

    // Most Used Ranking (App Modules only, driven by real combined traffic)
    const moduleNodes = nodes.filter((n) => n.layer === 'app_modules');
    const sumModuleTraffic = moduleNodes.reduce(
      (acc, n) => acc + n.hitsTotal + n.clientViewsTotal,
      0,
    );

    const mostUsed: MostUsedFunctionSummary[] = [...moduleNodes]
      .map((n) => {
        const totalTraffic = n.hitsTotal + n.clientViewsTotal;
        return {
          id: n.id,
          label: n.label,
          shortLabel: n.shortLabel,
          functionId: n.functionId,
          viewTarget: n.viewTarget,
          totalTraffic,
          hitsLastMinute: n.hitsLastMinute,
          clientViewsLastMinute: n.clientViewsLastMinute,
          avgLatencyMs: n.avgLatencyMs,
          sharePct:
            sumModuleTraffic > 0
              ? Number(((totalTraffic / sumModuleTraffic) * 100).toFixed(1))
              : 0,
        };
      })
      .filter((m) => m.totalTraffic > 0)
      .sort((a, b) => {
        const rpmDiff = b.hitsLastMinute + b.clientViewsLastMinute - (a.hitsLastMinute + a.clientViewsLastMinute);
        if (rpmDiff !== 0) return rpmDiff;
        return b.totalTraffic - a.totalTraffic;
      })
      .slice(0, 8);

    // Overloaded Nodes
    const overloadedNodes: OverloadedFunctionAlert[] = nodes
      .filter((n) => n.isOverloaded)
      .sort((a, b) => b.loadScore - a.loadScore)
      .map((n) => ({
        id: n.id,
        label: n.label,
        functionId: n.functionId,
        viewTarget: n.viewTarget,
        loadScore: n.loadScore,
        hitsLastMinute: n.hitsLastMinute,
        inFlightRequests: n.inFlightRequests,
        p95LatencyMs: n.p95LatencyMs,
        errorRatePct: n.errorRatePct,
        reason: n.overloadReason || `Load saturation at ${n.loadScore}%`,
      }));

    // Weak Functions Pinpoint List
    const severityWeight: Record<Exclude<DiagnosticSeverity, 'none'>, number> = {
      high: 3,
      medium: 2,
      low: 1,
    };
    const weakFunctions: WeakFunctionDiagnostic[] = nodes
      .filter((n) => n.isWeak && n.weakSeverity !== 'none')
      .map((n) => {
        const sev = n.weakSeverity as Exclude<DiagnosticSeverity, 'none'>;
        const healthPenalty =
          (n.status === 'disabled' ? 75 : 0) +
          Math.min(50, n.errorRatePct * 1.4) +
          Math.min(30, n.avgLatencyMs / 25) +
          (sev === 'low' ? 18 : sev === 'medium' ? 35 : 55);
        const healthScorePct = Math.max(5, Math.min(95, Math.round(100 - healthPenalty)));
        return {
          id: n.id,
          label: n.label,
          functionId: n.functionId,
          viewTarget: n.viewTarget,
          severity: sev,
          healthScorePct,
          reasons: n.weakReasons,
          recommendation: n.remediation || 'Monitor telemetry and verify module dependencies.',
          metrics: {
            hitsTotal: n.hitsTotal,
            clientViewsTotal: n.clientViewsTotal,
            avgLatencyMs: n.avgLatencyMs,
            errorRatePct: n.errorRatePct,
            entityCount: n.entityCount,
          },
        };
      })
      .sort((a, b) => {
        const sDiff = severityWeight[b.severity] - severityWeight[a.severity];
        if (sDiff !== 0) return sDiff;
        return a.healthScorePct - b.healthScorePct;
      });

    const gateway = nodeById.get('core_api_gateway');
    const totalRequestsTracked = gateway?.hitsTotal || 0;
    const requestsPerMinute = gateway?.hitsLastMinute || 0;
    const avgSystemLatencyMs = gateway?.avgLatencyMs || 0;
    const overallErrorRatePct = gateway?.errorRatePct || 0;
    const totalClientViewsTracked = moduleNodes.reduce((s, n) => s + n.clientViewsTotal, 0);
    const clientActionsPerMinute = moduleNodes.reduce((s, n) => s + n.clientViewsLastMinute, 0);

    return {
      generatedAt: new Date(nowMs).toISOString(),
      uptimeSec: Math.round(process.uptime()),
      serverMemoryMb: Number((process.memoryUsage().rss / (1024 * 1024)).toFixed(1)),
      eventLoopLagMs: this.eventLoopLagMs,
      activeWsClients: {
        total: totalWs,
        ...ctx.activeWsClients,
      },
      activeSessionsCount: ctx.activeSessionsCount,
      registeredUsersCount: ctx.registeredUsersCount,
      totalRequestsTracked,
      totalClientViewsTracked,
      requestsPerMinute,
      clientActionsPerMinute,
      overallErrorRatePct,
      avgSystemLatencyMs,
      nodes,
      edges,
      mostUsed,
      overloadedNodes,
      weakFunctions,
      recentEvents: this.recentEvents.slice(0, 25),
    };
  }
}

export const architectureTelemetry = new ArchitectureTelemetryService();
