/**
 * CricSphere Phase 1 Security & Approval Enforcement Tests
 *
 * Validates:
 * 1. Unauthenticated requests to /api/ai/command return 401 Unauthorized.
 * 2. Non-admin requests to /api/ai/command return 403 Forbidden.
 * 3. Body role spoofing without valid session token is rejected.
 * 4. Input validation: command length boundaries (< 3 or > 1000 chars) return 400.
 * 5. Valid admin request succeeds (200), logs truthful unexecuted test status (testsPassed: 0, testsExecuted: false).
 * 6. Approvals list /api/ai/approvals requires admin authentication (401 / 403).
 * 7. Change request review requires admin authentication (401 / 403).
 * 8. Invalid action or malformed ID returns 400 Bad Request.
 * 9. Valid admin approval transitions state, sets reviewer identity from session, records truthful audit entry.
 * 10. Replay / duplicate review on an already APPROVED or REJECTED request returns 409 Conflict.
 */

import fs from 'fs';
import path from 'path';

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000';
const SESSIONS_FILE = path.join(process.cwd(), 'data', 'sessions.json');
const APPROVALS_FILE = path.join(process.cwd(), 'data', 'ai_approvals.json');
const AUDIT_LOGS_FILE = path.join(process.cwd(), 'data', 'ai_audit_logs.json');

const ADMIN_TOKEN = 'test_token_super_admin_phase1';
const COACH_TOKEN = 'test_token_coach_phase1';
const TEST_CR_ID = 'CR-TEST-PHASE1-SEC';

function setupTestSessionsAndData() {
  // Ensure test sessions exist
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
    deviceInfo: 'test-runner',
    ipAddress: '127.0.0.1',
    authMethod: 'password',
  };

  sessions[COACH_TOKEN] = {
    token: COACH_TOKEN,
    userId: 'usr_cricsphere_headcoach',
    createdAt: new Date().toISOString(),
    lastActivityAt: new Date().toISOString(),
    expiresAt: Date.now() + 86400000 * 365,
    deviceInfo: 'test-runner',
    ipAddress: '127.0.0.1',
    authMethod: 'password',
  };

  fs.writeFileSync(SESSIONS_FILE, JSON.stringify(sessions, null, 2));

  // Ensure test change request exists in approvals file
  let approvals: any[] = [];
  if (fs.existsSync(APPROVALS_FILE)) {
    try {
      approvals = JSON.parse(fs.readFileSync(APPROVALS_FILE, 'utf-8'));
    } catch {}
  }

  approvals = approvals.filter((a) => a.id !== TEST_CR_ID);
  approvals.push({
    id: TEST_CR_ID,
    changeId: TEST_CR_ID,
    title: 'Phase 1 Security Verification Request',
    agentId: 'development',
    status: 'PENDING',
    permissionLevelRequired: 'LEVEL_2_ADMIN_APPROVAL',
    filesToModify: ['src/services/db.ts'],
    currentImplementation: 'Baseline test implementation',
    proposedChange: 'Phase 1 security gate verification probe',
    createdAt: new Date().toISOString(),
  });

  fs.writeFileSync(APPROVALS_FILE, JSON.stringify(approvals, null, 2));
}

function cleanupTestData() {
  try {
    if (fs.existsSync(SESSIONS_FILE)) {
      const sessions = JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf-8'));
      delete sessions[ADMIN_TOKEN];
      delete sessions[COACH_TOKEN];
      fs.writeFileSync(SESSIONS_FILE, JSON.stringify(sessions, null, 2));
    }
  } catch (err) {
    console.warn('Cleanup warning:', err);
  }
}

async function runTests() {
  console.log('=== CricSphere AI Security & Approval Verification Suite ===\n');
  setupTestSessionsAndData();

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

  // TEST 1: Unauthenticated POST /api/ai/command
  await assertCase('Reject unauthenticated POST /api/ai/command with 401', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/command`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command: 'Check app status' }),
    });
    if (res.status !== 401) {
      throw new Error(`Expected HTTP 401, got ${res.status}`);
    }
    const data = await res.json();
    if (!data.error || !data.error.toLowerCase().includes('authentication required')) {
      throw new Error(`Expected authentication error message, got: ${JSON.stringify(data)}`);
    }
  });

  // TEST 2: Non-admin POST /api/ai/command
  await assertCase('Reject non-admin (coach) POST /api/ai/command with 403', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/command`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${COACH_TOKEN}`,
      },
      body: JSON.stringify({ command: 'Check app status' }),
    });
    if (res.status !== 403) {
      throw new Error(`Expected HTTP 403, got ${res.status}`);
    }
    const data = await res.json();
    if (!data.error || !data.error.toLowerCase().includes('forbidden')) {
      throw new Error(`Expected forbidden error message, got: ${JSON.stringify(data)}`);
    }
  });

  // TEST 3: Spoofed body role without admin token
  await assertCase('Reject req.body role spoofing when token is non-admin', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/command`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${COACH_TOKEN}`,
      },
      body: JSON.stringify({
        command: 'Deploy update',
        role: 'super_admin',
        user: 'Fake Super Admin',
      }),
    });
    if (res.status !== 403) {
      throw new Error(`Expected HTTP 403 despite body role="super_admin", got ${res.status}`);
    }
  });

  // TEST 4: Command length validation - too short
  await assertCase('Reject command shorter than 3 characters with 400', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/command`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ADMIN_TOKEN}`,
      },
      body: JSON.stringify({ command: 'hi' }),
    });
    if (res.status !== 400) {
      throw new Error(`Expected HTTP 400 for short command, got ${res.status}`);
    }
  });

  // TEST 5: Command length validation - too long
  await assertCase('Reject command longer than 1000 characters with 400', async () => {
    const longCommand = 'x'.repeat(1005);
    const res = await fetch(`${BASE_URL}/api/ai/command`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ADMIN_TOKEN}`,
      },
      body: JSON.stringify({ command: longCommand }),
    });
    if (res.status !== 400) {
      throw new Error(`Expected HTTP 400 for overly long command, got ${res.status}`);
    }
  });

  // TEST 6: Authorized admin command execution & truthful test metrics
  await assertCase('Allow authorized admin command and verify truthful test metrics', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/command`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ADMIN_TOKEN}`,
      },
      body: JSON.stringify({ command: 'Audit scoring engine rules' }),
    });
    if (res.status !== 200) {
      const errText = await res.text();
      throw new Error(`Expected HTTP 200, got ${res.status}: ${errText}`);
    }
    const data = await res.json();
    if (!data.success) {
      throw new Error(`Expected success: true, got: ${JSON.stringify(data)}`);
    }

    // Inspect server audit logs to verify testsPassed is NOT fabricated
    const auditLogs: any[] = JSON.parse(fs.readFileSync(AUDIT_LOGS_FILE, 'utf-8'));
    const latestLog = auditLogs.find((l) => l.command === 'Audit scoring engine rules');
    if (!latestLog) {
      throw new Error('Audit log entry was not recorded on server.');
    }
    if (latestLog.testsPassed !== 0 || latestLog.testsExecuted !== false) {
      throw new Error(`Expected testsPassed=0 and testsExecuted=false, got: testsPassed=${latestLog.testsPassed}, testsExecuted=${latestLog.testsExecuted}`);
    }
    if (latestLog.testEvidence !== 'NO_TESTS_EXECUTED_IN_PHASE_1') {
      throw new Error(`Expected testEvidence='NO_TESTS_EXECUTED_IN_PHASE_1', got ${latestLog.testEvidence}`);
    }
  });

  // TEST 7: Approvals list authentication check
  await assertCase('Reject unauthenticated GET /api/ai/approvals with 401', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/approvals`);
    if (res.status !== 401) {
      throw new Error(`Expected HTTP 401, got ${res.status}`);
    }
  });

  // TEST 8: Approvals list non-admin check
  await assertCase('Reject non-admin GET /api/ai/approvals with 403', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/approvals`, {
      headers: { Authorization: `Bearer ${COACH_TOKEN}` },
    });
    if (res.status !== 403) {
      throw new Error(`Expected HTTP 403, got ${res.status}`);
    }
  });

  // TEST 9: Approvals list authorized admin check
  await assertCase('Allow authorized admin GET /api/ai/approvals with 200', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/approvals`, {
      headers: { Authorization: `Bearer ${ADMIN_TOKEN}` },
    });
    if (res.status !== 200) {
      throw new Error(`Expected HTTP 200, got ${res.status}`);
    }
    const data = await res.json();
    if (!data.success || !Array.isArray(data.approvals)) {
      throw new Error('Expected approvals array in response.');
    }
  });

  // TEST 10: Change request review unauthenticated check
  await assertCase('Reject unauthenticated review POST with 401', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/approvals/${TEST_CR_ID}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'APPROVE' }),
    });
    if (res.status !== 401) {
      throw new Error(`Expected HTTP 401, got ${res.status}`);
    }
  });

  // TEST 11: Change request review non-admin check
  await assertCase('Reject non-admin review POST with 403', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/approvals/${TEST_CR_ID}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${COACH_TOKEN}`,
      },
      body: JSON.stringify({ action: 'APPROVE' }),
    });
    if (res.status !== 403) {
      throw new Error(`Expected HTTP 403, got ${res.status}`);
    }
  });

  // TEST 12: Invalid change request ID format check
  await assertCase('Reject malformed ID in review endpoint with 400', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/approvals/bad*id!/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ADMIN_TOKEN}`,
      },
      body: JSON.stringify({ action: 'APPROVE' }),
    });
    if (res.status !== 400) {
      throw new Error(`Expected HTTP 400 for malformed ID, got ${res.status}`);
    }
  });

  // TEST 13: Invalid action parameter
  await assertCase('Reject invalid action with 400', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/approvals/${TEST_CR_ID}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ADMIN_TOKEN}`,
      },
      body: JSON.stringify({ action: 'INVALID_ACTION' }),
    });
    if (res.status !== 400) {
      throw new Error(`Expected HTTP 400 for invalid action, got ${res.status}`);
    }
  });

  // TEST 14: Valid admin approval execution
  await assertCase('Allow authorized admin approval and verify authoritative audit record', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/approvals/${TEST_CR_ID}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ADMIN_TOKEN}`,
      },
      body: JSON.stringify({
        action: 'APPROVE',
        notes: 'Phase 1 verification approval',
        reviewerName: 'Spoofed Reviewer', // must be ignored
      }),
    });
    if (res.status !== 200) {
      const errText = await res.text();
      throw new Error(`Expected HTTP 200, got ${res.status}: ${errText}`);
    }
    const data = await res.json();
    if (!data.success || data.changeRequest.status !== 'APPROVED') {
      throw new Error(`Expected status to be APPROVED, got: ${JSON.stringify(data)}`);
    }

    // Must use authoritative session user identity
    if (data.changeRequest.reviewedBy !== 'App Administrator' || data.changeRequest.reviewedByUserId !== 'usr_cricsphere_admin') {
      throw new Error(`Expected authoritative reviewer 'App Administrator' / 'usr_cricsphere_admin', got: ${data.changeRequest.reviewedBy}`);
    }

    // Check audit log on server
    const auditLogs: any[] = JSON.parse(fs.readFileSync(AUDIT_LOGS_FILE, 'utf-8'));
    const reviewLog = auditLogs.find((l) => l.action === 'CHANGE_REQUEST_APPROVE' && l.command.includes(TEST_CR_ID));
    if (!reviewLog) {
      throw new Error('Approval audit log not found.');
    }
    if (reviewLog.testsPassed !== 0 || reviewLog.testsExecuted !== false) {
      throw new Error(`Expected testsPassed=0 and testsExecuted=false on approval audit log, got: testsPassed=${reviewLog.testsPassed}, testsExecuted=${reviewLog.testsExecuted}`);
    }
  });

  // TEST 15: Replay / duplicate approval rejection (409 Conflict)
  await assertCase('Reject duplicate/replay approval of already APPROVED request with 409 Conflict', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/approvals/${TEST_CR_ID}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ADMIN_TOKEN}`,
      },
      body: JSON.stringify({ action: 'APPROVE', notes: 'Attempting replay approval' }),
    });
    if (res.status !== 409) {
      throw new Error(`Expected HTTP 409 Conflict for duplicate approval, got ${res.status}`);
    }
    const data = await res.json();
    if (!data.error || !data.error.includes('Conflict')) {
      throw new Error(`Expected conflict error message, got: ${JSON.stringify(data)}`);
    }
  });

  // TEST 16: Safe config mutation endpoint authentication
  await assertCase('Reject unauthenticated POST to /api/app/config/mutation/apply with 401', async () => {
    const res = await fetch(`${BASE_URL}/api/app/config/mutation/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mutationType: 'THEME_CHANGE', payload: { themeId: 'cyber_stadium' } }),
    });
    if (res.status !== 401) {
      throw new Error(`Expected HTTP 401, got ${res.status}`);
    }
  });

  console.log(`\n=== Verification Results: ${passed}/${total} Tests Passed ===`);
  cleanupTestData();

  if (passed !== total) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Fatal test error:', err);
  cleanupTestData();
  process.exit(1);
});
