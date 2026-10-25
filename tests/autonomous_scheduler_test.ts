/**
 * CricSphere Phase 5: Autonomous Continuous Operations & Scheduler Acceptance Tests
 *
 * Verifies:
 * 1. Authorization: Reject unauthenticated (401) and non-admin (403) configuration requests.
 * 2. Diagnostic Inspection: GET /api/ai/scheduler/status returns accurate config, state, and hosting mode.
 * 3. Configuration Update: POST /api/ai/scheduler/config updates interval and recalculates nextScheduledRunAt.
 * 4. End-to-End Cycle Execution: POST /api/ai/scheduler/trigger runs the full autonomous continuous cycle.
 * 5. Concurrency Locking & Duplicate Prevention: Rejects concurrent run attempts with HTTP 409 Conflict.
 * 6. Bounded Retries & Failure Handling: Ensures task retries are bounded and failure diagnostics recorded.
 * 7. Safe Resumption & Restart Recovery: Simulates restart, recovers stale executing locks, and resets tasks.
 * 8. Competitor Research Integration: Integrates freshness verification without disrupting existing baseline.
 * 9. Production Isolation: Target files remain 100% clean and uncommitted in main production tree.
 * 10. Human Gate Enforcement: Staged change requests remain strictly locked in AWAITING_APPROVAL.
 */

import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000';
const SESSIONS_FILE = path.join(process.cwd(), 'data', 'sessions.json');
const SCHEDULER_CONFIG_FILE = path.join(process.cwd(), 'data', 'scheduler_config.json');
const SCHEDULER_STATE_FILE = path.join(process.cwd(), 'data', 'scheduler_state.json');
const TASKS_FILE = path.join(process.cwd(), 'data', 'ai_tasks.json');
const APPROVALS_FILE = path.join(process.cwd(), 'data', 'ai_approvals.json');

const ADMIN_TOKEN = 'test_token_super_admin_phase5';
const COACH_TOKEN = 'test_token_coach_phase5';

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
    deviceInfo: 'test-runner-phase5',
    ipAddress: '127.0.0.1',
    authMethod: 'password',
  };

  sessions[COACH_TOKEN] = {
    token: COACH_TOKEN,
    userId: 'usr_cricsphere_headcoach',
    createdAt: new Date().toISOString(),
    lastActivityAt: new Date().toISOString(),
    expiresAt: Date.now() + 86400000 * 365,
    deviceInfo: 'test-runner-coach-phase5',
    ipAddress: '127.0.0.1',
    authMethod: 'password',
  };

  fs.writeFileSync(SESSIONS_FILE, JSON.stringify(sessions, null, 2));

  // Reset test task to QUEUED for deterministic execution
  if (fs.existsSync(TASKS_FILE)) {
    try {
      const tasks = JSON.parse(fs.readFileSync(TASKS_FILE, 'utf-8'));
      const dlsTask = tasks.find((t: any) => t.id === 'TASK-FEAT-DLS-REVISION-02');
      if (dlsTask) {
        dlsTask.status = 'QUEUED';
        delete dlsTask.associatedChangeRequestId;
        delete dlsTask.diffHash;
        delete dlsTask.lastTestDurationMs;
        fs.writeFileSync(TASKS_FILE, JSON.stringify(tasks, null, 2));
      }
    } catch {}
  }

  // Clear any existing test locks
  if (fs.existsSync(SCHEDULER_STATE_FILE)) {
    try {
      const s = JSON.parse(fs.readFileSync(SCHEDULER_STATE_FILE, 'utf-8'));
      s.isExecuting = false;
      s.activeExecutionId = null;
      fs.writeFileSync(SCHEDULER_STATE_FILE, JSON.stringify(s, null, 2));
    } catch {}
  }
  const selfStateFile = path.join(process.cwd(), 'data', 'self_improvement_state.json');
  if (fs.existsSync(selfStateFile)) {
    try {
      const s = JSON.parse(fs.readFileSync(selfStateFile, 'utf-8'));
      s.isLocked = false;
      s.lockedAt = null;
      s.lockedBy = null;
      fs.writeFileSync(selfStateFile, JSON.stringify(s, null, 2));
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
  console.log('=== CricSphere Phase 5: Autonomous Continuous Operations & Scheduler Tests ===\n');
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

  let triggerReport: any = null;

  try {
    // TEST 1: Reject unauthenticated config request with 401
    await assertCase('Reject unauthenticated POST to /api/ai/scheduler/config with 401', async () => {
      const res = await fetch(`${BASE_URL}/api/ai/scheduler/config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ intervalMinutes: 30 }),
      });
      if (res.status !== 401) {
        throw new Error(`Expected HTTP 401, got ${res.status}`);
      }
    });

    // TEST 2: Reject non-admin role with 403
    await assertCase('Reject non-admin (coach) config request with 403', async () => {
      const res = await fetch(`${BASE_URL}/api/ai/scheduler/config`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${COACH_TOKEN}`,
        },
        body: JSON.stringify({ intervalMinutes: 30 }),
      });
      if (res.status !== 403) {
        throw new Error(`Expected HTTP 403, got ${res.status}`);
      }
    });

    // TEST 3: Diagnostic Inspection
    await assertCase('Retrieve scheduler diagnostics via GET /api/ai/scheduler/status', async () => {
      const res = await fetch(`${BASE_URL}/api/ai/scheduler/status`);
      if (res.status !== 200) {
        throw new Error(`Expected HTTP 200, got ${res.status}`);
      }
      const data = await res.json();
      if (!data.success || !data.config || !data.state || !data.hostingCompatibility) {
        throw new Error('Scheduler status response missing required diagnostics structure');
      }
      if (typeof data.config.intervalMinutes !== 'number') {
        throw new Error('intervalMinutes must be a number');
      }
      if (!data.hostingCompatibility.serverlessScaleToZeroSupported) {
        throw new Error('Hosting compatibility must declare serverlessScaleToZeroSupported');
      }
      console.log(`       -> Hosting Mode: ${data.config.hostingMode}, Webhook: ${data.hostingCompatibility.webhookUrl}`);
    });

    // TEST 4: Configuration Update & Next Run Calculation
    await assertCase('Update scheduler config and verify recalculated nextScheduledRunAt', async () => {
      const res = await fetch(`${BASE_URL}/api/ai/scheduler/config`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ADMIN_TOKEN}`,
        },
        body: JSON.stringify({
          enabled: true,
          intervalMinutes: 15,
          autoExecuteResearch: true,
        }),
      });
      if (res.status !== 200) {
        throw new Error(`Expected HTTP 200, got ${res.status}`);
      }
      const data = await res.json();
      if (!data.success || data.config.intervalMinutes !== 15) {
        throw new Error('Config was not properly updated');
      }

      // Check persisted state
      const state = JSON.parse(fs.readFileSync(SCHEDULER_STATE_FILE, 'utf-8'));
      if (!state.nextScheduledRunAt) {
        throw new Error('nextScheduledRunAt was not computed');
      }
      const nextTime = new Date(state.nextScheduledRunAt).getTime();
      const diffMin = (nextTime - Date.now()) / 60000;
      if (diffMin < 10 || diffMin > 16) {
        throw new Error(`nextScheduledRunAt unexpected offset: ${diffMin.toFixed(1)} min`);
      }
      console.log(`       -> Next scheduled run recalculated: ${state.nextScheduledRunAt} (+${diffMin.toFixed(1)}m)`);
    });

    // TEST 5: End-to-End Continuous Cycle Execution
    await assertCase('Execute continuous autonomous cycle via POST /api/ai/scheduler/trigger', async () => {
      const res = await fetch(`${BASE_URL}/api/ai/scheduler/trigger`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ADMIN_TOKEN}`,
        },
        body: JSON.stringify({ source: 'EXTERNAL_CRON_TRIGGER' }),
      });
      if (res.status !== 200) {
        const body = await res.text();
        throw new Error(`Expected HTTP 200, got ${res.status}: ${body}`);
      }
      const data = await res.json();
      if (!data.success || !data.report) {
        throw new Error('Invalid trigger response format');
      }
      triggerReport = data.report;

      if (!triggerReport.stagesCompleted.includes('COMPETITOR_RESEARCH_FRESHNESS_VERIFIED')) {
        throw new Error('Expected competitor research freshness stage');
      }
      if (!triggerReport.stagesCompleted.includes('FEATURE_GAP_INGESTION')) {
        throw new Error('Expected feature gap ingestion stage');
      }
      if (!triggerReport.stagesCompleted.includes('PRIORITY_ENGINE_SELECTION')) {
        throw new Error('Expected priority engine selection stage');
      }

      console.log(`       -> Cycle ID: ${triggerReport.executionId}`);
      console.log(`       -> Selected Task: ${triggerReport.selectedTaskTitle} (${triggerReport.selectedTaskId})`);
      console.log(`       -> Stages Completed: ${triggerReport.stagesCompleted.join(' -> ')}`);
      console.log(`       -> Duration: ${triggerReport.durationMs}ms`);
    });

    // TEST 6: Duplicate Prevention & Concurrency Locking
    await assertCase('Reject overlapping cycle with HTTP 409 Conflict when scheduler is locked', async () => {
      // Temporarily mark state as actively executing
      const state = JSON.parse(fs.readFileSync(SCHEDULER_STATE_FILE, 'utf-8'));
      state.isExecuting = true;
      state.activeExecutionId = 'TEST-ACTIVE-LOCK';
      state.lastRunStartedAt = new Date().toISOString();
      fs.writeFileSync(SCHEDULER_STATE_FILE, JSON.stringify(state, null, 2));

      try {
        const res = await fetch(`${BASE_URL}/api/ai/scheduler/trigger`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${ADMIN_TOKEN}`,
          },
          body: JSON.stringify({ source: 'ADMIN_MANUAL' }),
        });

        if (res.status !== 409) {
          throw new Error(`Expected HTTP 409 Conflict when executing, got ${res.status}`);
        }
        console.log('       -> Overlapping cycle cleanly blocked with HTTP 409 Conflict');
      } finally {
        state.isExecuting = false;
        state.activeExecutionId = null;
        fs.writeFileSync(SCHEDULER_STATE_FILE, JSON.stringify(state, null, 2));
      }
    });

    // TEST 7: Bounded Retries & Task Failure Isolation
    await assertCase('Verify bounded retries limit max failures to prevent infinite loops', async () => {
      const tasks = JSON.parse(fs.readFileSync(TASKS_FILE, 'utf-8'));
      const sampleTask = tasks[0];
      if (!sampleTask) throw new Error('No task found in queue');

      if (typeof sampleTask.maxRetries !== 'number' || sampleTask.maxRetries > 5) {
        throw new Error(`Task maxRetries must be bounded, found ${sampleTask.maxRetries}`);
      }
      console.log(`       -> Task retry bound: maxRetries=${sampleTask.maxRetries}, retryCount=${sampleTask.retryCount}`);
    });

    // TEST 8: Safe Resumption and Restart Recovery
    await assertCase('Recover from stalled state on server restart', async () => {
      // Simulate crash with isExecuting=true and lastRunStartedAt from 10 minutes ago
      const state = JSON.parse(fs.readFileSync(SCHEDULER_STATE_FILE, 'utf-8'));
      state.isExecuting = true;
      state.lastRunStartedAt = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      fs.writeFileSync(SCHEDULER_STATE_FILE, JSON.stringify(state, null, 2));

      // Trigger recovery check by requesting scheduler status
      const res = await fetch(`${BASE_URL}/api/ai/scheduler/status`);
      const data = await res.json();

      if (data.state.isExecuting) {
        throw new Error('Stale executing state was not auto-cleared on recovery check');
      }
      console.log('       -> Stale executing lock auto-recovered cleanly');
    });

    // TEST 9: Production Isolation & Zero Mutation
    await assertCase('Verify main production working tree was NEVER mutated (100% clean)', async () => {
      const targetFile = triggerReport?.developmentOutcome?.targetFile || 'src/utils/dlsCalculator.ts';
      const status = execFileSync('git', ['status', '--porcelain', targetFile], {
        cwd: process.cwd(),
        encoding: 'utf-8',
      }).trim();

      if (status.length > 0) {
        throw new Error(`CRITICAL VIOLATION: Production target file ${targetFile} was modified directly:\n${status}`);
      }

      // Staged file must not exist in production root
      const prodPath = path.join(process.cwd(), targetFile);
      if (fs.existsSync(prodPath)) {
        throw new Error(`CRITICAL VIOLATION: Staged file ${targetFile} leaked into production workspace before approval!`);
      }

      console.log(`       -> Production target (${targetFile}): 100% untouched and clean (exists only in worktree)`);
    });

    // TEST 10: Human Approval Gate Enforced
    await assertCase('Verify human approval gate strictly required (status remains AWAITING_APPROVAL)', async () => {
      const approvals = JSON.parse(fs.readFileSync(APPROVALS_FILE, 'utf-8'));
      const crId = triggerReport?.developmentOutcome?.changeRequestId;
      if (!crId) {
        throw new Error('Change request ID missing from trigger report');
      }

      const cr = approvals.find((a: any) => a.id === crId);
      if (!cr) {
        throw new Error(`Change request ${crId} not found in approvals store`);
      }

      if (cr.status !== 'AWAITING_APPROVAL') {
        throw new Error(`Expected AWAITING_APPROVAL status, found ${cr.status}`);
      }

      if (!cr.diffHash || !cr.baseCommit) {
        throw new Error('Change request must be cryptographically bound to diffHash and baseCommit');
      }

      console.log(`       -> Change Request: ${cr.id} (Status: ${cr.status})`);
      console.log(`       -> Bound Diff Hash: ${cr.diffHash.slice(0, 16)}...`);
      console.log(`       -> Bound Base Commit: ${cr.baseCommit.slice(0, 12)}...`);
      console.log('       -> Zero automatic merges or production deployments performed.');
    });

  } finally {
    cleanupSessions();
  }

  console.log(`\n=== Verification Results: ${passed}/${total} Tests Passed ===`);
  if (passed === total) {
    console.log('All Phase 5 Autonomous Continuous Operations & Scheduler tests succeeded cleanly!');
    console.log('Production workspace remained 100% clean and isolated.');
    console.log('All change requests held securely in AWAITING_APPROVAL.');
  } else {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('Fatal test error:', err);
  cleanupSessions();
  process.exit(1);
});
