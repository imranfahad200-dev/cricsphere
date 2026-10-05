// ============================================================================
// CRICSPHERE UNIVERSAL TOOL REGISTRY - TYPES & SCHEMAS
// ============================================================================

export type ToolModuleCategory =
  | 'AUTH_ADMIN'
  | 'BOARD'
  | 'OFFICIALS'
  | 'TEAMS'
  | 'PLAYERS'
  | 'TOURNAMENTS'
  | 'LEAGUES'
  | 'POOLS'
  | 'FIXTURES'
  | 'SCORING'
  | 'MATCH'
  | 'BROADCAST'
  | 'GRAPHICS'
  | 'THEMES'
  | 'SHARING'
  | 'SETTINGS'
  | 'RESEARCH'
  | 'AUDIT_QA'
  | 'PAYMENT';

export type ToolRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type ToolPermissionLevel =
  | 'LEVEL_1_AUTO'
  | 'LEVEL_2_ADMIN_APPROVAL'
  | 'LEVEL_3_SUPER_ADMIN_ONLY';

export type ConfirmationPolicyMode = 'STRICT' | 'BALANCED' | 'AUTONOMOUS';

export interface ToolParameterDefinition {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';
  description: string;
  required: boolean;
  default?: any;
  enum?: (string | number)[];
}

export interface UniversalToolDefinition {
  toolId: string;
  name: string;
  description: string;
  module: ToolModuleCategory;
  action: string;
  parameters: ToolParameterDefinition[];
  requiredPermissions: string[];
  requiredRole: string[];
  riskLevel: ToolRiskLevel;
  requiresConfirmation: boolean;
  readOrWrite: 'READ' | 'WRITE';
  auditRequired: boolean;
  enabled: boolean;
}

export interface EntityResolutionContext {
  boardId?: string;
  boardName?: string;
  competitionId?: string;
  competitionName?: string;
  tournamentId?: string;
  tournamentName?: string;
  leagueId?: string;
  poolId?: string;
  poolName?: string;
  teamId?: string;
  teamName?: string;
  matchId?: string;
  matchTitle?: string;
  playerId?: string;
  playerName?: string;
  officialId?: string;
  officialName?: string;
  themeId?: string;
  themeName?: string;
  graphicType?: string;
  platform?: 'WHATSAPP' | 'TWITTER' | 'FACEBOOK' | 'INSTAGRAM' | 'CLIPBOARD';
  confidenceScore: number;
  isAmbiguous: boolean;
  ambiguityCandidates?: { id: string; label: string; details?: string }[];
  clarificationPrompt?: string;
}

export interface CommandPlanStep {
  stepId: string;
  stepNumber: number;
  toolId: string;
  toolName: string;
  description: string;
  resolvedArgs: Record<string, any>;
  riskLevel: ToolRiskLevel;
  requiresConfirmation: boolean;
  status: 'PLANNED' | 'EXECUTING' | 'SUCCESS' | 'FAILED' | 'SKIPPED' | 'WAITING_CONFIRMATION';
  result?: any;
  error?: string;
  durationMs?: number;
}

export interface UniversalCommandPlan {
  planId: string;
  command: string;
  intent: string;
  entities: EntityResolutionContext;
  steps: CommandPlanStep[];
  overallRisk: ToolRiskLevel;
  requiresConfirmation: boolean;
  confirmationReason?: string;
  status: 'PENDING' | 'EXECUTING' | 'COMPLETED' | 'FAILED' | 'CONFIRMATION_REQUIRED';
  createdAt: string;
  executedAt?: string;
}

export interface UniversalExecutionResult {
  success: boolean;
  toolId: string;
  action: string;
  data: any;
  message: string;
  messageUrdu?: string;
  timestamp: string;
  verificationPassed: boolean;
  auditLogId?: string;
  error?: string;
}
