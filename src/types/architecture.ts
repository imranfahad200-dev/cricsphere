export type ArchitectureLayer =
  | 'client_ui'
  | 'app_modules'
  | 'api_gateway'
  | 'realtime_engine'
  | 'data_persistence';

export type NodeHealthStatus = 'healthy' | 'busy' | 'overloaded' | 'weak' | 'disabled';

export type DiagnosticSeverity = 'none' | 'low' | 'medium' | 'high';

export interface ArchitectureNodeTelemetry {
  id: string;
  label: string;
  shortLabel: string;
  layer: ArchitectureLayer;
  category: string;
  description: string;
  viewTarget?: string;
  functionId?: string;
  accessLevel?: string;
  hitsTotal: number;
  hitsLastMinute: number;
  clientViewsTotal: number;
  clientViewsLastMinute: number;
  inFlightRequests: number;
  activeUsers: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  maxLatencyMs: number;
  errorCount: number;
  errorCountLastMinute: number;
  errorRatePct: number;
  loadScore: number; // 0 - 100 calculated from real concurrency, RPM, latency, errors
  status: NodeHealthStatus;
  isOverloaded: boolean;
  overloadReason?: string;
  isWeak: boolean;
  weakSeverity: DiagnosticSeverity;
  weakReasons: string[];
  remediation?: string;
  entityCount?: number;
  lastActiveAt?: string;
}

export interface ArchitectureWorkflowEdge {
  id: string;
  from: string;
  to: string;
  label: string;
  packetsTotal: number;
  packetsPerMin: number;
  latencyMs: number;
  errorCount: number;
  active: boolean;
  stress: 'normal' | 'heavy' | 'overloaded' | 'error';
}

export interface MostUsedFunctionSummary {
  id: string;
  label: string;
  shortLabel: string;
  functionId?: string;
  viewTarget?: string;
  totalTraffic: number;
  hitsLastMinute: number;
  clientViewsLastMinute: number;
  avgLatencyMs: number;
  sharePct: number;
}

export interface OverloadedFunctionAlert {
  id: string;
  label: string;
  functionId?: string;
  viewTarget?: string;
  loadScore: number;
  hitsLastMinute: number;
  inFlightRequests: number;
  p95LatencyMs: number;
  errorRatePct: number;
  reason: string;
}

export interface WeakFunctionDiagnostic {
  id: string;
  label: string;
  functionId?: string;
  viewTarget?: string;
  severity: Exclude<DiagnosticSeverity, 'none'>;
  healthScorePct: number;
  reasons: string[];
  recommendation: string;
  metrics: {
    hitsTotal: number;
    clientViewsTotal: number;
    avgLatencyMs: number;
    errorRatePct: number;
    entityCount?: number;
  };
}

export interface TelemetryStreamEvent {
  id: string;
  timestamp: string;
  nodeId: string;
  nodeLabel: string;
  kind: 'api' | 'ui' | 'error' | 'ws';
  method?: string;
  path?: string;
  statusCode?: number;
  latencyMs?: number;
  detail: string;
}

export interface ArchitectureTelemetrySnapshot {
  generatedAt: string;
  uptimeSec: number;
  serverMemoryMb: number;
  eventLoopLagMs: number;
  activeWsClients: {
    total: number;
    broadcast: number;
    matchScorer: number;
    research: number;
    telemetry: number;
  };
  activeSessionsCount: number;
  registeredUsersCount: number;
  totalRequestsTracked: number;
  totalClientViewsTracked: number;
  requestsPerMinute: number;
  clientActionsPerMinute: number;
  overallErrorRatePct: number;
  avgSystemLatencyMs: number;
  nodes: ArchitectureNodeTelemetry[];
  edges: ArchitectureWorkflowEdge[];
  mostUsed: MostUsedFunctionSummary[];
  overloadedNodes: OverloadedFunctionAlert[];
  weakFunctions: WeakFunctionDiagnostic[];
  recentEvents: TelemetryStreamEvent[];
}
