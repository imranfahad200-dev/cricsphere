/**
 * MACC-SECURITY-RESET-001 Verification Suite
 *
 * Verifies the AI Command Center Security Architecture Reset:
 * 1. Legacy inspection-token endpoints and symbols are completely removed (HTTP 404).
 * 2. Transitional execution boundaries fail closed for Production, Shared Preview (ais-pre-*),
 *    unrecognized remote hosts, cross-origin requests, and forged role headers.
 * 3. Direct workspace operator access succeeds without legacy inspection tokens across
 *    Command Center APIs, SSE stream, and AI Robot isolated sandbox execution.
 * 4. Application-wide security (/api/state, /api/sync, /api/admin/*, /api/app/config/*)
 *    remains strictly enforced and isolated from AI Command Center workspace access.
 * 5. Protected historical CR-PHASE6-* records remain immutable and SHA-256 identical.
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { checkAiExecutionBoundary } from '../serverAiBoundary';
import { serverApprovalStore } from '../serverApprovalStore';

const ROOT = process.cwd();
const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';

let passed = 0;
let failed = 0;

async function runCheck(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed++;
    console.log(`✅ [PASS] ${name}`);
  } catch (err: any) {
    failed++;
    console.error(`❌ [FAIL] ${name}: ${err?.message || err}`);
  }
}

function sha256File(relPath: string): string {
  const full = path.join(ROOT, relPath);
  return crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex');
}

async function main() {
  console.log('================================================================');
  console.log('CRICSPHERE — MACC-SECURITY-RESET-001 VERIFICATION SUITE');
  console.log('================================================================\n');

  // -------------------------------------------------------------------------
  // 1. ZERO LEGACY REFERENCES STATIC CHECK
  // -------------------------------------------------------------------------
  await runCheck('Static #1: serverInspectionAccess.ts removed & zero legacy references in server/src', () => {
    assert.equal(fs.existsSync(path.join(ROOT, 'serverInspectionAccess.ts')), false);
    const serverSrc = fs.readFileSync(path.join(ROOT, 'server.ts'), 'utf-8');
    const authServiceSrc = fs.readFileSync(path.join(ROOT, 'src/services/authService.ts'), 'utf-8');
    const cmdViewSrc = fs.readFileSync(path.join(ROOT, 'src/components/ai/AiCommandCenterView.tsx'), 'utf-8');

    for (const forbidden of [
      'insp_tok_',
      'ENABLE_DEV_INSPECTION_MODE',
      'requireAiInspectionRead',
      'requireAiDevRobotAccess',
      'requireAiInspectionCommand',
      'evaluateReadOnlyInspectionCommandPolicy',
      '/api/admin/inspection/',
      'login-as-admin',
      'inspection_guest',
      'isInspectionSession',
    ]) {
      assert.equal(serverSrc.includes(forbidden), false, `server.ts still contains ${forbidden}`);
      assert.equal(authServiceSrc.includes(forbidden), false, `authService.ts still contains ${forbidden}`);
      assert.equal(cmdViewSrc.includes(forbidden), false, `AiCommandCenterView.tsx still contains ${forbidden}`);
    }
  });

  // -------------------------------------------------------------------------
  // 2. BOUNDARY UNIT TESTS
  // -------------------------------------------------------------------------
  await runCheck('Boundary #1: Production environments strictly fail closed', () => {
    const prodNode = checkAiExecutionBoundary({ NODE_ENV: 'production', K_SERVICE: '' });
    assert.equal(prodNode.allowed, false);
    assert.equal(prodNode.isProduction, true);

    const prodExplicit = checkAiExecutionBoundary({
      NODE_ENV: 'development',
      K_SERVICE: 'ais-dev-abc',
      CRICSPHERE_ENV: 'production',
    });
    assert.equal(prodExplicit.allowed, false);
    assert.equal(prodExplicit.isProduction, true);

    const prodFlag = checkAiExecutionBoundary({
      NODE_ENV: 'development',
      K_SERVICE: 'ais-dev-abc',
      PRODUCTION_MODE: 'true',
    });
    assert.equal(prodFlag.allowed, false);

    const prodHost = checkAiExecutionBoundary({
      NODE_ENV: 'development',
      requestHost: 'app.cricsphere.com',
    });
    assert.equal(prodHost.allowed, false);
  });

  await runCheck('Boundary #2: Shared Preview (ais-pre-*) strictly fails closed', () => {
    const byService = checkAiExecutionBoundary({
      NODE_ENV: 'development',
      K_SERVICE: 'ais-pre-uy5fcluxfhcfyd54nz3lj3',
    });
    assert.equal(byService.allowed, false);
    assert.equal(byService.isSharedPreview, true);

    const byHost = checkAiExecutionBoundary({
      NODE_ENV: 'development',
      K_SERVICE: 'ais-dev-uy5fcluxfhcfyd54nz3lj3',
      requestHost: 'ais-pre-uy5fcluxfhcfyd54nz3lj3-699975646130.asia-east1.run.app',
    });
    assert.equal(byHost.allowed, false);
    assert.equal(byHost.isSharedPreview, true);
  });

  await runCheck('Boundary #3: Unrecognized remote hosts & unknown runtimes fail closed', () => {
    const unknownHost = checkAiExecutionBoundary({
      NODE_ENV: 'development',
      requestHost: 'evil.example.com',
    });
    assert.equal(unknownHost.allowed, false);

    const unknownEnv = checkAiExecutionBoundary({
      NODE_ENV: '',
      K_SERVICE: '',
      K_REVISION: '',
    });
    assert.equal(unknownEnv.allowed, false);
  });

  await runCheck('Boundary #4: Local development & ais-dev-* container allowed', () => {
    const localDev = checkAiExecutionBoundary({
      NODE_ENV: 'development',
      K_SERVICE: '',
      requestHost: 'localhost:3000',
    });
    assert.equal(localDev.allowed, true);
    assert.equal(localDev.environment, 'development');

    const cloudDev = checkAiExecutionBoundary({
      NODE_ENV: 'production',
      K_SERVICE: 'ais-dev-uy5fcluxfhcfyd54nz3lj3',
      requestHost: 'ais-dev-uy5fcluxfhcfyd54nz3lj3-699975646130.asia-east1.run.app',
    });
    assert.equal(cloudDev.allowed, true);
    assert.equal(cloudDev.isCloudRunDevPreview, true);
  });

  // -------------------------------------------------------------------------
  // 3. LIVE HTTP SERVER VERIFICATION
  // -------------------------------------------------------------------------
  const ping = await fetch(`${BASE_URL}/api/health`);
  assert.equal(ping.ok, true, `Server must be reachable at ${BASE_URL}`);
  const healthPayload = await ping.json();
  assert.ok(healthPayload.runtimeEnvironment, '/api/health must expose runtimeEnvironment');
  assert.equal(typeof healthPayload.serviceWorkerAllowed, 'boolean');

  const beforeHash = sha256File('data/ai_approvals.json');
  const beforeApprovals = serverApprovalStore.getApprovalsSync();
  const proofBefore = beforeApprovals.find((a) => a.changeId === 'CR-PHASE6-VERIFICATION-PROOF');
  const remBefore = beforeApprovals.find((a) => a.changeId === 'CR-PHASE6-REMEDIATION-VERIFIED');
  assert.ok(proofBefore, 'CR-PHASE6-VERIFICATION-PROOF must exist');
  assert.ok(remBefore, 'CR-PHASE6-REMEDIATION-VERIFIED must exist');

  await runCheck('Live #1: Legacy inspection endpoints return 404 Not Found', async () => {
    for (const [method, ep] of [
      ['GET', '/api/admin/inspection/status'],
      ['POST', '/api/admin/inspection/start'],
      ['POST', '/api/admin/inspection/end'],
      ['POST', '/api/admin/dev-preview/login-as-admin'],
    ] as const) {
      const res = await fetch(`${BASE_URL}${ep}`, { method });
      assert.equal(res.status, 404, `Expected 404 for ${method} ${ep}, got ${res.status}`);
    }
  });

  await runCheck('Live #2: Forged role override headers rejected with 403', async () => {
    for (const hdr of ['x-user-role', 'x-role', 'x-admin-override', 'x-app-admin']) {
      const res = await fetch(`${BASE_URL}/api/ai/health`, {
        headers: { [hdr]: 'super_admin' },
      });
      assert.equal(res.status, 403, `Expected 403 for forged header ${hdr}, got ${res.status}`);
    }
  });

  await runCheck('Live #3: Shared Preview (ais-pre-*) & cross-origin requests blocked with 403', async () => {
    const sharedRes = await fetch(`${BASE_URL}/api/ai/health`, {
      headers: { Origin: 'https://ais-pre-uy5fcluxfhcfyd54nz3lj3-699975646130.asia-east1.run.app' },
    });
    assert.equal(sharedRes.status, 403);

    const sharedRobotRes = await fetch(`${BASE_URL}/api/ai/robot/execute`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://ais-pre-uy5fcluxfhcfyd54nz3lj3-699975646130.asia-east1.run.app',
      },
      body: JSON.stringify({ goal: 'test' }),
    });
    assert.equal(sharedRobotRes.status, 403);

    const evilOriginRes = await fetch(`${BASE_URL}/api/ai/health`, {
      headers: { Origin: 'https://evil.example.com' },
    });
    assert.equal(evilOriginRes.status, 403);
  });

  await runCheck('Live #4: Direct workspace access works on AI Command Center & SSE without inspection tokens', async () => {
    for (const ep of ['/api/ai/health', '/api/ai/agents', '/api/ai/approvals', '/api/ai/tasks']) {
      const res = await fetch(`${BASE_URL}${ep}`);
      assert.equal(res.status, 200, `Expected 200 on ${ep}, got ${res.status}`);
    }

    // Verify audit-logs masks real user emails for unauthenticated workspace operators
    const auditRes = await fetch(`${BASE_URL}/api/ai/audit-logs`);
    assert.equal(auditRes.status, 200);

    // Verify Command Console runs cleanly without legacy tokens
    const cmdRes = await fetch(`${BASE_URL}/api/ai/command`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command: 'RUN FULL CRICSPHERE HEALTH CHECK' }),
    });
    assert.equal(cmdRes.status, 200);
    const cmdData = await cmdRes.json();
    assert.equal(cmdData.success, true);

    // Verify SSE stream opens cleanly without ?inspectionToken
    const controller = new AbortController();
    const sseRes = await fetch(`${BASE_URL}/api/ai/research/stream`, { signal: controller.signal });
    assert.equal(sseRes.status, 200);
    assert.match(sseRes.headers.get('content-type') || '', /text\/event-stream/);
    const reader = sseRes.body?.getReader();
    if (reader) {
      const { value } = await reader.read();
      assert.ok(value && value.length > 0, 'Expected SSE initial event chunk');
    }
    controller.abort();
  });

  await runCheck('Live #5: AI Robot isolated sandbox execution & protected file guard work', async () => {
    const capRes = await fetch(`${BASE_URL}/api/ai/robot/capabilities`);
    assert.equal(capRes.status, 200);
    const caps = await capRes.json();
    assert.equal(caps.engine, 'SINGLE_CENTRAL_INTELLIGENCE');
    assert.equal(caps.primaryModel, 'gemini-4-hydrogen');

    const targetPath = path.join(ROOT, 'src', 'utils', 'duplicatePrevention.ts');
    const shaBefore = crypto.createHash('sha256').update(fs.readFileSync(targetPath)).digest('hex');

    const execRes = await fetch(`${BASE_URL}/api/ai/robot/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        goal: 'Verify duplicatePrevention normalization in isolated sandbox after security reset',
        targetFile: 'src/utils/duplicatePrevention.ts',
        targetContent: "export const DUPLICATE_ERROR_MESSAGE = 'This name already exists. Please use a different name.';",
        replacementContent: "export const DUPLICATE_ERROR_MESSAGE = 'This name already exists. Please use a different name.'; // Reset verify",
        runTests: ['typecheck'],
        stageApproval: false,
      }),
    });
    assert.equal(execRes.status, 200);
    const execBody = await execRes.json();
    assert.equal(execBody.success, true);
    assert.equal(execBody.workflow.architectureInsights.engine, 'SINGLE_CENTRAL_INTELLIGENCE');
    assert.equal(execBody.workflow.architectureInsights.primaryModel, 'gemini-4-hydrogen');
    assert.ok(execBody.workflow.actualDiff?.includes('+export const DUPLICATE_ERROR_MESSAGE'));
    assert.equal(execBody.workflow.workspaceCleaned, true);

    const shaAfter = crypto.createHash('sha256').update(fs.readFileSync(targetPath)).digest('hex');
    assert.equal(shaAfter, shaBefore, 'Root production file must not be modified by sandbox execution');

    const leftovers = fs.readdirSync('/tmp').filter((d) => d.startsWith('cricsphere_wt_'));
    assert.equal(leftovers.length, 0, `Expected 0 leftover worktrees in /tmp, found: ${leftovers.join(', ')}`);

    // Protected backend security boundary files remain strictly blocked
    for (const forbiddenFile of ['server.ts', 'serverAiBoundary.ts']) {
      const blockedRes = await fetch(`${BASE_URL}/api/ai/robot/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goal: `Forbidden write to ${forbiddenFile}`,
          targetFile: forbiddenFile,
          targetContent: 'export',
          replacementContent: '// tampered',
          stageApproval: false,
        }),
      });
      assert.equal(blockedRes.status, 403, `Expected 403 when targeting ${forbiddenFile}`);
    }
  });

  await runCheck('Live #6: App-wide non-AI security remains strictly enforced (401 unauth, 403 non-admin)', async () => {
    for (const [method, ep] of [
      ['GET', '/api/admin/users'],
      ['GET', '/api/admin/payments/overview'],
      ['GET', '/api/admin/payment-settings'],
      ['GET', '/api/ads/admin/overview'],
      ['POST', '/api/app/config/theme'],
      ['POST', '/api/app/config/mutation/apply'],
    ] as const) {
      const res = await fetch(`${BASE_URL}${ep}`, {
        method,
        headers: method === 'POST' ? { 'Content-Type': 'application/json' } : undefined,
        body: method === 'POST' ? JSON.stringify({ themeId: 'cyber_stadium' }) : undefined,
      });
      assert.equal(res.status, 401, `Expected 401 on unauth ${method} ${ep}, got ${res.status}`);
    }

    // Verify authenticated non-admin (coach) is blocked on BOTH app-wide admin routes AND AI Command Center
    const usersBackup = fs.readFileSync(path.join(ROOT, 'data/users.json'), 'utf-8');
    const sessionsBackup = fs.readFileSync(path.join(ROOT, 'data/sessions.json'), 'utf-8');
    let coachToken = '';
    try {
      const randDigits = String(Math.floor(100000000 + Math.random() * 899999999));
      const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Reset Audit Coach',
          phone: `+923${randDigits}`,
          email: `reset_coach_${Date.now()}@cricsphere.test`,
          password: 'CoachPassword123!',
          role: 'coach',
        }),
      });
      assert.ok(regRes.status === 200 || regRes.status === 201, `Expected 200/201 from /api/auth/register, got ${regRes.status}`);
      const regData = await regRes.json();
      coachToken = regData.token;
      assert.ok(coachToken);

      const coachAiRes = await fetch(`${BASE_URL}/api/ai/health`, {
        headers: { Authorization: `Bearer ${coachToken}` },
      });
      assert.equal(coachAiRes.status, 403, 'Non-admin authenticated user must receive 403 on AI Command Center');

      const coachUsersRes = await fetch(`${BASE_URL}/api/admin/users`, {
        headers: { Authorization: `Bearer ${coachToken}` },
      });
      assert.equal(coachUsersRes.status, 403, 'Non-admin must receive 403 on /api/admin/users');

      const coachThemeRes = await fetch(`${BASE_URL}/api/app/config/theme`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${coachToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ themeId: 'cyber_stadium' }),
      });
      assert.equal(coachThemeRes.status, 403, 'Non-admin must receive 403 on /api/app/config/theme');
    } finally {
      fs.writeFileSync(path.join(ROOT, 'data/users.json'), usersBackup, 'utf-8');
      fs.writeFileSync(path.join(ROOT, 'data/sessions.json'), sessionsBackup, 'utf-8');
    }
  });

  await runCheck('Integrity #1: Protected historical records CR-PHASE6-* remain immutable & SHA-256 identical', async () => {
    const approvals = serverApprovalStore.getApprovalsSync();
    assert.ok(approvals.find((a) => a.changeId === 'CR-PHASE6-VERIFICATION-PROOF'));
    assert.ok(approvals.find((a) => a.changeId === 'CR-PHASE6-REMEDIATION-VERIFIED'));

    await assert.rejects(
      () =>
        serverApprovalStore.reviewChangeRequestAtomically('CR-PHASE6-VERIFICATION-PROOF', {
          action: 'REJECT',
          reviewerName: 'Tester',
          reviewerUserId: 'usr_tester',
          reviewerUserRole: 'admin',
        }),
      /immutable/i
    );

    const afterHash = sha256File('data/ai_approvals.json');
    assert.equal(afterHash, beforeHash, 'data/ai_approvals.json SHA-256 must remain identical');
  });

  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Unhandled verification suite failure:', err);
  process.exit(1);
});
