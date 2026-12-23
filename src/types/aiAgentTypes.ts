// CricSphere AI Agent System Types & Interfaces
// Part 1: Core AI Command Center & Engineering Agents

export type AgentId =
  | 'command_agent'
  | 'research_agent'
  | 'product_analyst'
  | 'architect_agent'
  | 'ui_ux_agent'
  | 'cricket_rules'
  | 'development'
  | 'qa_testing'
  | 'security'
  | 'database_agent'
  | 'broadcast_agent'
  | 'release_agent'
  | 'admin_approval_agent'
  | 'orchestrator'
  | 'bug_detection'
  | 'database_integrity'
  | 'performance'
  | 'offline_sync'
  | 'analytics'
  | 'incident_response'
  | 'customer_support'
  | 'social_content'
  | 'social_publishing'
  | 'deployment_versioning'
  | 'rollback_agent';

export type AgentPermissionLevel =
  | 'LEVEL_1_AUTO'
  | 'LEVEL_2_ADMIN_APPROVAL'
  | 'LEVEL_3_SUPER_ADMIN_ONLY';

export type AgentWorkState = 'IDLE' | 'WORKING' | 'ERROR';

export interface AgentStatus {
  id: AgentId;
  name: string;
  roleDescription: string;
  online: boolean;
  state: AgentWorkState;
  currentTask: string | null;
  lastActivity: string;
  errorCount: number;
  tasksCompleted: number;
  permissionLevel: AgentPermissionLevel;
  capabilities: string[];
  responsibilities: string[];
}

export type HealthStatus = 'HEALTHY' | 'DEGRADED' | 'WARNING' | 'ERROR';

export interface SubsystemHealth {
  name: string;
  key:
    | 'frontend'
    | 'backend'
    | 'database'
    | 'authentication'
    | 'live_scoring'
    | 'offline_sync'
    | 'apis'
    | 'storage'
    | 'security'
    | 'build_status';
  status: HealthStatus;
  latencyMs: number;
  message: string;
  lastChecked: string;
  details?: Record<string, any>;
}

export interface SystemHealthOverview {
  overall: HealthStatus;
  lastUpdated: string;
  uptimeSeconds: number;
  subsystems: SubsystemHealth[];
  metrics: {
    activeUsers: number;
    liveMatches: number;
    dbRecordsCount: number;
    pendingSyncQueue: number;
    securityScorePercent: number;
  };
}

export type IncidentSeverity = 'INFO' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type IncidentStatus = 'DETECTED' | 'INVESTIGATING' | 'FIX_PROPOSED' | 'RESOLVED' | 'SUPPRESSED';

export interface Incident {
  id: string; // e.g. INC-2026-001
  title: string;
  severity: IncidentSeverity;
  feature: string;
  error: string;
  rootCause: string;
  proposedFix: string;
  filesAffected: string[];
  dataImpact: string;
  securityImpact: string;
  testPlan: string;
  rollbackPlan: string;
  status: IncidentStatus;
  detectedAt: string;
  resolvedAt?: string;
  agentReported: AgentId;
  // Part 2 additions
  affectedUsers?: number | string;
  agentsInvolved?: AgentId[];
  fix?: string;
  testResult?: string;
  approval?: string;
  deployment?: string;
  resolution?: string;
  finalStatus?: 'OPEN' | 'INVESTIGATING' | 'FIX_PROPOSED' | 'TESTING' | 'RESOLVED' | 'CLOSED';
}

export type ChangeRequestStatus =
  | 'DRAFT'
  | 'ANALYZING'
  | 'PROPOSED'
  | 'APPROVED_FOR_DEVELOPMENT'
  | 'IN_DEVELOPMENT'
  | 'TESTING'
  | 'SECURITY_REVIEW'
  | 'STAGING'
  | 'WAITING_FOR_ADMIN'
  | 'APPROVED_FOR_PRODUCTION'
  | 'REJECTED'
  | 'DEPLOYED'
  | 'ROLLED_BACK'
  | 'PENDING'
  | 'AWAITING_APPROVAL'
  | 'VERIFIED'
  | 'PATCH_READY'
  | 'APPROVED'
  | 'CHANGES_REQUESTED'
  | 'EXECUTED';

export interface ChangeRequest {
  changeId: string; // e.g. CR-2026-012
  id?: string; // alias for backwards compatibility
  requestedBy: string;
  aiAgent: string | AgentId;
  agentId?: AgentId; // alias for backwards compatibility
  title: string;
  description: string;
  reason: string;
  researchReferences: string[];
  affectedModules: string[];
  dependencies: string[];
  frontendImpact: string;
  backendImpact: string;
  databaseImpact: string;
  apiImpact: string;
  securityImpact: string;
  performanceImpact: string;
  regressionRisk: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | string;
  risk?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'; // alias
  testPlan: string;
  rollbackPlan: string;
  status: ChangeRequestStatus;
  stagingVersion: string;
  adminDecision: 'PENDING' | 'APPROVED' | 'REJECTED' | 'REQUESTED_CHANGES';
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
  // Optional backwards compatibility fields
  currentImplementation?: string;
  proposedChange?: string;
  filesToModify?: string[];
  beforeSnippet?: string;
  afterSnippet?: string;
  reviewedBy?: string;
  reviewedByUserId?: string;
  reviewedByUserRole?: string;
  reviewedAt?: string;
  adminNotes?: string;
  permissionLevelRequired?: AgentPermissionLevel;
  synthetic?: boolean;
  phase?: string;
  note?: string;
  requestedByUserId?: string;
  mutationType?: string;
  payload?: any;
  diffHash?: string;
  baseCommit?: string;
  actualDiff?: string;
  verificationResults?: any[];
  productionUntouched?: boolean;
  worktreeBranch?: string;
  testEvidence?: string;
  testsPassed?: number;
  testsFailed?: number;
  testsExecuted?: boolean;
}

export type TaskQueueStatus =
  | 'QUEUED'
  | 'RUNNING'
  | 'VERIFYING'
  | 'WAITING_APPROVAL'
  | 'STAGED_AWAITING_APPROVAL'
  | 'TESTING'
  | 'COMPLETED'
  | 'FAILED'
  | 'BLOCKED'
  | 'UNVERIFIED'
  | 'ROLLED_BACK';

export interface SubprocessVerificationCheck {
  checkId: string;
  name: string;
  command: string;
  executed: boolean;
  status: 'PASSED' | 'FAILED' | 'NOT_RUN';
  exitCode: number | null;
  durationMs: number;
  executedAt: string | null;
  stdoutSnippet: string;
  stderrSnippet: string;
}

export interface TaskExecutionEvidence {
  evidenceId: string;
  correlationId: string;
  taskId: string;
  taskTitle: string;
  executionStatus: 'QUEUED' | 'RUNNING' | 'VERIFYING' | 'FAILED' | 'BLOCKED';
  approvalStatus: 'NOT_REQUIRED' | 'AWAITING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'CHANGES_REQUESTED';
  verificationStatus: 'UNVERIFIED' | 'VERIFIED' | 'FAILED';
  deliveryStatus: 'NONE' | 'STAGED_ONLY' | 'APPLIED' | 'DEPLOYED';
  startedAt: string;
  completedAt: string | null;
  durationMs: number;
  actionInvoked: string;
  targetFiles: string[];
  worktreeBranch: string;
  actualDiffHash: string;
  baseCommit: string;
  verificationChecks: SubprocessVerificationCheck[];
  independentVerification: {
    verifiedIndependently: boolean;
    verifiedAt: string;
    worktreeDiffMatches: boolean;
    productionRemainedClean: boolean;
    baseCommitMatches: boolean;
    allChecksExitedZero: boolean;
    verifierNotes: string;
  };
  associatedChangeRequestId?: string;
  failureOrBlockingReason?: string;
  [key: string]: any;
}

export interface AgentTask {
  id: string;
  title: string;
  agentId: AgentId;
  status: TaskQueueStatus;
  startTime: string;
  endTime?: string;
  durationMs?: number;
  result?: string;
  error?: string;
  progress: number; // 0 - 100
  logs: string[];
  workflowStep?: string;
  evidence?: TaskExecutionEvidence;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  userOrAdmin: string;
  userId?: string;
  userRole?: string;
  agentId: AgentId;
  command: string;
  action: string;
  filesChanged: string[];
  databaseChanges: string[];
  apiChanges: string[];
  testsPassed: number;
  testsFailed: number;
  testsExecuted?: boolean;
  testEvidence?: string;
  diffHash?: string;
  baseCommit?: string;
  approvalStatus: 'N/A' | 'APPROVED' | 'REJECTED' | 'AUTO_LEVEL_1' | 'PENDING' | 'CHANGES_REQUESTED' | 'AWAITING_APPROVAL';
  deploymentStatus: 'DEPLOYED' | 'SKIPPED' | 'ROLLED_BACK' | 'PENDING' | 'CONFIG_APPLIED' | 'NOT_DEPLOYED_PHASE_1' | 'APPROVED_NO_DEPLOY_PHASE_1' | 'APPROVED_AWAITING_MANUAL_DEPLOY';
  errors: string[];
  level: AgentPermissionLevel;
}

export interface CricketRuleValidationResult {
  ruleName: string;
  scenario: string;
  expectedOutcome: string;
  actualOutcome: string;
  passed: boolean;
  deliveryDetails?: {
    batterRuns: number;
    extraType?: string;
    extraRuns?: number;
    isLegal: boolean;
    totalRuns: number;
    bowlerRunsConceded: number;
    strikeSwapped: boolean;
    batterBallsFaced: number;
  };
  notes?: string;
}

export interface DatabaseAuditResult {
  totalRecordsScanned: number;
  timestamp: string;
  duplicatesFound: { collection: string; id: string; name: string }[];
  brokenRelationships: { from: string; fromId: string; missingTo: string; missingId: string }[];
  orphanRecords: { collection: string; id: string; reason: string }[];
  corruptedScores: { matchId: string; issue: string }[];
  pointsTableDiscrepancies: { tournamentId: string; teamId: string; issue: string }[];
  syncConflicts: { key: string; conflictReason: string }[];
  status: 'CLEAN' | 'WARNINGS' | 'CRITICAL';
}

export interface SecurityAuditResult {
  timestamp: string;
  scorePercent: number;
  status: 'SECURE' | 'WARNINGS' | 'VULNERABILITIES';
  checks: {
    category: string;
    name: string;
    status: 'PASS' | 'WARNING' | 'FAIL';
    details: string;
    severity: IncidentSeverity;
    recommendation?: string;
  }[];
  privateDataExposuresDetected: number;
  unauthorizedAccessRisks: number;
}

export interface QATestResult {
  category: 'AUTH' | 'BOARD' | 'CLUB' | 'TOURNAMENT' | 'LEAGUE' | 'MATCH' | 'SCORING' | 'OFFLINE' | 'LIVE';
  testName: string;
  passed: boolean;
  durationMs: number;
  error?: string;
  assertions: string[];
}

export interface ProjectKnowledgeItem {
  id: string;
  category:
    | 'ARCHITECTURE'
    | 'DATABASE'
    | 'CRICKET_RULES'
    | 'SCORING_ENGINE'
    | 'APIS'
    | 'UI_COMPONENTS'
    | 'ROLES'
    | 'BUSINESS_RULES'
    | 'SECURITY';
  title: string;
  summary: string;
  content: string;
  version: string;
  updatedAt: string;
}

export interface OrchestratorCommandResponse {
  success: boolean;
  commandId: string;
  taskId?: string;
  interpretedIntent: string;
  dispatchedAgents: AgentId[];
  workflow: string[];
  currentStep: string;
  results: Record<string, any>;
  changeRequestCreated?: ChangeRequest;
  incidentsDetected?: Incident[];
  qaResults?: QATestResult[];
  requiresAdminApproval: boolean;
  auditLogId: string;
  summary: string;
  // Stage 2 Open-Ended Semantic Intelligence
  semanticInterpretation?: any;
  objectives?: string[];
  taskClassification?: string[];
  languageDetected?: 'ENGLISH' | 'URDU_NASTALIQ' | 'ROMAN_URDU' | 'MIXED_URDU_ENGLISH' | 'UNKNOWN';
  intentConfidence?: number;
  capabilityGaps?: string[];
  modelConnectivity?: string;
  executionPlan?: Array<{
    stepNumber: number;
    title: string;
    agent: string;
    description: string;
    toolRequired?: string;
    risk: string;
  }>;
  riskLevel?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  approvalRequirements?: {
    required: boolean;
    level: string;
    reason: string;
  };
  clarificationRequired?: boolean;
  clarificationQuestion?: string;
  executedToolResult?: any;
}

// ==========================================
// PART 2: ADVANCED AGENTS & SUBSYSTEM TYPES
// ==========================================

// 1. Performance Agent Types
export interface PerformanceIssue {
  issue: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  affectedFeature: string;
  rootCause: string;
  recommendedFix: string;
  expectedImprovement: string;
  filesAffected: string[];
  risk: 'LOW' | 'MEDIUM' | 'HIGH';
  testPlan: string;
  component?: string;
  description?: string;
  recommendation?: string;
}

export interface PerformanceMetric {
  name: string;
  value: number | string;
  unit: string;
  status: 'GOOD' | 'WARNING' | 'CRITICAL';
  target: string;
  details: string;
}

export interface PerformanceAuditReport {
  timestamp: string;
  score: number; // 0 - 100
  metrics: PerformanceMetric[];
  issues: PerformanceIssue[];
  bundleSizeKb: number;
  scoringLatencyMs: number;
  dbQueryAvgMs: number;
  memoryHeapMb?: number;
  benchmarks?: { metric: string; current: string; target: string; passed: boolean }[];
  recommendations: string[];
}

// 2. Offline & Live Sync Agent Types
export type SyncState = 'OFFLINE' | 'SYNC_PENDING' | 'SYNCING' | 'SYNCED' | 'ONLINE_SYNCED' | 'SYNC_ERROR' | 'CONFLICT';

export interface SyncQueueItem {
  id: string;
  type: 'BALL_RECORD' | 'SCORE_UPDATE' | 'INNINGS_STATE' | 'MATCH_STATE' | 'TOURNAMENT_POINTS';
  matchId: string;
  timestamp: string;
  payload: any;
  status: 'PENDING' | 'SYNCING' | 'SYNCED' | 'FAILED' | 'CONFLICT';
  retryCount: number;
  lastError?: string;
}

export interface SyncConflict {
  id: string;
  matchId: string;
  conflictField: string;
  localState: any;
  serverState: any;
  localScore?: { totalRuns: number; wickets: number; overs: string };
  localTimestamp?: string;
  serverScore?: { totalRuns: number; wickets: number; overs: string };
  serverTimestamp?: string;
  detectedAt: string;
  proposedResolution: string;
  status: 'DETECTED' | 'PROPOSED' | 'RESOLVED' | 'PENDING';
  resolutionNotes?: string;
  incidentId?: string;
}

export interface SyncTelemetry {
  currentState: SyncState;
  isOnline: boolean;
  pendingCount: number;
  syncedCount: number;
  errorCount: number;
  conflictCount: number;
  lastSyncTimestamp: string;
  networkLatencyMs: number;
  queue: SyncQueueItem[];
  conflicts: SyncConflict[];
}

// 3. Analytics Agent Types
export interface AnalyticsDashboardData {
  userAnalytics: {
    totalUsers: number;
    activeUsers: number;
    newUsersThisMonth: number;
    growthRatePercent: number;
    byRole: Record<string, number>;
  };
  matchAnalytics: {
    totalMatches: number;
    liveMatches: number;
    completedMatches: number;
    scoringSessionsThisWeek: number;
    avgOversPerMatch: number;
  };
  tournamentAnalytics: {
    totalTournaments: number;
    activeTournaments: number;
    totalLeagues: number;
    mostActiveTournament: string;
    matchesPerTournament: Record<string, number>;
    teamsRegistered?: number;
  };
  playerAnalytics: {
    totalPlayers: number;
    activePlayers: number;
    verifiedPlayers: number;
    topScorer: { name: string; runs: number };
    topWicketTaker: { name: string; wickets: number };
  };
  businessAnalytics: {
    totalBoards: number;
    totalClubs: number;
    academies: number;
    sponsorshipsCount: number;
    estimatedRevenuePkr: number;
    premiumSubscribers: number;
    adImpressions: number;
  };
  systemAnalytics: {
    totalErrorsRecorded: number;
    errorFrequencyPerHour: number;
    featureErrorRates: { feature: string; errors: number }[];
    syncSuccessRatePercent: number;
    uptimePercent?: number;
    errorRatePercent?: number;
  };
}

export interface AnalyticsQueryResult {
  query: string;
  answer: string;
  category: 'USERS' | 'MATCHES' | 'TOURNAMENTS' | 'PLAYERS' | 'BUSINESS' | 'SYSTEM';
  dataPoint: any;
  chartData?: { label: string; value: number }[];
  dataPoints?: { label: string; value: any }[];
}

// 4. Customer Support Agent Types
export type SupportCategory =
  | 'REGISTRATION'
  | 'LOGIN'
  | 'MATCH_CREATION'
  | 'TOURNAMENT'
  | 'SCORING'
  | 'SYNC'
  | 'SUBSCRIPTION'
  | 'GENERAL';

export interface SupportTicket {
  id: string;
  category: SupportCategory;
  userEmail: string;
  userName: string;
  subject: string;
  description: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'ESCALATED';
  assignedAgent: AgentId;
  resolution?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SupportChatMessage {
  id: string;
  sender: 'USER' | 'SUPPORT_AGENT';
  text: string;
  timestamp: string;
  suggestedActions?: { label: string; action: string }[];
}

// 5. Social Media Agent Types
export type SocialPlatform = 'facebook' | 'instagram' | 'x' | 'twitter' | 'youtube' | 'linkedin';

export interface SocialAccountConnection {
  id: string;
  platform: SocialPlatform;
  accountName: string;
  accountType: string; // 'Page', 'Business', 'Profile'
  connectionStatus: 'CONNECTED' | 'DISCONNECTED' | 'NEEDS_REAUTH' | 'NOT_YET_IMPLEMENTED';
  permissions: string[];
  connectedDate: string;
  connected?: boolean;
  handle?: string;
  lastSuccessfulAction?: string;
  lastError?: string;
  officialAuthRequiredNotice: string;
  oauthConfig: {
    clientIdConfigured: boolean;
    redirectUri: string;
    officialDocUrl: string;
  };
}

export type SocialPostCategory =
  | 'MATCH_ANNOUNCEMENT'
  | 'MATCH_RESULT'
  | 'TOURNAMENT_ANNOUNCEMENT'
  | 'LEAGUE_ANNOUNCEMENT'
  | 'POINTS_TABLE_UPDATE'
  | 'PLAYER_OF_MATCH'
  | 'TOP_PERFORMERS'
  | 'TOURNAMENT_PROMO'
  | 'ACADEMY_PROMO'
  | 'CLUB_PROMO'
  | 'TEAM_PROMO'
  | 'SPONSORSHIP'
  | 'CRICSPHERE_PROMO'
  | 'ENGAGEMENT'
  | 'DAILY_PROMO';

export type SocialPublishStatus =
  | 'DRAFT'
  | 'WAITING_APPROVAL'
  | 'APPROVED'
  | 'SCHEDULED'
  | 'PUBLISHING'
  | 'PUBLISHED'
  | 'FAILED'
  | 'CANCELLED';

export interface SocialPost {
  id: string;
  platform: SocialPlatform;
  targetAccount: string;
  category: SocialPostCategory;
  headline: string;
  caption: string;
  body?: string;
  scheduledFor?: string;
  hashtags: string[];
  callToAction: string;
  imageRecommendation: string;
  postingTime: string;
  status: SocialPublishStatus;
  approvalRequired: boolean;
  approvedBy?: string;
  approvedAt?: string;
  apiResponse?: string;
  error?: string;
  createdAt: string;
  publishedAt?: string;
}

export interface SocialScheduleConfig {
  id: string;
  frequency: 'DAILY' | 'WEEKLY' | 'SCHEDULED';
  platform: SocialPlatform;
  account: string;
  postingTime: string; // e.g. "19:00"
  contentCategory: SocialPostCategory;
  enabled: boolean;
  trustedAutoPublish: boolean; // Super Admin explicitly enabled only
  trustedScope?: string;
}

// 6. Deployment & Version Control Types
export interface VersionRecord {
  version: string; // e.g. "v1.0.2"
  releaseDate: string;
  changes: string[];
  filesChanged: string[];
  databaseMigrations: string[];
  apiChanges: string[];
  tests: { name: string; passed: boolean }[];
  securityResult: 'PASS' | 'WARNING' | 'FAIL';
  performanceResult: 'PASS' | 'WARNING' | 'FAIL';
  commitHash?: string;
  deployedBy?: string;
  deployedAt?: string;
  rollbackDigest?: string;
  approval: {
    approvedBy: string;
    approvedAt: string;
    level: AgentPermissionLevel;
  };
  deploymentResult: 'SUCCESS' | 'FAILED' | 'ROLLED_BACK' | 'PENDING';
}

export interface RollbackSnapshot {
  deploymentId: string;
  version: string;
  timestamp: string;
  databaseStateDigest: string;
  configDigest: string;
  isStable: boolean;
}

// 7. Full Health Check & Daily Operations Types
export interface FullHealthCheckReport {
  timestamp: string;
  overall: 'HEALTHY' | 'WARNING' | 'CRITICAL';
  criticalIssues: string[];
  highIssues: string[];
  mediumIssues: string[];
  lowIssues: string[];
  performanceProblems: string[];
  securityProblems: string[];
  failedTests: string[];
  pendingApprovals: number;
  failedBackgroundJobs: string[];
  socialMediaErrors: string[];
  recommendedActions: string[];
  subsystemScores: {
    subsystem: string;
    status: 'HEALTHY' | 'WARNING' | 'CRITICAL';
    latency: string;
  }[];
}

export interface DailyAiReport {
  date: string;
  systemHealth: 'HEALTHY' | 'WARNING' | 'CRITICAL';
  errorsSummary: string;
  securitySummary: string;
  performanceSummary: string;
  scoringSummary: string;
  syncSummary: string;
  usersSummary: string;
  matchesSummary: string;
  tournamentsSummary: string;
  socialMediaSummary: string;
  pendingApprovalsCount: number;
  recommendedActions: string[];
}

// 8. AI Notification System Types
export type NotificationType =
  | 'CRITICAL_BUG'
  | 'HIGH_SECURITY_ISSUE'
  | 'DATABASE_INTEGRITY_ISSUE'
  | 'LIVE_SCORING_FAILURE'
  | 'SYNC_CONFLICT'
  | 'DEPLOYMENT_FAILURE'
  | 'SOCIAL_PUBLISHING_FAILURE'
  | 'PERFORMANCE_DEGRADATION'
  | 'FAILED_TEST'
  | 'PENDING_APPROVAL';

export interface AiNotification {
  id: string;
  title: string;
  severity: IncidentSeverity;
  type: NotificationType;
  description: string;
  affectedSystem: string;
  recommendedAction: string;
  timestamp: string;
  read: boolean;
  actionTab?: string;
}

// ==========================================
// PART 1: AI COMMAND CENTER FOUNDATION TYPES
// ==========================================

export type AiPermissionMode =
  | 'MODE_A_ASSIST'
  | 'MODE_B_RESEARCH'
  | 'MODE_C_LEARNING'
  | 'MODE_D_UPGRADE';

export interface FreezeControlState {
  isFrozen: boolean;
  pauseResearch: boolean;
  pauseSelfLearning: boolean;
  pauseUpgrades: boolean;
  pauseDeployment: boolean;
  lastUpdated: string;
  frozenBy?: string;
  freezeReason?: string;
  frozenReason?: string;
  frozenAt?: string;
}

export type ResearchCategory =
  | 'SCORING_SYSTEMS'
  | 'TOURNAMENT_PLATFORMS'
  | 'LEAGUE_SYSTEMS'
  | 'ACADEMY_SYSTEMS'
  | 'PLAYER_MANAGEMENT'
  | 'CLUB_MANAGEMENT'
  | 'LIVE_SCORING'
  | 'CRICKET_ANALYTICS'
  | 'BROADCAST_SYSTEMS'
  | 'LIVE_GRAPHICS'
  | 'STREAMING'
  | 'SOCIAL_AUTOMATION'
  | 'SPONSORSHIP_SYSTEMS'
  | 'SPORTS_TECH'
  | 'MOBILE_UX'
  | 'AI_TECHNOLOGY'
  | 'AUTOMATION'
  | 'SECURITY'
  | 'PERFORMANCE';

export type ResearchStatus = 'DRAFT' | 'ANALYZED' | 'APPROVED' | 'ARCHIVED';
export type AdminDecision = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface ResearchRecord {
  researchId: string;
  topic: string;
  category: ResearchCategory;
  sourceName: string;
  sourceURL?: string;
  sourceType: 'WEB_SEARCH' | 'URL_ANALYSIS' | 'INDUSTRY_STANDARD' | 'DOCUMENTATION' | 'PLATFORM_STUDY';
  dateDiscovered: string;
  dateUpdated: string;
  summary: string;
  importantFeatures: string[];
  technicalFindings: string[];
  UXFindings: string[];
  cricketFindings: string[];
  securityFindings: string[];
  performanceFindings: string[];
  implementationIdeas: string[];
  cricSphereRelevance: string;
  complexity: 'LOW' | 'MEDIUM' | 'HIGH';
  securityImpact: string;
  status: ResearchStatus;
  adminDecision: AdminDecision;
  adminNotes?: string;
  decidedBy?: string;
  decidedAt?: string;
  relatedFeatureIds: string[];
  relatedResearchIds: string[];
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface ResearchComparisonResult {
  topic: string;
  comparedWithIds: string[];
  newFeatures: string[];
  duplicateIdeas: string[];
  improvedApproaches: string[];
  outdatedApproaches: string[];
  repeatedIndustryPatterns: string[];
  newTechnologies: string[];
  betterUX: string[];
  betterArchitecture: string[];
  betterSecurity: string[];
  betterPerformance: string[];
  cumulativeScore: number;
  summary: string;
}

export interface LearningCycleRecord {
  learningCycleId: string;
  researchUsed: string[];
  researchTopics: string[];
  previousKnowledgeVersion: string;
  newKnowledgeVersion: string;
  whatWasLearned: string;
  whatChanged: string;
  whyItChanged: string;
  recommendationsAffected: string[];
  architecturePatternsAffected: string[];
  designPrinciplesAffected: string[];
  adminAuthorization: {
    authorizedBy: string;
    authorizedAt: string;
    notes?: string;
  };
  timestamp: string;
}

export type FeatureDiscoveryStatus =
  | 'DISCOVERED'
  | 'ANALYZING'
  | 'PROPOSED'
  | 'APPROVED'
  | 'IN_DEVELOPMENT'
  | 'TESTING'
  | 'STAGING'
  | 'REJECTED'
  | 'DEPLOYED'
  | 'ARCHIVED';

export interface FeatureDiscoveryRecord {
  featureId: string;
  name: string;
  description: string;
  source: string; // researchId or topic
  sourceResearchId?: string;
  userBenefit: string;
  cricketBenefit: string;
  technicalRequirements: string[];
  dependencies: string[];
  securityConsiderations: string;
  dataRequirements: string;
  UIRequirements: string;
  APIRequirements: string;
  complexity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  compatibilityRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  recommendedStage: 'STAGE_1_MVP' | 'STAGE_2_CORE' | 'STAGE_3_ADVANCED';
  status: FeatureDiscoveryStatus;
  discoveredAt: string;
  updatedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  adminNotes?: string;
}

export interface ResearchScheduleConfig {
  id: string;
  topic: string;
  category: ResearchCategory;
  frequency: 'MANUAL' | 'DAILY' | 'WEEKLY' | 'MONTHLY';
  active: boolean;
  isActive?: boolean;
  lastRun?: string;
  nextRun?: string;
  runCount: number;
  autoStoreDraft: boolean;
  notes?: string;
}

export type ScheduledResearchTask = ResearchScheduleConfig;

export interface AppKnowledgeNode {
  id: string;
  name: string;
  category: 'GOVERNANCE' | 'COMPETITION' | 'MATCH' | 'SCORING' | 'BROADCAST' | 'INTELLIGENCE';
  description: string;
  recordsCount: number;
  dependencies: string[];
  dependents: string[];
  criticalImpactIfChanged: string[];
  status: 'STABLE' | 'ACTIVE' | 'SYNCED';
}

export interface AppKnowledgeGraph {
  version: string;
  lastUpdated: string;
  nodes: AppKnowledgeNode[];
  totalEntitiesCount: number;
}

// ==========================================
// PART 2: CONTROLLED DEVELOPMENT & AUTONOMOUS UPGRADE TYPES
// ==========================================

export type PipelineStage =
  | 'RESEARCH'
  | 'ANALYSIS'
  | 'FEATURE_PROPOSAL'
  | 'ARCHITECTURE'
  | 'DEVELOPMENT'
  | 'QA'
  | 'SECURITY'
  | 'STAGING'
  | 'APP_ADMIN_APPROVAL'
  | 'PRODUCTION';

export type ProductMaturityArea =
  | 'UI_UX'
  | 'MOBILE'
  | 'DESKTOP'
  | 'ACCESSIBILITY'
  | 'PERFORMANCE'
  | 'SECURITY'
  | 'SCALABILITY'
  | 'DATABASE'
  | 'API'
  | 'CRICKET_SCORING'
  | 'TOURNAMENT'
  | 'LEAGUE'
  | 'BOARD'
  | 'PLAYERS'
  | 'CLUBS'
  | 'BROADCAST'
  | 'GRAPHICS'
  | 'SPONSORS'
  | 'ANALYTICS'
  | 'AI'
  | 'OFFLINE_MODE'
  | 'REALTIME_SYNC'
  | 'RELIABILITY'
  | 'TESTING'
  | 'MAINTAINABILITY';

export interface ProductMaturityReport {
  id: string;
  area: ProductMaturityArea;
  areaLabel: string;
  currentState: string;
  problem: string;
  evidence: string;
  research: string;
  proposedImprovement: string;
  impact: string;
  risk: string;
  implementationPlan: string;
  status: 'ANALYZED' | 'PROPOSAL_GENERATED' | 'IN_STAGING' | 'VERIFIED';
  updatedAt: string;
}

export interface DesignSystemFinding {
  id: string;
  category: string; // e.g. Navigation, Mobile Layout, Scoring UI, Accessibility
  topic: string;
  currentPattern: string;
  recommendedImprovement: string;
  approvedLearningReference: string;
  evidence: string;
  status: 'PROPOSED' | 'APPROVED_STAGING' | 'REJECTED';
}

export interface ArchitectureFinding {
  id: string;
  category:
    | 'TECH_DEBT'
    | 'DUPLICATE_SYSTEMS'
    | 'WEAK_APIS'
    | 'SCALABILITY'
    | 'SECURITY'
    | 'DATA_FLOW'
    | 'SEPARATION_OF_CONCERNS'
    | 'COMPLEXITY'
    | 'MODULARIZATION';
  title: string;
  description: string;
  affectedModules: string[];
  researchReference: string;
  safeMigrationStrategy: string;
  risk: 'LOW' | 'MEDIUM' | 'HIGH';
  status: 'IDENTIFIED' | 'STAGED' | 'RESOLVED';
}

export interface CricketRulesValidationReport {
  id: string;
  ruleCategory: string; // e.g. MCC Laws, No-ball Extras, Over limits, NRR math, Qualification
  lawReference: string;
  testScenario: string;
  validationResult: 'VALID' | 'WARNING' | 'FAIL';
  notes: string;
  timestamp: string;
}

export interface AutomatedTestSuiteResult {
  id: string;
  category:
    | 'UNIT'
    | 'INTEGRATION'
    | 'API'
    | 'DATABASE'
    | 'UI'
    | 'MOBILE'
    | 'CRICKET_RULES'
    | 'SECURITY'
    | 'REGRESSION'
    | 'PERFORMANCE';
  testName: string;
  status: 'PASSED' | 'FAILED';
  durationMs: number;
  assertionsCount: number;
  details: string;
}

export interface StagingBuild {
  stagingVersion: string; // e.g. "v1.2.0-staging.1"
  changeRequestId: string;
  title: string;
  builtAt: string;
  status: 'READY_FOR_PREVIEW' | 'APPROVED' | 'REJECTED' | 'DEPLOYED';
  testSummary: { passed: number; failed: number; total: number };
  securityStatus: 'PASSED' | 'WARNING';
  databaseMigrationStrategy: string;
  rollbackAvailable: boolean;
  rollbackVersion: string;
  previewUrl?: string;
  diffSummary: {
    filesAdded: number;
    filesModified: number;
    linesChanged: number;
  };
}

export interface PostDeploymentLearningReport {
  id: string;
  version?: string;
  title?: string;
  deploymentVersion: string;
  deployedAt: string;
  deployedBy?: string;
  whatWorked: string[];
  whatDidNotWork: string[];
  whatShouldBeImproved: string[];
  whatWasLearned: string | string[];
  whatShouldBeResearchedNext: string[];
  whatToResearchNext?: string[];
  generatedAt: string;
}

export type PostDeploymentReport = PostDeploymentLearningReport;

export interface AcceptanceTestStep {
  testNumber: number;
  stepNumber?: number;
  title: string;
  commandOrAction: string;
  expectedOutcome: string;
  status: 'PENDING' | 'RUNNING' | 'PASSED' | 'FAILED';
  outputLogs: string[];
  verifiedAt?: string;
  lastRunTimestamp?: string;
  agent?: string;
  details?: string;
}

// ==========================================
// REAL INTERNET RESEARCH ENGINE TYPES
// ==========================================

export type ResearchTargetType =
  | 'WEB_SEARCH'
  | 'PUBLIC_URL'
  | 'WEBSITE'
  | 'PUBLIC_WEB_APP'
  | 'PUBLIC_PRODUCT_PAGE'
  | 'PUBLIC_DOCUMENTATION'
  | 'PUBLIC_MARKETING_PAGE'
  | 'PUBLIC_HELP_CENTER';

export type SourceReliabilityClass =
  | 'OFFICIAL'
  | 'DOCUMENTATION'
  | 'PRIMARY_SOURCE'
  | 'REPUTABLE_SECONDARY_SOURCE'
  | 'COMMUNITY'
  | 'MARKETING'
  | 'UNKNOWN';

export type SourceActivityStatus =
  | 'QUEUED'
  | 'OPENING'
  | 'READING'
  | 'ANALYZING'
  | 'COMPLETED'
  | 'FAILED'
  | 'BLOCKED'
  | 'ACCESS_LIMITED';

export interface SourceActivity {
  sourceActivityId: string;
  researchSessionId: string;
  url: string;
  domain: string;
  title: string;
  sourceType: ResearchTargetType;
  status: SourceActivityStatus;
  startedAt: string;
  completedAt?: string;
  duration?: number; // milliseconds
  contentAvailable: boolean;
  findingsCount: number;
  error?: string;
  citationReference?: string;
  reliabilityClass: SourceReliabilityClass;
  objective?: string;
  extractedPoints: string[];
}

export interface ResearchFindingItem {
  findingId: string;
  researchSessionId: string;
  sourceId: string;
  topic: string;
  finding: string;
  sourceURL: string;
  sourceType: string;
  confidence: number; // 0..100
  relatedModules: string[];
  relatedFeatures: string[];
  createdAt: string;
}

export type CricSphereFeatureStatus =
  | 'AVAILABLE_IN_CRICSPHERE'
  | 'MISSING_FROM_CRICSPHERE'
  | 'PARTIALLY_IMPLEMENTED'
  | 'CAN_BE_IMPROVED'
  | 'NOT_RELEVANT'
  | 'DUPLICATE';

export interface CricSphereComparisonFeature {
  comparisonId: string;
  featureName: string;
  category: string;
  researchedSystem: string;
  statusInCricSphere: CricSphereFeatureStatus;
  comparisonDetails: string;
  recommendation: string;
}

export type ResearchSessionStatus =
  | 'QUEUED'
  | 'STARTING'
  | 'SEARCHING'
  | 'OPENING_SOURCE'
  | 'READING'
  | 'ANALYZING'
  | 'COMPARING'
  | 'SAVING'
  | 'COMPLETED'
  | 'PARTIALLY_COMPLETED'
  | 'FAILED'
  | 'CANCELLED';

export interface ResearchSession {
  researchSessionId: string;
  adminUserId: string;
  command: string;
  status: ResearchSessionStatus;
  startedAt: string;
  completedAt?: string;
  researchMode: 'WEB_SEARCH' | 'PUBLIC_URL' | 'COMPREHENSIVE';
  targetCount: number;
  successfulTargets: number;
  failedTargets: number;
  sourcesFound: number;
  findingsCount: number;
  knowledgeUpdates: number;
  featureSuggestions: number;
  errorCount: number;
  searchQueries: string[];
  sources: SourceActivity[];
  findings: ResearchFindingItem[];
  comparisons: CricSphereComparisonFeature[];
  knowledgeNotes: string[];
  summaryReport?: string;
  savedResearchId?: string;
  errorReason?: string;
  elapsedMs?: number;
}

export type ResearchEventType =
  | 'research.started'
  | 'research.query'
  | 'research.search_results'
  | 'research.source.opened'
  | 'research.source.reading'
  | 'research.source.analyzing'
  | 'research.finding.created'
  | 'research.comparison.started'
  | 'research.knowledge.updated'
  | 'research.completed'
  | 'research.failed'
  | 'research.cancelled';

export interface ResearchEvent {
  type: ResearchEventType;
  sessionId: string;
  timestamp: string;
  payload: any;
}

// ==========================================
// PART 4: AGENTIC AI OPERATING SYSTEM TYPES
// ==========================================

export type AiReasoningMode = 'FAST' | 'BALANCED' | 'DEEP' | 'MAXIMUM';
export type AiResearchDepth = 'FAST' | 'BALANCED' | 'DEEP' | 'MAXIMUM';

export type AgenticStepType =
  | 'UNDERSTAND'
  | 'THINK'
  | 'PLAN'
  | 'DECIDE_TOOLS'
  | 'EXECUTE_TOOL'
  | 'VERIFY'
  | 'SYNTHESIZE'
  | 'STAGE_APPROVAL'
  | 'COMPLETE';

export interface AgenticStep {
  stepId: string;
  type: AgenticStepType;
  title: string;
  description: string;
  agentId: AgentId;
  toolUsed?: string;
  toolInput?: any;
  toolOutput?: any;
  durationMs: number;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'SKIPPED';
  startedAt: string;
  completedAt?: string;
}

export interface AgenticPlan {
  planId: string;
  goal: string;
  userCommand: string;
  reasoningMode: AiReasoningMode;
  researchDepth: AiResearchDepth;
  maximumIntelligence: boolean;
  steps: AgenticStep[];
  toolsDecided: string[];
  requiresApproval: boolean;
  status: 'PLANNED' | 'EXECUTING' | 'COMPLETED' | 'FAILED' | 'APPROVAL_REQUIRED';
  createdAt: string;
  completedAt?: string;
}

export interface AiCapabilityRecord {
  id: string;
  name: string;
  category: 'REASONING' | 'RESEARCH' | 'CRICKET_RULES' | 'DATABASE' | 'SECURITY' | 'DEVELOPMENT' | 'TOOLS';
  version: string;
  description: string;
  adminApproved: boolean;
  approvedBy?: string;
  approvedAt?: string;
  status: 'ACTIVE' | 'EXPERIMENTAL' | 'DEPRECATED' | 'DISABLED';
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  toolsSupported: string[];
}

export interface AdminAiSettings {
  maximumIntelligence: boolean;
  reasoningMode: AiReasoningMode;
  researchDepth: AiResearchDepth;
  webResearchEnabled: boolean;
  selfLearningEnabled: boolean;
  autoDraftChangeRequests: boolean;
  strictProductionApproval: boolean;
  mccLawsEnforcement: 'STRICT' | 'STANDARD';
  groundingSearchProvider: 'GEMINI_SEARCH_GROUNDING' | 'DIRECT_FETCH';
  maxThinkingIterations: number;
  lastUpdated: string;
  updatedBy: string;
}

export interface AgenticExecutionResult {
  executionId: string;
  command: string;
  understanding: {
    intent: string;
    targetEntities: string[];
    domainScope:
      | 'CRICKET_RULES'
      | 'LIVE_SCORING'
      | 'INTERNET_RESEARCH'
      | 'SYSTEM_HEALTH'
      | 'CODE_DEV'
      | 'SECURITY'
      | 'APP_CONTROL_THEME'
      | 'APP_CONTROL_SHARE_MATCH'
      | 'APP_CONTROL_BROADCAST_SHARE'
      | 'APP_CONTROL_BROADCAST_THEME'
      | 'APP_CONTROL_OFFICIAL_GRAPHIC'
      | 'APP_CONTROL_EVENT_GRAPHIC';
    reasoningMode: AiReasoningMode;
  };
  deepThoughts: string[];
  plan: AgenticPlan;
  toolExecutions: {
    toolName: string;
    callArgs: any;
    output: any;
    durationMs: number;
    status: 'SUCCESS' | 'ERROR' | 'SYNTHETIC_STUB' | 'SKIPPED';
  }[];
  verificationNotes: string[];
  finalAnswer: string;
  requiresAdminApproval: boolean;
  changeRequestId?: string;
  researchSessionId?: string;
  completedAt: string;
}

// ============================================================================
// PART 4: MULTI-MODEL AI OPERATING SYSTEM (28-POINT ARCHITECTURE)
// ============================================================================

export type AiProviderId = 'google' | 'openai' | 'anthropic' | 'deepseek' | 'zhipu';

export type AiRoutingStrategy =
  | 'SINGLE_MODEL'
  | 'MULTI_MODEL'
  | 'MODEL_PANEL'
  | 'CONSENSUS_MODE'
  | 'CRITIQUE_MODE'
  | 'DEBATE_MODE'
  | 'VERIFICATION_MODE'
  | 'RESEARCH_MODE'
  | 'DEVELOPMENT_MODE'
  | 'QA_MODE'
  | 'SECURITY_MODE';

export type MultiModelCollaborationMode =
  | 'PROPOSER_CRITIC_VERIFIER'
  | 'INDEPENDENT_PANEL'
  | 'CHALLENGE_DEBATE'
  | 'SPECIALIST_CONSORTIUM';

export interface ModelCapabilityRecord {
  provider: AiProviderId;
  modelId: string;
  displayName: string;
  role: string;
  reasoningCapability: 'BASIC' | 'STRONG' | 'MAXIMUM';
  codingCapability: 'BASIC' | 'ADVANCED' | 'ARCHITECTURAL';
  visionCapability: boolean;
  webResearchCapability: boolean;
  toolCallingCapability: boolean;
  longContextCapability: boolean;
  multilingualCapability: boolean;
  structuredOutputCapability: boolean;
  maxContext: number;
  maxOutput: number;
  availability: 'ONLINE' | 'STANDBY' | 'DEGRADED' | 'RATE_LIMITED';
  status: 'ACTIVE' | 'EXPERIMENTAL' | 'STANDBY';
  costClass: 'FREE_TIER' | 'LOW' | 'MEDIUM' | 'PREMIUM';
  adminEnabled: boolean;
  priority: number;
  lastHealthCheck: string;
  lastUpdated: string;
}

export interface AiToolDefinition {
  toolId: string;
  name: string;
  description: string;
  provider: string;
  allowedRoles: string[];
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  readWrite: 'READ' | 'WRITE';
  requiredApproval: 'NONE' | 'LEVEL_1' | 'LEVEL_2' | 'LEVEL_3' | 'LEVEL_4' | 'LEVEL_5';
  allowedScopes: string[];
  parameters: Record<string, any>;
  validationSchema?: string;
  timeoutMs: number;
  auditRequired: boolean;
  enabled: boolean;
}

export interface ModelOutputItem {
  source: string;
  model: string;
  provider: AiProviderId;
  timestamp: string;
  taskId: string;
  confidenceScore: number;
  evidence: string[];
  claims: string[];
  assumptions: string[];
  recommendations: string[];
  limitations: string[];
  rawText?: string;
}

export interface ModelDebateRecord {
  id: string;
  topic: string;
  command: string;
  proposer: {
    model: string;
    proposal: string;
    keyPoints: string[];
  };
  critic: {
    model: string;
    counterPoints: string[];
    vulnerabilitiesIdentified: string[];
    riskScore: number;
  };
  verifier: {
    model: string;
    technicalFeasibility: 'VERIFIED' | 'QUESTIONABLE' | 'UNFEASIBLE';
    factualChecks: { claim: string; verified: boolean; notes: string }[];
  };
  synthesizer: {
    model: string;
    finalDecision: string;
    consensusRatePercent: number;
    decisionFactors: string[];
    mitigations: string[];
  };
  timestamp: string;
  adminReviewed: boolean;
}

export interface ConsensusReport {
  reportId: string;
  topic: string;
  modelsConsulted: string[];
  agreementPoints: string[];
  contradictions: string[];
  missingEvidence: string[];
  technicalFeasibility: 'HIGH' | 'MEDIUM' | 'LOW';
  riskScore: number;
  estimatedCostClass: string;
  implementationComplexity: 'LOW' | 'MEDIUM' | 'HIGH' | 'ARCHITECTURAL';
  finalRecommendation: string;
  generatedAt: string;
}

export interface PersistentKnowledgeEntry {
  researchId: string;
  topic: string;
  feature: string;
  source: string;
  sourceUrl: string;
  sourceDate: string;
  discoveredAt: string;
  description: string;
  evidence: string;
  CricSphereRelevance: string;
  implementationDifficulty: 'EASY' | 'MODERATE' | 'COMPLEX';
  technicalRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  securityRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  estimatedValue: string;
  relatedModules: string[];
  status:
    | 'DISCOVERED'
    | 'ANALYZING'
    | 'VERIFIED'
    | 'PROPOSED'
    | 'APPROVED'
    | 'REJECTED'
    | 'IMPLEMENTED'
    | 'TESTING'
    | 'DEPLOYED'
    | 'ARCHIVED';
  adminDecision?: 'APPROVED' | 'REJECTED' | 'PENDING';
  createdByAI: string;
  reviewedBy?: string;
  reviewDate?: string;
}

export interface ScheduledResearchConfig {
  id: string;
  name: string;
  frequency: 'DAILY' | 'WEEKLY' | 'MONTHLY';
  enabled: boolean;
  topics: string[];
  allowedDomains: string[];
  blockedDomains: string[];
  maxSourcesPerCycle: number;
  maxToolCallsPerCycle: number;
  maxExecutionTimeMinutes: number;
  dailyBudgetLimitUsd: number;
  lastRunAt?: string;
  nextRunAt?: string;
  findingsCount: number;
}

export interface MultiModelAuditRecord {
  taskId: string;
  adminId: string;
  provider: AiProviderId;
  model: string;
  command: string;
  toolsUsed: string[];
  researchSources: string[];
  modelsConsulted: string[];
  actionsTaken: string[];
  approvalRequired: boolean;
  approvalStatus: 'NOT_REQUIRED' | 'PENDING' | 'APPROVED' | 'REJECTED';
  executionTimeMs: number;
  tokenUsage: { prompt: number; completion: number; total: number };
  estimatedCostUsd: number;
  result: string;
  errors: string[];
  finalStatus: 'SUCCESS' | 'PARTIAL' | 'FAILED' | 'BLOCKED_BY_POLICY';
  timestamp: string;
}

export interface AiBudgetControl {
  dailyBudgetUsd: number;
  monthlyBudgetUsd: number;
  spentTodayUsd: number;
  spentThisMonthUsd: number;
  perTaskBudgetUsd: number;
  maxTokensPerTask: number;
  maxToolCallsPerTask: number;
  maxResearchSourcesPerTask: number;
  maxAgentIterations: number;
  maxExecutionTimeSeconds: number;
  intelligenceProfile: 'CHEAP' | 'BALANCED' | 'QUALITY' | 'MAXIMUM_INTELLIGENCE';
  failoverEnabled: boolean;
  failoverPriority: AiProviderId[];
}

export interface QaAgentResult {
  agentType:
    | 'FUNCTIONAL_QA'
    | 'SCORING_QA'
    | 'TOURNAMENT_QA'
    | 'BROADCAST_QA'
    | 'SECURITY_QA'
    | 'PERFORMANCE_QA'
    | 'DATABASE_QA'
    | 'UI_UX_QA'
    | 'REGRESSION_QA';
  testSuiteName: string;
  totalTests: number;
  passedCount: number;
  failedCount: number;
  evidence: string[];
  governingStandardsChecked: string[];
  status: 'PASSED' | 'FAILED' | 'WARNING';
  timestamp: string;
}

export interface MultiModelOsState {
  models: ModelCapabilityRecord[];
  tools: AiToolDefinition[];
  budget: AiBudgetControl;
  scheduledResearch: ScheduledResearchConfig[];
  debates: ModelDebateRecord[];
  consensusReports: ConsensusReport[];
  qaResults: QaAgentResult[];
  recentAudits: MultiModelAuditRecord[];
  activeRoutingStrategy: AiRoutingStrategy;
}

// ============================================================================
// PART 5: ROADMAP ENGINE & 15-STEP AUTO-IMPROVEMENT CYCLE (POINTS 28-35)
// ============================================================================

export type RoadmapCategory =
  | 'NOW'
  | 'NEXT'
  | 'LATER'
  | 'RESEARCH_REQUIRED'
  | 'WAITING_FOR_ADMIN'
  | 'IN_DEVELOPMENT'
  | 'IN_TESTING'
  | 'READY_FOR_DEPLOYMENT';

export interface AiRoadmapItem {
  id: string;
  title: string;
  category: RoadmapCategory;
  description: string;
  sourceOrigin: 'RESEARCH' | 'BUG_DETECTION' | 'ADMIN_PRIORITY' | 'MCC_STANDARDS';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  technicalDependencies: string[];
  securityRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  affectedModules: string[];
  requiredApprovalLevel: 'LEVEL_1' | 'LEVEL_2' | 'LEVEL_3' | 'LEVEL_4' | 'LEVEL_5';
  createdAt: string;
  updatedAt: string;
}

export interface DailyImprovementCycleStep {
  stepNumber: number;
  name: string;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'BLOCKED_PENDING_ADMIN' | 'SKIPPED';
  outputSummary: string;
  details?: Record<string, any>;
  completedAt?: string;
}

export interface DailyImprovementCycleRun {
  runId: string;
  startedAt: string;
  completedAt?: string;
  initiatedBy: string;
  overallStatus: 'IN_PROGRESS' | 'COMPLETED' | 'WAITING_FOR_ADMIN_APPROVAL' | 'FAILED';
  steps: DailyImprovementCycleStep[];
  proposalsGenerated: string[];
  critiquesConducted: number;
  testsPassed: number;
  stagingReady: boolean;
  productionApprovalRequired: boolean;
  productionApproved: boolean;
}

// ============================================================================
// PART 6: APP GLOBAL CONTROL & THEME ENGINE (WHOLE-APP AI MUTATIONS)
// ============================================================================

export type AppThemeId =
  | 'obsidian_arena'
  | 'crisp_daylight'
  | 'lords_pavilion'
  | 'glacier_sport'
  | 'royal_championship'
  | 'turf_horizon';

export interface ThemeHistoryEntry {
  version: number;
  themeId: AppThemeId;
  themeName: string;
  appliedBy: string;
  appliedAt: string;
  previousThemeId?: AppThemeId;
  note?: string;
}

export interface ThemeDefinition {
  id: AppThemeId;
  name: string;
  nameUrdu: string;
  tagline: string;
  description: string;
  researchBasis: string;
  designStyle: string;
  category: 'dark' | 'light';
  contrastRatio: string;
  primaryColor: string;
  primaryHoverColor?: string;
  primaryTextColor?: string;
  accentColor: string;
  surfaceColor: string;
  surfaceHoverColor?: string;
  surfaceElevatedColor?: string;
  backgroundColor: string;
  bgSubtleColor?: string;
  textColor: string;
  secondaryTextColor: string;
  textSubtleColor?: string;
  borderColor: string;
  borderSubtleColor?: string;
  glowColor: string;
  dangerColor?: string;
  successColor?: string;
  warningColor?: string;
  badgeClass: string;
  rootClass: string;
  cardBgClass: string;
  accentGradient: string;
  radiusCard: string;
  radiusControl: string;
  fontDisplayStyle?: string;
}

export interface AppFeatureFlags {
  aiBallByBallCommentary: boolean;
  autoDlsCalculation: boolean;
  alphaOverlay60fps: boolean;
  highContrastDayMode: boolean;
  soundEffects: boolean;
  hapticFeedback: boolean;
}

export interface AppGlobalSettings {
  activeThemeId: AppThemeId;
  isExplicitTheme?: boolean;
  themeUpdatedAt?: string;
  themeVersion?: number;
  lastKnownGoodThemeId?: AppThemeId;
  themeHistory?: ThemeHistoryEntry[];
  globalAnnouncement?: string;
  featureFlags: AppFeatureFlags;
  lastAppliedMutation?: {
    type: 'THEME_CHANGE' | 'FEATURE_FLAG' | 'GLOBAL_ANNOUNCEMENT';
    description: string;
    appliedBy: string;
    appliedAt: string;
    appliedAtTimestamp?: number;
    approvedBy: string;
  };
  stagedMutation?: {
    id: string;
    type: 'THEME_CHANGE' | 'FEATURE_FLAG' | 'GLOBAL_ANNOUNCEMENT';
    targetThemeId?: AppThemeId;
    title: string;
    researchSummary: string;
    recommendedThemeName: string;
    status: 'STAGED' | 'APPROVED' | 'REJECTED';
    proposedAt: string;
    approvalTicketId?: string;
  };
  updatedAt: string;
}





