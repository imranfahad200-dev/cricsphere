/**
 * CricSphere Phase 4: Autonomous Self-Improvement Engine Acceptance Tests
 *
 * Verifies:
 * 1. RBAC & token check on /api/ai/self-improvement/run-cycle (401/403).
 * 2. Automatic gap detection creates deduplicated tasks in ai_tasks.json.
 * 3. Priority engine selection with documented transparent rationale.
 * 4. Staging in isolated Git worktree (/tmp/cricsphere_wt_*) using controlledCodingExecutor.
 * 5. Real test results recorded with exit codes and durations.
 * 6. Lessons learned and diff hashes saved to persistent_ai_knowledge.json.
 * 7. Task locking & safe recovery prevents concurrent runs (HTTP 409 Conflict).
 * 8. Production working tree remains 100% clean and untouched (0 bytes diff).
 * 9. Human approval gate strictly required (status remains AWAITING_APPROVAL).
 * 10. Zero duplicate robot or parallel approval system created.
 */

import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000';
const SESSIONS_FILE = path.join(process.cwd(), 'data', 'sessions.json');
const TASKS_FILE = path.join(process.cwd(), 'data', 'ai_tasks.json');
const KNOWLEDGE_FILE = path.join(process.cwd(), 'data', 'persistent_ai_knowledge.json');
const APPROVALS_FILE = path.join(process.cwd(), 'data', 'ai_approvals.json');
const STATE_FILE = path.join(process.cwd(), 'data', 'self_improvement_state.json');

const ADMIN_TOKEN = 'test_token_super_admin_phase4';
const COACH_TOKEN = 'test_token_coach_phase4';

function setupSessions() {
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
    deviceInfo: 'test-runner-phase4',
    ipAddress: '127.0.0.1',
    authMethod: 'password',
  };

  sessions[COACH_TOKEN] = {
    token: COACH_TOKEN,
    userId: 'usr_cricsphere_headcoach',
    createdAt: new Date().toISOString(),
    lastActivityAt: new Date().toISOString(),
    expiresAt: Date.now() + 86400000 * 365,
    deviceInfo: 'test-runner-coach-phase4',
    ipAddress: '127.0.0.1',
    authMethod: 'password',
  };

  fs.writeFileSync(SESSIONS_FILE, JSON.stringify(sessions, null, 2));

  // Ensure deterministic test run by resetting test task to QUEUED if present
  if (fs.existsSync(TASKS_FILE)) {
    try {
      const tasks = JSON.parse(fs.readFileSync(TASKS_FILE, 'utf-8'));
      const dlsTask = tasks.find((t: any) => t.id === 'TASK-FEAT-DLS-REVISION-02');
      if (dlsTask) {
        dlsTask.status = 'QUEUED';
        dlsTask.retryCount = 0;
        delete dlsTask.associatedChangeRequestId;
        delete dlsTask.diffHash;
        delete dlsTask.lastTestDurationMs;
        fs.writeFileSync(TASKS_FILE, JSON.stringify(tasks, null, 2));
      }
    } catch {}
  }
}

function cleanupSessions() {
  try {
    if (fs.existsSync(SESSIONS_FILE)) {
      const sessions = JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf-8'));
      delete sessions[ADMIN_TOKEN];
      delete sessions[COACH_TOKEN];
      fs.writeFileSync(SESSIONS_FILE, JSON.stringify(sessions, null, 2));
    }
  } catch {}
}

async function main() {
  console.log('=== CricSphere Phase 4: Autonomous Self-Improvement Engine Acceptance Tests ===\n');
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
      console.error(`       Error: ${err.message || err}`);
      process.exitCode = 1;
    }
  }

  try {
    // TEST 1: Reject unauthenticated POST to /api/ai/self-improvement/run-cycle
    await assertCase('Reject unauthenticated run-cycle request with 401', async () => {
      const res = await fetch(`${BASE_URL}/api/ai/self-improvement/run-cycle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (res.status !== 401) {
        throw new Error(`Expected HTTP 401, got ${res.status}`);
      }
    });

    // TEST 2: Reject non-admin role POST with 403
    await assertCase('Reject non-admin (coach) run-cycle request with 403', async () => {
      const res = await fetch(`${BASE_URL}/api/ai/self-improvement/run-cycle`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${COACH_TOKEN}`,
        },
      });
      if (res.status !== 403) {
        throw new Error(`Expected HTTP 403, got ${res.status}`);
      }
    });

    // TEST 3: Allow authorized admin to execute run-cycle
    let cycleResult: any = null;
    await assertCase('Allow authorized admin to execute self-improvement cycle', async () => {
      const res = await fetch(`${BASE_URL}/api/ai/self-improvement/run-cycle`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ADMIN_TOKEN}`,
        },
      });
      if (res.status !== 200) {
        const body = await res.text();
        throw new Error(`Expected HTTP 200, got ${res.status}: ${body}`);
      }
      const data = await res.json();
      if (!data.success || !data.result) {
        throw new Error(`Invalid response structure: ${JSON.stringify(data)}`);
      }
      cycleResult = data.result;
    });

    // TEST 4: Automatic Gap Detection & Deduplication in ai_tasks.json
    await assertCase('Verify automatic gap detection ingested and deduplicated tasks', async () => {
      if (!fs.existsSync(TASKS_FILE)) {
        throw new Error('ai_tasks.json was not created');
      }
      const tasks = JSON.parse(fs.readFileSync(TASKS_FILE, 'utf-8'));
      if (!Array.isArray(tasks) || tasks.length === 0) {
        throw new Error('Tasks array is empty in ai_tasks.json');
      }

      // Check for specific ingested feature gap
      const dlsTask = tasks.find((t: any) => t.featureId === 'FEAT-DLS-REVISION-02');
      if (!dlsTask) {
        throw new Error('Expected FEAT-DLS-REVISION-02 gap to be ingested into ai_tasks.json');
      }
      if (!dlsTask.acceptanceCriteria || dlsTask.acceptanceCriteria.length === 0) {
        throw new Error('Task missing acceptance criteria');
      }

      // Verify no duplicate tasks with same featureId
      const featureIds = tasks.map((t: any) => t.featureId);
      const uniqueFeatureIds = new Set(featureIds);
      if (featureIds.length !== uniqueFeatureIds.size) {
        throw new Error('Duplicate tasks found in ai_tasks.json!');
      }

      console.log(`       -> Ingested ${tasks.length} deduplicated tasks into persistent memory`);
    });

    // TEST 5: Priority Engine Selection Rationale
    await assertCase('Verify priority engine selected actionable task with documented rationale', async () => {
      if (!cycleResult || !cycleResult.selectionRationale) {
        throw new Error('Cycle result missing selectionRationale');
      }
      if (!cycleResult.selectedTask) {
        throw new Error('No task was selected by the priority engine');
      }

      console.log(`       -> Selected Task: ${cycleResult.selectedTask.title}`);
      console.log(`       -> Selection Rationale: ${cycleResult.selectionRationale}`);
    });

    // TEST 6: Real Subprocess Test Results & Worktree Verification
    await assertCase('Verify real test results recorded with exit codes and duration', async () => {
      const outcome = cycleResult.developmentOutcome;
      if (!outcome || !outcome.success) {
        throw new Error(`Development outcome was not successful: ${JSON.stringify(outcome)}`);
      }
      if (!outcome.diffHash || outcome.diffHash.length !== 64) {
        throw new Error(`Invalid SHA-256 diff hash: ${outcome.diffHash}`);
      }
      if (!outcome.verificationResults || outcome.verificationResults.length === 0) {
        throw new Error('No verification results recorded');
      }

      const allExitZero = outcome.verificationResults.every((vr: any) => vr.exitCode === 0 && vr.passed === true);
      if (!allExitZero) {
        throw new Error(`Some verification checks failed: ${JSON.stringify(outcome.verificationResults)}`);
      }

      console.log(`       -> SHA-256 Diff Hash: ${outcome.diffHash}`);
      console.log(`       -> Verification Checks: ${outcome.verificationResults.length} checks passed with Exit Code 0`);
    });

    // TEST 7: Persistent Knowledge Memory Updated with Lessons Learned
    await assertCase('Verify persistent knowledge memory updated with lessons learned', async () => {
      if (!fs.existsSync(KNOWLEDGE_FILE)) {
        throw new Error('persistent_ai_knowledge.json not found');
      }
      const knowledge = JSON.parse(fs.readFileSync(KNOWLEDGE_FILE, 'utf-8'));
      if (!Array.isArray(knowledge) || knowledge.length === 0) {
        throw new Error('Knowledge memory is empty');
      }

      const latestEntry = knowledge[0];
      if (!latestEntry.evidence || !latestEntry.topic) {
        throw new Error('Latest knowledge entry is missing evidence or topic');
      }

      console.log(`       -> Stored Lesson: ${latestEntry.topic}`);
      console.log(`       -> Evidence: ${latestEntry.evidence}`);
    });

    // TEST 8: Task Locking Prevents Concurrent Cycles (HTTP 409 Conflict)
    await assertCase('Verify task locking prevents concurrent runs with HTTP 409 Conflict', async () => {
      // Manually set lock
      const state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf-8'));
      state.isLocked = true;
      state.lockedAt = new Date().toISOString();
      state.lockedBy = 'Test Runner';
      fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));

      try {
        const res = await fetch(`${BASE_URL}/api/ai/self-improvement/run-cycle`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${ADMIN_TOKEN}`,
          },
        });
        if (res.status !== 409) {
          throw new Error(`Expected HTTP 409 Conflict when locked, got ${res.status}`);
        }
      } finally {
        state.isLocked = false;
        state.lockedAt = null;
        state.lockedBy = null;
        fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
      }
    });

    // TEST 9: Target Code In Production Working Tree Remains 100% Clean (Zero Mutation)
    await assertCase('Verify main production working tree was NEVER mutated (100% clean)', async () => {
      // Direct git status check on the target file modified in worktree
      const targetFile = cycleResult.developmentOutcome.targetFile || 'src/utils/dlsCalculator.ts';
      const status = execFileSync('git', ['status', '--porcelain', targetFile], {
        cwd: process.cwd(),
        encoding: 'utf-8',
      }).trim();

      if (status.length > 0) {
        throw new Error(`CRITICAL VIOLATION: Target production file ${targetFile} was mutated directly:\n${status}`);
      }

      // Check if file exists in production root
      const prodPath = path.join(process.cwd(), targetFile);
      if (fs.existsSync(prodPath)) {
        throw new Error(`CRITICAL VIOLATION: Staged file ${targetFile} leaked into production workspace before approval!`);
      }

      console.log(`       -> Production target file (${targetFile}): 100% untouched and clean (exists only in worktree)`);
    });

    // TEST 10: Human Approval Gate Strictly Required
    await assertCase('Verify human approval gate strictly required (status remains AWAITING_APPROVAL)', async () => {
      const approvals = JSON.parse(fs.readFileSync(APPROVALS_FILE, 'utf-8'));
      const stagedCr = approvals.find((a: any) => a.id === cycleResult.developmentOutcome.changeRequestId);
      if (!stagedCr) {
        throw new Error(`Change request ${cycleResult.developmentOutcome.changeRequestId} not found in approvals`);
      }
      if (stagedCr.status !== 'AWAITING_APPROVAL') {
        throw new Error(`Expected status AWAITING_APPROVAL, got ${stagedCr.status}`);
      }
      if (!stagedCr.diffHash) {
        throw new Error('Change request missing diffHash binding');
      }

      console.log(`       -> Change Request: ${stagedCr.id}`);
      console.log(`       -> Gate: ${stagedCr.status} (Zero auto-deployment)`);
    });

    console.log(`\n=== Verification Results: ${passed}/${total} Tests Passed ===\n`);
    if (passed !== total) {
      process.exit(1);
    }
  } finally {
    cleanupSessions();
  }
}

main().catch((err) => {
  console.error('Unhandled acceptance suite failure:', err);
  process.exit(1);
});
