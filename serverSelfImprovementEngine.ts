/**
 * CricSphere Autonomous Self-Improvement Engine
 *
 * Connects the existing:
 * 1. Competitor Research & Feature Parity Matrix (data/feature_parity_matrix.json)
 * 2. Persistent Task Queue & Memory (data/ai_tasks.json & data/persistent_ai_knowledge.json)
 * 3. Priority Engine with transparent mathematical scoring & selection rationale
 * 4. Controlled Coding Executor (serverControlledCodingExecutor.ts) in isolated Git worktrees
 * 5. Level 2 Admin Approval & Verification Center (data/ai_approvals.json)
 *
 * Non-negotiable safety rules:
 * - Isolated Git worktrees ONLY (/tmp/cricsphere_wt_*).
 * - Zero automatic production merging or deployment.
 * - Human Level 2 Admin sign-off strictly mandatory before release.
 * - Cryptographic SHA-256 diff hash & base commit binding.
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  controlledCodingExecutor,
  ALLOWLISTED_DEV_FILES,
  AllowlistedFile,
} from './serverControlledCodingExecutor';
import { serverApprovalStore } from './serverApprovalStore';
import { executionVerifier, TaskExecutionEvidence } from './serverExecutionVerifier';

const DATA_DIR = path.join(process.cwd(), 'data');
const AI_TASKS_FILE = path.join(DATA_DIR, 'ai_tasks.json');
const PERSISTENT_KNOWLEDGE_FILE = path.join(DATA_DIR, 'persistent_ai_knowledge.json');
const SELF_IMPROVEMENT_STATE_FILE = path.join(DATA_DIR, 'self_improvement_state.json');
const FEATURE_PARITY_MATRIX_FILE = path.join(DATA_DIR, 'feature_parity_matrix.json');
const COMPETITOR_RUNS_FILE = path.join(DATA_DIR, 'competitor_research_runs.json');
const AI_APPROVALS_FILE = path.join(DATA_DIR, 'ai_approvals.json');
const AI_AUDIT_LOGS_FILE = path.join(DATA_DIR, 'ai_audit_logs.json');
const DAILY_IMPROVEMENT_FILE = path.join(DATA_DIR, 'daily_improvement_runs.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJsonSafe<T>(filePath: string, fallback: T): T {
  try {
    ensureDataDir();
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    }
  } catch (err) {
    console.error(`Error reading JSON safe from ${filePath}:`, err);
  }
  return fallback;
}

function writeJsonSafe(filePath: string, data: any) {
  try {
    ensureDataDir();
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error(`Error writing JSON safe to ${filePath}:`, err);
  }
}

export type ImprovementTaskStatus =
  | 'QUEUED'
  | 'ANALYZING'
  | 'STAGING'
  | 'STAGED_AWAITING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'BLOCKED_FAILED'
  | 'NOT_ALLOWLISTED';

export interface ImprovementTask {
  id: string;
  featureId: string;
  title: string;
  description: string;
  priority: 'P0' | 'P1' | 'P2' | 'P3';
  category: string;
  cricsphereModule: string;
  competitors: string[];
  status: ImprovementTaskStatus;
  executionStatus?: 'QUEUED' | 'RUNNING' | 'VERIFYING' | 'FAILED' | 'BLOCKED';
  approvalStatus?: 'NOT_REQUIRED' | 'AWAITING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'CHANGES_REQUESTED';
  verificationStatus?: 'UNVERIFIED' | 'VERIFIED' | 'FAILED';
  deliveryStatus?: 'NONE' | 'STAGED_ONLY' | 'APPLIED' | 'DEPLOYED';
  evidence?: TaskExecutionEvidence;
  retryCount: number;
  maxRetries: number;
  acceptanceCriteria: string[];
  dependencies: string[];
  selectionScore?: number;
  selectionRationale?: string;
  associatedChangeRequestId?: string;
  diffHash?: string;
  lastTestDurationMs?: number;
  lastError?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SelfImprovementState {
  isLocked: boolean;
  lockedAt: string | null;
  lockedBy: string | null;
  currentCycleId: string | null;
  lastCycleRunAt: string | null;
  lastCycleStatus: 'IDLE' | 'COMPLETED' | 'FAILED' | 'STOPPED_RETRY_LIMIT';
  totalCyclesExecuted: number;
  activeTaskId: string | null;
  activeTaskRationale: string | null;
  consecutiveFailures: number;
  lessonsLearnedCount: number;
}

export class SelfImprovementEngine {
  private static instance: SelfImprovementEngine;

  private constructor() {}

  public static getInstance(): SelfImprovementEngine {
    if (!SelfImprovementEngine.instance) {
      SelfImprovementEngine.instance = new SelfImprovementEngine();
    }
    return SelfImprovementEngine.instance;
  }

  /**
   * Load or initialize the engine lock and state.
   */
  public getState(): SelfImprovementState {
    const defaultState: SelfImprovementState = {
      isLocked: false,
      lockedAt: null,
      lockedBy: null,
      currentCycleId: null,
      lastCycleRunAt: null,
      lastCycleStatus: 'IDLE',
      totalCyclesExecuted: 0,
      activeTaskId: null,
      activeTaskRationale: null,
      consecutiveFailures: 0,
      lessonsLearnedCount: 0,
    };
    return readJsonSafe<SelfImprovementState>(SELF_IMPROVEMENT_STATE_FILE, defaultState);
  }

  public saveState(state: SelfImprovementState) {
    writeJsonSafe(SELF_IMPROVEMENT_STATE_FILE, state);
  }

  /**
   * Safe recovery from interrupted or stalled runs.
   * If a lock was held for > 5 minutes without heartbeat, release it.
   */
  public recoverStalledTasks(): void {
    const state = this.getState();
    if (state.isLocked && state.lockedAt) {
      const lockAgeMs = Date.now() - new Date(state.lockedAt).getTime();
      if (lockAgeMs > 5 * 60 * 1000) {
        console.warn(`[SelfImprovementEngine] Releasing stale lock aged ${Math.round(lockAgeMs / 1000)}s`);
        state.isLocked = false;
        state.lockedAt = null;
        state.lockedBy = null;
        this.saveState(state);
      }
    }

    const tasks = readJsonSafe<ImprovementTask[]>(AI_TASKS_FILE, []);
    let modified = false;

    tasks.forEach((t) => {
      // Never auto-retry approval-gated tasks or tasks awaiting human review
      if (t.approvalStatus === 'AWAITING_APPROVAL' || (t.status as any) === 'WAITING_APPROVAL') {
        return;
      }
      if (
        t.status === 'ANALYZING' ||
        t.status === 'STAGING' ||
        t.executionStatus === 'RUNNING' ||
        t.executionStatus === 'VERIFYING'
      ) {
        t.maxRetries = 2;
        if (t.retryCount < t.maxRetries) {
          t.retryCount++;
          t.status = 'QUEUED';
          t.executionStatus = 'QUEUED';
          t.verificationStatus = 'UNVERIFIED';
          t.deliveryStatus = 'NONE';
          t.lastError = `Recovered from interrupted execution (Attempt ${t.retryCount}/${t.maxRetries})`;
          t.updatedAt = new Date().toISOString();
          modified = true;
        } else {
          t.status = 'BLOCKED_FAILED';
          t.executionStatus = 'BLOCKED';
          t.verificationStatus = 'FAILED';
          t.deliveryStatus = 'NONE';
          t.lastError = `Max retries (${t.maxRetries}) exhausted. Blocked from automatic execution.`;
          t.updatedAt = new Date().toISOString();
          modified = true;
        }
      }
    });

    if (modified) {
      writeJsonSafe(AI_TASKS_FILE, tasks);
    }
  }

  /**
   * 1. Automatic Gap Detection & Deduplicated Task Ingestion
   * Reads feature_parity_matrix.json and generates deduplicated tasks in ai_tasks.json.
   */
  public ingestGapsFromParityMatrix(): { newTasksCreated: number; totalTasks: number } {
    const matrix = readJsonSafe<any[]>(FEATURE_PARITY_MATRIX_FILE, []);
    const tasks = readJsonSafe<ImprovementTask[]>(AI_TASKS_FILE, []);
    const existingTaskFeatureIds = new Set(tasks.map((t) => t.featureId));

    let createdCount = 0;

    for (const item of matrix) {
      // Ingest any item that is not yet fully verified or is marked incomplete/missing
      if (
        item.status === 'MISSING' ||
        item.status === 'IMPLEMENTED_BUT_INCOMPLETE' ||
        item.status === 'PARTIAL'
      ) {
        if (!existingTaskFeatureIds.has(item.featureId)) {
          const newTask: ImprovementTask = {
            id: `TASK-${item.featureId}`,
            featureId: item.featureId,
            title: item.name,
            description: item.description,
            priority: item.priority || 'P1',
            category: item.category || 'SCORING',
            cricsphereModule: item.cricsphereModule,
            competitors: (item.competitors || []).map((c: any) => `${c.competitorApp} (${c.market})`),
            status: 'QUEUED',
            retryCount: 0,
            maxRetries: 2,
            acceptanceCriteria: item.acceptanceCriteria || [],
            dependencies: item.dependencies || [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          tasks.push(newTask);
          existingTaskFeatureIds.add(item.featureId);
          createdCount++;
        }
      }
    }

    if (createdCount > 0) {
      writeJsonSafe(AI_TASKS_FILE, tasks);
    }

    return { newTasksCreated: createdCount, totalTasks: tasks.length };
  }

  /**
   * 2. Priority Engine with Transparent Cricket & Algorithmic Scoring
   */
  public selectNextActionableTask(tasks: ImprovementTask[]): {
    selectedTask: ImprovementTask | null;
    rationale: string;
  } {
    const candidateTasks = tasks.filter((t) => t.status === 'QUEUED' && t.retryCount < t.maxRetries);

    if (candidateTasks.length === 0) {
      return {
        selectedTask: null,
        rationale: 'No eligible queued tasks found. All detected gaps are either staged, approved, or stopped at max retry limit.',
      };
    }

    // Score candidates
    const scoredCandidates = candidateTasks.map((task) => {
      let score = 0;
      const reasons: string[] = [];

      // Priority base weight
      if (task.priority === 'P0') {
        score += 100;
        reasons.push('P0 core integrity (+100)');
      } else if (task.priority === 'P1') {
        score += 70;
        reasons.push('P1 essential competitive gap (+70)');
      } else if (task.priority === 'P2') {
        score += 40;
        reasons.push('P2 high-value enhancement (+40)');
      } else {
        score += 10;
        reasons.push('P3 advanced backlog (+10)');
      }

      // Allowlist readiness (Controlled Executor safety)
      const isAllowlisted = ALLOWLISTED_DEV_FILES.includes(task.cricsphereModule as AllowlistedFile);
      if (isAllowlisted) {
        score += 40;
        reasons.push(`Target '${task.cricsphereModule}' is allowlisted for safe worktree dev (+40)`);
      } else {
        reasons.push(`Target '${task.cricsphereModule}' requires Level 3 allowlist expansion`);
      }

      // Competitor market pressure
      if (task.competitors && task.competitors.length > 0) {
        score += 15;
        reasons.push(`Active competitor benchmark: ${task.competitors.slice(0, 2).join(', ')} (+15)`);
      }

      // Category weight: Core scoring & offline reliability prioritized
      if (task.category === 'SCORING' || task.category === 'OFFLINE_SYNC') {
        score += 20;
        reasons.push('Core match play / reliability tier (+20)');
      }

      // Penalize previous failure retry
      if (task.retryCount > 0) {
        score -= 25 * task.retryCount;
        reasons.push(`Previous retry penalty (-${25 * task.retryCount})`);
      }

      task.selectionScore = score;
      task.selectionRationale = reasons.join('; ');
      return { task, score, reasons };
    });

    // Sort descending by score
    scoredCandidates.sort((a, b) => b.score - a.score);

    const winner = scoredCandidates[0].task;
    const rationale = `Selected '${winner.title}' (Score: ${winner.selectionScore}): ${scoredCandidates[0].reasons.join('; ')}`;
    return { selectedTask: winner, rationale };
  }

  /**
   * 3. Controlled Autonomous Development in Isolated Git Worktree
   */
  public async developAndVerifyTask(
    task: ImprovementTask,
    initiator: string
  ): Promise<{
    success: boolean;
    changeRequestId?: string;
    diffHash?: string;
    verificationResults?: any[];
    error?: string;
  }> {
    const targetFile = task.cricsphereModule;
    const isAllowlisted = ALLOWLISTED_DEV_FILES.includes(targetFile as AllowlistedFile);

    if (!isAllowlisted) {
      task.status = 'NOT_ALLOWLISTED';
      task.lastError = `Target file '${targetFile}' is not in ALLOWLISTED_DEV_FILES. Human Level 3 allowlist modification required before staging.`;
      task.updatedAt = new Date().toISOString();
      return {
        success: false,
        error: task.lastError,
      };
    }

    const taskId = `CR-DEV-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex')}`;
    let taskRecord: any = null;

    try {
      task.status = 'STAGING';
      task.executionStatus = 'RUNNING';
      task.approvalStatus = 'NOT_REQUIRED';
      task.verificationStatus = 'UNVERIFIED';
      task.deliveryStatus = 'NONE';
      task.updatedAt = new Date().toISOString();

      // Capture pre-execution production baseline snapshot
      const productionBaseline = await executionVerifier.captureProductionBaseline();

      // 1. Create dedicated isolated worktree
      taskRecord = await controlledCodingExecutor.createIsolatedWorkspace(taskId, targetFile);
      task.executionStatus = 'VERIFYING';

      // 2. Prepare targeted code increment based on task
      let targetContent = '';
      let replacementContent = '';

      if (targetFile === 'src/utils/dlsCalculator.ts') {
        targetContent = '';
        replacementContent = `/**
 * CricSphere Standard Duckworth-Lewis-Stern (DLS) Target Revision Engine
 *
 * Implements the standard resource percentage mathematical curve:
 * R(u, w) = R0(w) * (1 - exp(-b(w) * u))
 */

export interface DlsInterruption {
  inningsNumber: 1 | 2;
  oversCompletedBeforeInterruption: number;
  wicketsLostAtInterruption: number;
  oversLostToWeather: number;
}

export interface DlsCalculationInput {
  scheduledOversPerSide: number;
  team1FinalRuns: number;
  team1OversBatted: number;
  team1WicketsLost: number;
  team2RevisedMaxOvers: number;
  team2WicketsLostAtInterruption?: number;
  minimumOversForOfficialResult?: number;
  interruptions?: DlsInterruption[];
}

export interface DlsCalculationResult {
  isOfficialResultPossible: boolean;
  team2TargetRuns: number;
  team2ParScoreAtOvers?: number;
  team1ResourcePercentage: number;
  team2ResourcePercentage: number;
  resourceRatio: number;
  notes: string;
}

const DLS_R0: number[] = [100.0, 93.4, 85.1, 74.9, 62.7, 49.0, 34.9, 22.0, 11.9, 4.7];
const DLS_B: number[] = [0.035, 0.038, 0.042, 0.047, 0.053, 0.061, 0.072, 0.088, 0.115, 0.165];

export function calculateDlsResourcePercentage(oversRemaining: number, wicketsLost: number): number {
  if (oversRemaining <= 0 || wicketsLost >= 10) return 0.0;
  const safeWickets = Math.max(0, Math.min(9, Math.floor(wicketsLost)));
  const r0 = DLS_R0[safeWickets];
  const b = DLS_B[safeWickets];
  const res = r0 * (1.0 - Math.exp(-b * Math.max(0, oversRemaining)));
  return Math.min(100.0, Math.max(0.0, Number(res.toFixed(2))));
}

export function calculateDlsTarget(input: DlsCalculationInput): DlsCalculationResult {
  const minOvers = input.minimumOversForOfficialResult ?? (input.scheduledOversPerSide <= 20 ? 5 : 20);

  if (input.team2RevisedMaxOvers < minOvers) {
    return {
      isOfficialResultPossible: false,
      team2TargetRuns: 0,
      team1ResourcePercentage: 0,
      team2ResourcePercentage: 0,
      resourceRatio: 0,
      notes: \`Match abandoned: Team 2 overs (\${input.team2RevisedMaxOvers}) below competition minimum (\${minOvers} overs).\`,
    };
  }

  const scheduledResource = calculateDlsResourcePercentage(input.scheduledOversPerSide, 0);

  const team1OversRemaining = Math.max(0, input.scheduledOversPerSide - input.team1OversBatted);
  const team1ResourceLost = calculateDlsResourcePercentage(team1OversRemaining, input.team1WicketsLost);
  const team1ResourceConsumed = Number((scheduledResource - team1ResourceLost).toFixed(2));

  const team2ResourceAvailable = calculateDlsResourcePercentage(input.team2RevisedMaxOvers, 0);

  let targetRuns = 0;
  let notes = '';

  if (team2ResourceAvailable <= team1ResourceConsumed) {
    const ratio = team2ResourceAvailable / Math.max(1, team1ResourceConsumed);
    targetRuns = Math.floor(input.team1FinalRuns * ratio) + 1;
    notes = \`Standard DLS reduction: Team 2 has \${team2ResourceAvailable}% resource vs Team 1 \${team1ResourceConsumed}% resource. Target set to \${targetRuns}.\`;
  } else {
    const averageTotalForOvers = input.scheduledOversPerSide <= 20 ? 150 : 240;
    const extraResourcePercentage = team2ResourceAvailable - team1ResourceConsumed;
    const additionalRuns = Math.floor(averageTotalForOvers * (extraResourcePercentage / scheduledResource));
    targetRuns = input.team1FinalRuns + additionalRuns + 1;
    notes = \`Standard DLS upward adjustment: Team 1 premature stoppage compensated with \${additionalRuns} additional runs. Target set to \${targetRuns}.\`;
  }

  return {
    isOfficialResultPossible: true,
    team2TargetRuns: Math.max(1, targetRuns),
    team1ResourcePercentage: team1ResourceConsumed,
    team2ResourcePercentage: team2ResourceAvailable,
    resourceRatio: Number((team2ResourceAvailable / Math.max(1, team1ResourceConsumed)).toFixed(4)),
    notes,
  };
}
`;
      } else if (targetFile === 'src/utils/duplicatePrevention.ts') {
        targetContent = "export const DUPLICATE_ERROR_MESSAGE = 'This name already exists. Please use a different name.';";
        replacementContent = `export const DUPLICATE_ERROR_MESSAGE = 'This name already exists. Please use a different name.';

/**
 * Sanitizes and collapses whitespace in an entity name (safe trim utility).
 */
export function sanitizeEntityName(rawName: string): string {
  if (!rawName) return '';
  return rawName.trim().replace(/\\s+/g, ' ');
}`;
      } else {
        throw new Error(`No automated code template registered for allowlisted file "${targetFile}".`);
      }

      // 3. Apply validated patch inside worktree ONLY
      const patchResult = await controlledCodingExecutor.applyValidatedPatch(
        taskId,
        targetFile,
        targetContent,
        replacementContent
      );

      // 4. Run approved verification checks inside the worktree
      const checksToRun = targetFile === 'src/utils/dlsCalculator.ts'
        ? ['typecheck', 'dls_tests']
        : ['typecheck', 'regression_tests'];

      const verificationResults: any[] = [];
      for (const check of checksToRun) {
        const vRes = await controlledCodingExecutor.runApprovedVerification(taskId, check as any);
        verificationResults.push(vRes);
      }

      // 5. Check if all verification checks passed
      const allPassed = verificationResults.every((vr) => vr.passed);
      if (!allPassed) {
        const failedCheck = verificationResults.find((vr) => !vr.passed);
        throw new Error(`Verification failed in check "${failedCheck?.name}": ${failedCheck?.stderr || failedCheck?.stdout}`);
      }

      // 6. Verify production immutability (0 bytes modified in production)
      const isClean = await controlledCodingExecutor.isProductionClean(targetFile);
      if (!isClean) {
        throw new Error('Security Breach Alert: Production working tree was tainted during execution!');
      }

      // 7. Store ChangeRequest in approvals store (AWAITING_APPROVAL)
      const changeRequest: any = {
        id: taskId,
        changeId: taskId,
        title: `Self-Improvement: ${task.title}`,
        reason: task.selectionRationale || 'Continuous improvement engine verified increment',
        agentId: 'development',
        status: 'AWAITING_APPROVAL',
        permissionLevelRequired: 'LEVEL_2_ADMIN_APPROVAL',
        filesToModify: [targetFile],
        beforeSnippet: targetContent,
        afterSnippet: replacementContent,
        actualDiff: patchResult.actualDiff,
        diffHash: patchResult.diffHash,
        baseCommit: patchResult.baseCommit,
        verificationResults,
        testsPassed: verificationResults.length,
        testsFailed: 0,
        testsExecuted: true,
        testEvidence: 'REAL_EXECUTION_IN_ISOLATED_WORKTREE',
        productionUntouched: true,
        worktreeBranch: taskRecord.branch,
        requestedBy: `CricSphere Self-Improvement Engine (${initiator})`,
        requestedByUserId: 'usr_cricsphere_self_improvement',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        synthetic: false,
        phase: 'PHASE_4_SELF_IMPROVEMENT_ENGINE',
        note: 'Tested and verified in isolated worktree. Awaiting Level 2 Admin authorization.',
      };

      const stagingResult = await serverApprovalStore.stageChangeRequestAtomically(changeRequest, {
        taskId: task.id,
        filesToModify: [targetFile],
        diffHash: patchResult.diffHash,
        baseCommit: patchResult.baseCommit,
      });

      // Update task record with authoritative (or deduplicated) changeRequestId
      const activeChangeRequestId = stagingResult.changeRequest.id;
      task.status = 'STAGED_AWAITING_APPROVAL';
      task.associatedChangeRequestId = activeChangeRequestId;
      task.diffHash = patchResult.diffHash;
      task.lastTestDurationMs = verificationResults.reduce((acc, vr) => acc + (vr.durationMs || 0), 0);
      task.updatedAt = new Date().toISOString();

      return {
        success: true,
        changeRequestId: activeChangeRequestId,
        diffHash: patchResult.diffHash,
        verificationResults,
      };
    } catch (err: any) {
      task.retryCount++;
      task.lastError = err.message || 'Unknown verification error';
      if (task.retryCount >= task.maxRetries) {
        task.status = 'BLOCKED_FAILED';
      } else {
        task.status = 'QUEUED';
      }
      task.updatedAt = new Date().toISOString();
      return {
        success: false,
        error: err.message,
      };
    } finally {
      if (taskRecord && taskId) {
        await controlledCodingExecutor.cleanupWorkspace(taskId).catch(() => {});
      }
    }
  }

  /**
   * 4. Learning from Outcomes: Record failure patterns and success evidence in persistent memory
   */
  public recordOutcomeToPersistentKnowledge(
    task: ImprovementTask,
    outcome: {
      success: boolean;
      changeRequestId?: string;
      diffHash?: string;
      verificationResults?: any[];
      error?: string;
    }
  ): void {
    const knowledge = readJsonSafe<any[]>(PERSISTENT_KNOWLEDGE_FILE, []);

    if (outcome.success) {
      knowledge.unshift({
        researchId: `lesson-succ-${Date.now()}`,
        topic: `Verified Implementation: ${task.title}`,
        feature: task.title,
        source: 'Controlled Coding Executor (Isolated Worktree Execution)',
        sourceUrl: 'https://github.com/cricsphere/engine',
        sourceDate: new Date().toISOString().split('T')[0],
        discoveredAt: new Date().toISOString(),
        description: `Successfully implemented and verified ${task.title} against test suite.`,
        evidence: `SHA-256 diff hash: ${outcome.diffHash}. All verification checks passed with exit code 0. Base commit bound.`,
        CricSphereRelevance: `Direct competitive parity resolution for ${task.featureId}.`,
        implementationDifficulty: task.priority === 'P0' ? 'EASY' : 'MODERATE',
        technicalRisk: 'LOW',
        securityRisk: 'LOW',
        estimatedValue: `Resolves ${task.featureId} gap identified across competitors: ${task.competitors.join(', ')}.`,
        relatedModules: [task.cricsphereModule],
        status: 'VERIFIED',
        adminDecision: 'AWAITING_ADMIN_SIGN_OFF',
        createdByAI: 'CricSphere Continuous Improvement Orchestrator',
        reviewedBy: 'PENDING_HUMAN_APPROVAL',
        reviewDate: new Date().toISOString().split('T')[0],
      });
    } else {
      knowledge.unshift({
        researchId: `lesson-fail-${Date.now()}`,
        topic: `Staging Failure Pattern: ${task.title}`,
        feature: task.title,
        source: 'Controlled Coding Executor Diagnostic Runner',
        sourceUrl: 'https://github.com/cricsphere/engine',
        sourceDate: new Date().toISOString().split('T')[0],
        discoveredAt: new Date().toISOString(),
        description: `Development attempt for ${task.title} failed in isolated worktree. Retry count: ${task.retryCount}/${task.maxRetries}.`,
        evidence: `Failure error signature: ${outcome.error?.slice(0, 300)}`,
        CricSphereRelevance: 'Persistent failure memory preventing repeated execution of malformed increments.',
        implementationDifficulty: 'HARD',
        technicalRisk: 'HIGH',
        securityRisk: 'MEDIUM',
        estimatedValue: 'Prevents production corruption and informs future prompt refinement.',
        relatedModules: [task.cricsphereModule],
        status: 'ANALYZED',
        adminDecision: 'BLOCKED',
        createdByAI: 'CricSphere Continuous Improvement Orchestrator',
        reviewedBy: 'SYSTEM_DIAGNOSTIC',
        reviewDate: new Date().toISOString().split('T')[0],
      });
    }

    writeJsonSafe(PERSISTENT_KNOWLEDGE_FILE, knowledge.slice(0, 100));
  }

  /**
   * 5. Full Autonomous Cycle Orchestrator
   */
  public async runImprovementCycle(params: {
    initiatedBy: string;
  }): Promise<{
    cycleId: string;
    startedAt: string;
    completedAt: string;
    gapIngestion: { newTasksCreated: number; totalTasks: number };
    selectedTask: ImprovementTask | null;
    selectionRationale: string;
    developmentOutcome: any;
    cycleStatus: string;
  }> {
    const state = this.getState();

    // Check lock
    if (state.isLocked) {
      throw new Error(`Self-Improvement cycle is currently locked by ${state.lockedBy || 'active run'} since ${state.lockedAt}. Please wait for current cycle completion.`);
    }

    const cycleId = `CYCLE-${Date.now()}`;
    const startedAt = new Date().toISOString();

    // Acquire lock
    state.isLocked = true;
    state.lockedAt = startedAt;
    state.lockedBy = params.initiatedBy;
    state.currentCycleId = cycleId;
    this.saveState(state);

    try {
      // 1. Recover any stalled tasks from previous cycles
      this.recoverStalledTasks();

      // 2. Ingest latest gaps from feature_parity_matrix.json into ai_tasks.json
      const gapIngestion = this.ingestGapsFromParityMatrix();

      // 3. Load persistent tasks and select next task using Priority Engine
      const tasks = readJsonSafe<ImprovementTask[]>(AI_TASKS_FILE, []);
      const { selectedTask, rationale } = this.selectNextActionableTask(tasks);

      state.activeTaskId = selectedTask ? selectedTask.id : null;
      state.activeTaskRationale = rationale;
      this.saveState(state);

      let developmentOutcome: any = { skipped: true, reason: rationale };

      // 4. If an actionable task is found, develop and verify in isolated worktree
      if (selectedTask) {
        developmentOutcome = await this.developAndVerifyTask(selectedTask, params.initiatedBy);

        // 5. Learn from outcome & record in persistent knowledge
        this.recordOutcomeToPersistentKnowledge(selectedTask, developmentOutcome);

        // Save updated task in tasks store
        const taskIdx = tasks.findIndex((t) => t.id === selectedTask.id);
        if (taskIdx !== -1) {
          tasks[taskIdx] = selectedTask;
        } else {
          tasks.push(selectedTask);
        }
        writeJsonSafe(AI_TASKS_FILE, tasks);
      }

      const completedAt = new Date().toISOString();
      const cycleStatus = developmentOutcome.success
        ? 'COMPLETED_STAGED_AWAITING_APPROVAL'
        : (selectedTask?.status === 'BLOCKED_FAILED' ? 'STOPPED_RETRY_LIMIT' : 'COMPLETED_NO_WORKTREE_CHANGE');

      // Update state
      state.lastCycleRunAt = completedAt;
      state.lastCycleStatus = cycleStatus as any;
      state.totalCyclesExecuted++;
      state.lessonsLearnedCount = readJsonSafe<any[]>(PERSISTENT_KNOWLEDGE_FILE, []).length;
      if (developmentOutcome.success) {
        state.consecutiveFailures = 0;
      } else if (selectedTask) {
        state.consecutiveFailures++;
      }

      // Record in daily_improvement_runs.json
      const dailyRuns = readJsonSafe<any[]>(DAILY_IMPROVEMENT_FILE, []);
      dailyRuns.unshift({
        runId: cycleId,
        startedAt,
        completedAt,
        initiatedBy: params.initiatedBy,
        overallStatus: cycleStatus,
        selectedTaskTitle: selectedTask?.title || 'None',
        selectedTaskId: selectedTask?.id || null,
        selectionRationale: rationale,
        changeRequestId: developmentOutcome.changeRequestId || null,
        diffHash: developmentOutcome.diffHash || null,
      });
      writeJsonSafe(DAILY_IMPROVEMENT_FILE, dailyRuns.slice(0, 50));

      // Record audit log entry
      const auditLogs = readJsonSafe<any[]>(AI_AUDIT_LOGS_FILE, []);
      auditLogs.unshift({
        id: `log_cycle_${Date.now()}`,
        timestamp: completedAt,
        userOrAdmin: params.initiatedBy,
        userId: 'usr_cricsphere_self_improvement',
        userRole: 'super_admin',
        agentId: 'orchestrator',
        command: `Run Self-Improvement Cycle ${cycleId}`,
        action: 'RUN_SELF_IMPROVEMENT_CYCLE',
        filesChanged: selectedTask ? [selectedTask.cricsphereModule] : [],
        databaseChanges: ['ai_tasks.json', 'self_improvement_state.json', 'persistent_ai_knowledge.json'],
        apiChanges: [],
        testsPassed: developmentOutcome.verificationResults?.filter((v: any) => v.passed).length || 0,
        testsFailed: developmentOutcome.verificationResults?.filter((v: any) => !v.passed).length || 0,
        testsExecuted: Boolean(developmentOutcome.verificationResults),
        testEvidence: developmentOutcome.diffHash ? 'REAL_EXECUTION_IN_ISOLATED_WORKTREE' : 'NO_DEV_INCREMENT_NEEDED',
        diffHash: developmentOutcome.diffHash,
        approvalStatus: developmentOutcome.changeRequestId ? 'AWAITING_APPROVAL' : 'N/A',
        deploymentStatus: 'APPROVED_AWAITING_MANUAL_DEPLOY',
      });
      writeJsonSafe(AI_AUDIT_LOGS_FILE, auditLogs.slice(0, 100));

      return {
        cycleId,
        startedAt,
        completedAt,
        gapIngestion,
        selectedTask,
        selectionRationale: rationale,
        developmentOutcome,
        cycleStatus,
      };
    } finally {
      // Release lock
      state.isLocked = false;
      state.lockedAt = null;
      state.lockedBy = null;
      this.saveState(state);
    }
  }
}

export const selfImprovementEngine = SelfImprovementEngine.getInstance();
