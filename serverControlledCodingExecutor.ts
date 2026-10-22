/**
 * CricSphere Phase 2: Controlled Coding Executor
 *
 * Provides a secure, bounded, isolated coding execution environment:
 * 1. Operates strictly inside dedicated Git worktrees in /tmp/cricsphere_wt_*
 * 2. Never mutates the production working tree directly.
 * 3. Enforces a strict allowlist of editable files.
 * 4. Bounded patch sizes and rigorous path validation (prevents traversal attacks).
 * 5. Uses fixed, reviewed verification commands (execFile, no arbitrary shell execution).
 * 6. Computes actual git diff and cryptographic SHA-256 diff hash.
 * 7. Records actual exit codes, real stdout/stderr, durations, and timestamps.
 * 8. Never automatically merges or deploys to production.
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

// Strict File Allowlist for Controlled Code Modifications
export const ALLOWLISTED_DEV_FILES = [
  'src/utils/duplicatePrevention.ts',
  'src/utils/dlsCalculator.ts',
] as const;

export type AllowlistedFile = typeof ALLOWLISTED_DEV_FILES[number];

// Fixed, Reviewed Verification Commands from Repository Scripts
export const APPROVED_VERIFICATION_COMMANDS = {
  typecheck: {
    name: 'TypeScript Compilation Check',
    file: 'node',
    args: ['node_modules/typescript/bin/tsc', '--noEmit'],
    timeoutMs: 90000,
  },
  regression_tests: {
    name: 'Player Registration & Duplicate Regression Test',
    file: 'node',
    args: ['node_modules/tsx/dist/cli.mjs', 'tests/player_registration_test.ts'],
    timeoutMs: 30000,
  },
  dls_tests: {
    name: 'Duckworth-Lewis-Stern Target Revision Tests',
    file: 'node',
    args: ['node_modules/tsx/dist/cli.mjs', 'tests/dls_calculator_test.ts'],
    timeoutMs: 30000,
  },
} as const;

export type VerificationType = keyof typeof APPROVED_VERIFICATION_COMMANDS;

export interface VerificationResult {
  verificationType: VerificationType;
  name: string;
  command: string;
  exitCode: number;
  passed: boolean;
  durationMs: number;
  stdout: string;
  stderr: string;
  executedAt: string;
}

export interface PatchResult {
  success: boolean;
  filePath: string;
  actualDiff: string;
  diffHash: string;
  baseCommit: string;
  linesAdded: number;
  linesRemoved: number;
  timestamp: string;
}

export interface DevTaskRecord {
  taskId: string;
  status: 'PLANNED' | 'WORKSPACE_READY' | 'PATCH_READY' | 'VERIFIED' | 'AWAITING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'FAILED';
  worktreePath: string;
  branch: string;
  baseCommit: string;
  targetFile: string;
  originalContentSnippet?: string;
  patchApplied?: boolean;
  actualDiff?: string;
  diffHash?: string;
  verificationResults: VerificationResult[];
  testsPassed: number;
  testsFailed: number;
  testsExecuted: boolean;
  productionUntouched: boolean;
  createdAt: string;
  updatedAt: string;
  error?: string;
}

export class ControlledCodingExecutor {
  private static instance: ControlledCodingExecutor;
  private readonly repoRoot: string;
  private activeWorktrees: Map<string, DevTaskRecord> = new Map();

  private constructor() {
    this.repoRoot = process.cwd();
  }

  public static getInstance(): ControlledCodingExecutor {
    if (!ControlledCodingExecutor.instance) {
      ControlledCodingExecutor.instance = new ControlledCodingExecutor();
    }
    return ControlledCodingExecutor.instance;
  }

  /**
   * Validate that relative path belongs strictly to the allowlist
   * and prevents path traversal (e.g. .., leading slash, null bytes).
   */
  public validateAllowlistedPath(relativePath: string): AllowlistedFile {
    if (!relativePath || typeof relativePath !== 'string') {
      throw new Error('File path must be a non-empty string.');
    }

    if (relativePath.includes('\0') || relativePath.includes('..') || path.isAbsolute(relativePath)) {
      throw new Error(`Security Violation: Path traversal attempt detected in "${relativePath}".`);
    }

    const normalized = path.normalize(relativePath).replace(/\\/g, '/');
    if (!ALLOWLISTED_DEV_FILES.includes(normalized as any)) {
      throw new Error(
        `Security Boundary: File "${normalized}" is not in the controlled coding allowlist. Permitted files: ${ALLOWLISTED_DEV_FILES.join(', ')}`
      );
    }

    return normalized as AllowlistedFile;
  }

  /**
   * Validate taskId format (alphanumeric and hyphens only).
   */
  public validateTaskId(taskId: string): string {
    if (!taskId || typeof taskId !== 'string' || !/^[A-Za-z0-9_-]{3,64}$/.test(taskId)) {
      throw new Error('Invalid taskId format. Must be 3-64 alphanumeric characters, underscores, or hyphens.');
    }
    return taskId;
  }

  /**
   * Step 2: Create a dedicated Git worktree isolated from the main working tree.
   */
  public async createIsolatedWorkspace(taskId: string, targetFile: string): Promise<DevTaskRecord> {
    this.validateTaskId(taskId);
    const validFile = this.validateAllowlistedPath(targetFile);

    const worktreeDir = path.join('/tmp', `cricsphere_wt_${taskId}`);
    const branchName = `dev-${taskId}`;

    // Ensure clean state if previously exists
    if (fs.existsSync(worktreeDir)) {
      await this.cleanupWorkspace(taskId).catch(() => {});
    }

    try {
      // Execute git worktree add
      await execFileAsync('git', ['worktree', 'add', '-b', branchName, worktreeDir, 'HEAD'], {
        cwd: this.repoRoot,
        timeout: 15000,
      });

      // Symlink node_modules for instant binary & dependency access
      const nmSource = path.join(this.repoRoot, 'node_modules');
      const nmDest = path.join(worktreeDir, 'node_modules');
      if (!fs.existsSync(nmDest) && fs.existsSync(nmSource)) {
        try {
          fs.symlinkSync(nmSource, nmDest, 'junction');
        } catch (symErr) {
          console.warn('Worktree symlink warning:', symErr);
        }
      }
    } catch (err: any) {
      throw new Error(`Failed to initialize isolated Git worktree: ${err.message}`);
    }

    const baseCommit = (await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: this.repoRoot })).stdout.trim();

    const taskRecord: DevTaskRecord = {
      taskId,
      status: 'WORKSPACE_READY',
      worktreePath: worktreeDir,
      branch: branchName,
      baseCommit,
      targetFile: validFile,
      verificationResults: [],
      testsPassed: 0,
      testsFailed: 0,
      testsExecuted: false,
      productionUntouched: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.activeWorktrees.set(taskId, taskRecord);
    return taskRecord;
  }

  /**
   * Step 3: Inspect an allowlisted file inside the isolated workspace.
   */
  public async inspectAllowlistedFile(taskId: string, relativePath: string): Promise<{ content: string; byteSize: number }> {
    this.validateTaskId(taskId);
    const validFile = this.validateAllowlistedPath(relativePath);
    const task = this.activeWorktrees.get(taskId);
    if (!task) {
      throw new Error(`No active workspace found for taskId "${taskId}".`);
    }

    const absoluteFilePath = path.join(task.worktreePath, validFile);
    if (!fs.existsSync(absoluteFilePath)) {
      throw new Error(`File "${validFile}" does not exist in workspace.`);
    }

    const content = await fs.promises.readFile(absoluteFilePath, 'utf-8');
    task.originalContentSnippet = content.slice(0, 500);
    return {
      content,
      byteSize: Buffer.byteLength(content, 'utf-8'),
    };
  }

  /**
   * Step 4: Apply a validated, bounded patch inside the isolated worktree ONLY.
   */
  public async applyValidatedPatch(
    taskId: string,
    relativePath: string,
    targetContent: string,
    replacementContent: string
  ): Promise<PatchResult> {
    this.validateTaskId(taskId);
    const validFile = this.validateAllowlistedPath(relativePath);
    const task = this.activeWorktrees.get(taskId);
    if (!task) {
      throw new Error(`No active workspace found for taskId "${taskId}".`);
    }

    if (targetContent === undefined || typeof targetContent !== 'string') {
      throw new Error('targetContent must be a string.');
    }
    if (replacementContent === undefined || typeof replacementContent !== 'string') {
      throw new Error('replacementContent must be a string.');
    }

    // Bounded patch constraints
    if (replacementContent.length > 8000) {
      throw new Error(`Patch size limit exceeded: replacementContent length (${replacementContent.length}) exceeds 8,000 characters.`);
    }
    const replacementLines = replacementContent.split('\n').length;
    if (replacementLines > 150) {
      throw new Error(`Patch line count limit exceeded: replacementContent lines (${replacementLines}) exceeds 150 lines.`);
    }

    const resolvedPath = path.resolve(task.worktreePath, validFile);
    if (!resolvedPath.startsWith(path.resolve(task.worktreePath))) {
      throw new Error(`Security Violation: File path "${validFile}" resolves outside the isolated worktree.`);
    }

    const absoluteFilePath = resolvedPath;
    let patchedContent = '';

    if (fs.existsSync(absoluteFilePath)) {
      if (!targetContent) {
        throw new Error('targetContent must be a non-empty string for existing file modification.');
      }
      const originalContent = await fs.promises.readFile(absoluteFilePath, 'utf-8');
      const matchCount = originalContent.split(targetContent).length - 1;
      if (matchCount === 0) {
        throw new Error('Target content not found in target file.');
      }
      if (matchCount > 1) {
        throw new Error(`Target content is ambiguous (${matchCount} occurrences found). Must match uniquely.`);
      }
      patchedContent = originalContent.replace(targetContent, replacementContent);
    } else {
      // New allowlisted file creation
      const parentDir = path.dirname(absoluteFilePath);
      if (!fs.existsSync(parentDir)) {
        await fs.promises.mkdir(parentDir, { recursive: true });
      }
      patchedContent = replacementContent;
    }

    await fs.promises.writeFile(absoluteFilePath, patchedContent, 'utf-8');

    // Stage in worktree so git diff captures both modifications and new files against HEAD
    await execFileAsync('git', ['add', validFile], { cwd: task.worktreePath });

    // Compute REAL Git diff inside the isolated worktree against HEAD
    let actualDiff = '';
    try {
      const diffOut = await execFileAsync('git', ['diff', 'HEAD', validFile], {
        cwd: task.worktreePath,
        timeout: 10000,
      });
      actualDiff = diffOut.stdout || '';
    } catch (diffErr: any) {
      throw new Error(`Failed to generate git diff: ${diffErr.message}`);
    }

    if (!actualDiff.trim()) {
      throw new Error('Patch did not result in any diff against HEAD.');
    }

    // Compute cryptographic SHA-256 diff hash
    const diffHash = crypto.createHash('sha256').update(actualDiff).digest('hex');

    // Count lines added and removed
    let linesAdded = 0;
    let linesRemoved = 0;
    actualDiff.split('\n').forEach((line) => {
      if (line.startsWith('+') && !line.startsWith('+++')) linesAdded++;
      if (line.startsWith('-') && !line.startsWith('---')) linesRemoved++;
    });

    task.patchApplied = true;
    task.actualDiff = actualDiff;
    task.diffHash = diffHash;
    task.status = 'PATCH_READY';
    task.updatedAt = new Date().toISOString();

    // Verify production working tree remained completely untouched
    task.productionUntouched = await this.isProductionClean(validFile);

    return {
      success: true,
      filePath: validFile,
      actualDiff,
      diffHash,
      baseCommit: task.baseCommit || '',
      linesAdded,
      linesRemoved,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Step 5: Run approved verification commands inside the isolated worktree.
   * Uses fixed, reviewed commands only with sanitized environment.
   */
  public async runApprovedVerification(taskId: string, verificationType: VerificationType): Promise<VerificationResult> {
    this.validateTaskId(taskId);
    const task = this.activeWorktrees.get(taskId);
    if (!task) {
      throw new Error(`No active workspace found for taskId "${taskId}".`);
    }

    const spec = APPROVED_VERIFICATION_COMMANDS[verificationType];
    if (!spec) {
      throw new Error(`Unauthorized verification type "${verificationType}". Allowed: ${Object.keys(APPROVED_VERIFICATION_COMMANDS).join(', ')}`);
    }

    const startTime = Date.now();
    let exitCode = 0;
    let stdout = '';
    let stderr = '';
    let passed = false;

    try {
      const res = await execFileAsync(spec.file, [...spec.args], {
        cwd: task.worktreePath,
        timeout: spec.timeoutMs,
        maxBuffer: 65536,
        env: {
          PATH: process.env.PATH || '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
          HOME: process.env.HOME || '/root',
          NODE_ENV: 'test',
          LANG: process.env.LANG || 'en_US.UTF-8',
          TMPDIR: '/tmp',
        },
      });
      stdout = (res.stdout || '').slice(0, 4000);
      stderr = (res.stderr || '').slice(0, 4000);
      exitCode = 0;
      passed = true;
    } catch (err: any) {
      exitCode = typeof err.code === 'number' ? err.code : 1;
      stdout = (err.stdout || '').slice(0, 4000);
      stderr = (err.stderr || err.message || '').slice(0, 4000);
      passed = false;
    }

    const durationMs = Date.now() - startTime;
    const result: VerificationResult = {
      verificationType,
      name: spec.name,
      command: `${spec.file} ${spec.args.join(' ')}`,
      exitCode,
      passed,
      durationMs,
      stdout,
      stderr,
      executedAt: new Date().toISOString(),
    };

    task.verificationResults.push(result);
    task.testsPassed = task.verificationResults.filter((v) => v.passed).length;
    task.testsFailed = task.verificationResults.filter((v) => !v.passed).length;
    task.testsExecuted = true;
    task.status = task.testsFailed === 0 ? 'VERIFIED' : 'FAILED';
    task.updatedAt = new Date().toISOString();

    return result;
  }

  /**
   * Check whether the main production working tree has zero unstaged diffs for target file.
   */
  public async isProductionClean(relativePath?: string): Promise<boolean> {
    try {
      if (relativePath) {
        const fullPath = path.join(this.repoRoot, relativePath);
        const existsOnDisk = fs.existsSync(fullPath);
        const statusOut = await execFileAsync('git', ['status', '--porcelain', relativePath], {
          cwd: this.repoRoot,
          timeout: 5000,
        });
        if (statusOut.stdout.trim().length > 0) return false;
        if (!existsOnDisk) {
          try {
            await execFileAsync('git', ['cat-file', '-e', `HEAD:${relativePath}`], { cwd: this.repoRoot });
            return false;
          } catch {
            return true;
          }
        }
        const diffOut = await execFileAsync('git', ['diff', 'HEAD', relativePath], {
          cwd: this.repoRoot,
          timeout: 5000,
        });
        return diffOut.stdout.trim().length === 0;
      }
      const out = await execFileAsync('git', ['status', '--porcelain'], {
        cwd: this.repoRoot,
        timeout: 5000,
      });
      return out.stdout.trim().length === 0;
    } catch {
      return false;
    }
  }

  /**
   * Retrieve task record.
   */
  public getTaskRecord(taskId: string): DevTaskRecord | undefined {
    return this.activeWorktrees.get(taskId);
  }

  /**
   * Safely clean up isolated Git worktree and temporary branch.
   */
  public async cleanupWorkspace(taskId: string): Promise<void> {
    this.validateTaskId(taskId);
    const worktreeDir = path.join('/tmp', `cricsphere_wt_${taskId}`);
    const branchName = `dev-${taskId}`;

    try {
      await execFileAsync('git', ['worktree', 'remove', '--force', worktreeDir], {
        cwd: this.repoRoot,
        timeout: 10000,
      }).catch(() => {});

      await execFileAsync('git', ['branch', '-D', branchName], {
        cwd: this.repoRoot,
        timeout: 5000,
      }).catch(() => {});

      await execFileAsync('git', ['worktree', 'prune'], {
        cwd: this.repoRoot,
        timeout: 5000,
      }).catch(() => {});

      if (fs.existsSync(worktreeDir)) {
        await fs.promises.rm(worktreeDir, { recursive: true, force: true }).catch(() => {});
      }
    } finally {
      this.activeWorktrees.delete(taskId);
    }
  }
}

export const controlledCodingExecutor = ControlledCodingExecutor.getInstance();
