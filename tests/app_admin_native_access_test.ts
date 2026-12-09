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

  check('Client #3: AdminAccessModal & AuthPortal support simple direct admin setup without hardcoded secrets or SMS OTP', () => {
    const adminAccessModalSrc = fs.readFileSync(path.join(ROOT, 'src/components/auth/AdminAccessModal.tsx'), 'utf-8');
    const authPortalSrc = fs.readFileSync(path.join(ROOT, 'src/components/auth/AuthPortal.tsx'), 'utf-8');
    assert.doesNotMatch(adminAccessModalSrc, /criccoach123/);
    assert.doesNotMatch(adminAccessModalSrc, /App Administrator Sign In/);
    assert.doesNotMatch(adminAccessModalSrc, /login\(['"](imranfahad200@gmail\.com|admin@cricsphere\.com)['"]/);
    assert.match(authPortalSrc, /setupAdminPassword/);
    assert.doesNotMatch(authPortalSrc, /verifyAdminOtpLogin/);
    assert.match(adminAccessModalSrc, /if\s*\(!isOpen\s*\|\|\s*!userIsAdmin\)\s*return\s*null/);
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

  const readBackup = (rel: string) => {
    const full = path.join(ROOT, rel);
    return fs.existsSync(full) ? fs.readFileSync(full, 'utf-8') : null;
  };
  const restoreBackup = (rel: string, content: string | null) => {
    const full = path.join(ROOT, rel);
    if (content === null) {
      if (fs.existsSync(full)) fs.unlinkSync(full);
    } else {
      fs.writeFileSync(full, content, 'utf-8');
    }
  };

  const usersBackup = readBackup('data/users.json');
  const sessionsBackup = readBackup('data/sessions.json');
  const auditBackup = readBackup('data/security_audit_events.json');
  const adminSetupBackup = readBackup('data/admin_setup.json');

  try {
    await checkAsync('Server #6: First-run admin setup only permits registered mobile when unclaimed, rejects arbitrary mobiles, and authenticated Admin promotes by mobile', async () => {
      if (fs.existsSync(path.join(ROOT, 'data/admin_setup.json'))) {
        fs.unlinkSync(path.join(ROOT, 'data/admin_setup.json'));
      }

      const statusRes = await fetch(`${baseUrl}/api/auth/admin/setup-status`);
      assert.equal(statusRes.status, 200);
      const statusData = await statusRes.json();
      assert.equal(statusData.success, true);
      assert.equal(statusData.showAdminSetupToRegularUsers, false);
      assert.equal(statusData.adminOtpRequired, false);

      // Unauthenticated open claim attempt for non-registered mobile MUST fail closed (403)
      const blockedSetupRes = await fetch(`${baseUrl}/api/auth/admin/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '0321 5550011', password: 'AnyPassword999!' }),
      });
      assert.equal(blockedSetupRes.status, 403);
      const blockedSetupData = await blockedSetupRes.json();
      assert.ok(blockedSetupData.code === 'ADMIN_MOBILE_MISMATCH' || blockedSetupData.code === 'ADMIN_SETUP_LOCKED');

      // Authenticated Owner promotes a mobile account cleanly via /api/admin/users/promote-mobile
      const promoteRes = await fetch(`${baseUrl}/api/admin/users/promote-mobile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({
          phone: '0321 5550033',
          name: 'Promoted Mobile Admin',
          password: 'SecondAdminPass9!',
        }),
      });
      assert.equal(promoteRes.status, 201);
      const promoteData = await promoteRes.json();
      assert.equal(promoteData.user.isAppAdmin, true);
      assert.equal(promoteData.user.localMobile, '03215550033');

      // Passwordless mobile-quick must now block the promoted mobile App Admin
      const quickBlockedRes = await fetch(`${baseUrl}/api/auth/mobile-quick`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '03215550033' }),
      });
      assert.equal(quickBlockedRes.status, 403);
      const quickBlockedData = await quickBlockedRes.json();
      assert.equal(quickBlockedData.code, 'PASSWORD_LOGIN_REQUIRED');

      // Reject non-admin calling promote-mobile
      const nonAdminQuick = await fetch(`${baseUrl}/api/auth/mobile-quick`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '0321 5550044' }),
      });
      const nonAdminData = await nonAdminQuick.json();
      const nonAdminPromote = await fetch(`${baseUrl}/api/admin/users/promote-mobile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${nonAdminData.token}`,
        },
        body: JSON.stringify({ phone: '0321 5550055', password: 'SneakyPass99!' }),
      });
      assert.equal(nonAdminPromote.status, 403);
    });

    await checkAsync('Server #7: Hierarchical Admin Lineage — Promote regular users while strictly blocking later admins from modifying/deleting earlier/creator admins', async () => {
      restoreBackup('data/users.json', usersBackup);
      restoreBackup('data/sessions.json', sessionsBackup);

      // Re-authenticate Owner (Seeded Root Admin)
      const ownerLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'imranfahad200@gmail.com', password: 'criccoach123' }),
      });
      assert.equal(ownerLoginRes.status, 200);
      const ownerData = await ownerLoginRes.json();
      const founderUser = ownerData.user;
      const founderToken = ownerData.token;

      // 1. Register Regular User A, Regular User B, Regular User C
      const regARes = await fetch(`${baseUrl}/api/auth/mobile-quick`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '0331 1110002', name: 'Junior Admin A' }),
      });
      const regAData = await regARes.json();
      const userAId = regAData.user.id;

      const regBRes = await fetch(`${baseUrl}/api/auth/mobile-quick`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '0331 1110003', name: 'Subordinate Admin B' }),
      });
      const regBData = await regBRes.json();
      const userBId = regBData.user.id;

      const regCRes = await fetch(`${baseUrl}/api/auth/mobile-quick`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '0331 1110004', name: 'Disposable User C' }),
      });
      const regCData = await regCRes.json();
      const userCId = regCData.user.id;

      // 2. Owner promotes Regular User A to App Admin
      const promARes = await fetch(`${baseUrl}/api/admin/users/${userAId}/permissions`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${founderToken}`,
        },
        body: JSON.stringify({
          role: 'super_admin',
          isAppAdmin: true,
          appAdminLevel: 'SYSTEM_ADMIN',
          initialAdminPassword: 'AdminAPass999!',
        }),
      });
      assert.equal(promARes.status, 200);
      const promAData = await promARes.json();
      assert.equal(promAData.user.isAppAdmin, true);
      assert.equal(promAData.user.promotedByUserId, founderUser.id);

      // Sign in as Junior Admin A
      const loginARes = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: '03311110002', password: 'AdminAPass999!' }),
      });
      assert.equal(loginARes.status, 200);
      const loginAData = await loginARes.json();
      const tokenA = loginAData.token;

      // 3. Junior Admin A CAN promote Regular User B to App Admin
      const promBRes = await fetch(`${baseUrl}/api/admin/users/${userBId}/permissions`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({
          role: 'super_admin',
          isAppAdmin: true,
          appAdminLevel: 'OPERATIONS_ADMIN',
          initialAdminPassword: 'AdminBPass999!',
        }),
      });
      assert.equal(promBRes.status, 200);
      const promBData = await promBRes.json();
      assert.equal(promBData.user.promotedByUserId, userAId);

      // Sign in as Subordinate Admin B
      const loginBRes = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: '03311110003', password: 'AdminBPass999!' }),
      });
      assert.equal(loginBRes.status, 200);
      const loginBData = await loginBRes.json();
      const tokenB = loginBData.token;

      // 4. CRITICAL CHECK: Junior Admin A & Subordinate Admin B CANNOT modify, demote, suspend, or delete Root Owner or Registered Mobile Admin!
      for (const badToken of [tokenA, tokenB]) {
        const demoteFounder = await fetch(`${baseUrl}/api/admin/users/${founderUser.id}/permissions`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${badToken}` },
          body: JSON.stringify({ role: 'player', isAppAdmin: false, appAdminLevel: 'NONE' }),
        });
        assert.ok(demoteFounder.status === 400 || demoteFounder.status === 403);

        const demoteMobileRoot = await fetch(`${baseUrl}/api/admin/users/usr_cricsphere_mobile_admin/permissions`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${badToken}` },
          body: JSON.stringify({ role: 'player', isAppAdmin: false, appAdminLevel: 'NONE' }),
        });
        assert.equal(demoteMobileRoot.status, 403);

        const deleteMobileRoot = await fetch(`${baseUrl}/api/admin/users/usr_cricsphere_mobile_admin`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${badToken}` },
        });
        assert.equal(deleteMobileRoot.status, 403);
      }

      // 5. CRITICAL CHECK: Subordinate Admin B CANNOT modify, suspend, or delete Admin A (who appointed B)!
      const demoteParentA = await fetch(`${baseUrl}/api/admin/users/${userAId}/permissions`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
        body: JSON.stringify({ role: 'player', isAppAdmin: false }),
      });
      assert.equal(demoteParentA.status, 403);
      const demoteParentData = await demoteParentA.json();
      assert.equal(demoteParentData.code, 'CREATOR_ADMIN_PROTECTED');

      const deleteParentA = await fetch(`${baseUrl}/api/admin/users/${userAId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${tokenB}` },
      });
      assert.equal(deleteParentA.status, 403);

      // 6. Junior Admin A CAN manage/delete Regular User C and Subordinate Admin B (whom A created)
      const deleteUserC = await fetch(`${baseUrl}/api/admin/users/${userCId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      assert.equal(deleteUserC.status, 200);

      const deleteSubB = await fetch(`${baseUrl}/api/admin/users/${userBId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      assert.equal(deleteSubB.status, 200);

      // 7. Founder CAN demote/delete Junior Admin A
      const deleteSubA = await fetch(`${baseUrl}/api/admin/users/${userAId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${founderToken}` },
      });
      assert.equal(deleteSubA.status, 200);
    });
  } finally {
    restoreBackup('data/users.json', usersBackup);
    restoreBackup('data/sessions.json', sessionsBackup);
    restoreBackup('data/security_audit_events.json', auditBackup);
    restoreBackup('data/admin_setup.json', adminSetupBackup);
  }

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
