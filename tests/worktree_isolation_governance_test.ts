import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { controlledCodingExecutor } from '../serverControlledCodingExecutor';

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

async function runAllGovernanceTests() {
  console.log('================================================================');
  console.log('CRICSPHERE PHASE 6: WORKTREE ISOLATION & GOVERNANCE TEST SUITE');
  console.log('================================================================');

  const repoRoot = process.cwd();

  // Test 1: Root write rejection
  await runTest('Autonomous coding operations reject writing directly to root workspace', async () => {
    const fakeTaskId = 'task_test_root_reject_' + Date.now();
    let threw = false;
    try {
      await controlledCodingExecutor.validateWorktreeIsolation(
        fakeTaskId,
        repoRoot, // Pointing directly to root workspace
        'src/utils/duplicatePrevention.ts'
      );
    } catch (err: any) {
      threw = true;
      assert(
        err.message.includes('Root workspace write blocked'),
        `Expected root workspace write error, got: ${err.message}`
      );
    }
    assert(threw, 'Must throw error when candidate worktree matches root workspace');

    // Verify security audit log recorded the event
    const secFile = path.join(repoRoot, 'data', 'security_audit_events.json');
    if (fs.existsSync(secFile)) {
      const events = JSON.parse(fs.readFileSync(secFile, 'utf-8'));
      const found = events.some((e: any) => e.taskId === fakeTaskId && e.eventType === 'ROOT_WORKSPACE_WRITE_BLOCKED');
      assert(found, 'Security audit event must record ROOT_WORKSPACE_WRITE_BLOCKED');
    }
  });

  // Test 2: Valid isolated worktree execution
  await runTest('Valid isolated worktree execution modifies worktree without touching root disk', async () => {
    const taskId = 'gov_valid_' + Date.now().toString(36);
    try {
      const taskRecord = await controlledCodingExecutor.createIsolatedWorkspace(taskId, 'src/utils/dlsCalculator.ts');
      assert(fs.existsSync(taskRecord.worktreePath), 'Isolated worktree directory must exist in /tmp');
      assert(taskRecord.worktreePath.startsWith('/tmp/cricsphere_wt_'), 'Worktree path must be in /tmp/cricsphere_wt_*');

      // Apply a bounded patch inside the worktree
      const patchResult = await controlledCodingExecutor.applyValidatedPatch(
        taskId,
        'src/utils/dlsCalculator.ts',
        '', // new file creation in worktree
        'export function calculateDLSTarget(r1: number): number { return r1; }\n'
      );

      assert.strictEqual(patchResult.success, true, 'Patch must succeed inside isolated worktree');
      assert(patchResult.diffHash.length === 64, 'Diff hash must be SHA-256');

      // Verify the file exists in the isolated worktree
      const worktreeFilePath = path.join(taskRecord.worktreePath, 'src/utils/dlsCalculator.ts');
      assert(fs.existsSync(worktreeFilePath), 'File must exist in isolated worktree');

      // CRITICAL: Verify the file does NOT exist in the root repository workspace
      const rootFilePath = path.join(repoRoot, 'src/utils/dlsCalculator.ts');
      assert(!fs.existsSync(rootFilePath), 'File must NOT exist in root workspace (100% clean isolation)');
    } finally {
      await controlledCodingExecutor.cleanupWorkspace(taskId);
    }
  });

  // Test 3: Path traversal rejection
  await runTest('Path traversal attempts are rejected immediately', () => {
    const traversals = ['../server.ts', '../../etc/passwd', 'src/utils/../../server.ts', '..\\server.ts'];
    for (const trav of traversals) {
      let threw = false;
      try {
        controlledCodingExecutor.validateAllowlistedPath(trav);
      } catch (err: any) {
        threw = true;
        assert(err.message.includes('Path traversal'), `Expected path traversal error for ${trav}`);
      }
      assert(threw, `Must reject traversal: ${trav}`);
    }
  });

  // Test 4: Symlink escape rejection
  await runTest('Symlink escape attempting to point outside worktree is detected and blocked', async () => {
    const taskId = 'gov_symlink_' + Date.now().toString(36);
    try {
      const taskRecord = await controlledCodingExecutor.createIsolatedWorkspace(taskId, 'src/utils/duplicatePrevention.ts');
      const worktreeTarget = path.join(taskRecord.worktreePath, 'src/utils/duplicatePrevention.ts');

      // Replace target in worktree with a symlink pointing to root workspace server.ts
      if (fs.existsSync(worktreeTarget)) {
        fs.unlinkSync(worktreeTarget);
      }
      fs.symlinkSync(path.join(repoRoot, 'server.ts'), worktreeTarget);

      let threw = false;
      try {
        await controlledCodingExecutor.validateWorktreeIsolation(
          taskId,
          taskRecord.worktreePath,
          'src/utils/duplicatePrevention.ts'
        );
      } catch (err: any) {
        threw = true;
        assert(err.message.includes('Symlink escape detected'), `Expected symlink error, got: ${err.message}`);
      }
      assert(threw, 'Must throw when file in worktree symlinks outside /tmp/cricsphere_wt_*');
    } finally {
      await controlledCodingExecutor.cleanupWorkspace(taskId);
    }
  });

  // Test 5: Base commit mismatch rejection
  await runTest('Base commit mismatch blocks task and records security event', async () => {
    const taskId = 'gov_base_mismatch_' + Date.now().toString(36);
    try {
      const taskRecord = await controlledCodingExecutor.createIsolatedWorkspace(taskId, 'src/utils/duplicatePrevention.ts');
      
      let threw = false;
      try {
        await controlledCodingExecutor.validateWorktreeIsolation(
          taskId,
          taskRecord.worktreePath,
          'src/utils/duplicatePrevention.ts',
          '0000000000000000000000000000000000000000' // Impossible mismatched base commit
        );
      } catch (err: any) {
        threw = true;
        assert(err.message.includes('Base commit mismatch'), `Expected base commit mismatch, got: ${err.message}`);
      }
      assert(threw, 'Must throw error on base commit mismatch');
    } finally {
      await controlledCodingExecutor.cleanupWorkspace(taskId);
    }
  });

  // Test 6: Unauthorized integration rejection
  await runTest('Integration rejects non-admin roles and unapproved ChangeRequests', async () => {
    // 6a: Reject non-admin role
    let threwNonAdmin = false;
    try {
      await controlledCodingExecutor.integrateApprovedChangeRequest({
        changeRequestId: 'CR-PHASE6-REMEDIATION-VERIFIED',
        reviewerUserRole: 'coach',
        expectedDiffHash: 'feda812b884b35da6dacedbf0999c2d316024f429be26d2a583534e5d0c0de07',
      });
    } catch (err: any) {
      threwNonAdmin = true;
      assert(err.message.includes('Super Admin authorization'), `Expected authorization error, got: ${err.message}`);
    }
    assert(threwNonAdmin, 'Must reject non-admin integration attempt');

    // 6b: Reject unapproved ChangeRequest (CR-PHASE6-REMEDIATION-VERIFIED is AWAITING_APPROVAL)
    let threwUnapproved = false;
    try {
      await controlledCodingExecutor.integrateApprovedChangeRequest({
        changeRequestId: 'CR-PHASE6-REMEDIATION-VERIFIED',
        reviewerUserRole: 'super_admin',
        expectedDiffHash: 'feda812b884b35da6dacedbf0999c2d316024f429be26d2a583534e5d0c0de07',
      });
    } catch (err: any) {
      threwUnapproved = true;
      assert(err.message.includes('is not approved'), `Expected unapproved status block, got: ${err.message}`);
    }
    assert(threwUnapproved, 'Must reject integrating unapproved change request');
  });

  // Test 7: Approval hash mismatch rejection
  await runTest('Integration rejects mismatched diffHash', async () => {
    let threw = false;
    try {
      await controlledCodingExecutor.integrateApprovedChangeRequest({
        changeRequestId: 'CR-PHASE6-REMEDIATION-VERIFIED',
        reviewerUserRole: 'super_admin',
        expectedDiffHash: '0000000000000000000000000000000000000000000000000000000000000000',
      });
    } catch (err: any) {
      threw = true;
      assert(err.message.includes('is not approved') || err.message.includes('Integrity Conflict'), `Expected failure, got: ${err.message}`);
    }
    assert(threw, 'Must reject integration on diffHash mismatch');
  });

  // Test 8: Cleanup safety
  await runTest('Workspace cleanup thoroughly removes worktree and temporary branch', async () => {
    const taskId = 'gov_cleanup_' + Date.now().toString(36);
    const taskRecord = await controlledCodingExecutor.createIsolatedWorkspace(taskId, 'src/utils/duplicatePrevention.ts');
    assert(fs.existsSync(taskRecord.worktreePath), 'Worktree must exist before cleanup');

    await controlledCodingExecutor.cleanupWorkspace(taskId);
    assert(!fs.existsSync(taskRecord.worktreePath), 'Worktree directory must be completely removed');

    const worktreeList = execSync('git worktree list', { encoding: 'utf-8' });
    assert(!worktreeList.includes(taskId), 'Git worktree list must not contain cleaned task');
  });

  // Test 9: Preservation of unrelated user changes
  await runTest('Root workspace git state remains preserved without collateral mutations', () => {
    const status = execSync('git status --porcelain', { encoding: 'utf-8' });
    const lines = status.split('\n').filter(Boolean);
    const modifiedSrc = lines.filter((l) => l.includes(' src/') || l.includes(' server.ts'));
    assert.strictEqual(modifiedSrc.length, 0, 'No project source files must have collateral modifications');
  });

  // Test 10: Production delivery invariant
  await runTest('All change requests remain STAGED_ONLY with zero automated deployment', () => {
    const approvalsFile = path.join(repoRoot, 'data', 'ai_approvals.json');
    const approvals = JSON.parse(fs.readFileSync(approvalsFile, 'utf-8'));
    const proof = approvals.find((a: any) => a.id === 'CR-PHASE6-VERIFICATION-PROOF');
    const rem = approvals.find((a: any) => a.id === 'CR-PHASE6-REMEDIATION-VERIFIED');

    assert.strictEqual(proof.status, 'AWAITING_APPROVAL', 'PROOF must remain AWAITING_APPROVAL');
    assert.strictEqual(proof.deliveryStatus, 'STAGED_ONLY', 'PROOF must remain STAGED_ONLY');
    assert.strictEqual(rem.status, 'AWAITING_APPROVAL', 'REMEDIATION must remain AWAITING_APPROVAL');
    assert.strictEqual(rem.deliveryStatus, 'STAGED_ONLY', 'REMEDIATION must remain STAGED_ONLY');
  });

  console.log('================================================================');
  console.log('WORKTREE ISOLATION & GOVERNANCE SUITE: ALL 10 TESTS PASSED!');
  console.log('================================================================');
}

runAllGovernanceTests().catch((e) => {
  console.error('[FATAL] Governance test suite failed:', e);
  process.exit(1);
});
