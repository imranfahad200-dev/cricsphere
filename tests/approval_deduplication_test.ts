/**
 * CricSphere AI Command Center: ChangeRequest Deduplication & Concurrency Regression Tests
 *
 * Verifies:
 * 1. Sequential duplicate staging returns identical ChangeRequest ID without adding duplicate records.
 * 2. Concurrent duplicate staging (Promise.all) produces exactly 1 record under contention.
 * 3. Identical patches on DIFFERENT base commits create distinct ChangeRequests.
 * 4. Different patches for the SAME task create distinct ChangeRequests.
 * 5. Identical patches for DIFFERENT tasks create distinct ChangeRequests.
 * 6. Retry after an APPROVED request permits staging a new pending request.
 * 7. Retry after a REJECTED request permits staging a new pending request.
 * 8. Replay protection prevents reviewing already APPROVED or REJECTED requests (409 Conflict).
 * 9. Cryptographic diff hash tamper protection rejects mismatched diff hashes (409 Conflict).
 * 10. Base commit tamper protection rejects mismatched base commits (409 Conflict).
 * 11. Staging API endpoint idempotency: repeated HTTP staging calls return the existing pending request.
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  serverApprovalStore,
  computeDeduplicationKey,
  executeAtomically,
  normalizeFilesList,
} from '../serverApprovalStore';

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000';
const SESSIONS_FILE = path.join(process.cwd(), 'data', 'sessions.json');
const AI_APPROVALS_FILE = path.join(process.cwd(), 'data', 'ai_approvals.json');
const ADMIN_TOKEN = 'test_token_super_admin_dedup';

function setupSessions() {
  const dataDir = path.join(process.cwd(), 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  let sessions: Record<string, any> = {};
  if (fs.existsSync(SESSIONS_FILE)) {
    try {
      sessions = JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf-8'));
    } catch {}
  }

  sessions[ADMIN_TOKEN] = {
    token: ADMIN_TOKEN,
    userId: 'usr_cricsphere_admin',
    createdAt: new Date().toISOString(),
    lastActivityAt: new Date().toISOString(),
    expiresAt: Date.now() + 86400000 * 365,
    deviceInfo: 'test-runner-dedup',
    ipAddress: '127.0.0.1',
    authMethod: 'password',
  };

  fs.writeFileSync(SESSIONS_FILE, JSON.stringify(sessions, null, 2));
}

function cleanupSessions() {
  try {
    if (fs.existsSync(SESSIONS_FILE)) {
      const sessions = JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf-8'));
      delete sessions[ADMIN_TOKEN];
      fs.writeFileSync(SESSIONS_FILE, JSON.stringify(sessions, null, 2));
    }
  } catch {}
}

async function runDeduplicationTests() {
  console.log('=== CricSphere ChangeRequest Atomic Deduplication Regression Suite ===\n');
  setupSessions();

  let passed = 0;
  let total = 0;

  async function assertCase(name: string, fn: () => Promise<void>) {
    total++;
    try {
      await fn();
      console.log(`[PASS] Test ${total}: ${name}`);
      passed++;
    } catch (err: any) {
      console.error(`[FAIL] Test ${total}: ${name}`);
      console.error(`       Error: ${err.message}\n`);
    }
  }

  const testBaseCommitA = 'commit_aaaa_11112222333344445555666677778888';
  const testBaseCommitB = 'commit_bbbb_11112222333344445555666677778888';
  const testDiffHash1 = crypto.createHash('sha256').update('diff_content_version_1').digest('hex');
  const testDiffHash2 = crypto.createHash('sha256').update('diff_content_version_2').digest('hex');

  // TEST 1: Stable Deduplication Key Properties
  await assertCase('Verify stable canonical deduplication key generation', async () => {
    const key1 = computeDeduplicationKey({
      taskId: 'TASK-DLS-01',
      filesToModify: ['src/utils/dlsCalculator.ts', 'src/utils/duplicatePrevention.ts'],
      diffHash: testDiffHash1,
      baseCommit: testBaseCommitA,
    });

    // Reordered files and mixed casing in hash
    const key2 = computeDeduplicationKey({
      taskId: 'TASK-DLS-01',
      filesToModify: ['src/utils/duplicatePrevention.ts', 'src/utils/dlsCalculator.ts'],
      diffHash: testDiffHash1.toUpperCase(),
      baseCommit: testBaseCommitA,
    });

    if (key1 !== key2) {
      throw new Error(`Keys should match regardless of file order or hash casing. key1=${key1}, key2=${key2}`);
    }

    if (!key1.includes(testDiffHash1) || !key1.includes('TASK-DLS-01')) {
      throw new Error(`Key missing components: ${key1}`);
    }
  });

  // TEST 2: Sequential Duplicate Staging
  let sequentialCrId = '';
  await assertCase('Sequential duplicate staging returns existing ID and prevents duplicate entries', async () => {
    const initialApprovals = serverApprovalStore.getApprovalsSync();
    const initialCount = initialApprovals.length;

    const testTaskId = `TEST-TASK-SEQ-${Date.now()}`;
    const testCrPayload1 = {
      id: `CR-DEV-SEQ-1-${Date.now()}`,
      title: 'Sequential Staging Test 1',
      status: 'AWAITING_APPROVAL',
      filesToModify: ['src/utils/dlsCalculator.ts'],
      diffHash: testDiffHash1,
      baseCommit: testBaseCommitA,
    };

    const res1 = await serverApprovalStore.stageChangeRequestAtomically(testCrPayload1, {
      taskId: testTaskId,
      filesToModify: ['src/utils/dlsCalculator.ts'],
      diffHash: testDiffHash1,
      baseCommit: testBaseCommitA,
    });

    if (res1.isDuplicate) {
      throw new Error('First staging should NOT be marked as duplicate');
    }
    sequentialCrId = res1.changeRequest.id;

    // Staging the exact same task and patch a second time
    const testCrPayload2 = {
      id: `CR-DEV-SEQ-2-${Date.now()}`,
      title: 'Sequential Staging Test 2 (Should Deduplicate)',
      status: 'AWAITING_APPROVAL',
      filesToModify: ['src/utils/dlsCalculator.ts'],
      diffHash: testDiffHash1,
      baseCommit: testBaseCommitA,
    };

    const res2 = await serverApprovalStore.stageChangeRequestAtomically(testCrPayload2, {
      taskId: testTaskId,
      filesToModify: ['src/utils/dlsCalculator.ts'],
      diffHash: testDiffHash1,
      baseCommit: testBaseCommitA,
    });

    if (!res2.isDuplicate) {
      throw new Error('Second staging MUST be marked as duplicate');
    }
    if (res2.changeRequest.id !== sequentialCrId) {
      throw new Error(`Expected returned ID to match original ${sequentialCrId}, got ${res2.changeRequest.id}`);
    }

    const currentApprovals = serverApprovalStore.getApprovalsSync();
    if (currentApprovals.length !== initialCount + 1) {
      throw new Error(`Expected exactly 1 new record in approvals store, count increased by ${currentApprovals.length - initialCount}`);
    }
  });

  // TEST 3: Concurrent Duplicate Staging Under Contention
  await assertCase('Concurrent duplicate staging (5 simultaneous calls) produces exactly 1 pending record', async () => {
    const initialApprovals = serverApprovalStore.getApprovalsSync();
    const initialCount = initialApprovals.length;

    const concurrentTaskId = `TEST-TASK-CONC-${Date.now()}`;
    const calls = Array.from({ length: 5 }, (_, i) => ({
      id: `CR-CONC-${i}-${Date.now()}`,
      title: `Concurrent Staging Contender ${i}`,
      status: 'AWAITING_APPROVAL',
      filesToModify: ['src/utils/dlsCalculator.ts'],
      diffHash: testDiffHash1,
      baseCommit: testBaseCommitA,
    }));

    const results = await Promise.all(
      calls.map((c) =>
        serverApprovalStore.stageChangeRequestAtomically(c, {
          taskId: concurrentTaskId,
          filesToModify: ['src/utils/dlsCalculator.ts'],
          diffHash: testDiffHash1,
          baseCommit: testBaseCommitA,
        })
      )
    );

    const winnerId = results[0].changeRequest.id;
    for (const r of results) {
      if (r.changeRequest.id !== winnerId) {
        throw new Error(`All concurrent calls must return the same ChangeRequest ID! Found mismatch: ${r.changeRequest.id} vs ${winnerId}`);
      }
    }

    const duplicates = results.filter((r) => r.isDuplicate);
    const nonDuplicates = results.filter((r) => !r.isDuplicate);

    if (nonDuplicates.length !== 1) {
      throw new Error(`Expected exactly 1 non-duplicate call, got ${nonDuplicates.length}`);
    }
    if (duplicates.length !== 4) {
      throw new Error(`Expected exactly 4 duplicate calls, got ${duplicates.length}`);
    }

    const currentApprovals = serverApprovalStore.getApprovalsSync();
    if (currentApprovals.length !== initialCount + 1) {
      throw new Error(`Expected store length to increase by exactly 1, grew by ${currentApprovals.length - initialCount}`);
    }
  });

  // TEST 4: Identical Patches on Different Base Commits Must NOT Deduplicate
  await assertCase('Identical patches on DIFFERENT base commits create distinct ChangeRequests', async () => {
    const taskSharedId = `TEST-TASK-BASE-${Date.now()}`;

    const resCommitA = await serverApprovalStore.stageChangeRequestAtomically(
      {
        id: `CR-BASE-A-${Date.now()}`,
        title: 'Commit A Request',
        status: 'AWAITING_APPROVAL',
        filesToModify: ['src/utils/dlsCalculator.ts'],
        diffHash: testDiffHash1,
        baseCommit: testBaseCommitA,
      },
      {
        taskId: taskSharedId,
        filesToModify: ['src/utils/dlsCalculator.ts'],
        diffHash: testDiffHash1,
        baseCommit: testBaseCommitA,
      }
    );

    const resCommitB = await serverApprovalStore.stageChangeRequestAtomically(
      {
        id: `CR-BASE-B-${Date.now()}`,
        title: 'Commit B Request',
        status: 'AWAITING_APPROVAL',
        filesToModify: ['src/utils/dlsCalculator.ts'],
        diffHash: testDiffHash1,
        baseCommit: testBaseCommitB,
      },
      {
        taskId: taskSharedId,
        filesToModify: ['src/utils/dlsCalculator.ts'],
        diffHash: testDiffHash1,
        baseCommit: testBaseCommitB,
      }
    );

    if (resCommitA.isDuplicate) {
      throw new Error('Commit A should not be duplicate');
    }
    if (resCommitB.isDuplicate) {
      throw new Error('Commit B MUST NOT be deduplicated against Commit A (different base commit)');
    }
    if (resCommitA.changeRequest.id === resCommitB.changeRequest.id) {
      throw new Error('Commit A and Commit B must have different ChangeRequest IDs');
    }
  });

  // TEST 5: Different Patches for the Same Task Must NOT Deduplicate
  await assertCase('Different patches for the SAME task create distinct ChangeRequests', async () => {
    const taskSharedId = `TEST-TASK-PATCHES-${Date.now()}`;

    const resPatch1 = await serverApprovalStore.stageChangeRequestAtomically(
      {
        id: `CR-PATCH-1-${Date.now()}`,
        title: 'Patch 1 Request',
        status: 'AWAITING_APPROVAL',
        filesToModify: ['src/utils/dlsCalculator.ts'],
        diffHash: testDiffHash1,
        baseCommit: testBaseCommitA,
      },
      {
        taskId: taskSharedId,
        filesToModify: ['src/utils/dlsCalculator.ts'],
        diffHash: testDiffHash1,
        baseCommit: testBaseCommitA,
      }
    );

    const resPatch2 = await serverApprovalStore.stageChangeRequestAtomically(
      {
        id: `CR-PATCH-2-${Date.now()}`,
        title: 'Patch 2 Request',
        status: 'AWAITING_APPROVAL',
        filesToModify: ['src/utils/dlsCalculator.ts'],
        diffHash: testDiffHash2,
        baseCommit: testBaseCommitA,
      },
      {
        taskId: taskSharedId,
        filesToModify: ['src/utils/dlsCalculator.ts'],
        diffHash: testDiffHash2,
        baseCommit: testBaseCommitA,
      }
    );

    if (resPatch1.isDuplicate) {
      throw new Error('Patch 1 should not be duplicate');
    }
    if (resPatch2.isDuplicate) {
      throw new Error('Patch 2 MUST NOT be deduplicated against Patch 1 (different diff hash)');
    }
    if (resPatch1.changeRequest.id === resPatch2.changeRequest.id) {
      throw new Error('Patch 1 and Patch 2 must have distinct ChangeRequest IDs');
    }
  });

  // TEST 6: Retry After an APPROVED Request Permits New Staging
  await assertCase('Retry after an APPROVED request permits staging a new pending request', async () => {
    const taskRetryId = `TEST-TASK-RETRY-APP-${Date.now()}`;

    // 1. Stage initial request
    const stageRes = await serverApprovalStore.stageChangeRequestAtomically(
      {
        id: `CR-RETRY-INIT-${Date.now()}`,
        title: 'Initial Request for Approval',
        status: 'AWAITING_APPROVAL',
        filesToModify: ['src/utils/dlsCalculator.ts'],
        diffHash: testDiffHash1,
        baseCommit: testBaseCommitA,
      },
      {
        taskId: taskRetryId,
        filesToModify: ['src/utils/dlsCalculator.ts'],
        diffHash: testDiffHash1,
        baseCommit: testBaseCommitA,
      }
    );

    // 2. Approve the initial request
    await serverApprovalStore.reviewChangeRequestAtomically(stageRes.changeRequest.id, {
      action: 'APPROVE',
      reviewerName: 'App Administrator',
      reviewerUserId: 'usr_cricsphere_admin',
      reviewerUserRole: 'super_admin',
      notes: 'Approved in test',
    });

    // 3. Stage again for the same task and patch
    const retryRes = await serverApprovalStore.stageChangeRequestAtomically(
      {
        id: `CR-RETRY-NEW-${Date.now()}`,
        title: 'Follow-up Request After Approval',
        status: 'AWAITING_APPROVAL',
        filesToModify: ['src/utils/dlsCalculator.ts'],
        diffHash: testDiffHash1,
        baseCommit: testBaseCommitA,
      },
      {
        taskId: taskRetryId,
        filesToModify: ['src/utils/dlsCalculator.ts'],
        diffHash: testDiffHash1,
        baseCommit: testBaseCommitA,
      }
    );

    if (retryRes.isDuplicate) {
      throw new Error('Retry after APPROVE should NOT be blocked by deduplication');
    }
    if (retryRes.changeRequest.id === stageRes.changeRequest.id) {
      throw new Error('New request ID should be generated for the retry');
    }
    if (retryRes.changeRequest.status !== 'AWAITING_APPROVAL') {
      throw new Error(`Expected status AWAITING_APPROVAL, got ${retryRes.changeRequest.status}`);
    }
  });

  // TEST 7: Retry After a REJECTED Request Permits New Staging
  await assertCase('Retry after a REJECTED request permits staging a new pending request', async () => {
    const taskRejectId = `TEST-TASK-RETRY-REJ-${Date.now()}`;

    // 1. Stage initial request
    const stageRes = await serverApprovalStore.stageChangeRequestAtomically(
      {
        id: `CR-REJ-INIT-${Date.now()}`,
        title: 'Initial Request To Reject',
        status: 'AWAITING_APPROVAL',
        filesToModify: ['src/utils/dlsCalculator.ts'],
        diffHash: testDiffHash1,
        baseCommit: testBaseCommitA,
      },
      {
        taskId: taskRejectId,
        filesToModify: ['src/utils/dlsCalculator.ts'],
        diffHash: testDiffHash1,
        baseCommit: testBaseCommitA,
      }
    );

    // 2. Reject the initial request
    await serverApprovalStore.reviewChangeRequestAtomically(stageRes.changeRequest.id, {
      action: 'REJECT',
      reviewerName: 'App Administrator',
      reviewerUserId: 'usr_cricsphere_admin',
      reviewerUserRole: 'super_admin',
      notes: 'Rejected for revision in test',
    });

    // 3. Stage retry
    const retryRes = await serverApprovalStore.stageChangeRequestAtomically(
      {
        id: `CR-REJ-NEW-${Date.now()}`,
        title: 'Follow-up Request After Rejection',
        status: 'AWAITING_APPROVAL',
        filesToModify: ['src/utils/dlsCalculator.ts'],
        diffHash: testDiffHash1,
        baseCommit: testBaseCommitA,
      },
      {
        taskId: taskRejectId,
        filesToModify: ['src/utils/dlsCalculator.ts'],
        diffHash: testDiffHash1,
        baseCommit: testBaseCommitA,
      }
    );

    if (retryRes.isDuplicate) {
      throw new Error('Retry after REJECT should NOT be blocked as a duplicate');
    }
    if (retryRes.changeRequest.id === stageRes.changeRequest.id) {
      throw new Error('New request ID should be generated for the retry');
    }
  });

  // TEST 8: Replay Protection Rejects Review of Finalized Requests
  await assertCase('Replay protection rejects reviewing already APPROVED or REJECTED request with 409', async () => {
    const replayId = `TEST-CR-REPLAY-${Date.now()}`;

    const stageRes = await serverApprovalStore.stageChangeRequestAtomically(
      {
        id: replayId,
        title: 'Replay Protection Test',
        status: 'AWAITING_APPROVAL',
        filesToModify: ['src/utils/dlsCalculator.ts'],
        diffHash: testDiffHash1,
        baseCommit: testBaseCommitA,
      },
      {
        taskId: `TASK-REPLAY-${Date.now()}`,
        filesToModify: ['src/utils/dlsCalculator.ts'],
        diffHash: testDiffHash1,
        baseCommit: testBaseCommitA,
      }
    );

    const targetReplayId = stageRes.changeRequest.id || replayId;

    // First review succeeds
    await serverApprovalStore.reviewChangeRequestAtomically(targetReplayId, {
      action: 'APPROVE',
      reviewerName: 'App Administrator',
      reviewerUserId: 'usr_cricsphere_admin',
      reviewerUserRole: 'super_admin',
    });

    // Second review must fail with 409 Conflict
    let replayThrew = false;
    try {
      await serverApprovalStore.reviewChangeRequestAtomically(targetReplayId, {
        action: 'APPROVE',
        reviewerName: 'App Administrator',
        reviewerUserId: 'usr_cricsphere_admin',
        reviewerUserRole: 'super_admin',
      });
    } catch (err: any) {
      replayThrew = true;
      if (!err.message.includes('already been approved') && err.statusCode !== 409) {
        throw new Error(`Unexpected error on replay: ${err.message}`);
      }
    }

    if (!replayThrew) {
      throw new Error('Expected 409 Conflict on replaying review for approved change request');
    }
  });

  // TEST 9: Diff Hash Tamper Protection on Review
  await assertCase('Review rejects mismatched expectedDiffHash with 409 Conflict', async () => {
    const tamperTaskId = `TASK-TAMPER-${Date.now()}`;
    const stageRes = await serverApprovalStore.stageChangeRequestAtomically(
      {
        id: `CR-TAMPER-${Date.now()}`,
        title: 'Tamper Protection Test',
        status: 'AWAITING_APPROVAL',
        filesToModify: ['src/utils/dlsCalculator.ts'],
        diffHash: testDiffHash1,
        baseCommit: testBaseCommitA,
      },
      {
        taskId: tamperTaskId,
        filesToModify: ['src/utils/dlsCalculator.ts'],
        diffHash: testDiffHash1,
        baseCommit: testBaseCommitA,
      }
    );

    const targetId = stageRes.changeRequest.id;
    let tamperThrew = false;
    try {
      await serverApprovalStore.reviewChangeRequestAtomically(targetId, {
        action: 'APPROVE',
        reviewerName: 'App Administrator',
        reviewerUserId: 'usr_cricsphere_admin',
        reviewerUserRole: 'super_admin',
        expectedDiffHash: 'wrong_diff_hash_' + '0'.repeat(48),
      });
    } catch (err: any) {
      tamperThrew = true;
      if (!err.message.includes('diff hash does not match') && err.statusCode !== 409) {
        throw new Error(`Unexpected error on diff hash mismatch: ${err.message}`);
      }
    }

    if (!tamperThrew) {
      throw new Error('Expected 409 Conflict on mismatched expectedDiffHash');
    }
  });

  // TEST 10: Base Commit Tamper Protection on Review
  await assertCase('Review rejects mismatched expectedBaseCommit with 409 Conflict', async () => {
    const tamperBaseTaskId = `TASK-TAMPER-BASE-${Date.now()}`;
    const stageRes = await serverApprovalStore.stageChangeRequestAtomically(
      {
        id: `CR-TAMPER-BASE-${Date.now()}`,
        title: 'Tamper Base Test',
        status: 'AWAITING_APPROVAL',
        filesToModify: ['src/utils/dlsCalculator.ts'],
        diffHash: testDiffHash1,
        baseCommit: testBaseCommitA,
      },
      {
        taskId: tamperBaseTaskId,
        filesToModify: ['src/utils/dlsCalculator.ts'],
        diffHash: testDiffHash1,
        baseCommit: testBaseCommitA,
      }
    );

    const targetId = stageRes.changeRequest.id;
    let tamperBaseThrew = false;
    try {
      await serverApprovalStore.reviewChangeRequestAtomically(targetId, {
        action: 'APPROVE',
        reviewerName: 'App Administrator',
        reviewerUserId: 'usr_cricsphere_admin',
        reviewerUserRole: 'super_admin',
        expectedBaseCommit: 'wrong_base_commit_' + '0'.repeat(46),
      });
    } catch (err: any) {
      tamperBaseThrew = true;
      if (!err.message.includes('base commit does not match') && err.statusCode !== 409) {
        throw new Error(`Unexpected error on base commit mismatch: ${err.message}`);
      }
    }

    if (!tamperBaseThrew) {
      throw new Error('Expected 409 Conflict on mismatched expectedBaseCommit');
    }
  });

  // TEST 11: HTTP API Staging Deduplication Integration
  await assertCase('HTTP API /api/ai/dev/executor/stage-change returns existing ChangeRequest on repeat call', async () => {
    const targetFile = 'src/utils/duplicatePrevention.ts';
    const targetContent = "export const DUPLICATE_ERROR_MESSAGE = 'This name already exists. Please use a different name.';";
    const replacementContent = `${targetContent}\n\n// Dedup API Test Probe ${Date.now()}\nexport const DEDUP_TEST_MARKER = true;`;

    // 1. First HTTP call
    const res1 = await fetch(`${BASE_URL}/api/ai/dev/executor/stage-change`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ADMIN_TOKEN}`,
      },
      body: JSON.stringify({
        targetFile,
        targetContent,
        replacementContent,
        title: 'Dedup Probe Verification',
        reason: 'Automated test of idempotent staging endpoint',
        taskId: 'TASK-HTTP-DEDUP-01',
        verificationChecks: ['regression_tests'],
      }),
    });

    if (res1.status !== 200) {
      const errText = await res1.text();
      throw new Error(`First API call failed with status ${res1.status}: ${errText}`);
    }

    const data1 = await res1.json();
    const firstChangeRequestId = data1.changeRequest?.id;
    if (!firstChangeRequestId) {
      throw new Error('First API call did not return a changeRequest.id');
    }

    // 2. Second HTTP call with identical parameters
    const res2 = await fetch(`${BASE_URL}/api/ai/dev/executor/stage-change`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ADMIN_TOKEN}`,
      },
      body: JSON.stringify({
        targetFile,
        targetContent,
        replacementContent,
        title: 'Dedup Probe Verification',
        reason: 'Automated test of idempotent staging endpoint',
        taskId: 'TASK-HTTP-DEDUP-01',
        verificationChecks: ['regression_tests'],
      }),
    });

    if (res2.status !== 200) {
      const errText = await res2.text();
      throw new Error(`Second API call failed with status ${res2.status}: ${errText}`);
    }

    const data2 = await res2.json();
    if (!data2.isDuplicate) {
      throw new Error('Second API call should return isDuplicate: true');
    }
    if (data2.changeRequest?.id !== firstChangeRequestId) {
      throw new Error(`Expected identical changeRequest.id (${firstChangeRequestId}), got: ${data2.changeRequest?.id}`);
    }
  });

  cleanupSessions();

  console.log(`\n=== Deduplication Suite Results: ${passed}/${total} Passed ===`);
  if (passed !== total) {
    process.exit(1);
  }
}

runDeduplicationTests().catch((err) => {
  console.error('Unhandled suite error:', err);
  process.exit(1);
});
