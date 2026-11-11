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
  userId: string;
  userName: string;
  userEmail: string;
  role: 'super_admin';
  isAppAdmin: true;
  isInspectionSession: true;
  permissions: string[];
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
    | 'INSPECTION_RATE_LIMIT_EXCEEDED'
    | 'INSPECTION_MUTATION_BLOCKED';
  environment: string;
  reason?: string;
  ipAddress?: string;
  sessionId?: string;
  userId?: string;
}

const DEFAULT_LIFETIME_MS = 60 * 60 * 1000; // 60 minutes
const MAX_ACTIVATION_ATTEMPTS_PER_MIN = 10;

// Rate limiting memory store
const activationAttemptsByIp: Map<string, { count: number; resetAt: number }> = new Map();

// Active in-memory inspection sessions
const activeInspectionSessions: Map<string, InspectionSession> = new Map();

// Inspection audit log buffer
const auditLogs: InspectionAuditLogEntry[] = [];

// ============================================================================
// 2. ENVIRONMENT VALIDATION (FAIL CLOSED)
// ============================================================================

export function isInspectionAccessAllowed(envOverride?: string): {
  allowed: boolean;
  environment: 'development' | 'staging' | 'production' | 'unknown';
  reason?: string;
} {
  const env = (envOverride !== undefined ? envOverride : (process.env.NODE_ENV || '')).toLowerCase().trim();

  if (!env) {
    return {
      allowed: false,
      environment: 'unknown',
      reason: 'Environment is undefined or missing. Inspection access fails closed.',
    };
  }

  if (env === 'production' || env === 'prod') {
    return {
      allowed: false,
      environment: 'production',
      reason: 'Temporary inspection access is strictly prohibited in production environments.',
    };
  }

  if (env === 'development' || env === 'dev' || env === 'test') {
    return {
      allowed: true,
      environment: 'development',
    };
  }

  if (env === 'staging' || env === 'stage') {
    return {
      allowed: true,
      environment: 'staging',
    };
  }

  return {
    allowed: false,
    environment: 'unknown',
    reason: `Ambiguous environment '${env}'. Only explicit development or staging allows inspection access.`,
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
    envOverride?: string;
    bootstrapKeyProvided?: string;
  }): { success: true; session: InspectionSession } | { success: false; status: number; error: string } {
    const ip = options?.ipAddress || '127.0.0.1';

    // 1. Rate limiting
    const rateCheck = checkActivationRateLimit(ip);
    if (!rateCheck.allowed) {
      recordAuditLog({
        eventType: 'INSPECTION_RATE_LIMIT_EXCEEDED',
        environment: options?.envOverride || process.env.NODE_ENV || 'unknown',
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
        eventType: 'INSPECTION_ACTIVATION_REJECTED',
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

    // 3. Optional bootstrap key validation if configured in server environment
    const configuredBootstrapKey = process.env.ADMIN_INSPECTION_BOOTSTRAP_KEY;
    if (configuredBootstrapKey && configuredBootstrapKey.trim()) {
      if (!options?.bootstrapKeyProvided || !timingSafeEqualString(configuredBootstrapKey.trim(), options.bootstrapKeyProvided.trim())) {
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
      userId: 'usr_cricsphere_admin',
      userName: 'App Administrator (Inspection Mode)',
      userEmail: 'admin@cricsphere.com',
      role: 'super_admin',
      isAppAdmin: true,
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
