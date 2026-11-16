/**
 * CricSphere Master Admin Architecture Control Room
 * Phase B2.2 — Part 2B-2: Temporary Admin Inspection Access Service
 *
 * Implements a strictly controlled, secure temporary inspection session
 * exclusively for Development and Staging environments.
 *
 * SECURITY INVARIANTS:
 * 1. Fails closed in Production (NODE_ENV === 'production' or missing/ambiguous env).
 * 2. Grants strictly scoped read-only inspection access (isInspectionSession: true).
 * 3. Prohibits any approval, rejection, code mutation, or deployment actions.
 * 4. Cryptographic session generation with 60-minute default lifetime.
 * 5. Server-side session validation, rate limiting, and timing-safe comparisons.
 * 6. Full audit logging without ever logging secrets, tokens, or credentials.
 */

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

// ============================================================================
// 1. DATA CONTRACTS & CONFIGURATION
// ============================================================================

export interface InspectionSession {
  sessionId: string;
  token: string;
  principalType: 'inspection_guest';
  userId: string;
  userName: string;
  userEmail: string;
  role: 'inspection_guest';
  isAppAdmin: false;
  isInspectionSession: true;
  permissions: [
    'READ_ONLY_INSPECTION',
    'INSPECT_ARCHITECTURE',
    'INSPECT_AGENTS',
    'INSPECT_APPROVALS',
    'INSPECT_HEALTH'
  ];
  environment: 'development' | 'staging';
  createdAt: number;
  expiresAt: number;
  lastActivityAt: number;
  ipAddress?: string;
  userAgent?: string;
}

export interface InspectionAuditLogEntry {
  id: string;
  timestamp: string;
  eventType:
    | 'INSPECTION_SESSION_CREATED'
    | 'INSPECTION_SESSION_ACTIVATED'
    | 'INSPECTION_SESSION_EXPIRED'
    | 'INSPECTION_SESSION_REVOKED'
    | 'INSPECTION_ACTIVATION_REJECTED'
    | 'INSPECTION_HOST_BLOCKED'
    | 'INSPECTION_RATE_LIMIT_EXCEEDED'
    | 'INSPECTION_MUTATION_BLOCKED'
    | 'DEV_ROBOT_EXECUTION_STARTED'
    | 'DEV_ROBOT_EXECUTION_COMPLETED'
    | 'DEV_ROBOT_EXECUTION_BLOCKED';
  environment: string;
  reason?: string;
  ipAddress?: string;
  sessionId?: string;
  userId?: string;
}

const DEFAULT_LIFETIME_MS = 15 * 60 * 1000; // Short-lived 15-minute server-validated inspection session
const MAX_ACTIVATION_ATTEMPTS_PER_MIN = 20;

// Rate limiting memory store
const activationAttemptsByIp: Map<string, { count: number; resetAt: number }> = new Map();

// Active in-memory inspection sessions
const activeInspectionSessions: Map<string, InspectionSession> = new Map();

// Inspection audit log buffer
const auditLogs: InspectionAuditLogEntry[] = [];

// ============================================================================
// 2. ENVIRONMENT VALIDATION (FAIL CLOSED)
// ============================================================================

export interface EnvironmentCheckOptions {
  env?: string;
  cricsphereEnv?: string;
  appEnv?: string;
  productionMode?: string;
  featureFlag?: string;
  kService?: string;
  kRevision?: string;
  gcpProject?: string;
  requestHost?: string;
}

// ONLY Development Preview (ais-dev-*) and Staging (ais-staging-*) prefixes are permitted.
// Shared Preview (ais-pre-*) is EXPLICITLY EXCLUDED and fails closed.
const VERIFIED_PREVIEW_SERVICE_PREFIXES = ['ais-dev-', 'ais-staging-'];
const SHARED_PREVIEW_PREFIX = 'ais-pre-';

function isProductionEnvValue(val: string): boolean {
  return val === 'production' || val === 'prod' || val === 'live';
}

function isDevEnvValue(val: string): boolean {
  return val === 'development' || val === 'dev' || val === 'test';
}

function isStagingEnvValue(val: string): boolean {
  return val === 'staging' || val === 'stage';
}

function extractCleanHostname(rawHost?: string): string {
  if (!rawHost || typeof rawHost !== 'string') return '';
  const first = rawHost.split(',')[0].trim().toLowerCase();
  if (!first) return '';
  try {
    if (first.startsWith('http://') || first.startsWith('https://')) {
      return new URL(first).hostname.toLowerCase();
    }
  } catch {
    // ignore malformed URL
  }
  return first.replace(/:\d+$/, '').trim();
}

export function isInspectionAccessAllowed(options?: string | EnvironmentCheckOptions): {
  allowed: boolean;
  environment: 'development' | 'staging' | 'production' | 'unknown';
  isCloudRunPreview?: boolean;
  isSharedPreview?: boolean;
  reason?: string;
} {
  const optsObj: EnvironmentCheckOptions | undefined = typeof options === 'object' ? options : undefined;

  const cricsphereEnv = (
    optsObj?.cricsphereEnv !== undefined
      ? optsObj.cricsphereEnv
      : (process.env.CRICSPHERE_ENV || '')
  ).toLowerCase().trim();

  const appEnv = (
    optsObj?.appEnv !== undefined
      ? optsObj.appEnv
      : (process.env.APP_ENV || '')
  ).toLowerCase().trim();

  const productionMode = (
    optsObj?.productionMode !== undefined
      ? optsObj.productionMode
      : (process.env.PRODUCTION_MODE || '')
  ).toLowerCase().trim();

  const nodeEnv = (
    typeof options === 'string'
      ? options
      : optsObj?.env !== undefined
        ? optsObj.env
        : (process.env.NODE_ENV || '')
  ).toLowerCase().trim();

  const kService = (
    optsObj?.kService !== undefined
      ? optsObj.kService
      : (process.env.K_SERVICE || '')
  ).toLowerCase().trim();

  const kRevision = (
    optsObj?.kRevision !== undefined
      ? optsObj.kRevision
      : (process.env.K_REVISION || '')
  ).toLowerCase().trim();

  const gcpProject = (
    optsObj?.gcpProject !== undefined
      ? optsObj.gcpProject
      : (process.env.GOOGLE_CLOUD_PROJECT || process.env.GCP_PROJECT || '')
  ).toLowerCase().trim();

  const cleanHost = extractCleanHostname(optsObj?.requestHost);

  // 1. Explicit production overrides ALWAYS win and fail closed immediately
  if (
    isProductionEnvValue(cricsphereEnv) ||
    isProductionEnvValue(appEnv) ||
    productionMode === 'true' ||
    productionMode === '1'
  ) {
    return {
      allowed: false,
      environment: 'production',
      reason: 'Explicit production override is active. Inspection access fails closed.',
    };
  }

  // 2. Shared Preview (ais-pre-*) is STRICTLY BLOCKED regardless of service/flag settings
  if (
    kService.startsWith(SHARED_PREVIEW_PREFIX) ||
    kRevision.startsWith(SHARED_PREVIEW_PREFIX) ||
    cleanHost.startsWith(SHARED_PREVIEW_PREFIX) ||
    cleanHost.includes(`.${SHARED_PREVIEW_PREFIX}`)
  ) {
    return {
      allowed: false,
      environment: 'unknown',
      isCloudRunPreview: true,
      isSharedPreview: true,
      reason: 'Shared Preview (ais-pre-*) is explicitly prohibited from inheriting development inspection bypass.',
    };
  }

  // 3. Cloud Run / Host production indicators check ALWAYS wins over preview heuristics
  const hasCloudRunProdIndicator =
    kService.includes('prod') ||
    kService.includes('production') ||
    kService.includes('cricsphere-live') ||
    kRevision.includes('prod') ||
    kRevision.includes('production') ||
    gcpProject.includes('prod') ||
    gcpProject.includes('production') ||
    (cleanHost.length > 0 &&
      !cleanHost.startsWith('localhost') &&
      !cleanHost.startsWith('127.0.0.1') &&
      !cleanHost.startsWith('[::1]') &&
      !cleanHost.startsWith('ais-dev-') &&
      !cleanHost.startsWith('ais-staging-') &&
      (cleanHost.includes('cricsphere.com') || cleanHost.includes('prod')));

  if (hasCloudRunProdIndicator) {
    return {
      allowed: false,
      environment: 'production',
      reason: 'Service, revision, project, or host indicates production. Temporary inspection access fails closed.',
    };
  }

  // Resolve explicit feature flag (FAIL CLOSED BY DEFAULT when unset)
  const rawFeatureFlag =
    optsObj?.featureFlag !== undefined
      ? optsObj.featureFlag
      : (process.env.ENABLE_DEV_INSPECTION_MODE ?? process.env.ALLOW_DEV_INSPECTION ?? 'false');
  const featureFlag = String(rawFeatureFlag).toLowerCase().trim();
  const isFlagEnabled = featureFlag === 'true' || featureFlag === '1' || featureFlag === 'enabled';

  // 4. Verified Google AI Studio Development Preview instances (ais-dev-*, ais-staging-*)
  // Note: Never classify Shared Preview (ais-pre-*) here — already blocked above.
  if (typeof options !== 'string' && kService) {
    const matchedPrefix = VERIFIED_PREVIEW_SERVICE_PREFIXES.find((prefix) => kService.startsWith(prefix));
    if (!matchedPrefix) {
      return {
        allowed: false,
        environment: 'unknown',
        reason: `Cloud Run service '${kService}' is not an explicitly authorized development preview service. Fails closed.`,
      };
    }

    const explicitAppOverride = cricsphereEnv || appEnv;
    if (explicitAppOverride && !isDevEnvValue(explicitAppOverride) && !isStagingEnvValue(explicitAppOverride)) {
      return {
        allowed: false,
        environment: 'unknown',
        reason: `Ambiguous CRICSPHERE_ENV/APP_ENV '${explicitAppOverride}' on preview service. Fails closed.`,
      };
    }

    const resolvedEnv: 'development' | 'staging' =
      matchedPrefix === 'ais-staging-' || isStagingEnvValue(explicitAppOverride)
        ? 'staging'
        : 'development';

    if (!isFlagEnabled) {
      return {
        allowed: false,
        environment: resolvedEnv,
        isCloudRunPreview: true,
        reason: 'Explicit non-production feature flag ENABLE_DEV_INSPECTION_MODE is not enabled.',
      };
    }

    return {
      allowed: true,
      environment: resolvedEnv,
      isCloudRunPreview: true,
      isSharedPreview: false,
    };
  }

  // 5. Non-Cloud-Run local/development resolution
  const effectiveEnv =
    typeof options === 'string'
      ? nodeEnv
      : optsObj?.env !== undefined
        ? nodeEnv
        : (cricsphereEnv || appEnv || nodeEnv);

  if (!effectiveEnv) {
    return {
      allowed: false,
      environment: 'unknown',
      reason: 'Environment is undefined or missing. Inspection access fails closed.',
    };
  }

  if (isProductionEnvValue(effectiveEnv)) {
    return {
      allowed: false,
      environment: 'production',
      reason: 'Temporary inspection access is strictly prohibited in production environments.',
    };
  }

  const isDev = isDevEnvValue(effectiveEnv);
  const isStaging = isStagingEnvValue(effectiveEnv);
  if (!isDev && !isStaging) {
    return {
      allowed: false,
      environment: 'unknown',
      reason: `Ambiguous environment '${effectiveEnv}'. Only explicit local development or authorized ais-dev-* preview allows inspection access.`,
    };
  }

  if (!isFlagEnabled) {
    return {
      allowed: false,
      environment: isDev ? 'development' : 'staging',
      reason: 'Explicit non-production feature flag ENABLE_DEV_INSPECTION_MODE is not enabled.',
    };
  }

  return {
    allowed: true,
    environment: isDev ? 'development' : 'staging',
    isCloudRunPreview: false,
  };
}

/**
 * Verifies whether the AI Robot autonomous development & sandbox verification workflow
 * is allowed to execute in the current environment (local dev or ais-dev-* only; never ais-pre-* or production).
 */
export function isDevRobotModeAllowed(options?: EnvironmentCheckOptions): {
  allowed: boolean;
  environment: 'development' | 'staging' | 'production' | 'unknown';
  isSharedPreview?: boolean;
  reason?: string;
} {
  const check = isInspectionAccessAllowed(options);
  if (!check.allowed) {
    return check;
  }
  return {
    allowed: true,
    environment: check.environment,
    isSharedPreview: false,
  };
}

// ============================================================================
// 2B. DETERMINISTIC READ-ONLY INSPECTION COMMAND POLICY
// ============================================================================

export interface ReadOnlyCommandPolicyResult {
  allowed: boolean;
  category: 'READ_ONLY_DIAGNOSTIC' | 'MUTATION_BLOCKED';
  reason?: string;
  matchedRule?: string;
}

const MUTATION_COMMAND_PATTERNS: Array<{ rule: string; pattern: RegExp; message: string }> = [
  {
    rule: 'APPROVAL_MUTATION',
    pattern: /\b(approve|reject|request\s+changes|review\s+change\s*request|sign\s*off|authorize\s+(?:\w+\s+){0,2}proposal|manzoor|rad)\b/i,
    message: 'Approving, rejecting, or reviewing change requests is forbidden in read-only inspection mode.',
  },
  {
    rule: 'DEPLOY_OR_GIT_MUTATION',
    pattern: /\b(deploy|release|rollback|revert|git\s+(commit|push|merge|checkout|reset|rebase|worktree)|create\s+(?:\w+\s+){0,2}worktree|merge\s+pr|push\s+to\s+main)\b/i,
    message: 'Deployment, rollback, Git, or worktree mutations are forbidden in read-only inspection mode.',
  },
  {
    rule: 'FILE_OR_CODE_MUTATION',
    pattern: /\b(create\s+(?:a\s+|new\s+)?file|modify\s+(?:\w+\s+){0,2}(?:file|code|server|component)|edit\s+(?:\w+\s+){0,2}(?:file|code|server|component)|write\s+(?:\w+\s+){0,2}(?:file|code)|delete\s+(?:\w+\s+){0,2}(?:file|code)|remove\s+(?:\w+\s+){0,2}file|apply\s+(?:\w+\s+){0,2}patch|stage\s+(?:\w+\s+){0,2}change|stage-change|refactor\s+|auto-?fix|fix\s+(?:\w+\s+){0,2}(?:bug|code|file|issue)|implement\s+(?:\w+\s+){0,2}(?:feature|component|module|fix)|add\s+(?:new\s+)?feature|update\s+(?:\w+\s+){0,2}code|badlo|tabdeel)\b/i,
    message: 'File creation, code modification, patching, or staging changes are forbidden in read-only inspection mode.',
  },
  {
    rule: 'THEME_OR_CONFIG_MUTATION',
    pattern: /\b((?:change|apply|update|switch|set|modify)\s+(?:\w+\s+){0,3}theme|theme\s+(?:\w+\s+){0,2}(?:change|badlo|update|switch|apply)|thim\s+badlo|(?:freeze|unfreeze|resume)\s+(?:\w+\s+){0,2}ai|(?:toggle|enable|disable)\s+(?:\w+\s+){0,2}self[- ]?learning|(?:change|update|modify|set)\s+(?:\w+\s+){0,3}(?:permission\s+mode|settings|config|configuration|feature\s+flags?)|save\s+(?:\w+\s+){0,2}settings)\b/i,
    message: 'Theme, AI freeze, permission mode, and configuration mutations are forbidden in read-only inspection mode.',
  },
  {
    rule: 'SCHEDULER_OR_CYCLE_MUTATION',
    pattern: /\b((?:run|execute|trigger)\s+(?:\w+\s+){0,2}cycle|run-cycle|(?:trigger|update|modify)\s+(?:\w+\s+){0,2}scheduler|(?:start|execute|cancel|run)\s+(?:\w+\s+){0,2}research|daily\s+improvement|run\s+daily\s+ai\s+operations|run\s+(?:\w+\s+){0,2}qa\s+suite|trigger\s+learning\s+cycle)\b/i,
    message: 'Executing improvement cycles, scheduler triggers, or persistent research runs is forbidden in read-only inspection mode.',
  },
  {
    rule: 'USER_ROLE_OR_DB_MUTATION',
    pattern: /\b((?:promote|create|delete|suspend)\s+(?:\w+\s+){0,2}user|(?:elevate|change|update|modify)\s+(?:\w+\s+){0,2}role|grant\s+(?:\w+\s+){0,2}admin|reset\s+(?:\w+\s+){0,2}password|drop\s+table|truncate|delete\s+(?:\w+\s+){0,2}(?:match|player)|modify\s+(?:\w+\s+){0,2}database|mutate\s+)\b/i,
    message: 'User, role, credential, and database mutations are forbidden in read-only inspection mode.',
  },
  {
    rule: 'DESTRUCTIVE_SYSTEM_COMMAND',
    pattern: /(rm\s+-rf|sudo\s+|shutdown|kill\s+-9|process\.exit|eval\(|exec\()/i,
    message: 'Destructive or arbitrary system commands are strictly blocked.',
  },
];

export function evaluateReadOnlyInspectionCommandPolicy(command: string): ReadOnlyCommandPolicyResult {
  const trimmed = (command || '').trim();
  if (!trimmed) {
    return {
      allowed: false,
      category: 'MUTATION_BLOCKED',
      matchedRule: 'EMPTY_COMMAND',
      reason: 'Command string is required.',
    };
  }

  for (const rule of MUTATION_COMMAND_PATTERNS) {
    if (rule.pattern.test(trimmed)) {
      return {
        allowed: false,
        category: 'MUTATION_BLOCKED',
        matchedRule: rule.rule,
        reason: `Forbidden: Read-only Development Preview inspection cannot execute mutating commands. ${rule.message}`,
      };
    }
  }

  // Catch Urdu/Arabic script theme or mutation verbs (note: JS \b does not work on non-ASCII Arabic letters)
  if (/(بدلو|بدل\s*د|بدلیں|تبدیل|منظور|مسترد|اپلائی|تھیم.*بدل|theme.*بدل)/i.test(trimmed)) {
    return {
      allowed: false,
      category: 'MUTATION_BLOCKED',
      matchedRule: 'URDU_MUTATION_INTENT',
      reason: 'Forbidden: Read-only Development Preview inspection cannot execute state-changing or theme mutation commands.',
    };
  }

  return {
    allowed: true,
    category: 'READ_ONLY_DIAGNOSTIC',
  };
}

// ============================================================================
// 3. SECURITY UTILITIES
// ============================================================================

/**
 * Timing-safe string comparison to protect against side-channel timing attacks
 */
export function timingSafeEqualString(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    // Perform dummy comparison to equalize timing
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Check and record activation rate limit
 */
export function checkActivationRateLimit(ip: string): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const entry = activationAttemptsByIp.get(ip);

  if (!entry || now > entry.resetAt) {
    activationAttemptsByIp.set(ip, { count: 1, resetAt: now + 60 * 1000 });
    return { allowed: true, remaining: MAX_ACTIVATION_ATTEMPTS_PER_MIN - 1 };
  }

  if (entry.count >= MAX_ACTIVATION_ATTEMPTS_PER_MIN) {
    return { allowed: false, remaining: 0 };
  }

  entry.count++;
  return { allowed: true, remaining: MAX_ACTIVATION_ATTEMPTS_PER_MIN - entry.count };
}

export function recordAuditLog(entry: Omit<InspectionAuditLogEntry, 'id' | 'timestamp'>): void {
  const log: InspectionAuditLogEntry = {
    id: `audit_insp_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  auditLogs.push(log);
  if (auditLogs.length > 200) auditLogs.shift();
}

export function getAuditLogs(): InspectionAuditLogEntry[] {
  return [...auditLogs];
}

// ============================================================================
// 4. INSPECTION SESSION MANAGER
// ============================================================================

export class InspectionSessionManager {
  private sessionLifetimeMs: number;

  constructor(lifetimeMs = DEFAULT_LIFETIME_MS) {
    this.sessionLifetimeMs = lifetimeMs;
  }

  /**
   * Creates a new temporary inspection session
   */
  public createInspectionSession(options?: {
    ipAddress?: string;
    userAgent?: string;
    envOverride?: string | EnvironmentCheckOptions;
    bootstrapKeyProvided?: string;
  }): { success: true; session: InspectionSession } | { success: false; status: number; error: string } {
    const ip = options?.ipAddress || '127.0.0.1';

    // 1. Rate limiting
    const rateCheck = checkActivationRateLimit(ip);
    if (!rateCheck.allowed) {
      const rawEnv = typeof options?.envOverride === 'string' ? options.envOverride : options?.envOverride?.env || process.env.NODE_ENV || 'unknown';
      recordAuditLog({
        eventType: 'INSPECTION_RATE_LIMIT_EXCEEDED',
        environment: rawEnv,
        ipAddress: ip,
        reason: 'Too many inspection activation requests. Rate limit exceeded.',
      });
      return {
        success: false,
        status: 429,
        error: 'Too many inspection activation attempts. Please wait 1 minute before retrying.',
      };
    }

    // 2. Strict environment check (fail closed)
    const envCheck = isInspectionAccessAllowed(options?.envOverride);
    if (!envCheck.allowed) {
      recordAuditLog({
        eventType: envCheck.isSharedPreview ? 'INSPECTION_HOST_BLOCKED' : 'INSPECTION_ACTIVATION_REJECTED',
        environment: envCheck.environment,
        ipAddress: ip,
        reason: envCheck.reason,
      });
      return {
        success: false,
        status: 403,
        error: envCheck.reason || 'Temporary inspection access is disabled in this environment.',
      };
    }

    // 3. Optional bootstrap key validation if explicitly provided
    const configuredBootstrapKey = process.env.ADMIN_INSPECTION_BOOTSTRAP_KEY;
    if (configuredBootstrapKey && configuredBootstrapKey.trim() && options?.bootstrapKeyProvided) {
      if (!timingSafeEqualString(configuredBootstrapKey.trim(), options.bootstrapKeyProvided.trim())) {
        recordAuditLog({
          eventType: 'INSPECTION_ACTIVATION_REJECTED',
          environment: envCheck.environment,
          ipAddress: ip,
          reason: 'Invalid inspection bootstrap key provided.',
        });
        return {
          success: false,
          status: 401,
          error: 'Unauthorized: Invalid inspection bootstrap key.',
        };
      }
    }

    // 4. Generate cryptographically secure session identifier & token
    const sessionId = `insp_sess_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
    const token = `insp_tok_${crypto.randomBytes(32).toString('hex')}`;
    const now = Date.now();
    const expiresAt = now + this.sessionLifetimeMs;

    const session: InspectionSession = {
      sessionId,
      token,
      principalType: 'inspection_guest',
      userId: 'usr_inspection_guest',
      userName: 'Inspection Guest',
      userEmail: 'guest-inspector@cricsphere.internal',
      role: 'inspection_guest',
      isAppAdmin: false,
      isInspectionSession: true,
      permissions: [
        'READ_ONLY_INSPECTION',
        'INSPECT_ARCHITECTURE',
        'INSPECT_AGENTS',
        'INSPECT_APPROVALS',
        'INSPECT_HEALTH',
      ],
      environment: envCheck.environment as 'development' | 'staging',
      createdAt: now,
      expiresAt,
      lastActivityAt: now,
      ipAddress: ip,
      userAgent: options?.userAgent,
    };

    activeInspectionSessions.set(token, session);

    recordAuditLog({
      eventType: 'INSPECTION_SESSION_CREATED',
      environment: envCheck.environment,
      ipAddress: ip,
      sessionId,
      userId: session.userId,
    });

    return { success: true, session };
  }

  /**
   * Validates an inspection token and verifies it has not expired
   */
  public validateInspectionToken(token: string): InspectionSession | null {
    if (!token || typeof token !== 'string') return null;

    const session = activeInspectionSessions.get(token);
    if (!session) return null;

    const now = Date.now();
    if (now > session.expiresAt) {
      activeInspectionSessions.delete(token);
      recordAuditLog({
        eventType: 'INSPECTION_SESSION_EXPIRED',
        environment: session.environment,
        sessionId: session.sessionId,
        userId: session.userId,
      });
      return null;
    }

    session.lastActivityAt = now;
    return session;
  }

  /**
   * Explicitly revokes an inspection session
   */
  public revokeInspectionSession(token: string): boolean {
    const session = activeInspectionSessions.get(token);
    if (session) {
      activeInspectionSessions.delete(token);
      recordAuditLog({
        eventType: 'INSPECTION_SESSION_REVOKED',
        environment: session.environment,
        sessionId: session.sessionId,
        userId: session.userId,
      });
      return true;
    }
    return false;
  }

  /**
   * Cleans up expired inspection sessions
   */
  public purgeExpiredSessions(): number {
    const now = Date.now();
    let purged = 0;
    for (const [token, session] of activeInspectionSessions.entries()) {
      if (now > session.expiresAt) {
        activeInspectionSessions.delete(token);
        purged++;
      }
    }
    return purged;
  }

  public getActiveSessionsCount(): number {
    return activeInspectionSessions.size;
  }
}

export const inspectionSessionManager = new InspectionSessionManager();
