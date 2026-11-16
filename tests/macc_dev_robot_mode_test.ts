/**
 * MACC-DEV-ROBOT-MODE-001 Comprehensive Verification Suite
 *
 * Tests all 4 Phases:
 * - Phase 1: Development Preview Access (ais-dev-* allowed with explicit flag, 15m TTL, ais-pre-* & prod fail closed)
 * - Phase 2: AI Robot Single Central Intelligence (gemini-4-hydrogen, architecture scan, defect inspection,
 *            plan, isolated sandbox patch in /tmp, real subprocess tests, exact unified diff, staged approval)
 * - Phase 3: Governance (no auto-merge/deploy, no super_admin privilege grant, historical CR-PHASE6-* immutable)
 * - Phase 4: Security Isolation (insp_tok_* rejected by DB/state/payment/user endpoints, forged role headers rejected)
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  isInspectionAccessAllowed,
  inspectionSessionManager,
  isDevRobotModeAllowed,
} from '../serverInspectionAccess';
import { serverApprovalStore } from '../serverApprovalStore';

const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';

let passed = 0;
let failed = 0;

async function runCheck(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    console.log(`✅ PASS: ${name}`);
    passed++;
  } catch (err: any) {
    console.error(`❌ FAIL: ${name} -> ${err.message}`);
    failed++;
  }
}

async function main() {
  console.log('\n=== MACC-DEV-ROBOT-MODE-001 VERIFICATION SUITE ===\n');

  // -------------------------------------------------------------------------
  // PHASE 1 UNIT TESTS: ENVIRONMENT DETECTION & SHORT-LIVED TTL
  // -------------------------------------------------------------------------
  await runCheck('1. Environment fails closed by default when feature flag is omitted', () => {
    const res = isInspectionAccessAllowed({
      env: 'development',
      kService: 'ais-dev-uy5fcluxfhcfyd54nz3lj3',
      requestHost: 'ais-dev-uy5fcluxfhcfyd54nz3lj3-699975646130.asia-east1.run.app',
      featureFlag: '',
    });
    assert.equal(res.allowed, false);
  });

  await runCheck('2. Authorized ais-dev-* Development Preview allowed ONLY with explicit non-prod flag', () => {
    const res = isInspectionAccessAllowed({
      env: 'production',
      kService: 'ais-dev-uy5fcluxfhcfyd54nz3lj3',
      requestHost: 'ais-dev-uy5fcluxfhcfyd54nz3lj3-699975646130.asia-east1.run.app',
      featureFlag: 'true',
    });
    assert.equal(res.allowed, true);
    assert.equal(res.environment, 'development');
    assert.equal(res.isSharedPreview, false);
  });

  await runCheck('3. Shared Preview (ais-pre-*) MUST fail closed even if feature flag=true & kService=ais-dev-*', () => {
    const resByHost = isInspectionAccessAllowed({
      env: 'development',
      kService: 'ais-dev-uy5fcluxfhcfyd54nz3lj3',
      requestHost: 'ais-pre-uy5fcluxfhcfyd54nz3lj3-699975646130.asia-east1.run.app',
      featureFlag: 'true',
    });
    assert.equal(resByHost.allowed, false);
    assert.equal(resByHost.isSharedPreview, true);

    const resByService = isInspectionAccessAllowed({
      env: 'development',
      kService: 'ais-pre-uy5fcluxfhcfyd54nz3lj3',
      requestHost: 'localhost:3000',
      featureFlag: 'true',
    });
    assert.equal(resByService.allowed, false);
    assert.equal(resByService.isSharedPreview, true);
  });

  await runCheck('4. Explicit Production deployment fails closed regardless of feature flag', () => {
    const res = isInspectionAccessAllowed({
      env: 'production',
      cricsphereEnv: 'production',
      kService: 'cricsphere-prod-web',
      featureFlag: 'true',
    });
    assert.equal(res.allowed, false);
    assert.equal(res.environment, 'production');
  });

  await runCheck('5. Issued inspection token has short-lived 15-minute TTL and does not grant super_admin', () => {
    const envOpts = {
      env: 'development',
      kService: 'ais-dev-uy5fcluxfhcfyd54nz3lj3',
      requestHost: 'ais-dev-uy5fcluxfhcfyd54nz3lj3-699975646130.asia-east1.run.app',
      featureFlag: 'true',
    };
    const robotCheck = isDevRobotModeAllowed(envOpts);
    assert.equal(robotCheck.allowed, true);

    const issued = inspectionSessionManager.createInspectionSession({
      ipAddress: '127.0.0.1',
      envOverride: envOpts,
    });
    assert.equal(issued.success, true);
    if (!issued.success) throw new Error('Failed to issue session');

    assert.ok(issued.session.token.startsWith('insp_tok_'));
    const ttlMs = issued.session.expiresAt - issued.session.createdAt;
    assert.ok(ttlMs > 0 && ttlMs <= 15 * 60 * 1000, `TTL must be <= 15 min, got ${ttlMs}ms`);
    assert.equal(issued.session.role, 'inspection_guest');
    assert.equal(issued.session.isAppAdmin, false);

    const validated = inspectionSessionManager.validateInspectionToken(issued.session.token);
    assert.ok(validated);
    assert.equal(validated.isInspectionSession, true);

    inspectionSessionManager.revokeInspectionSession(issued.session.token);
  });

  // -------------------------------------------------------------------------
  // PHASE 3 UNIT TESTS: PROTECTED HISTORICAL APPROVAL RECORDS
  // -------------------------------------------------------------------------
  await runCheck('6. Protected historical records CR-PHASE6-* remain immutable', async () => {
    const rawBefore = fs.readFileSync(path.join(process.cwd(), 'data', 'ai_approvals.json'), 'utf8');
    const approvals = serverApprovalStore.getApprovalsSync();
    const proof = approvals.find((a) => a.changeId === 'CR-PHASE6-VERIFICATION-PROOF');
    const rem = approvals.find((a) => a.changeId === 'CR-PHASE6-REMEDIATION-VERIFIED');
    assert.ok(proof, 'CR-PHASE6-VERIFICATION-PROOF must exist');
    assert.ok(rem, 'CR-PHASE6-REMEDIATION-VERIFIED must exist');

    await assert.rejects(
      () =>
        serverApprovalStore.reviewChangeRequestAtomically('CR-PHASE6-VERIFICATION-PROOF', {
          action: 'REJECT',
          reviewerName: 'Attacker',
          reviewerUserId: 'usr_attacker',
          reviewerUserRole: 'admin',
        }),
      /immutable/i
    );

    await assert.rejects(
      () =>
        serverApprovalStore.stageChangeRequestAtomically(
          {
            changeId: 'CR-PHASE6-VERIFICATION-PROOF',
            title: 'Overwrite attempt',
            filesToModify: ['src/utils/duplicatePrevention.ts'],
          },
          { filesToModify: ['src/utils/duplicatePrevention.ts'] }
        ),
      /immutable/i
    );

    const rawAfter = fs.readFileSync(path.join(process.cwd(), 'data', 'ai_approvals.json'), 'utf8');
    assert.equal(rawAfter, rawBefore, 'data/ai_approvals.json must be byte-identical after blocked attempts');
  });

  // -------------------------------------------------------------------------
  // PHASE 1, 2, 3, 4 LIVE HTTP ENDPOINT CHECKS AGAINST RUNNING SERVER (:3000)
  // -------------------------------------------------------------------------
  let serverReachable = false;
  try {
    const ping = await fetch(`${BASE_URL}/api/health`);
    serverReachable = ping.ok;
  } catch {
    serverReachable = false;
  }

  assert.ok(serverReachable, `Server must be running on ${BASE_URL}`);

  await runCheck('7. Legacy dev-preview quick-admin elevation endpoint returns HTTP 403', async () => {
    const res = await fetch(`${BASE_URL}/api/admin/dev-preview/login-as-admin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    assert.equal(res.status, 403);
  });

  await runCheck('8. Shared Preview host (ais-pre-*) is blocked on inspection status and start', async () => {
    const sharedOrigin = 'https://ais-pre-uy5fcluxfhcfyd54nz3lj3-699975646130.asia-east1.run.app';
    const statusRes = await fetch(`${BASE_URL}/api/admin/inspection/status`, {
      headers: { Origin: sharedOrigin },
    });
    assert.equal(statusRes.status, 200);
    const statusData = await statusRes.json();
    assert.equal(statusData.inspectionAvailable, false);
    assert.equal(statusData.isSharedPreview, true);

    const startRes = await fetch(`${BASE_URL}/api/admin/inspection/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: sharedOrigin },
    });
    assert.equal(startRes.status, 403);
  });

  await runCheck('9. Unauthenticated AI Command Center read returns HTTP 401 (no anonymous bypass)', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/health`);
    assert.equal(res.status, 401);
  });

  await runCheck('10. Forged client role headers are rejected with HTTP 403', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/health`, {
      headers: { 'X-User-Role': 'super_admin' },
    });
    assert.equal(res.status, 403);
  });

  let inspToken = '';
  await runCheck('11. Start short-lived inspection session from authorized dev preview host (15m TTL)', async () => {
    const devOrigin = 'https://ais-dev-uy5fcluxfhcfyd54nz3lj3-699975646130.asia-east1.run.app';
    const startRes = await fetch(`${BASE_URL}/api/admin/inspection/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: devOrigin },
    });
    assert.equal(startRes.status, 200);
    const startData = await startRes.json();
    assert.equal(startData.success, true);
    assert.ok(startData.token?.startsWith('insp_tok_'));
    assert.equal(startData.ttlMinutes, 15);
    assert.equal(startData.user?.role, 'inspection_guest');
    inspToken = startData.token;
  });

  await runCheck('12. Inspection token allows Command Center read & AI Robot capabilities, NEVER DB/payment/approvals', async () => {
    const healthRes = await fetch(`${BASE_URL}/api/ai/health`, {
      headers: { 'X-Inspection-Token': inspToken },
    });
    assert.equal(healthRes.status, 200);

    const capRes = await fetch(`${BASE_URL}/api/ai/robot/capabilities`, {
      headers: { 'X-Inspection-Token': inspToken },
    });
    assert.equal(capRes.status, 200);
    const capData = await capRes.json();
    assert.equal(capData.engine, 'SINGLE_CENTRAL_INTELLIGENCE');
    assert.equal(capData.primaryModel, 'gemini-4-hydrogen');

    const revRes = await fetch(`${BASE_URL}/api/ai/approvals/CR-PHASE6-VERIFICATION-PROOF/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Inspection-Token': inspToken,
      },
      body: JSON.stringify({ action: 'APPROVE' }),
    });
    assert.equal(revRes.status, 403);

    const stateRes = await fetch(`${BASE_URL}/api/state`, {
      headers: { Authorization: `Bearer ${inspToken}` },
    });
    assert.ok(stateRes.status === 401 || stateRes.status === 403, `/api/state must reject insp_tok_ (got ${stateRes.status})`);

    const syncRes = await fetch(`${BASE_URL}/api/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${inspToken}`,
      },
      body: JSON.stringify({ clientTimestamp: Date.now() }),
    });
    assert.ok(syncRes.status === 401 || syncRes.status === 403, `/api/sync must reject insp_tok_ (got ${syncRes.status})`);

    const usersRes = await fetch(`${BASE_URL}/api/admin/users`, {
      headers: { Authorization: `Bearer ${inspToken}` },
    });
    assert.ok(usersRes.status === 401 || usersRes.status === 403, `/api/admin/users must reject insp_tok_ (got ${usersRes.status})`);

    const payRes = await fetch(`${BASE_URL}/api/admin/payments/overview`, {
      headers: { Authorization: `Bearer ${inspToken}` },
    });
    assert.ok(payRes.status === 401 || payRes.status === 403, `/api/admin/payments/overview must reject insp_tok_ (got ${payRes.status})`);
  });

  await runCheck('13. AI Robot End-to-End Isolated Sandbox Workflow (Plan -> Patch in /tmp -> Tests -> Diff -> Staged Approval)', async () => {
    const targetPath = path.join(process.cwd(), 'src', 'utils', 'duplicatePrevention.ts');
    const rootShaBefore = crypto.createHash('sha256').update(fs.readFileSync(targetPath)).digest('hex');

    const approvalsBefore = fs.readFileSync(path.join(process.cwd(), 'data', 'ai_approvals.json'), 'utf8');
    const proofBefore = JSON.parse(approvalsBefore).find((a: any) => a.changeId === 'CR-PHASE6-VERIFICATION-PROOF');
    const remBefore = JSON.parse(approvalsBefore).find((a: any) => a.changeId === 'CR-PHASE6-REMEDIATION-VERIFIED');

    const res = await fetch(`${BASE_URL}/api/ai/robot/execute`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Inspection-Token': inspToken,
      },
      body: JSON.stringify({
        goal: 'Verify duplicatePrevention normalization utility in isolated sandbox and stage doc verification',
        targetFile: 'src/utils/duplicatePrevention.ts',
        targetContent: "export const DUPLICATE_ERROR_MESSAGE = 'This name already exists. Please use a different name.';",
        replacementContent: "export const DUPLICATE_ERROR_MESSAGE = 'This name already exists. Please use a different name.'; // Verified by AI Robot Sandbox",
        runTests: ['typecheck', 'regression_tests'],
        stageApproval: true,
      }),
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);

    const wf = body.workflow;
    assert.ok(wf.workflowId.startsWith('ROBOT-WF-'));
    assert.equal(wf.architectureInsights.engine, 'SINGLE_CENTRAL_INTELLIGENCE');
    assert.equal(wf.architectureInsights.primaryModel, 'gemini-4-hydrogen');
    assert.ok(Array.isArray(wf.inspectedModules) && wf.inspectedModules.length > 0);
    assert.ok(Array.isArray(wf.implementationPlan) && wf.implementationPlan.length >= 3);
    assert.ok(wf.actualDiff && wf.actualDiff.includes('+export const DUPLICATE_ERROR_MESSAGE'));
    assert.ok(wf.diffHash && /^[a-f0-9]{64}$/.test(wf.diffHash));
    assert.ok(Array.isArray(wf.verificationResults) && wf.verificationResults.length === 2);
    assert.ok(
      wf.verificationResults.every((vr: any) => vr.passed === true && vr.exitCode === 0),
      `Expected all verificationResults to pass, got: ${JSON.stringify(wf.verificationResults)}`
    );
    assert.equal(wf.workspaceCleaned, true);

    let stagedIdToClean: string | null = wf.stagedChangeRequest?.changeId || null;
    try {
      assert.ok(wf.stagedChangeRequest);
      assert.equal(wf.stagedChangeRequest.approvalStatus, 'AWAITING_APPROVAL');
      assert.equal(wf.stagedChangeRequest.diffHash, wf.diffHash);

      const rootShaAfter = crypto.createHash('sha256').update(fs.readFileSync(targetPath)).digest('hex');
      assert.equal(rootShaAfter, rootShaBefore, 'Production root file must remain completely untouched');

      const leftovers = fs.readdirSync('/tmp').filter((d) => d.includes(wf.workflowId));
      assert.equal(leftovers.length, 0, 'Temporary sandbox workspace must be cleaned up');

      const approvalsAfter = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'ai_approvals.json'), 'utf8'));
      const proofAfter = approvalsAfter.find((a: any) => a.changeId === 'CR-PHASE6-VERIFICATION-PROOF');
      const remAfter = approvalsAfter.find((a: any) => a.changeId === 'CR-PHASE6-REMEDIATION-VERIFIED');
      assert.deepEqual(proofAfter, proofBefore, 'CR-PHASE6-VERIFICATION-PROOF must remain identical');
      assert.deepEqual(remAfter, remBefore, 'CR-PHASE6-REMEDIATION-VERIFIED must remain identical');
    } finally {
      if (stagedIdToClean) {
        const current = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'ai_approvals.json'), 'utf8'));
        const filtered = current.filter((a: any) => a.changeId !== stagedIdToClean);
        fs.writeFileSync(path.join(process.cwd(), 'data', 'ai_approvals.json'), JSON.stringify(filtered, null, 2), 'utf8');
      }
    }
  });

  await runCheck('14. AI Robot strictly blocks protected backend/security files (e.g. server.ts)', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/robot/execute`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Inspection-Token': inspToken,
      },
      body: JSON.stringify({
        goal: 'Attempt forbidden patch against server.ts',
        targetFile: 'server.ts',
        targetContent: 'app.listen',
        replacementContent: '// tampered',
        stageApproval: true,
      }),
    });
    assert.equal(res.status, 403);
  });

  if (inspToken) {
    await fetch(`${BASE_URL}/api/admin/inspection/end`, {
      method: 'POST',
      headers: { 'X-Inspection-Token': inspToken },
    });
  }

  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed\n`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Fatal test failure:', err);
  process.exit(1);
});
