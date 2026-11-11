/**
 * CricSphere Master Admin Architecture Control Room
 * Phase B2.2 — Part 2A: Storage Foundation & Durable Persistence Layer
 *
 * Implements a cohesive, atomic, corruption-resistant storage foundation for
 * the Architecture Graph, supporting versioned immutable snapshots,
 * single-pointer atomic commits, optimistic concurrency checks, SHA-256
 * checksum integrity, secret redaction, and bounded retention.
 *
 * CRITICAL CLOUD RUN PERSISTENCE CONSTRAINTS:
 * - Local container filesystem storage is EPHEMERAL and must NOT be claimed as durable.
 * - This service abstracts storage operations behind the ArchitectureStorageDriver interface.
 * - Reports durability status explicitly (isDurable() === false on container-local disk).
 * - Multi-instance concurrency coordination is enforced via CAS generation tokens.
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  ArchitectureGraph,
  ArchitectureNode,
  ArchitectureEdge,
} from './serverArchitectureScanner';

export const ARCHITECTURE_SCHEMA_VERSION = '1.0.0';

// ============================================================================
// 1. EXPLICIT ERROR HIERARCHY
// ============================================================================

export class ArchitectureStorageError extends Error {
  public code: string;
  constructor(message: string, code = 'STORAGE_ERROR') {
    super(message);
    this.name = 'ArchitectureStorageError';
    this.code = code;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ChecksumMismatchError extends ArchitectureStorageError {
  constructor(expected: string, actual: string) {
    super(
      `Architecture snapshot checksum mismatch: expected SHA-256 ${expected}, got ${actual}`,
      'CHECKSUM_MISMATCH'
    );
    this.name = 'ChecksumMismatchError';
  }
}

export class SchemaVersionMismatchError extends ArchitectureStorageError {
  constructor(supported: string, received: string) {
    super(
      `Unsupported architecture snapshot schema version: expected ${supported}, received ${received}`,
      'SCHEMA_VERSION_MISMATCH'
    );
    this.name = 'SchemaVersionMismatchError';
  }
}

export class SnapshotCorruptionError extends ArchitectureStorageError {
  constructor(details: string) {
    super(`Architecture snapshot corruption detected: ${details}`, 'SNAPSHOT_CORRUPTION');
    this.name = 'SnapshotCorruptionError';
  }
}

export class ConcurrencyConflictError extends ArchitectureStorageError {
  constructor(message: string) {
    super(`Concurrency conflict: ${message}`, 'CONCURRENCY_CONFLICT');
    this.name = 'ConcurrencyConflictError';
  }
}

export class PathTraversalSecurityError extends ArchitectureStorageError {
  constructor(targetPath: string) {
    super(`Path traversal violation detected for path: ${targetPath}`, 'PATH_TRAVERSAL_VIOLATION');
    this.name = 'PathTraversalSecurityError';
  }
}

export class StorageUnavailableError extends ArchitectureStorageError {
  constructor(reason: string) {
    super(`Architecture storage backend unavailable: ${reason}`, 'STORAGE_UNAVAILABLE');
    this.name = 'StorageUnavailableError';
  }
}

export class SnapshotNotFoundError extends ArchitectureStorageError {
  constructor(versionId: string) {
    super(`Architecture snapshot not found for version: ${versionId}`, 'SNAPSHOT_NOT_FOUND');
    this.name = 'SnapshotNotFoundError';
  }
}

// ============================================================================
// 2. DATA CONTRACTS & INTERFACES
// ============================================================================

export interface AuthoritativeCommitPointer {
  schemaVersion: '1.0.0';
  activeVersionId: string;
  sequence: number;
  graphSha256: string;
  parentVersionId: string | null;
  committedAt: string;
  generationToken: string;
  previousKnownGoodVersionId: string | null;
}

export interface StoredArchitectureSnapshot {
  schemaVersion: '1.0.0';
  versionId: string;
  sequence: number;
  parentVersionId: string | null;
  committedAt: string;
  graphSha256: string;
  nodesCount: number;
  edgesCount: number;
  metrics: ArchitectureGraph['metrics'];
  fileHashes: Record<string, string>;
  nodes: ArchitectureNode[];
  edges: ArchitectureEdge[];
  unresolvedRelationships: ArchitectureGraph['unresolvedRelationships'];
  metadata: {
    generator: string;
    redactedSecretKeysCount: number;
    environment: string;
  };
}

export interface StorageCommitResult {
  committed: true;
  versionId: string;
  sequence: number;
  graphSha256: string;
  parentVersionId: string | null;
  committedAt: string;
  isDurable: boolean;
  backendType: string;
}

export interface StorageHealthStatus {
  isAvailable: boolean;
  isDurable: boolean;
  backendType: string;
  hasActiveSnapshot: boolean;
  activeVersionId: string | null;
  activeSequence: number;
  parentVersionId: string | null;
  hasPreviousKnownGood: boolean;
  previousKnownGoodVersionId: string | null;
  storageDirectory?: string;
}

// ============================================================================
// 3. SECURITY & REDACTION UTILITIES
// ============================================================================

const SENSITIVE_KEY_PATTERNS = [
  /api[_-]?key/i,
  /secret/i,
  /password/i,
  /token/i,
  /bearer/i,
  /jwt/i,
  /credential/i,
  /auth[_-]?otp/i,
  /private[_-]?key/i,
  /access[_-]?key/i,
];

/**
 * Recursively deep-clones an object and redacts sensitive keys/values
 */
export function redactSensitiveMetadata(input: any): { sanitized: any; redactedCount: number } {
  let redactedCount = 0;

  function redact(val: any, keyHint?: string): any {
    if (val === null || val === undefined) return val;
    if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
      if (keyHint && SENSITIVE_KEY_PATTERNS.some((p) => p.test(keyHint))) {
        redactedCount++;
        return '[REDACTED_SECRET]';
      }
      return val;
    }
    if (Array.isArray(val)) {
      return val.map((item) => redact(item, keyHint));
    }
    if (typeof val === 'object') {
      const copy: Record<string, any> = {};
      for (const [k, v] of Object.entries(val)) {
        if (SENSITIVE_KEY_PATTERNS.some((p) => p.test(k))) {
          redactedCount++;
          copy[k] = '[REDACTED_SECRET]';
        } else {
          copy[k] = redact(v, k);
        }
      }
      return copy;
    }
    return val;
  }

  const sanitized = redact(input);
  return { sanitized, redactedCount };
}

/**
 * Validates that a path is safe and does not escape base directory via traversal
 */
export function validateSafeRelativePath(targetPath: string, basePath: string): string {
  if (!targetPath || typeof targetPath !== 'string') {
    throw new PathTraversalSecurityError(String(targetPath));
  }
  if (targetPath.includes('\0')) {
    throw new PathTraversalSecurityError(targetPath);
  }
  const resolvedBase = path.resolve(basePath);
  const resolvedTarget = path.resolve(basePath, targetPath);

  if (!resolvedTarget.startsWith(resolvedBase)) {
    throw new PathTraversalSecurityError(targetPath);
  }
  return resolvedTarget;
}

/**
 * Validates snapshot version format (alphanumeric, dashes, underscores only)
 */
export function validateSnapshotId(versionId: string): void {
  if (!versionId || !/^graph-v\d{4,}-[a-f0-9]{6,16}$/.test(versionId)) {
    throw new PathTraversalSecurityError(`Invalid snapshot versionId format: ${versionId}`);
  }
}

/**
 * Computes canonical SHA-256 for string content
 */
export function computeCanonicalSha256(content: string): string {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

/**
 * Computes canonical SHA-256 for graph core content (nodes, edges, fileHashes, metrics)
 */
export function computeGraphContentSha256(data: {
  nodes: any[];
  edges: any[];
  fileHashes?: Record<string, string>;
  metrics?: any;
}): string {
  const canonicalData = {
    nodes: data.nodes || [],
    edges: data.edges || [],
    fileHashes: data.fileHashes || {},
    metrics: data.metrics || {},
  };
  return crypto.createHash('sha256').update(JSON.stringify(canonicalData), 'utf8').digest('hex');
}

// ============================================================================
// 4. ARCHITECTURE STORAGE DRIVER INTERFACE
// ============================================================================

export interface ArchitectureStorageDriver {
  getBackendType(): 'LOCAL_CONTAINER_FILESYSTEM' | 'GOOGLE_CLOUD_STORAGE' | 'CUSTOM';
  isDurable(): boolean;

  readPointer(): Promise<AuthoritativeCommitPointer | null>;
  writeStagingSnapshot(stagingId: string, content: string): Promise<string>;
  readStagingSnapshot(stagingId: string): Promise<string>;
  deleteStagingSnapshot(stagingId: string): Promise<void>;
  commitSnapshot(
    versionId: string,
    stagingId: string,
    newPointer: AuthoritativeCommitPointer,
    expectedGenerationToken: string | null
  ): Promise<void>;
  readSnapshot(versionId: string): Promise<string>;
  listSnapshots(): Promise<string[]>;
  cleanupStaleStaging(maxAgeMs: number): Promise<number>;
  ensureReady(): Promise<void>;
}

// ============================================================================
// 5. LOCAL CONTAINER STORAGE DRIVER (ATOMIC & CORRUPTION PROTECTED)
// ============================================================================

export class LocalContainerStorageDriver implements ArchitectureStorageDriver {
  private baseDir: string;
  private stagingDir: string;
  private snapshotsDir: string;
  private pointerFile: string;

  constructor(customBaseDir?: string) {
    this.baseDir = customBaseDir || path.join(process.cwd(), 'data', 'architecture');
    this.stagingDir = path.join(this.baseDir, 'staging');
    this.snapshotsDir = path.join(this.baseDir, 'snapshots');
    this.pointerFile = path.join(this.baseDir, 'pointer.json');
  }

  public getBackendType(): 'LOCAL_CONTAINER_FILESYSTEM' {
    return 'LOCAL_CONTAINER_FILESYSTEM';
  }

  /**
   * Returns false truthfully because Cloud Run container storage is ephemeral
   */
  public isDurable(): boolean {
    return false;
  }

  public getBaseDir(): string {
    return this.baseDir;
  }

  public async ensureReady(): Promise<void> {
    try {
      if (!fs.existsSync(this.baseDir)) fs.mkdirSync(this.baseDir, { recursive: true });
      if (!fs.existsSync(this.stagingDir)) fs.mkdirSync(this.stagingDir, { recursive: true });
      if (!fs.existsSync(this.snapshotsDir)) fs.mkdirSync(this.snapshotsDir, { recursive: true });
    } catch (err: any) {
      throw new StorageUnavailableError(`Failed to initialize storage directories: ${err.message}`);
    }
  }

  public async readPointer(): Promise<AuthoritativeCommitPointer | null> {
    await this.ensureReady();
    if (!fs.existsSync(this.pointerFile)) return null;

    try {
      const raw = fs.readFileSync(this.pointerFile, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed.schemaVersion !== ARCHITECTURE_SCHEMA_VERSION) {
        throw new SchemaVersionMismatchError(ARCHITECTURE_SCHEMA_VERSION, String(parsed.schemaVersion));
      }
      return parsed as AuthoritativeCommitPointer;
    } catch (err: any) {
      if (err instanceof ArchitectureStorageError) throw err;
      throw new SnapshotCorruptionError(`Pointer file at ${this.pointerFile} is corrupted: ${err.message}`);
    }
  }

  public async writeStagingSnapshot(stagingId: string, content: string): Promise<string> {
    await this.ensureReady();
    validateSafeRelativePath(stagingId, this.stagingDir);
    const targetFile = path.join(this.stagingDir, `${stagingId}.json`);
    const tempFile = path.join(this.stagingDir, `${stagingId}.tmp.${Date.now()}`);

    try {
      fs.writeFileSync(tempFile, content, 'utf8');
      // Flush to disk
      const fd = fs.openSync(tempFile, 'r');
      try {
        fs.fsyncSync(fd);
      } finally {
        fs.closeSync(fd);
      }
      fs.renameSync(tempFile, targetFile);
      return targetFile;
    } catch (err: any) {
      try {
        if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile);
      } catch {}
      throw new StorageUnavailableError(`Failed to write staging snapshot: ${err.message}`);
    }
  }

  public async readStagingSnapshot(stagingId: string): Promise<string> {
    await this.ensureReady();
    validateSafeRelativePath(stagingId, this.stagingDir);
    const targetFile = path.join(this.stagingDir, `${stagingId}.json`);
    if (!fs.existsSync(targetFile)) {
      throw new StorageUnavailableError(`Staging file not found: ${stagingId}`);
    }
    return fs.readFileSync(targetFile, 'utf8');
  }

  public async deleteStagingSnapshot(stagingId: string): Promise<void> {
    validateSafeRelativePath(stagingId, this.stagingDir);
    const targetFile = path.join(this.stagingDir, `${stagingId}.json`);
    try {
      if (fs.existsSync(targetFile)) fs.unlinkSync(targetFile);
    } catch {}
  }

  public async commitSnapshot(
    versionId: string,
    stagingId: string,
    newPointer: AuthoritativeCommitPointer,
    expectedGenerationToken: string | null
  ): Promise<void> {
    await this.ensureReady();

    // Optimistic Concurrency / Compare-And-Swap Check
    const currentPointer = await this.readPointer();
    const currentToken = currentPointer ? currentPointer.generationToken : null;

    if (currentToken !== expectedGenerationToken) {
      throw new ConcurrencyConflictError(
        `Optimistic lock failure: expected generation token '${expectedGenerationToken}', but found '${currentToken}'. Another commit occurred in parallel.`
      );
    }

    validateSnapshotId(versionId);
    validateSafeRelativePath(stagingId, this.stagingDir);

    const stagingFile = path.join(this.stagingDir, `${stagingId}.json`);
    if (!fs.existsSync(stagingFile)) {
      throw new StorageUnavailableError(`Staging file ${stagingFile} missing before commit`);
    }

    // 1. Move staging snapshot to permanent immutable snapshots location
    const snapshotFile = path.join(this.snapshotsDir, `${versionId}.json`);
    try {
      fs.copyFileSync(stagingFile, snapshotFile);
    } catch (err: any) {
      throw new StorageUnavailableError(`Failed to promote staging snapshot to permanent: ${err.message}`);
    }

    // Verify snapshot file is readable and intact
    try {
      const readBack = fs.readFileSync(snapshotFile, 'utf8');
      const parsed = JSON.parse(readBack);
      const hash = computeGraphContentSha256(parsed);
      if (hash !== newPointer.graphSha256) {
        fs.unlinkSync(snapshotFile);
        throw new ChecksumMismatchError(newPointer.graphSha256, hash);
      }
    } catch (err: any) {
      try {
        if (fs.existsSync(snapshotFile)) fs.unlinkSync(snapshotFile);
      } catch {}
      throw err;
    }

    // 2. Atomically update the authoritative commit pointer using temporary file + renameSync
    const tempPointerFile = path.join(this.baseDir, `pointer.tmp.${Date.now()}.${Math.random().toString(36).slice(2, 8)}`);
    try {
      fs.writeFileSync(tempPointerFile, JSON.stringify(newPointer, null, 2), 'utf8');
      fs.renameSync(tempPointerFile, this.pointerFile);
    } catch (err: any) {
      try {
        if (fs.existsSync(tempPointerFile)) fs.unlinkSync(tempPointerFile);
      } catch {}
      throw new StorageUnavailableError(`Failed to atomically commit authoritative pointer: ${err.message}`);
    }

    // 3. Clean up staging file
    try {
      fs.unlinkSync(stagingFile);
    } catch {}
  }

  public async readSnapshot(versionId: string): Promise<string> {
    await this.ensureReady();
    validateSnapshotId(versionId);
    const snapshotFile = path.join(this.snapshotsDir, `${versionId}.json`);
    if (!fs.existsSync(snapshotFile)) {
      throw new SnapshotNotFoundError(versionId);
    }
    try {
      return fs.readFileSync(snapshotFile, 'utf8');
    } catch (err: any) {
      throw new StorageUnavailableError(`Failed to read snapshot ${versionId}: ${err.message}`);
    }
  }

  public async listSnapshots(): Promise<string[]> {
    await this.ensureReady();
    if (!fs.existsSync(this.snapshotsDir)) return [];
    return fs
      .readdirSync(this.snapshotsDir)
      .filter((f) => f.endsWith('.json'))
      .map((f) => f.replace('.json', ''));
  }

  public async cleanupStaleStaging(maxAgeMs = 5 * 60 * 1000): Promise<number> {
    await this.ensureReady();
    if (!fs.existsSync(this.stagingDir)) return 0;
    let count = 0;
    const now = Date.now();
    for (const item of fs.readdirSync(this.stagingDir)) {
      const full = path.join(this.stagingDir, item);
      try {
        const stat = fs.statSync(full);
        if (now - stat.mtimeMs > maxAgeMs) {
          fs.unlinkSync(full);
          count++;
        }
      } catch {}
    }
    return count;
  }
}

// ============================================================================
// 6. ARCHITECTURE STORAGE MANAGER (CORE COORDINATOR)
// ============================================================================

export class ArchitectureStorageManager {
  private driver: ArchitectureStorageDriver;
  private inMemoryCache: StoredArchitectureSnapshot | null = null;
  private cacheVersionId: string | null = null;

  constructor(driver?: ArchitectureStorageDriver) {
    this.driver = driver || new LocalContainerStorageDriver();
  }

  public getDriver(): ArchitectureStorageDriver {
    return this.driver;
  }

  public clearCache(): void {
    this.inMemoryCache = null;
    this.cacheVersionId = null;
  }

  /**
   * Health and capability status report
   */
  public async getHealthStatus(): Promise<StorageHealthStatus> {
    try {
      const pointer = await this.driver.readPointer();
      return {
        isAvailable: true,
        isDurable: this.driver.isDurable(),
        backendType: this.driver.getBackendType(),
        hasActiveSnapshot: Boolean(pointer),
        activeVersionId: pointer?.activeVersionId || null,
        activeSequence: pointer?.sequence || 0,
        parentVersionId: pointer?.parentVersionId || null,
        hasPreviousKnownGood: Boolean(pointer?.previousKnownGoodVersionId),
        previousKnownGoodVersionId: pointer?.previousKnownGoodVersionId || null,
        storageDirectory:
          this.driver instanceof LocalContainerStorageDriver ? this.driver.getBaseDir() : undefined,
      };
    } catch (err: any) {
      return {
        isAvailable: false,
        isDurable: this.driver.isDurable(),
        backendType: this.driver.getBackendType(),
        hasActiveSnapshot: false,
        activeVersionId: null,
        activeSequence: 0,
        parentVersionId: null,
        hasPreviousKnownGood: false,
        previousKnownGoodVersionId: null,
      };
    }
  }

  /**
   * Commits a new architecture graph snapshot through the atomic two-phase protocol
   */
  public async commitSnapshot(
    graph: ArchitectureGraph,
    options?: { trigger?: string; environment?: string }
  ): Promise<StorageCommitResult> {
    if (!graph || !Array.isArray(graph.nodes) || !Array.isArray(graph.edges)) {
      throw new ArchitectureStorageError('Invalid graph object passed to commitSnapshot', 'INVALID_GRAPH');
    }

    // 1. Fetch current authoritative pointer for CAS checks
    const currentPointer = await this.driver.readPointer();
    const parentVersionId = currentPointer ? currentPointer.activeVersionId : null;
    const nextSequence = currentPointer ? currentPointer.sequence + 1 : 1;
    const expectedGenerationToken = currentPointer ? currentPointer.generationToken : null;

    // 2. Redact sensitive values from node metadata
    const { sanitized: sanitizedNodes, redactedCount } = redactSensitiveMetadata(graph.nodes);

    // 3. Construct raw payload and compute canonical SHA-256
    const preliminaryPayload: Omit<StoredArchitectureSnapshot, 'versionId' | 'graphSha256'> = {
      schemaVersion: ARCHITECTURE_SCHEMA_VERSION,
      sequence: nextSequence,
      parentVersionId,
      committedAt: new Date().toISOString(),
      nodesCount: sanitizedNodes.length,
      edgesCount: graph.edges.length,
      metrics: graph.metrics,
      fileHashes: graph.fileHashes,
      nodes: sanitizedNodes,
      edges: graph.edges,
      unresolvedRelationships: graph.unresolvedRelationships || [],
      metadata: {
        generator: 'CricSphere AST Architecture Scanner Core',
        redactedSecretKeysCount: redactedCount,
        environment: options?.environment || process.env.NODE_ENV || 'development',
      },
    };

    const contentSha256 = computeGraphContentSha256({
      nodes: sanitizedNodes,
      edges: graph.edges,
      fileHashes: graph.fileHashes,
      metrics: graph.metrics,
    });
    const shortHash = contentSha256.slice(0, 8);
    const versionId = `graph-v${String(nextSequence).padStart(4, '0')}-${shortHash}`;

    validateSnapshotId(versionId);

    // Duplicate commit prevention: check if active version already has identical hash
    if (currentPointer && currentPointer.graphSha256 === contentSha256) {
      return {
        committed: true,
        versionId: currentPointer.activeVersionId,
        sequence: currentPointer.sequence,
        graphSha256: currentPointer.graphSha256,
        parentVersionId: currentPointer.parentVersionId,
        committedAt: currentPointer.committedAt,
        isDurable: this.driver.isDurable(),
        backendType: this.driver.getBackendType(),
      };
    }

    const fullSnapshot: StoredArchitectureSnapshot = {
      ...preliminaryPayload,
      versionId,
      graphSha256: contentSha256,
    };

    const finalJson = JSON.stringify(fullSnapshot, null, 2);

    // 4. Staging: write to driver staging area
    const stagingId = `staging-${versionId}-${Date.now()}`;
    await this.driver.writeStagingSnapshot(stagingId, finalJson);

    // 5. Read back staged file to verify readability and checksum
    const stagedReadBack = await this.driver.readStagingSnapshot(stagingId);
    let parsedStaged: any;
    try {
      parsedStaged = JSON.parse(stagedReadBack);
    } catch (err: any) {
      await this.driver.deleteStagingSnapshot(stagingId);
      throw new SnapshotCorruptionError(`Staged snapshot is not valid JSON: ${err.message}`);
    }
    const readBackSha = computeGraphContentSha256(parsedStaged);
    if (readBackSha !== contentSha256) {
      await this.driver.deleteStagingSnapshot(stagingId);
      throw new ChecksumMismatchError(contentSha256, readBackSha);
    }

    // 6. Build new Authoritative Pointer
    const newGenerationToken = `gen-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const newPointer: AuthoritativeCommitPointer = {
      schemaVersion: ARCHITECTURE_SCHEMA_VERSION,
      activeVersionId: versionId,
      sequence: nextSequence,
      graphSha256: contentSha256,
      parentVersionId,
      committedAt: fullSnapshot.committedAt,
      generationToken: newGenerationToken,
      previousKnownGoodVersionId: currentPointer ? currentPointer.activeVersionId : null,
    };

    // 7. Atomic Commit: promote staging snapshot and update pointer with CAS
    await this.driver.commitSnapshot(versionId, stagingId, newPointer, expectedGenerationToken);

    // 8. Update in-memory cache
    this.inMemoryCache = fullSnapshot;
    this.cacheVersionId = versionId;

    return {
      committed: true,
      versionId,
      sequence: nextSequence,
      graphSha256: contentSha256,
      parentVersionId,
      committedAt: fullSnapshot.committedAt,
      isDurable: this.driver.isDurable(),
      backendType: this.driver.getBackendType(),
    };
  }

  /**
   * Loads the current active snapshot with integrity validation and automatic safe fallback
   */
  public async loadCurrentSnapshot(): Promise<StoredArchitectureSnapshot | null> {
    const pointer = await this.driver.readPointer();
    if (!pointer) return null;

    // Use in-memory cache if version matches
    if (this.inMemoryCache && this.cacheVersionId === pointer.activeVersionId) {
      return this.inMemoryCache;
    }

    try {
      const raw = await this.driver.readSnapshot(pointer.activeVersionId);
      const snapshot = this.parseAndValidateSnapshot(raw, pointer.graphSha256);
      this.inMemoryCache = snapshot;
      this.cacheVersionId = snapshot.versionId;
      return snapshot;
    } catch (err: any) {
      console.error(`[ArchitectureStorage] Corruption detected in active snapshot ${pointer.activeVersionId}:`, err.message);

      // NON-DESTRUCTIVE RECOVERY: Try previous known-good snapshot if available
      if (pointer.previousKnownGoodVersionId) {
        try {
          console.warn(`[ArchitectureStorage] Attempting safe fallback to previous known-good: ${pointer.previousKnownGoodVersionId}`);
          const prevRaw = await this.driver.readSnapshot(pointer.previousKnownGoodVersionId);
          // Parse without strict expected sha from pointer since pointer holds active sha
          const prevSnapshot = this.parseAndValidateSnapshot(prevRaw);
          this.inMemoryCache = prevSnapshot;
          this.cacheVersionId = prevSnapshot.versionId;
          return prevSnapshot;
        } catch (fallbackErr: any) {
          console.error(`[ArchitectureStorage] Previous known-good snapshot also failed:`, fallbackErr.message);
        }
      }

      // Re-throw explicit error: NEVER silently return empty graph []
      throw err;
    }
  }

  /**
   * Loads a specific historical snapshot by versionId
   */
  public async loadSnapshotByVersion(versionId: string): Promise<StoredArchitectureSnapshot> {
    validateSnapshotId(versionId);
    const raw = await this.driver.readSnapshot(versionId);
    return this.parseAndValidateSnapshot(raw);
  }

  /**
   * Parses JSON, validates schema version, and verifies SHA-256 integrity
   */
  public parseAndValidateSnapshot(rawContent: string, expectedSha256?: string): StoredArchitectureSnapshot {
    let parsed: any;
    try {
      parsed = JSON.parse(rawContent);
    } catch (err: any) {
      throw new SnapshotCorruptionError(`Invalid JSON syntax: ${err.message}`);
    }

    if (!parsed || typeof parsed !== 'object') {
      throw new SnapshotCorruptionError('Snapshot payload is not an object');
    }

    if (parsed.schemaVersion !== ARCHITECTURE_SCHEMA_VERSION) {
      throw new SchemaVersionMismatchError(ARCHITECTURE_SCHEMA_VERSION, String(parsed.schemaVersion));
    }

    if (!parsed.versionId || typeof parsed.versionId !== 'string') {
      throw new SnapshotCorruptionError('Missing or invalid versionId in snapshot');
    }

    if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
      throw new SnapshotCorruptionError('Missing nodes or edges array in snapshot');
    }

    const actualSha = computeGraphContentSha256(parsed);
    if (expectedSha256 && actualSha !== expectedSha256) {
      throw new ChecksumMismatchError(expectedSha256, actualSha);
    }

    return parsed as StoredArchitectureSnapshot;
  }
}

// Export singleton instance initialized with container filesystem driver
export const architectureStorageManager = new ArchitectureStorageManager();
