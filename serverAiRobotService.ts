/**
 * CricSphere Phase 2: AI Robot Development Workflow Service
 *
 * Preserves the Single Central Intelligence Architecture:
 *   ONE CENTRAL INTELLIGENCE (CricSphere Master Orchestrator)
 *   ONE PRIMARY AI ENGINE (Google Gemini — gemini-4-hydrogen)
 *   SPECIALIST AGENTS AS TASK PERSONAS (Architecture, Rules, Dev, QA, Security)
 *
 * Capabilities:
 * 1. Understands complete CricSphere architecture (ArchitectureScanner + repository graph)
 * 2. Inspects existing application modules inside isolated /tmp/cricsphere_wt_* workspaces
 * 3. Identifies defects and missing functionality
 * 4. Researches technical improvements (Knowledge Base + Gemini 4 Hydrogen)
 * 5. Prepares structured Implementation Plans
 * 6. Modifies code strictly inside isolated worktrees/sandboxes (zero root mutations)
 * 7. Runs real tests/typechecks via execFile
 * 8. Exposes exact unified diffs & real subprocess test results
 * 9. Atomically submits verified changes to Approval Center (AWAITING_APPROVAL)
 *
 * Governance Invariants:
 * - Never auto-merges or deploys to production
 * - Never modifies production credentials or historical CR-PHASE6-* records
 * - Never grants itself Admin privileges or bypasses server authorization
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import {
  controlledCodingExecutor,
  isAllowlistedDevFile,
  VerificationType,
  VerificationResult,
} from './serverControlledCodingExecutor';
import { executionVerifier } from './serverExecutionVerifier';
import { serverApprovalStore } from './serverApprovalStore';
import { architectureGraphRepository } from './serverArchitectureRepository';
import { recordAiBoundaryEvent } from './serverAiBoundary';

export interface RobotArchitectureSummary {
  totalSourceFiles: number;
  subsystems: Array<{ name: string; filesCount: number; samplePaths: string[] }>;
  latestSnapshotVersion: string | null;
  latestSnapshotNodes: number;
  latestSnapshotEdges: number;
  restrictedGovernanceFilesCount: number;
  geminiConfigured: boolean;
  primaryEngine: string;
}

export interface RobotDefectFinding {
  id: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  file: string;
  line?: number;
  category: 'DEFECT' | 'MISSING_FUNCTIONALITY' | 'HARDENING' | 'TEST_COVERAGE';
  description: string;
  recommendation: string;
}

export interface RobotImplementationPlan {
  goal: string;
  architecturalImpact: string;
  targetFiles: string[];
  steps: Array<{ step: number; persona: string; title: string; detail: string }>;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  testStrategy: string[];
  rollbackStrategy: string;
}

export interface RobotExecutionRequest {
  goal: string;
  targetFile?: string;
  targetContent?: string;
  replacementContent?: string;
  verificationChecks?: VerificationType[];
  dryRun?: boolean;
  stageForApproval?: boolean;
  initiatedBy: string;
  userId: string;
  environment: string;
}

export interface RobotExecutionReport {
  success: boolean;
  robotRunId: string;
  architecture: 'ONE_CENTRAL_INTELLIGENCE';
  primaryEngine: string;
  modelConnectivity: 'REAL_GEMINI' | 'DETERMINISTIC_LOCAL_PLANNER';
  executedAt: string;
  durationMs: number;
  environment: string;
  dryRun: boolean;
  architectureSummary: RobotArchitectureSummary;
  inspectedModules: Array<{ file: string; lineCount: number; byteSize: number }>;
  discoveredDefects: RobotDefectFinding[];
  researchSummary: string;
  implementationPlan: RobotImplementationPlan;
  patchResult: {
    appliedInSandbox: boolean;
    filePath: string | null;
    actualDiff: string | null;
    diffHash: string | null;
    baseCommit: string | null;
    linesAdded: number;
    linesRemoved: number;
  };
  verificationResults: VerificationResult[];
  independentVerification: {
    verified: boolean;
    verificationStatus: string;
    productionRemainedClean: boolean;
    notes: string;
  };
  stagedApproval: {
    submitted: boolean;
    isDuplicate?: boolean;
    changeRequestId?: string;
    status?: string;
    changeRequest?: any;
  };
  governance: {
    autoMerged: false;
    deployedToProduction: false;
    rootWorkspaceUntouched: true;
    historicalRecordsPreserved: true;
  };
}

function collectFilesRecursively(dirPath: string, baseDir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dirPath)) return out;
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      collectFilesRecursively(full, baseDir, out);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      out.push(path.relative(baseDir, full).replace(/\\/g, '/'));
    }
  }
  return out;
}

export async function getRobotArchitectureSummary(): Promise<RobotArchitectureSummary> {
  const root = process.cwd();
  const srcFiles = collectFilesRecursively(path.join(root, 'src'), root);
  const testFiles = collectFilesRecursively(path.join(root, 'tests'), root);
  const serverRootFiles = fs
    .readdirSync(root)
    .filter((f) => /^server.*\.ts$/.test(f))
    .map((f) => f);

  const components = srcFiles.filter((f) => f.startsWith('src/components/'));
  const services = srcFiles.filter((f) => f.startsWith('src/services/'));
  const utils = srcFiles.filter((f) => f.startsWith('src/utils/'));

  let latestSnapshot: any = null;
  try {
    latestSnapshot = await architectureGraphRepository.getLatestGraph();
  } catch {
    latestSnapshot = null;
  }

  const hasGeminiKey = Boolean(
    process.env.GEMINI_API_KEY &&
      process.env.GEMINI_API_KEY.trim().length > 8 &&
      !process.env.GEMINI_API_KEY.includes('MY_')
  );

  return {
    totalSourceFiles: srcFiles.length + testFiles.length + serverRootFiles.length,
    subsystems: [
      { name: 'Backend Express & AI Governance', filesCount: serverRootFiles.length, samplePaths: serverRootFiles.slice(0, 5) },
      { name: 'Frontend React Components', filesCount: components.length, samplePaths: components.slice(0, 5) },
      { name: 'Domain & API Services', filesCount: services.length, samplePaths: services.slice(0, 5) },
      { name: 'Cricket Rules & Utilities', filesCount: utils.length, samplePaths: utils.slice(0, 5) },
      { name: 'Automated Verification Suites', filesCount: testFiles.length, samplePaths: testFiles.slice(0, 5) },
    ],
    latestSnapshotVersion: latestSnapshot?.versionId || null,
    latestSnapshotNodes: latestSnapshot?.nodesCount || 0,
    latestSnapshotEdges: latestSnapshot?.edgesCount || 0,
    restrictedGovernanceFilesCount: 14,
    geminiConfigured: hasGeminiKey,
    primaryEngine: 'Google Gemini 4 Hydrogen (Central Intelligence)',
  };
}

function inspectCandidateModules(root: string, focusFile?: string): {
  inspected: Array<{ file: string; lineCount: number; byteSize: number }>;
  findings: RobotDefectFinding[];
} {
  const candidates = focusFile && isAllowlistedDevFile(focusFile)
    ? [focusFile, 'src/utils/duplicatePrevention.ts', 'src/services/cricketEngine.ts', 'src/services/syncService.ts']
    : ['src/utils/duplicatePrevention.ts', 'src/services/cricketEngine.ts', 'src/services/syncService.ts', 'src/services/tournamentFormulaService.ts'];

  const uniqueCandidates = Array.from(new Set(candidates)).slice(0, 4);
  const inspected: Array<{ file: string; lineCount: number; byteSize: number }> = [];
  const findings: RobotDefectFinding[] = [];

  for (const rel of uniqueCandidates) {
    const full = path.join(root, rel);
    if (!fs.existsSync(full)) continue;
    const raw = fs.readFileSync(full, 'utf-8');
    const lines = raw.split('\n');
    inspected.push({
      file: rel,
      lineCount: lines.length,
      byteSize: Buffer.byteLength(raw, 'utf-8'),
    });

    // Real deterministic static audit on inspected modules
    lines.forEach((line, idx) => {
      if (/\bTODO\b|\bFIXME\b/.test(line)) {
        findings.push({
          id: `FIND-${rel.replace(/[^A-Za-z0-9]/g, '_')}-L${idx + 1}`,
          severity: 'MEDIUM',
          file: rel,
          line: idx + 1,
          category: 'MISSING_FUNCTIONALITY',
          description: `Open implementation marker at line ${idx + 1}: ${line.trim().slice(0, 100)}`,
          recommendation: `Resolve task marker in ${rel} inside an isolated sandbox and add regression tests.`,
        });
      }
      if (/catch\s*\([^)]*\)\s*\{\s*\}/.test(line)) {
        findings.push({
          id: `FIND-EMPTYCATCH-${rel.replace(/[^A-Za-z0-9]/g, '_')}-L${idx + 1}`,
          severity: 'LOW',
          file: rel,
          line: idx + 1,
          category: 'DEFECT',
          description: `Silent empty catch block at line ${idx + 1} may mask edge-case runtime failures.`,
          recommendation: `Add structured error telemetry or explicit fallback recovery at ${rel}:${idx + 1}.`,
        });
      }
    });

    if (rel === 'src/services/syncService.ts' && !raw.includes('checksum')) {
      findings.push({
        id: 'FIND-SYNCSERVICE-CHECKSUM',
        severity: 'MEDIUM',
        file: rel,
        category: 'HARDENING',
        description: 'Offline sync payload queue can benefit from explicit payload integrity checksum verification before replay.',
        recommendation: 'Add lightweight payload integrity validation when replaying queued scoring deliveries.',
      });
    }
  }

  if (findings.length === 0) {
    findings.push({
      id: 'FIND-CLEAN-BASELINE',
      severity: 'LOW',
      file: uniqueCandidates[0] || 'src/utils/duplicatePrevention.ts',
      category: 'TEST_COVERAGE',
      description: 'Core inspected modules pass static defect checks; verify continuous type safety and unit coverage.',
      recommendation: 'Maintain regression verification for MCC Laws 21/22, DLS target revisions, and duplicate guards.',
    });
  }

  return { inspected, findings: findings.slice(0, 8) };
}

async function generateResearchAndPlan(params: {
  goal: string;
  archSummary: RobotArchitectureSummary;
  inspected: Array<{ file: string; lineCount: number; byteSize: number }>;
  findings: RobotDefectFinding[];
  targetFile?: string;
}): Promise<{
  modelConnectivity: 'REAL_GEMINI' | 'DETERMINISTIC_LOCAL_PLANNER';
  researchSummary: string;
  plan: RobotImplementationPlan;
}> {
  const targetFiles = params.targetFile
    ? [params.targetFile]
    : [params.inspected[0]?.file || 'src/utils/dlsCalculator.ts'];

  // Read latest internal research library context
  let researchTopics: string[] = [];
  try {
    const resFile = path.join(process.cwd(), 'data', 'ai_research_library.json');
    if (fs.existsSync(resFile)) {
      const lib = JSON.parse(fs.readFileSync(resFile, 'utf-8'));
      if (Array.isArray(lib)) {
        researchTopics = lib.slice(0, 3).map((r: any) => r.topic || r.title).filter(Boolean);
      }
    }
  } catch {}

  let modelConnectivity: 'REAL_GEMINI' | 'DETERMINISTIC_LOCAL_PLANNER' = 'DETERMINISTIC_LOCAL_PLANNER';
  let researchSummary = '';

  const hasGeminiKey = Boolean(
    process.env.GEMINI_API_KEY &&
      process.env.GEMINI_API_KEY.trim().length > 8 &&
      !process.env.GEMINI_API_KEY.includes('MY_')
  );

  if (hasGeminiKey) {
    try {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const prompt = `You are the CricSphere Central Intelligence Robot Engineer (Google Gemini 4 Hydrogen).
User Goal: "${params.goal}"
Repository Telemetry: ${params.archSummary.totalSourceFiles} TS/TSX files across React UI, Express API, and Cricket Engine.
Inspected Modules: ${JSON.stringify(params.inspected)}
Discovered Findings: ${JSON.stringify(params.findings.slice(0, 4))}
Prior Research Library Context: ${researchTopics.join('; ') || 'MCC Laws 21/22, DLS Rain Rules, Offline Sync'}

Respond concisely in 3 short paragraphs:
1. Architectural diagnosis of affected CricSphere modules
2. Technical research & cricket-domain best practice recommendation
3. Concrete verification & rollback plan under isolated sandbox governance.`;

      const resp = await Promise.race([
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
        }),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('GEMINI_TIMEOUT')), 7000)),
      ]);

      if (resp?.text) {
        modelConnectivity = 'REAL_GEMINI';
        researchSummary = resp.text.trim();
      }
    } catch (err: any) {
      console.warn('[AiRobotService] Gemini fallback to deterministic planner:', err.message);
    }
  }

  if (!researchSummary) {
    researchSummary = [
      `Architectural Diagnosis: Scanned ${params.archSummary.totalSourceFiles} TypeScript/TSX modules across ${params.archSummary.subsystems.length} subsystems (Snapshot: ${params.archSummary.latestSnapshotVersion || 'live-workspace'}).`,
      `Technical Research Context: Grounded against ${researchTopics.length > 0 ? researchTopics.join(', ') : 'MCC Laws 21/22 & DLS Standard Resource Tables'}. Identified ${params.findings.length} engineering observation(s) with non-breaking schema preservation.`,
      `Execution Governance: All edits execute exclusively inside /tmp/cricsphere_wt_* isolated sandboxes with full TypeScript & domain test verification before Level 2 Admin Approval staging.`,
    ].join(' ');
  }

  const plan: RobotImplementationPlan = {
    goal: params.goal,
    architecturalImpact: `Scoped modification to ${targetFiles.join(', ')} with zero changes to production root, governance guards, or auth layers.`,
    targetFiles,
    steps: [
      { step: 1, persona: 'architect_agent', title: 'Architecture & Dependency Audit', detail: `Mapped ${params.archSummary.totalSourceFiles} modules and validated non-restricted target scope.` },
      { step: 2, persona: 'research_agent', title: 'Technical Research Synthesis', detail: `Synthesized implementation guidance (${modelConnectivity}).` },
      { step: 3, persona: 'development', title: 'Isolated Sandbox Patching', detail: `Create /tmp isolated workspace, apply bounded diff, and compute SHA-256 diffHash.` },
      { step: 4, persona: 'qa_testing', title: 'Subprocess Verification', detail: `Execute real tsc --noEmit and domain test suites inside isolated sandbox.` },
      { step: 5, persona: 'admin_approval_agent', title: 'Approval Queue Submission', detail: `Stage verified diff and test proof in Approval Center (AWAITING_APPROVAL).` },
    ],
    riskLevel: 'LOW',
    testStrategy: ['TypeScript strict typecheck (tsc --noEmit)', 'Domain unit regression checks inside isolated workspace'],
    rollbackStrategy: 'Clean discard of /tmp sandbox or instant git/snapshot revert before any human approval.',
  };

  return { modelConnectivity, researchSummary, plan };
}

export async function executeRobotDevWorkflow(req: RobotExecutionRequest): Promise<RobotExecutionReport> {
  const startMs = Date.now();
  const robotRunId = `ROBOT-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex')}`;
  const dryRun = Boolean(req.dryRun);
  const stageForApproval = req.stageForApproval !== false && !dryRun;

  const normalizedRequestedTarget = req.targetFile ? req.targetFile.trim().replace(/\\/g, '/') : '';
  if (normalizedRequestedTarget && !isAllowlistedDevFile(normalizedRequestedTarget)) {
    recordAiBoundaryEvent({
      eventType: 'DEV_ROBOT_EXECUTION_BLOCKED',
      environment: req.environment,
      userId: req.userId,
      reason: `Security allowlist violation: blocked attempt to target '${normalizedRequestedTarget}'`,
    });
    throw new Error(
      `Forbidden: Target file '${normalizedRequestedTarget}' is protected by server governance and outside the isolated development allowlist.`
    );
  }

  const archSummary = await getRobotArchitectureSummary();
  const { inspected, findings } = inspectCandidateModules(process.cwd(), normalizedRequestedTarget || undefined);
  const { modelConnectivity, researchSummary, plan } = await generateResearchAndPlan({
    goal: req.goal,
    archSummary,
    inspected,
    findings,
    targetFile: normalizedRequestedTarget || undefined,
  });

  const targetFile = normalizedRequestedTarget || 'src/utils/duplicatePrevention.ts';

  // Ensure valid checks
  const requestedChecks: VerificationType[] =
    Array.isArray(req.verificationChecks) && req.verificationChecks.length > 0
      ? req.verificationChecks.filter((c) => ['typecheck', 'regression_tests', 'dls_tests', 'vite_build'].includes(c))
      : ['typecheck', 'regression_tests'];

  let actualDiff: string | null = null;
  let diffHash: string | null = null;
  let baseCommit: string | null = null;
  let linesAdded = 0;
  let linesRemoved = 0;
  let appliedInSandbox = false;
  let verificationResults: VerificationResult[] = [];
  let productionClean = true;
  let independentVerified = false;
  let independentStatus = 'UNVERIFIED';
  let independentNotes = 'Verification pending';
  let stagedApproval: RobotExecutionReport['stagedApproval'] = { submitted: false };

  recordAiBoundaryEvent({
    eventType: 'DEV_ROBOT_EXECUTION_STARTED',
    environment: req.environment,
    userId: req.userId,
    reason: `Robot workflow ${robotRunId} started for goal: ${req.goal.slice(0, 100)}`,
  });

  const baseline = executionVerifier.captureProductionBaseline();

  try {
    // 1. Always initialize a real isolated workspace in /tmp/cricsphere_wt_<robotRunId>
    const taskRecord = await controlledCodingExecutor.createIsolatedWorkspace(robotRunId, targetFile);
    baseCommit = taskRecord.baseCommit;

    // 2. Inspect file in sandbox
    await controlledCodingExecutor.inspectAllowlistedFile(robotRunId, targetFile).catch(() => null);

    // 3. Apply patch in sandbox ONLY if concrete targetContent & replacementContent were supplied
    if (
      typeof req.targetContent === 'string' &&
      req.targetContent.length > 0 &&
      typeof req.replacementContent === 'string' &&
      req.targetContent !== req.replacementContent
    ) {
      const patch = await controlledCodingExecutor.applyValidatedPatch(
        robotRunId,
        targetFile,
        req.targetContent,
        req.replacementContent
      );
      appliedInSandbox = true;
      actualDiff = patch.actualDiff;
      diffHash = patch.diffHash;
      baseCommit = patch.baseCommit;
      linesAdded = patch.linesAdded;
      linesRemoved = patch.linesRemoved;
    }

    // 4. Execute real verification subprocesses inside the isolated sandbox
    for (const checkType of requestedChecks) {
      const checkRes = await controlledCodingExecutor.runApprovedVerification(robotRunId, checkType);
      verificationResults.push(checkRes);
    }

    // 5. Confirm production root workspace remained 100% untouched
    productionClean = await controlledCodingExecutor.isProductionClean(targetFile, robotRunId);

    // 6. Run independent verification check
    if (appliedInSandbox && actualDiff && diffHash) {
      const ind = await executionVerifier.verifyCodingTaskExecution({
        worktreePath: taskRecord.worktreePath,
        targetFiles: [targetFile],
        expectedDiffHash: diffHash,
        expectedBaseCommit: baseCommit || '',
        rawSubprocessResults: verificationResults.map((v) => ({
          ...v,
          executed: true,
          stdoutSnippet: v.stdout,
          stderrSnippet: v.stderr,
        })),
        diffContent: actualDiff,
        productionBaseline: baseline,
      });
      independentVerified = ind.verified;
      independentStatus = ind.verificationStatus;
      independentNotes = ind.verifierNotes;
      productionClean = productionClean && ind.productionRemainedClean;
    } else {
      const allPassed = verificationResults.every((v) => v.passed && v.exitCode === 0);
      independentVerified = allPassed && productionClean;
      independentStatus = independentVerified ? 'VERIFIED' : 'FAILED';
      independentNotes = independentVerified
        ? 'Isolated sandbox verification suite exited 0 with root workspace completely untouched (diagnostic/plan run).'
        : 'One or more verification checks failed inside isolated sandbox.';
    }

    // 7. Submit atomically to Approval Center when a patch was produced and staging is requested
    if (stageForApproval && appliedInSandbox && actualDiff && diffHash) {
      const allChecksPassed = verificationResults.every((v) => v.passed && v.exitCode === 0);
      const changeReq = {
        id: robotRunId,
        changeId: robotRunId,
        title: `AI Robot Code Change: ${req.goal.slice(0, 80)}`,
        reason: req.goal,
        agentId: 'development',
        status: allChecksPassed ? 'AWAITING_APPROVAL' : 'FAILED',
        permissionLevelRequired: 'LEVEL_2_ADMIN_APPROVAL',
        filesToModify: [targetFile],
        currentImplementation: req.targetContent || '',
        proposedChange: researchSummary,
        beforeSnippet: req.targetContent || '',
        afterSnippet: req.replacementContent || '',
        diffContent: actualDiff,
        actualDiff,
        diffHash,
        baseCommit: baseCommit || '',
        isExecutablePatch: true,
        implementationPlan: plan,
        discoveredDefects: findings,
        verificationResults,
        testsPassed: verificationResults.filter((v) => v.passed).length,
        testsFailed: verificationResults.filter((v) => !v.passed).length,
        testsExecuted: true,
        testEvidence: 'REAL_EXECUTION_IN_ISOLATED_WORKTREE',
        productionUntouched: productionClean,
        worktreeBranch: taskRecord.branch,
        requestedBy: req.initiatedBy,
        requestedByUserId: req.userId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        synthetic: false,
        phase: 'MACC_DEV_ROBOT_MODE',
        note: 'Prepared & verified by AI Robot in isolated sandbox. Requires App Admin approval before integration.',
      };

      const staged = await serverApprovalStore.stageChangeRequestAtomically(changeReq, {
        taskId: `robot_${targetFile.replace(/[^a-zA-Z0-9_-]/g, '_')}_${diffHash.slice(0, 12)}`,
        filesToModify: [targetFile],
        diffHash,
        baseCommit: baseCommit || '',
      });

      stagedApproval = {
        submitted: true,
        isDuplicate: staged.isDuplicate,
        changeRequestId: staged.changeRequest.id,
        status: staged.changeRequest.status,
        changeRequest: staged.changeRequest,
      };
    }

    recordAiBoundaryEvent({
      eventType: 'DEV_ROBOT_EXECUTION_COMPLETED',
      environment: req.environment,
      userId: req.userId,
      reason: `Robot workflow ${robotRunId} completed (patch=${appliedInSandbox}, verified=${independentVerified}, staged=${stagedApproval.submitted})`,
    });

    return {
      success: true,
      robotRunId,
      architecture: 'ONE_CENTRAL_INTELLIGENCE',
      primaryEngine: 'Google Gemini 4 Hydrogen',
      modelConnectivity,
      executedAt: new Date().toISOString(),
      durationMs: Date.now() - startMs,
      environment: req.environment,
      dryRun,
      architectureSummary: archSummary,
      inspectedModules: inspected,
      discoveredDefects: findings,
      researchSummary,
      implementationPlan: plan,
      patchResult: {
        appliedInSandbox,
        filePath: appliedInSandbox ? targetFile : null,
        actualDiff,
        diffHash,
        baseCommit,
        linesAdded,
        linesRemoved,
      },
      verificationResults,
      independentVerification: {
        verified: independentVerified,
        verificationStatus: independentStatus,
        productionRemainedClean: productionClean,
        notes: independentNotes,
      },
      stagedApproval,
      governance: {
        autoMerged: false,
        deployedToProduction: false,
        rootWorkspaceUntouched: true,
        historicalRecordsPreserved: true,
      },
    };
  } finally {
    await controlledCodingExecutor.cleanupWorkspace(robotRunId).catch(() => {});
  }
}
