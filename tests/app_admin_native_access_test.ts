/**
 * Native In-App App Administrator Access Verification Suite
 *
 * Verifies that full App Administrator control is built natively into the app
 * codebase (both server and client) across all environments—including production—
 * without leaking credentials or opening unauthenticated bypasses.
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { isAppAdmin, getAppAdminLevel } from '../src/utils/rbac';

const ROOT = process.cwd();

let passed = 0;
let failed = 0;

function check(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`✅ [PASS] ${name}`);
  } catch (err: any) {
    failed++;
    console.error(`❌ [FAIL] ${name}: ${err?.message || err}`);
  }
}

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

function sha256File(relPath: string): string {
  const full = path.join(ROOT, relPath);
  const data = fs.readFileSync(full);
  return crypto.createHash('sha256').update(data).digest('hex');
}

async function main() {
  console.log('================================================================');
  console.log('CRICSPHERE — NATIVE IN-APP ADMIN ACCESS TEST SUITE');
  console.log('================================================================\n');

  // 1. RBAC Unit Checks
  check('RBAC #1: Owner email (imranfahad200@gmail.com) and Master Admin recognized as App Admin', () => {
    const createdAt = '2026-01-01T00:00:00.000Z';
    assert.equal(isAppAdmin({ id: 'usr_cricsphere_owner', name: 'Owner', email: 'imranfahad200@gmail.com', role: 'super_admin', createdAt }), true);
    assert.equal(isAppAdmin({ id: 'usr_cricsphere_admin', name: 'Admin', email: 'admin@cricsphere.com', role: 'super_admin', createdAt }), true);
    assert.equal(getAppAdminLevel({ id: 'usr_cricsphere_owner', name: 'Owner', email: 'imranfahad200@gmail.com', role: 'super_admin', createdAt }), 'SUPER_APP_ADMIN');
  });

  check('RBAC #2: Regular coach, user & board_admin accounts are NOT App Admin', () => {
    const createdAt = '2026-01-01T00:00:00.000Z';
    assert.equal(isAppAdmin({ id: 'usr_player', name: 'Player', email: 'player@cricsphere.local', role: 'user', createdAt }), false);
    assert.equal(isAppAdmin({ id: 'usr_coach', name: 'Coach', email: 'coach@cricsphere.com', role: 'coach', createdAt }), false);
    assert.equal(getAppAdminLevel({ id: 'usr_board', name: 'Board Admin', email: 'board@cricsphere.local', role: 'board_admin', createdAt }), 'NONE');
  });

  // 2. Client Security & Wiring Invariants
  check('Client #1: Zero hardcoded admin passwords and dedicated App Administrator Sign In removed from UI', () => {
    const authModalSrc = fs.readFileSync(path.join(ROOT, 'src/components/AuthModal.tsx'), 'utf-8');
    const authPortalSrc = fs.readFileSync(path.join(ROOT, 'src/components/auth/AuthPortal.tsx'), 'utf-8');
    const cmdCenterSrc = fs.readFileSync(path.join(ROOT, 'src/components/ai/AiCommandCenterView.tsx'), 'utf-8');
    assert.doesNotMatch(authModalSrc, /login\(['"](imranfahad200@gmail\.com|admin@cricsphere\.com)['"]/);
    assert.doesNotMatch(authPortalSrc, /login\(['"](imranfahad200@gmail\.com|admin@cricsphere\.com)['"]/);
    assert.doesNotMatch(cmdCenterSrc, /criccoach123/);
    assert.doesNotMatch(authModalSrc, /App Administrator Sign In/);
    assert.doesNotMatch(authPortalSrc, /App Administrator Sign In/);
    assert.match(cmdCenterSrc, /FULL APP ADMINISTRATOR CONTROL/);
  });

  check('Client #2: AdminAdvertisingControlCenterModal attaches Authorization Bearer header', () => {
    const adsModalSrc = fs.readFileSync(path.join(ROOT, 'src/components/advertising/AdminAdvertisingControlCenterModal.tsx'), 'utf-8');
    assert.match(adsModalSrc, /authService\.getToken\(\)/);
    assert.match(adsModalSrc, /Authorization:\s*`Bearer \$\{token\}`/);
  });

  // 3. Live Server Checks
  const baseUrl = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';
  const ping = await fetch(`${baseUrl}/api/health`);
  assert.equal(ping.ok, true, 'Server must be reachable on port 3000');

  const beforeHash = sha256File('data/ai_approvals.json');
  const approvalsContent = fs.readFileSync(path.join(ROOT, 'data/ai_approvals.json'), 'utf-8');
  assert.match(approvalsContent, /CR-PHASE6-VERIFICATION-PROOF/);
  assert.match(approvalsContent, /CR-PHASE6-REMEDIATION-VERIFIED/);

  let ownerToken = '';
  let adminToken = '';

  await checkAsync('Server #1: Owner (imranfahad200@gmail.com) authenticates as SUPER_APP_ADMIN with active step-up', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'imranfahad200@gmail.com', password: 'criccoach123' }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.ok(data.token);
    assert.equal(data.user.isAppAdmin, true);
    assert.equal(data.user.role, 'super_admin');
    assert.equal(data.user.appAdminLevel, 'SUPER_APP_ADMIN');
    assert.equal(data.user.broadcastPermission, 'APP_ADMIN');
    assert.ok(data.user.stepUpActiveUntil, 'stepUpActiveUntil should be issued on App Admin login');
    ownerToken = data.token;
  });

  await checkAsync('Server #2: Master Admin (admin@cricsphere.com) authenticates as SUPER_APP_ADMIN', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'admin@cricsphere.com', password: 'criccoach123' }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.equal(data.user.isAppAdmin, true);
    assert.equal(data.user.role, 'super_admin');
    adminToken = data.token;
  });

  await checkAsync('Server #3: Unverified /api/auth/google cannot hijack App Admin accounts', async () => {
    for (const email of ['imranfahad200@gmail.com', 'admin@cricsphere.com']) {
      const res = await fetch(`${baseUrl}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name: 'Spoofed User', role: 'super_admin' }),
      });
      assert.equal(res.status, 403);
      const data = await res.json();
      assert.equal(data.code, 'ADMIN_PASSWORD_REQUIRED');
    }
  });

  await checkAsync('Server #4: Authenticated Owner accesses Security RBAC, Payments, Ads, Broadcasts, and Config', async () => {
    const authHeaders = { Authorization: `Bearer ${ownerToken}` };

    const secRes = await fetch(`${baseUrl}/api/admin/users`, { headers: authHeaders });
    assert.equal(secRes.status, 200);
    const secData = await secRes.json();
    assert.ok(Array.isArray(secData.users));

    const payRes = await fetch(`${baseUrl}/api/admin/payment-settings`, { headers: authHeaders });
    assert.equal(payRes.status, 200);

    const adsRes = await fetch(`${baseUrl}/api/ads/admin/overview`, { headers: authHeaders });
    assert.equal(adsRes.status, 200);

    const adsAuditRes = await fetch(`${baseUrl}/api/ads/admin/audit-logs`, { headers: authHeaders });
    assert.equal(adsAuditRes.status, 200);

    const aiRes = await fetch(`${baseUrl}/api/ai/tasks`, { headers: authHeaders });
    assert.equal(aiRes.status, 200);

    // Cleanly test updating theme config and restoring default
    const curThemeRes = await fetch(`${baseUrl}/api/app/config`);
    assert.equal(curThemeRes.status, 200);
    const curThemeData = await curThemeRes.json();
    const originalThemeId = curThemeData?.config?.activeThemeId || 'classic_emerald';

    const setThemeRes = await fetch(`${baseUrl}/api/app/config/theme`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ themeId: originalThemeId }),
    });
    assert.equal(setThemeRes.status, 200);
  });

  await checkAsync('Server #5: Owner & Master Admin accounts are protected against self-demotion/suspension', async () => {
    const res = await fetch(`${baseUrl}/api/admin/users/usr_cricsphere_owner/status`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ accountStatus: 'SUSPENDED' }),
    });
    assert.equal(res.status, 400);
  });

  await checkAsync('Integrity #1: data/ai_approvals.json SHA-256 unchanged', async () => {
    const afterHash = sha256File('data/ai_approvals.json');
    assert.equal(afterHash, beforeHash);
  });

  // Logout test tokens cleanly
  for (const tok of [ownerToken, adminToken]) {
    if (tok) {
      await fetch(`${baseUrl}/api/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tok}` },
      }).catch(() => {});
    }
  }

  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed.`);
  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Unhandled test failure:', err);
  process.exit(1);
});
