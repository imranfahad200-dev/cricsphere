/**
 * CricSphere AI Command Center: Atomic & Idempotent Approval Store
 *
 * Guarantees:
 * 1. Concurrency safety via combined in-process AsyncMutex and filesystem lock (ai_approvals.lock).
 * 2. Deterministic, stable deduplication key computation based on taskId, normalized target files, exact SHA-256 diffHash, and baseCommit.
 * 3. Prevention of duplicate pending ChangeRequests: repeated calls for identical patches and tasks return the existing active pending ChangeRequest.
 * 4. Completed (APPROVED) or REJECTED change requests allow retries/new requests to be staged.
 * 5. Replay protection and cryptographic diffHash / baseCommit verification on review.
 * 6. Zero auto-approval or auto-deployment: Level 2 / Level 3 human gates remain strictly enforced.
 */

import fs from 'fs';
import path from 'path';
import { computeCanonicalDiffHash } from './serverExecutionVerifier';

const DATA_DIR = path.join(process.cwd(), 'data');
export const AI_APPROVALS_FILE = path.join(DATA_DIR, 'ai_approvals.json');
const AI_APPROVALS_LOCK_FILE = path.join(DATA_DIR, 'ai_approvals.lock');

export const ACTIVE_PENDING_STATUSES = new Set(['AWAITING_APPROVAL', 'PENDING']);
export const PROTECTED_HISTORICAL_IDS = new Set([
  'CR-PHASE6-VERIFICATION-PROOF',
  'CR-PHASE6-REMEDIATION-VERIFIED',
]);

export interface DeduplicationKeyParams {
  taskId?: string;
  filesToModify?: string[];
  diffHash?: string;
  baseCommit?: string;
  [key: string]: any;
}

export interface StagingResult {
  changeRequest: any;
  isDuplicate: boolean;
  deduplicationKey: string;
}

/**
 * Normalizes an array of relative file paths into a sorted, comma-separated unique string.
 */
export function normalizeFilesList(files: string[]): string {
  if (!Array.isArray(files)) return '';
  return Array.from(
    new Set(
      files
        .filter((f) => Boolean(f) && typeof f === 'string')
        .map((f) => f.trim().replace(/\\/g, '/'))
    )
  )
    .sort()
    .join(',');
}

/**
 * Computes a stable, canonical deduplication key binding task ID, target files, exact diff hash, and base commit.
 */
export function computeDeduplicationKey(params: any): string {
  const normTaskId = (params.taskId || '').trim();
  const normFiles = normalizeFilesList(params.filesToModify || params.targetFiles || []);
  const normHash = (params.diffHash || params.canonicalDiffHash || '').trim().toLowerCase();
  const normBase = (params.baseCommit || '').trim();

  return `task:${normTaskId}|files:${normFiles}|diff:${normHash}|base:${normBase}`;
}

/**
 * Checks an array of approvals for an active pending change request matching the deduplication criteria.
 */
export function findMatchingActivePendingRequest(
  key: string,
  params: any,
  approvals: any[]
): any | null {
  const normFiles = normalizeFilesList(params.filesToModify || params.targetFiles || []);
  const normHash = (params.diffHash || params.canonicalDiffHash || '').trim().toLowerCase();
  const normBase = (params.baseCommit || '').trim();
  const normTaskId = (params.taskId || '').trim();

  // If all fields are empty, do not false-match
  if (!normFiles && !normHash && !normBase && !normTaskId) {
    return null;
  }

  for (const item of approvals) {
    if (!item || typeof item !== 'object') continue;
    if (!ACTIVE_PENDING_STATUSES.has(item.status)) continue;

    // 1. Direct deduplication key match
    if (item.deduplicationKey && item.deduplicationKey === key) {
      return item;
    }

    // 2. Robust match for legacy records without stored deduplicationKey
    const itemDiffHash = (item.diffHash || '').trim().toLowerCase();
    const itemBaseCommit = (item.baseCommit || '').trim();
    const itemFiles = normalizeFilesList(item.filesToModify || []);
    const itemTaskId = (item.taskId || item.associatedTaskId || '').trim();

    if (
      itemDiffHash === normHash &&
      itemBaseCommit === normBase &&
      itemFiles === normFiles
    ) {
      if (!normTaskId || !itemTaskId || normTaskId === itemTaskId) {
        return item;
      }
    }
  }

  return null;
}

/**
 * In-process promise-chaining mutex to guarantee sequential execution within Node.js event loop.
 */
class AsyncMutex {
  private queue: Promise<void> = Promise.resolve();

  public async runExclusive<T>(fn: () => Promise<T>): Promise<T> {
    let release: () => void;
    const waitPromise = new Promise<void>((resolve) => {
      release = resolve;
    });
    const currentQueue = this.queue;
    this.queue = this.queue.then(() => waitPromise);
    await currentQueue;
    try {
      return await fn();
    } finally {
      release!();
    }
  }
}

const inProcessMutex = new AsyncMutex();

/**
 * Cross-process / multi-worker advisory filesystem lock.
 */
async function withFileLock<T>(fn: () => Promise<T>): Promise<T> {
  const timeoutMs = 12000;
  const staleAgeMs = 20000;
  const start = Date.now();
  let fd: number | null = null;

  while (fd === null) {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fd = fs.openSync(AI_APPROVALS_LOCK_FILE, 'wx');
      fs.writeFileSync(fd, JSON.stringify({ pid: process.pid, lockedAt: new Date().toISOString() }), 'utf-8');
    } catch (err: any) {
      if (err.code === 'EEXIST') {
        try {
          const stats = fs.statSync(AI_APPROVALS_LOCK_FILE);
          if (Date.now() - stats.mtimeMs > staleAgeMs) {
            try {
              fs.unlinkSync(AI_APPROVALS_LOCK_FILE);
            } catch {}
            continue;
          }
        } catch {}

        if (Date.now() - start > timeoutMs) {
          throw new Error('Lock acquisition timeout waiting for ai_approvals.lock');
        }
        await new Promise((resolve) => setTimeout(resolve, 30));
      } else {
        throw err;
      }
    }
  }

  try {
    return await fn();
  } finally {
    try {
      if (fd !== null) {
        fs.closeSync(fd);
      }
    } catch {}
    try {
      if (fs.existsSync(AI_APPROVALS_LOCK_FILE)) {
        fs.unlinkSync(AI_APPROVALS_LOCK_FILE);
      }
    } catch {}
  }
}

/**
 * Executes a function under both in-process mutex and filesystem lock.
 */
export async function executeAtomically<T>(fn: () => Promise<T>): Promise<T> {
  return inProcessMutex.runExclusive(() => withFileLock(fn));
}

function readApprovalsUnsafe(): any[] {
  try {
    if (fs.existsSync(AI_APPROVALS_FILE)) {
      const content = fs.readFileSync(AI_APPROVALS_FILE, 'utf-8');
      return JSON.parse(content);
    }
  } catch (err) {
    console.error('[ApprovalStore] Error reading approvals:', err);
  }
  return [];
}

function writeApprovalsUnsafe(data: any[]): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tempPath = path.join(DATA_DIR, `ai_approvals.tmp.${Date.now()}.${Math.random().toString(36).slice(2, 8)}`);
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempPath, AI_APPROVALS_FILE);
}

export class ServerApprovalStore {
  private static instance: ServerApprovalStore;

  public static getInstance(): ServerApprovalStore {
    if (!ServerApprovalStore.instance) {
      ServerApprovalStore.instance = new ServerApprovalStore();
    }
    return ServerApprovalStore.instance;
  }

  /**
   * Reads all approvals with thread-safety.
   */
  public async getApprovals(): Promise<any[]> {
    return executeAtomically(async () => readApprovalsUnsafe());
  }

  /**
   * Synchronously reads approvals (for read-only GET endpoints).
   */
  public getApprovalsSync(): any[] {
    return readApprovalsUnsafe();
  }

  /**
   * Atomically stages a ChangeRequest with stable deduplication.
   * If an active pending request already exists for the identical task, files, diffHash, and baseCommit,
   * returns the existing record with isDuplicate: true and avoids adding a duplicate record.
   */
  public async stageChangeRequestAtomically(
    changeRequestData: any,
    params: DeduplicationKeyParams
  ): Promise<StagingResult> {
    return executeAtomically(async () => {
      const approvals = readApprovalsUnsafe();
      const deduplicationKey = computeDeduplicationKey(params);

      // Check for an active pending change request
      const existing = findMatchingActivePendingRequest(deduplicationKey, params, approvals);
      if (existing) {
        return {
          changeRequest: existing,
          isDuplicate: true,
          deduplicationKey,
        };
      }

      // Canonical patch integrity on staging:
      // If diffContent is provided, compute authoritative canonical diffHash from diffContent
      let resolvedDiffHash = (changeRequestData.diffHash || params.diffHash || '').trim().toLowerCase();
      if (changeRequestData.diffContent && typeof changeRequestData.diffContent === 'string') {
        const computedDiffHash = computeCanonicalDiffHash(changeRequestData.diffContent);
        resolvedDiffHash = computedDiffHash;
      }

      // Historical Proof Immutability Guard
      const reqId = changeRequestData.id || changeRequestData.changeId || `CR-${Date.now()}`;
      if (PROTECTED_HISTORICAL_IDS.has(reqId)) {
        const err: any = new Error(`Forbidden: Historical proof record ${reqId} is immutable and cannot be modified or overwritten.`);
        err.statusCode = 403;
        throw err;
      }

      // No active duplicate found: stage new request
      const newRecord = {
        id: reqId,
        changeId: reqId,
        adminDecision: changeRequestData.adminDecision || 'PENDING',
        ...changeRequestData,
        diffHash: resolvedDiffHash || changeRequestData.diffHash,
        taskId: params.taskId || changeRequestData.taskId || '',
        deduplicationKey,
        status: changeRequestData.status || 'AWAITING_APPROVAL',
        createdAt: changeRequestData.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      approvals.unshift(newRecord);
      writeApprovalsUnsafe(approvals);

      return {
        changeRequest: newRecord,
        isDuplicate: false,
        deduplicationKey,
      };
    });
  }

  /**
   * Atomically reviews a ChangeRequest (APPROVE, REJECT, CHANGES_REQUESTED)
   * Enforces replay protection and cryptographic diffHash / baseCommit matching.
   */
  public async reviewChangeRequestAtomically(
    changeRequestId: string,
    reviewParams: {
      action: 'APPROVE' | 'REJECT' | 'CHANGES_REQUESTED';
      reviewerName: string;
      reviewerUserId: string;
      reviewerUserRole: string;
      notes?: string;
      expectedDiffHash?: string;
      expectedBaseCommit?: string;
    }
  ): Promise<{ success: boolean; changeRequest: any }> {
    return executeAtomically(async () => {
      const approvals = readApprovalsUnsafe();
      const item = approvals.find((a) => a.id === changeRequestId || a.changeId === changeRequestId);

      if (!item) {
        const err: any = new Error('Change request not found');
        err.statusCode = 404;
        throw err;
      }

      if (PROTECTED_HISTORICAL_IDS.has(item.id) || PROTECTED_HISTORICAL_IDS.has(item.changeId)) {
        const err: any = new Error(`Forbidden: Historical proof record ${changeRequestId} is permanently immutable.`);
        err.statusCode = 403;
        throw err;
      }

      // Replay protection: prevent reviewing already finalized requests
      if (item.status === 'APPROVED') {
        const err: any = new Error(`Conflict: Change request ${changeRequestId} has already been approved and cannot be reviewed again.`);
        err.statusCode = 409;
        throw err;
      }
      if (item.status === 'REJECTED') {
        const err: any = new Error(`Conflict: Change request ${changeRequestId} has already been rejected and cannot be reviewed again.`);
        err.statusCode = 409;
        throw err;
      }
      if (!ACTIVE_PENDING_STATUSES.has(item.status) && item.status !== 'CHANGES_REQUESTED') {
        const err: any = new Error(`Conflict: Change request is in status '${item.status}' and cannot be reviewed.`);
        err.statusCode = 409;
        throw err;
      }

      // Role validation defense-in-depth
      const validRoles = ["admin", "super_admin", "app_admin"];
      if (!validRoles.includes(reviewParams.reviewerUserRole?.toLowerCase())) {
        const err: any = new Error("Unauthorized: Review requires platform administrator authorization.");
        err.statusCode = 403;
        throw err;
      }

      // Diff hash and base commit cryptographic binding verification
      if (item.diffHash && reviewParams.expectedDiffHash && reviewParams.expectedDiffHash !== item.diffHash) {
        const err: any = new Error('Conflict: Reviewed patch diff hash does not match current change request. Re-approval required.');
        err.statusCode = 409;
        throw err;
      }
      if (item.baseCommit && reviewParams.expectedBaseCommit && reviewParams.expectedBaseCommit !== item.baseCommit) {
        const err: any = new Error('Conflict: Reviewed base commit does not match current change request. Re-approval required.');
        err.statusCode = 409;
        throw err;
      }

      // Strict Patch Payload Integrity Verification on APPROVE
      if (reviewParams.action === 'APPROVE') {
        const hasExecutableFlag = item.isExecutablePatch === true;
        const hasDiffContentField = item.diffContent !== undefined;

        if (hasExecutableFlag || hasDiffContentField) {
          // Reject empty or whitespace patch content
          if (!item.diffContent || typeof item.diffContent !== 'string' || item.diffContent.trim().length === 0) {
            const err: any = new Error(
              `Validation Failure: Change request ${changeRequestId} lacks executable unified patch content (diffContent is empty or missing). Cannot approve unverified or empty patch.`
            );
            err.statusCode = 422;
            throw err;
          }

          // Recompute and validate the canonical diff hash
          const recomputedDiffHash = computeCanonicalDiffHash(item.diffContent);
          if (item.diffHash && recomputedDiffHash.toLowerCase() !== item.diffHash.toLowerCase()) {
            const err: any = new Error(
              `Conflict: Staged diffContent does not match recorded diffHash (recorded: ${item.diffHash}, recomputed: ${recomputedDiffHash}). Patch payload is compromised.`
            );
            err.statusCode = 409;
            throw err;
          }
        }
      }

      item.status =
        reviewParams.action === 'APPROVE'
          ? 'APPROVED'
          : reviewParams.action === 'REJECT'
          ? 'REJECTED'
          : 'CHANGES_REQUESTED';
      item.reviewedBy = reviewParams.reviewerName;
      item.reviewedByUserId = reviewParams.reviewerUserId;
      item.reviewedByUserRole = reviewParams.reviewerUserRole;
      item.reviewedAt = new Date().toISOString();
      item.adminNotes = (reviewParams.notes || '').trim();
      item.updatedAt = new Date().toISOString();

      writeApprovalsUnsafe(approvals);
      return { success: true, changeRequest: item };
    });
  }
}

export const serverApprovalStore = ServerApprovalStore.getInstance();
