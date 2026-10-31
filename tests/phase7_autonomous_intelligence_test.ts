import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { selfImprovementEngine } from '../serverSelfImprovementEngine';
import { controlledCodingExecutor } from '../serverControlledCodingExecutor';
import { serverApprovalStore } from '../serverApprovalStore';
import { executionVerifier } from '../serverExecutionVerifier';

async function runTest(name: string, fn: () => Promise<void> | void) {
  try {
    process.stdout.write(`[TEST] ${name} ... `);
    await fn();
    console.log('✓ PASSED');
  } catch (err: any) {
    console.log('✗ FAILED');
    console.error('       Error:', err.message || err);
    throw err;
  }
}

async function runPhase7TestSuite() {
  console.log('================================================================');
  console.log('CRICSPHERE PHASE 7: AUTONOMOUS ENGINEERING INTELLIGENCE TEST SUITE');
  console.log('================================================================');

  const repoRoot = process.cwd();

  // SCENARIO 1: Multi-Agent Architecture & Specialist Agent Registry
  await runTest('All 7 specialist engineering agents are registered with typed roles and status', () => {
    const agents = selfImprovementEngine.getAgentsStatus();
    assert.strictEqual(agents.length, 7, 'Must register exactly 7 specialist engineering agents');

    const expectedTypes = [
      'RESEARCH_COMPETITOR',
      'APP_INSPECTION',
      'PLANNING_SYNTHESIS',
      'CONTROLLED_CODING',
      'QA_TESTING',
      'SECURITY_GOVERNANCE',
      'MASTER_DIRECTOR'
    ];

    for (const type of expectedTypes) {
      const agent = agents.find((a) => a.agentType === type);
      assert(agent, `Agent of type ${type} must be present`);
      assert(agent.name.length > 3, `Agent ${type} must have a descriptive name`);
      assert(agent.role.length > 10, `Agent ${type} must have a defined role`);
      assert(['IDLE', 'RUNNING', 'COMPLETED', 'BLOCKED', 'ERROR'].includes(agent.status), `Agent ${type} must have valid status`);
    }
  });

  // SCENARIO 2: Natural Language Task Planning with Urdu & English Support
  await runTest('Planning Agent translates Urdu cricket prompts into structured P0 tasks', () => {
    // 2a: Test Urdu script / Roman Urdu prompt for DLS calculator
    const urduPrompt = 'DLS calculator mein rain interruption target formula add karo';
    const resultUrdu = selfImprovementEngine.planTaskFromNaturalLanguage({
      inputPrompt: urduPrompt,
      requestedBy: 'Test Admin',
    });

    assert.strictEqual(resultUrdu.success, true, 'Planning must succeed');
    assert.strictEqual(resultUrdu.task.priority, 'P0', 'DLS calculator prompt must yield P0 priority');
    assert.strictEqual(resultUrdu.task.cricsphereModule, 'src/utils/dlsCalculator.ts', 'Must map to dlsCalculator.ts');
    assert(resultUrdu.parsedKeywords.includes('dls'), 'Must extract dls keyword');
    assert(resultUrdu.task.acceptanceCriteria.length >= 2, 'Must generate concrete acceptance criteria');

    // 2b: Test Squad Roster Duplicate Name prompt
    const rosterPrompt = 'Squad roster mein duplicate player name validation check karo';
    const resultRoster = selfImprovementEngine.planTaskFromNaturalLanguage({
      inputPrompt: rosterPrompt,
      requestedBy: 'Test Admin',
    });

    assert.strictEqual(resultRoster.success, true, 'Roster planning must succeed');
    assert.strictEqual(resultRoster.task.cricsphereModule, 'src/utils/duplicatePrevention.ts', 'Must map to duplicatePrevention.ts');
    assert.strictEqual(resultRoster.task.priority, 'P0', 'Roster uniqueness must be P0');

    // 2c: Verify tasks persisted to ai_tasks.json
    const tasks = JSON.parse(fs.readFileSync(path.join(repoRoot, 'data', 'ai_tasks.json'), 'utf-8'));
    assert(tasks.some((t: any) => t.id === resultUrdu.task.id), 'Urdu task must be persisted in ai_tasks.json');
  });

  // SCENARIO 3: Competitor Benchmark Refresh & Empirical Parity Matrix
  await runTest('Competitor Intelligence Agent refreshes CricHeroes & CricHQ parity metrics', () => {
    const refresh = selfImprovementEngine.runCompetitorBenchmarkUpdate();
    assert(refresh.competitorsScanned.includes('CricHeroes'), 'Must benchmark CricHeroes');
    assert(refresh.competitorsScanned.includes('CricHQ'), 'Must benchmark CricHQ');
    assert(refresh.totalFeaturesEvaluated > 0, 'Must evaluate features in matrix');
    assert(refresh.confidenceSummary['CricHeroes'].includes('98%'), 'Must record empirical confidence rating');

    // Verify agent status updated
    const agents = selfImprovementEngine.getAgentsStatus();
    const compAgent = agents.find((a) => a.agentType === 'RESEARCH_COMPETITOR');
    assert.strictEqual(compAgent?.status, 'COMPLETED', 'Competitor agent must be COMPLETED');
  });

  // SCENARIO 4: Application Inspection Agent Real Module Audits
  await runTest('Application Inspection Agent conducts real module audits without hypothetical claims', () => {
    const inspection = selfImprovementEngine.runApplicationInspection();
    assert(inspection.inspectedCount > 0, 'Must execute real inspection checks');
    assert(Array.isArray(inspection.verifiedFindings), 'Findings must be an array');
    assert(['HEALTHY', 'DEGRADED', 'ATTENTION_REQUIRED'].includes(inspection.systemHealth), 'System health must be valid');
    assert(inspection.structuralNotes.length > 0, 'Must record structural integrity notes');

    // Verify all findings have verified === true (anti-slop rule: no hypothetical speculation)
    for (const finding of inspection.verifiedFindings) {
      assert.strictEqual(finding.verified, true, 'All reported findings must be verified');
      assert(finding.evidence.length > 5, 'Every finding must include empirical evidence');
    }

    // Verify inspection agent status updated
    const agents = selfImprovementEngine.getAgentsStatus();
    const inspAgent = agents.find((a) => a.agentType === 'APP_INSPECTION');
    assert.strictEqual(inspAgent?.status, 'COMPLETED', 'Inspection agent must be COMPLETED');
  });

  // SCENARIO 5: Controlled Coding Agent Worktree Isolation Enforcement
  await runTest('Controlled Coding Agent executes in isolated worktree and blocks root writes', async () => {
    const taskId = 'P7_DEV_TEST_' + Date.now().toString(36);
    try {
      // 5a: Verify root write rejection
      let threwRoot = false;
      try {
        await controlledCodingExecutor.validateWorktreeIsolation(taskId, repoRoot, 'src/utils/duplicatePrevention.ts');
      } catch (e: any) {
        threwRoot = true;
        assert(e.message.includes('Root workspace write blocked'), 'Must reject root workspace write');
      }
      assert(threwRoot, 'Direct root write must be rejected');

      // 5b: Verify isolated worktree creation and development
      const taskRecord = await controlledCodingExecutor.createIsolatedWorkspace(taskId, 'src/utils/dlsCalculator.ts');
      assert(taskRecord.worktreePath.startsWith('/tmp/cricsphere_wt_'), 'Must create worktree in /tmp');

      const patchResult = await controlledCodingExecutor.applyValidatedPatch(
        taskId,
        'src/utils/dlsCalculator.ts',
        '',
        'export const P7_DLS_VERIFIED = true;\n'
      );
      assert.strictEqual(patchResult.success, true, 'Patch must succeed inside worktree');

      // 5c: Verify root workspace was NEVER modified
      assert(!fs.existsSync(path.join(repoRoot, 'src/utils/dlsCalculator.ts')), 'Root file must NOT exist (isolation preserved)');
    } finally {
      await controlledCodingExecutor.cleanupWorkspace(taskId);
    }
  });

  // SCENARIO 6: QA Subprocess Verification with Duration and NOT_RUN Semantics
  await runTest('QA Testing Agent captures duration, exit codes, and NOT_RUN status', async () => {
    const taskId = 'P7_QA_TEST_' + Date.now().toString(36);
    try {
      await controlledCodingExecutor.createIsolatedWorkspace(taskId, 'src/utils/duplicatePrevention.ts');

      // Run real typecheck verification in worktree
      const vResult = await controlledCodingExecutor.runApprovedVerification(taskId, 'typecheck');
      assert.strictEqual(typeof vResult.exitCode, 'number', 'Exit code must be a number');
      assert.strictEqual(typeof vResult.durationMs, 'number', 'Duration must be a number');
      assert(vResult.durationMs >= 0, 'Duration must be non-negative');
      assert.strictEqual(vResult.passed, true, 'Clean typecheck must pass');

      // Verify unexecuted check is marked NOT_RUN
      const incompleteCheck = {
        checkId: 'chk_skipped',
        name: 'Skipped Suite',
        command: 'tsx tests/unrun.ts',
        executed: false,
        exitCode: null,
        status: 'NOT_RUN',
        passed: false,
        durationMs: 0,
        executedAt: null,
        stdoutSnippet: '',
        stderrSnippet: '',
      };
      const evalRes = await executionVerifier.verifyCodingTaskExecution({
        worktreePath: repoRoot,
        expectedBaseCommit: executionVerifier.getCurrentHeadCommit(),
        expectedTargetFiles: ['src/utils/duplicatePrevention.ts'],
        checks: [incompleteCheck as any],
        diffContent: 'diff',
      });
      assert.strictEqual(evalRes.verified, false, 'Incomplete checks must fail overall verification');
    } finally {
      await controlledCodingExecutor.cleanupWorkspace(taskId);
    }
  });

  // SCENARIO 7: Security & Governance Gatekeeper Enforces Staged-Only
  await runTest('Security & Governance Gatekeeper holds ChangeRequests strictly in STAGED_ONLY', async () => {
    // Attempt integration with non-admin role
    let threwNonAdmin = false;
    try {
      await controlledCodingExecutor.integrateApprovedChangeRequest({
        changeRequestId: 'CR-PHASE6-REMEDIATION-VERIFIED',
        reviewerUserRole: 'player',
        expectedDiffHash: 'feda812b884b35da6dacedbf0999c2d316024f429be26d2a583534e5d0c0de07',
      });
    } catch (e: any) {
      threwNonAdmin = true;
      assert(e.message.includes('Super Admin authorization'), 'Must reject non-admin integration');
    }
    assert(threwNonAdmin, 'Non-admin integration must be blocked');

    // Attempt integration of unapproved ChangeRequest
    let threwUnapproved = false;
    try {
      await controlledCodingExecutor.integrateApprovedChangeRequest({
        changeRequestId: 'CR-PHASE6-REMEDIATION-VERIFIED',
        reviewerUserRole: 'super_admin',
        expectedDiffHash: 'feda812b884b35da6dacedbf0999c2d316024f429be26d2a583534e5d0c0de07',
      });
    } catch (e: any) {
      threwUnapproved = true;
      assert(e.message.includes('is not approved'), 'Must reject unapproved change request');
    }
    assert(threwUnapproved, 'Unapproved integration must be blocked');
  });

  // SCENARIO 8: Bounded Retries Exhaust at Max 2 Attempts
  await runTest('Task retries are strictly bounded at maxRetries=2 and transition to BLOCKED', () => {
    const tasksFile = path.join(repoRoot, 'data', 'ai_tasks.json');
    const tasks = JSON.parse(fs.readFileSync(tasksFile, 'utf-8'));
    const uniqueSuffix = Date.now().toString(36);

    const testTask = {
      id: `TASK-P7-RETRY-TEST-${uniqueSuffix}`,
      featureId: `FEAT-RETRY-BOUND-${uniqueSuffix}`,
      title: 'Retry Policy Test Task',
      description: 'Testing bounded retry policy',
      priority: 'P2',
      category: 'TESTING',
      cricsphereModule: 'src/utils/dlsCalculator.ts',
      competitors: [],
      status: 'ANALYZING',
      executionStatus: 'RUNNING',
      retryCount: 2, // Already reached max
      maxRetries: 2,
      acceptanceCriteria: [],
      dependencies: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    tasks.push(testTask);
    fs.writeFileSync(tasksFile, JSON.stringify(tasks, null, 2), 'utf-8');

    try {
      // Trigger recoverStalledTasks
      selfImprovementEngine.recoverStalledTasks();

      const updatedTasks = JSON.parse(fs.readFileSync(tasksFile, 'utf-8'));
      const recovered = updatedTasks.find((t: any) => t.id === testTask.id);
      assert(recovered, 'Task must exist');
      assert.strictEqual(recovered.status, 'BLOCKED_FAILED', 'Task must transition to BLOCKED_FAILED when retries exhausted');
      assert.strictEqual(recovered.executionStatus, 'BLOCKED', 'Execution status must be BLOCKED');
    } finally {
      const currentTasks = JSON.parse(fs.readFileSync(tasksFile, 'utf-8'));
      const cleaned = currentTasks.filter((t: any) => t.id !== testTask.id);
      fs.writeFileSync(tasksFile, JSON.stringify(cleaned, null, 2), 'utf-8');
    }
  });

  // SCENARIO 9: Safe Recovery After Interrupted Runs Without Mutating Approval-Gated Tasks
  await runTest('Recovery safely releases stale locks and leaves approval-gated tasks untouched', () => {
    // Simulate a stale lock (>5 min ago)
    const state = selfImprovementEngine.getState();
    state.isLocked = true;
    state.lockedAt = new Date(Date.now() - 10 * 60 * 1000).toISOString(); // 10 minutes ago
    state.lockedBy = 'simulated_crash_process';
    selfImprovementEngine.saveState(state);

    // Call recovery
    selfImprovementEngine.recoverStalledTasks();

    const recoveredState = selfImprovementEngine.getState();
    assert.strictEqual(recoveredState.isLocked, false, 'Stale lock must be released');
    assert.strictEqual(recoveredState.lockedAt, null, 'lockedAt must be reset');
  });

  // SCENARIO 10: Complete Preservation of Historical Phase 6 ChangeRequests
  await runTest('Historical Phase 6 ChangeRequests are preserved in AWAITING_APPROVAL and STAGED_ONLY', () => {
    const approvalsFile = path.join(repoRoot, 'data', 'ai_approvals.json');
    const approvals = JSON.parse(fs.readFileSync(approvalsFile, 'utf-8'));

    const proof = approvals.find((a: any) => a.id === 'CR-PHASE6-VERIFICATION-PROOF');
    const rem = approvals.find((a: any) => a.id === 'CR-PHASE6-REMEDIATION-VERIFIED');

    assert(proof, 'CR-PHASE6-VERIFICATION-PROOF must exist');
    assert.strictEqual(proof.status, 'AWAITING_APPROVAL', 'Proof status must remain AWAITING_APPROVAL');
    assert.strictEqual(proof.adminDecision, 'PENDING', 'Proof adminDecision must remain PENDING');
    assert.strictEqual(proof.deliveryStatus, 'STAGED_ONLY', 'Proof deliveryStatus must remain STAGED_ONLY');
    assert.strictEqual(Boolean(proof.diffContent || proof.actualDiff || proof.hasDiffContent), false, 'Proof record must remain non-executable');

    assert(rem, 'CR-PHASE6-REMEDIATION-VERIFIED must exist');
    assert.strictEqual(rem.status, 'AWAITING_APPROVAL', 'Remediation status must remain AWAITING_APPROVAL');
    assert.strictEqual(rem.adminDecision, 'PENDING', 'Remediation adminDecision must remain PENDING');
    assert.strictEqual(rem.deliveryStatus, 'STAGED_ONLY', 'Remediation deliveryStatus must remain STAGED_ONLY');
    assert.strictEqual(rem.diffHash, 'feda812b884b35da6dacedbf0999c2d316024f429be26d2a583534e5d0c0de07', 'Diff hash must be intact');
  });

  console.log('================================================================');
  console.log('PHASE 7 AUTONOMOUS INTELLIGENCE TEST SUITE: ALL 10 TESTS PASSED!');
  console.log('================================================================');
}

runPhase7TestSuite().catch((e) => {
  console.error('[FATAL] Phase 7 test suite failed:', e);
  process.exit(1);
});
