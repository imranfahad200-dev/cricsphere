/**
 * CricSphere Transitional AI Execution Boundary
 *
 * Enforces minimal environment & sandbox isolation for the AI Command Center
 * while the new Command Center security architecture is being designed:
 *  - Fails closed in Production, Shared Previews (ais-pre-*), and unrecognized remote origins
 *  - Restricts implicit workspace access strictly to unpublished local dev or authorized ais-dev-* containers
 *  - Blocks client-supplied role override headers
 *  - Never stores secrets or issues legacy inspection tokens
 */

import type express from 'express';

export type BoundaryEnvironment = 'development' | 'staging' | 'production' | 'unknown';

export interface BoundaryAuditEvent {
  timestamp: string;
  eventType:
    | 'AI_COMMAND_EXECUTION'
    | 'DEV_ROBOT_EXECUTION_STARTED'
    | 'DEV_ROBOT_EXECUTION_COMPLETED'
    | 'DEV_ROBOT_EXECUTION_BLOCKED'
    | 'AI_BOUNDARY_BLOCKED';
  environment: string;
  userId?: string;
  reason?: string;
}

export interface ExecutionBoundaryCheckResult {
  allowed: boolean;
  environment: BoundaryEnvironment;
  isProduction: boolean;
  isSharedPreview: boolean;
  isLocalWorkspace: boolean;
  isCloudRunDevPreview: boolean;
  reason?: string;
}

const boundaryAuditLog: BoundaryAuditEvent[] = [];

export function recordAiBoundaryEvent(event: Omit<BoundaryAuditEvent, 'timestamp'>): void {
  boundaryAuditLog.unshift({
    ...event,
    timestamp: new Date().toISOString(),
  });
  if (boundaryAuditLog.length > 200) {
    boundaryAuditLog.length = 200;
  }
}

export function getAiBoundaryAuditLogs(): BoundaryAuditEvent[] {
  return [...boundaryAuditLog];
}

export function extractBoundaryRequestHost(req: express.Request): string {
  const forwardedHost = typeof req.headers['x-forwarded-host'] === 'string' ? req.headers['x-forwarded-host'] : '';
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin : '';
  const host = typeof req.headers.host === 'string' ? req.headers.host : '';

  for (const candidate of [forwardedHost, origin, host]) {
    const low = candidate.toLowerCase();
    if (low.includes('ais-pre-')) {
      return candidate;
    }
    if (low.includes('cricsphere.com') || low.includes('cricsphere.app')) {
      return candidate;
    }
  }
  return forwardedHost || origin || host || '';
}

export function hasForgedRoleHeader(req: express.Request): boolean {
  const suspiciousHeaders = ['x-user-role', 'x-role', 'x-admin-override', 'x-impersonate-role', 'x-app-admin'];
  return suspiciousHeaders.some((h) => req.headers[h] !== undefined);
}

function normalizeHostname(raw: string): string {
  const trimmed = (raw || '').trim().toLowerCase();
  if (!trimmed) return '';
  try {
    if (trimmed.includes('://')) {
      return new URL(trimmed).hostname.toLowerCase();
    }
  } catch {
    // Fallback below
  }
  const withoutPort = trimmed.replace(/:\d+$/, '');
  return withoutPort.replace(/^\[|\]$/g, '');
}

function isLoopbackHost(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    hostname === '0.0.0.0' ||
    hostname.endsWith('.localhost')
  );
}

function isLoopbackIp(ip?: string | null): boolean {
  if (!ip) return true;
  const clean = ip.trim().toLowerCase();
  return clean === '127.0.0.1' || clean === '::1' || clean === '::ffff:127.0.0.1';
}

export function checkAiExecutionBoundary(envOverride?: {
  NODE_ENV?: string;
  CRICSPHERE_ENV?: string;
  APP_ENV?: string;
  PRODUCTION_MODE?: string;
  K_SERVICE?: string;
  K_REVISION?: string;
  GCP_PROJECT?: string;
  requestHost?: string;
}): ExecutionBoundaryCheckResult {
  const nodeEnv = (envOverride?.NODE_ENV ?? process.env.NODE_ENV ?? '').toLowerCase().trim();
  const cricsphereEnv = (envOverride?.CRICSPHERE_ENV ?? process.env.CRICSPHERE_ENV ?? '').toLowerCase().trim();
  const appEnv = (envOverride?.APP_ENV ?? process.env.APP_ENV ?? '').toLowerCase().trim();
  const productionMode = (envOverride?.PRODUCTION_MODE ?? process.env.PRODUCTION_MODE ?? '').toLowerCase().trim();
  const kService = (envOverride?.K_SERVICE ?? process.env.K_SERVICE ?? '').toLowerCase().trim();
  const kRevision = (envOverride?.K_REVISION ?? process.env.K_REVISION ?? '').toLowerCase().trim();
  const gcpProject = (
    envOverride?.GCP_PROJECT ??
    process.env.GOOGLE_CLOUD_PROJECT ??
    process.env.GCP_PROJECT ??
    ''
  )
    .toLowerCase()
    .trim();
  const requestHost = (envOverride?.requestHost ?? '').toLowerCase().trim();
  const hostname = normalizeHostname(requestHost);

  const isSharedPreview =
    kService.startsWith('ais-pre-') ||
    kRevision.startsWith('ais-pre-') ||
    requestHost.includes('ais-pre-');

  if (isSharedPreview) {
    return {
      allowed: false,
      environment: 'production',
      isProduction: false,
      isSharedPreview: true,
      isLocalWorkspace: false,
      isCloudRunDevPreview: false,
      reason: 'Shared Preview (ais-pre-*) is isolated from AI Command Center workspace execution.',
    };
  }

  const isExplicitProduction =
    cricsphereEnv === 'production' ||
    cricsphereEnv === 'prod' ||
    appEnv === 'production' ||
    appEnv === 'prod' ||
    productionMode === 'true' ||
    kService.includes('prod') ||
    kRevision.includes('prod') ||
    gcpProject.includes('prod') ||
    gcpProject.includes('cricsphere-live') ||
    hostname === 'cricsphere.com' ||
    hostname.endsWith('.cricsphere.com') ||
    hostname.endsWith('.cricsphere.app') ||
    (!kService && nodeEnv === 'production');

  if (isExplicitProduction) {
    return {
      allowed: false,
      environment: 'production',
      isProduction: true,
      isSharedPreview: false,
      isLocalWorkspace: false,
      isCloudRunDevPreview: false,
      reason: 'AI Command Center unauthenticated workspace execution is blocked in production.',
    };
  }

  const isStaging =
    cricsphereEnv === 'staging' ||
    appEnv === 'staging' ||
    nodeEnv === 'staging' ||
    kService.startsWith('ais-staging-');

  const isCloudRunDevPreview = kService.startsWith('ais-dev-') || kRevision.startsWith('ais-dev-');
  const isLocalWorkspace = !kService && (nodeEnv === 'development' || nodeEnv === 'test');

  if (!isCloudRunDevPreview && !isStaging && !isLocalWorkspace) {
    return {
      allowed: false,
      environment: 'unknown',
      isProduction: false,
      isSharedPreview: false,
      isLocalWorkspace: false,
      isCloudRunDevPreview: false,
      reason: 'Unrecognized or unverified runtime environment fails closed.',
    };
  }

  // Hostname validation when requestHost is provided
  if (hostname) {
    const allowedDevCloudHost =
      (isCloudRunDevPreview || isStaging) &&
      (hostname.includes('ais-dev-') ||
        hostname.includes('ais-staging-') ||
        hostname.endsWith('.run.app') ||
        hostname.endsWith('.aistudio.google.com') ||
        hostname.endsWith('.googleusercontent.com'));

    if (!isLoopbackHost(hostname) && !allowedDevCloudHost) {
      return {
        allowed: false,
        environment: isStaging ? 'staging' : 'development',
        isProduction: false,
        isSharedPreview: false,
        isLocalWorkspace,
        isCloudRunDevPreview,
        reason: `Unrecognized remote host '${hostname}' is blocked from AI Command Center workspace access.`,
      };
    }
  }

  return {
    allowed: true,
    environment: isStaging ? 'staging' : 'development',
    isProduction: false,
    isSharedPreview: false,
    isLocalWorkspace,
    isCloudRunDevPreview,
  };
}

export function isAuthorizedWorkspaceRequest(req: express.Request): {
  allowed: boolean;
  boundary: ExecutionBoundaryCheckResult;
  reason?: string;
} {
  const requestHost = extractBoundaryRequestHost(req);
  const boundary = checkAiExecutionBoundary({ requestHost });

  if (!boundary.allowed) {
    return { allowed: false, boundary, reason: boundary.reason };
  }

  // If origin header is explicitly present, verify it matches loopback or authorized dev preview host
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
  if (origin) {
    const originHost = normalizeHostname(origin);
    const allowedOriginHost =
      isLoopbackHost(originHost) ||
      ((boundary.isCloudRunDevPreview || boundary.environment === 'staging') &&
        (originHost.includes('ais-dev-') ||
          originHost.includes('ais-staging-') ||
          originHost.endsWith('.run.app') ||
          originHost.endsWith('.aistudio.google.com') ||
          originHost.endsWith('.googleusercontent.com')));
    if (!allowedOriginHost) {
      return {
        allowed: false,
        boundary,
        reason: `Cross-origin remote request from '${originHost}' is rejected.`,
      };
    }
  }

  // For direct local development server (no K_SERVICE), also verify client socket is loopback
  if (boundary.isLocalWorkspace && !req.headers['x-forwarded-for']) {
    const remoteIp = req.ip || req.socket?.remoteAddress;
    if (!isLoopbackIp(remoteIp)) {
      return {
        allowed: false,
        boundary,
        reason: `Non-loopback remote IP (${remoteIp}) is not permitted for unauthenticated local workspace execution.`,
      };
    }
  }

  return { allowed: true, boundary };
}
