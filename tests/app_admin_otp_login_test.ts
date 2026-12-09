import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';

let passed = 0;
let failed = 0;

async function checkAsync(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    passed++;
    console.log(`✅ [PASS] ${name}`);
  } catch (err: any) {
    failed++;
    console.error(`❌ [FAIL] ${name}: ${err?.message || err}`);
  }
}

function readJsonOrNull(relPath: string): string | null {
  const full = path.join(ROOT, relPath);
  return fs.existsSync(full) ? fs.readFileSync(full, 'utf-8') : null;
}

function restoreJsonOrRemove(relPath: string, content: string | null) {
  const full = path.join(ROOT, relPath);
  if (content === null) {
    if (fs.existsSync(full)) fs.unlinkSync(full);
  } else {
    fs.writeFileSync(full, content, 'utf-8');
  }
}

async function main() {
  console.log('================================================================');
  console.log('CRICSPHERE — SIMPLE DIRECT APP ADMIN LOGIN TEST SUITE (NO SMS OTP)');
  console.log('================================================================\n');

  const ping = await fetch(`${BASE_URL}/api/health`);
  assert.equal(ping.ok, true, 'Server must be reachable on port 3000');

  const usersBackup = readJsonOrNull('data/users.json');
  const sessionsBackup = readJsonOrNull('data/sessions.json');
  const otpsBackup = readJsonOrNull('data/auth_otps.json');
  const auditBackup = readJsonOrNull('data/security_audit_events.json');
  const adminSetupBackup = readJsonOrNull('data/admin_setup.json');

  try {
    await checkAsync('1. Backend link & setup status show SMS OTP removed and no secret leakage to guests', async () => {
      const linkRes = await fetch(`${BASE_URL}/api/auth/admin/backend-link`);
      assert.equal(linkRes.status, 200);
      const linkData = await linkRes.json();
      assert.equal(linkData.success, true);
      assert.equal(linkData.connectedToServer, true);
      assert.equal(linkData.otpRequired, false);
      assert.equal(linkData.callerIsAdmin, false);
      assert.equal(linkData.registeredMobile, undefined);
      assert.equal(linkData.backendLink, '/api/admin/mobile/registered');

      const statusRes = await fetch(`${BASE_URL}/api/auth/admin/setup-status`);
      assert.equal(statusRes.status, 200);
      const statusData = await statusRes.json();
      assert.equal(statusData.adminOtpRequired, false);
      assert.equal(statusData.requiresFirstRunSetup, true);
    });

    await checkAsync('2. Retired SMS OTP admin endpoints return 410 ADMIN_OTP_REMOVED', async () => {
      const reqRes = await fetch(`${BASE_URL}/api/auth/admin/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '03026527624' }),
      });
      assert.equal(reqRes.status, 410);
      assert.equal((await reqRes.json()).code, 'ADMIN_OTP_REMOVED');

      const verRes = await fetch(`${BASE_URL}/api/auth/admin/verify-otp-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '03026527624', otp: '123456' }),
      });
      assert.equal(verRes.status, 410);
      assert.equal((await verRes.json()).code, 'ADMIN_OTP_REMOVED');
    });

    await checkAsync('3. Before first-run setup, mobile-quick & login on 03026527624 prompt simple setup (ADMIN_SETUP_REQUIRED)', async () => {
      const quickRes = await fetch(`${BASE_URL}/api/auth/mobile-quick`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '03026527624' }),
      });
      assert.equal(quickRes.status, 403);
      const quickData = await quickRes.json();
      assert.equal(quickData.code, 'ADMIN_SETUP_REQUIRED');
      assert.equal(quickData.requiresAdminSetup, true);
      assert.equal(quickData.requiresAdminOtp, false);

      const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: '03026527624', password: 'AnyPassword123' }),
      });
      assert.equal(loginRes.status, 403);
      const loginData = await loginRes.json();
      assert.equal(loginData.code, 'ADMIN_SETUP_REQUIRED');
    });

    const chosenAdminPass = 'SimpleCricAdmin2026';

    await checkAsync('4. First-run /api/auth/admin/setup sets simple password once, signs in directly, and locks thereafter', async () => {
      const mismatchRes = await fetch(`${BASE_URL}/api/auth/admin/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '03001112233', password: chosenAdminPass }),
      });
      assert.equal(mismatchRes.status, 403);
      assert.equal((await mismatchRes.json()).code, 'ADMIN_MOBILE_MISMATCH');

      const weakRes = await fetch(`${BASE_URL}/api/auth/admin/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '03026527624', password: '123' }),
      });
      assert.equal(weakRes.status, 400);
      assert.equal((await weakRes.json()).code, 'WEAK_ADMIN_PASSWORD');

      const setupRes = await fetch(`${BASE_URL}/api/auth/admin/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '0302 6527624', password: chosenAdminPass }),
      });
      assert.equal(setupRes.status, 201);
      const setupData = await setupRes.json();
      assert.equal(setupData.success, true);
      assert.equal(setupData.user.isAppAdmin, true);
      assert.equal(setupData.user.role, 'super_admin');
      assert.equal(setupData.user.localMobile, '03026527624');
      assert.ok(setupData.user.stepUpActiveUntil);
      assert.ok(setupData.token);

      const cookie = setupRes.headers.get('set-cookie') || '';
      assert.match(cookie, /cricsphere_session=/);
      assert.match(cookie, /Max-Age=31536000/i);

      // Re-running setup must be locked cleanly
      const lockRes = await fetch(`${BASE_URL}/api/auth/admin/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '03026527624', password: 'AnotherPassword123' }),
      });
      assert.equal(lockRes.status, 403);
      assert.equal((await lockRes.json()).code, 'ADMIN_SETUP_LOCKED');
    });

    await checkAsync('5. Subsequent logins with 03026527624 authenticate directly via password (no SMS OTP, no MFA)', async () => {
      // Wrong password rejected
      const badLogin = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: '03026527624', password: 'WrongPassword99' }),
      });
      assert.equal(badLogin.status, 401);
      assert.equal((await badLogin.json()).code, 'INVALID_CREDENTIALS');

      // Correct password signs right in
      const okLogin = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: '03026527624', password: chosenAdminPass }),
      });
      assert.equal(okLogin.status, 200);
      const okData = await okLogin.json();
      assert.equal(okData.success, true);
      assert.equal(okData.mfaRequired, undefined);
      assert.equal(okData.user.isAppAdmin, true);
      assert.equal(okData.user.adminBackendLink, '/api/admin/mobile/03026527624');
      assert.ok(okData.token);

      // mobile-quick now prompts PASSWORD_LOGIN_REQUIRED (no SMS OTP)
      const quickAfterSetup = await fetch(`${BASE_URL}/api/auth/mobile-quick`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '+923026527624' }),
      });
      assert.equal(quickAfterSetup.status, 403);
      const quickData = await quickAfterSetup.json();
      assert.equal(quickData.code, 'PASSWORD_LOGIN_REQUIRED');
      assert.equal(quickData.requiresPassword, true);
      assert.equal(quickData.requiresAdminOtp, false);

      // Authenticated admin accesses /api/admin/mobile/03026527624
      const linkRes = await fetch(`${BASE_URL}/api/admin/mobile/03026527624`, {
        headers: { Authorization: `Bearer ${okData.token}` },
      });
      assert.equal(linkRes.status, 200);

      // Regular non-admin mobile user continues instant 1-step access & is blocked from admin link
      const regularRes = await fetch(`${BASE_URL}/api/auth/mobile-quick`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '03441122334' }),
      });
      assert.equal(regularRes.status, 201);
      const regularData = await regularRes.json();
      const forbiddenRes = await fetch(`${BASE_URL}/api/admin/mobile/03026527624`, {
        headers: { Authorization: `Bearer ${regularData.token}` },
      });
      assert.equal(forbiddenRes.status, 403);
    });
  } finally {
    restoreJsonOrRemove('data/users.json', usersBackup);
    restoreJsonOrRemove('data/sessions.json', sessionsBackup);
    restoreJsonOrRemove('data/auth_otps.json', otpsBackup);
    restoreJsonOrRemove('data/security_audit_events.json', auditBackup);
    restoreJsonOrRemove('data/admin_setup.json', adminSetupBackup);
  }

  console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Unhandled test error:', err);
  process.exit(1);
});
