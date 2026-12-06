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

  check('Client #3: AdminAccessModal & AuthPortal expose easy Admin Access without hardcoded credentials or banned labels', () => {
    const adminAccessModalSrc = fs.readFileSync(path.join(ROOT, 'src/components/auth/AdminAccessModal.tsx'), 'utf-8');
    const authPortalSrc = fs.readFileSync(path.join(ROOT, 'src/components/auth/AuthPortal.tsx'), 'utf-8');
    const homeDashboardSrc = fs.readFileSync(path.join(ROOT, 'src/components/home/HomeDashboardView.tsx'), 'utf-8');
    assert.doesNotMatch(adminAccessModalSrc, /criccoach123/);
    assert.doesNotMatch(adminAccessModalSrc, /App Administrator Sign In/);
    assert.doesNotMatch(adminAccessModalSrc, /login\(['"](imranfahad200@gmail\.com|admin@cricsphere\.com)['"]/);
    assert.match(authPortalSrc, /claimAdminSetup/);
    assert.match(homeDashboardSrc, /Admin Access &amp; Setup/);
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
    await checkAsync('Server #6: Mobile App Admin creation/claim unlocks admin functions cleanly & locks second claim fail-closed', async () => {
      // Simulate fresh unclaimed setup state
      if (fs.existsSync(path.join(ROOT, 'data/admin_setup.json'))) {
        fs.unlinkSync(path.join(ROOT, 'data/admin_setup.json'));
      }

      const statusRes = await fetch(`${baseUrl}/api/auth/admin/setup-status`);
      assert.equal(statusRes.status, 200);
      const statusData = await statusRes.json();
      assert.equal(statusData.success, true);
      assert.equal(statusData.claimed, false);
      assert.equal(statusData.canClaimOpenSetup, true);

      // Reject short password (<8 chars)
      const weakRes = await fetch(`${baseUrl}/api/auth/admin/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '0321 5550011', password: 'short' }),
      });
      assert.equal(weakRes.status, 400);

      // Valid first-run mobile admin setup creates SUPER_APP_ADMIN and locks setup
      const setupRes = await fetch(`${baseUrl}/api/auth/admin/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: '0321 5550011',
          name: 'Mobile Club Owner',
          password: 'AdminPass999!',
        }),
      });
      assert.equal(setupRes.status, 201);
      const setupData = await setupRes.json();
      assert.equal(setupData.user.isAppAdmin, true);
      assert.equal(setupData.user.role, 'super_admin');
      assert.equal(setupData.user.localMobile, '03215550011');
      assert.ok(setupData.user.stepUpActiveUntil);
      assert.ok(setupData.token);

      // Passwordless mobile-quick must now block the promoted mobile App Admin
      const quickBlockedRes = await fetch(`${baseUrl}/api/auth/mobile-quick`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '03215550011' }),
      });
      assert.equal(quickBlockedRes.status, 403);
      const quickBlockedData = await quickBlockedRes.json();
      assert.equal(quickBlockedData.code, 'PASSWORD_LOGIN_REQUIRED');

      // Second unauthenticated claim must fail closed (403 ADMIN_SETUP_LOCKED)
      const secondClaimRes = await fetch(`${baseUrl}/api/auth/admin/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: '0321 5550022',
          password: 'AnotherPass999!',
        }),
      });
      assert.equal(secondClaimRes.status, 403);
      const secondClaimData = await secondClaimRes.json();
      assert.equal(secondClaimData.code, 'ADMIN_SETUP_LOCKED');

      // Existing App Admin promotes a second mobile number cleanly via /api/admin/users/promote-mobile
      const promoteRes = await fetch(`${baseUrl}/api/admin/users/promote-mobile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${setupData.token}`,
        },
        body: JSON.stringify({
          phone: '0321 5550033',
          name: 'Second Admin',
          password: 'SecondAdminPass9!',
        }),
      });
      assert.equal(promoteRes.status, 201);
      const promoteData = await promoteRes.json();
      assert.equal(promoteData.user.isAppAdmin, true);
      assert.equal(promoteData.user.localMobile, '03215550033');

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

      // Cleanup temporary admin claim test state before next assertion
      if (fs.existsSync(path.join(ROOT, 'data/admin_setup.json'))) {
        fs.unlinkSync(path.join(ROOT, 'data/admin_setup.json'));
      }
      restoreBackup('data/users.json', usersBackup);
      restoreBackup('data/sessions.json', sessionsBackup);

      // Authenticated standard mobile user can upgrade their own account during unclaimed open setup
      const selfUserQuick = await fetch(`${baseUrl}/api/auth/mobile-quick`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '0322 4445566', name: 'Regular Creator' }),
      });
      assert.equal(selfUserQuick.status, 201);
      const selfUserData = await selfUserQuick.json();
      assert.equal(selfUserData.user.isAppAdmin, false);

      const selfUpgradeRes = await fetch(`${baseUrl}/api/auth/admin/setup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${selfUserData.token}`,
        },
        body: JSON.stringify({
          phone: '0322 4445566',
          password: 'UpgradedAdminPass9!',
        }),
      });
      assert.equal(selfUpgradeRes.status, 201);
      const selfUpgradeData = await selfUpgradeRes.json();
      assert.equal(selfUpgradeData.user.id, selfUserData.user.id);
      assert.equal(selfUpgradeData.user.isAppAdmin, true);
      assert.equal(selfUpgradeData.user.role, 'super_admin');
      assert.equal(selfUpgradeData.user.isRootAdmin, true);
      assert.equal(selfUpgradeData.user.adminDepth, 1);

      // Once claimed, setup-status reports showAdminSetupToRegularUsers=false & claimed=true
      const lockedStatusRes = await fetch(`${baseUrl}/api/auth/admin/setup-status`);
      const lockedStatusData = await lockedStatusRes.json();
      assert.equal(lockedStatusData.claimed, true);
      assert.equal(lockedStatusData.canClaimOpenSetup, false);
      assert.equal(lockedStatusData.showAdminSetupToRegularUsers, false);

      // Even the admin themselves cannot call /api/auth/admin/setup again
      const repeatSetupByAdminRes = await fetch(`${baseUrl}/api/auth/admin/setup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${selfUpgradeData.token}`,
        },
        body: JSON.stringify({
          phone: '0322 4445577',
          password: 'SecondRootPass99!',
        }),
      });
      assert.equal(repeatSetupByAdminRes.status, 403);
      const repeatSetupData = await repeatSetupByAdminRes.json();
      assert.equal(repeatSetupData.code, 'ADMIN_SETUP_LOCKED');
    });

    await checkAsync('Server #7: Hierarchical Admin Lineage — Promote regular users while strictly blocking later admins from modifying/deleting earlier/creator admins', async () => {
      if (fs.existsSync(path.join(ROOT, 'data/admin_setup.json'))) {
        fs.unlinkSync(path.join(ROOT, 'data/admin_setup.json'));
      }
      restoreBackup('data/users.json', usersBackup);
      restoreBackup('data/sessions.json', sessionsBackup);

      // 1. Claim Founding App Admin (Depth 1, Seq 1)
      const founderRes = await fetch(`${baseUrl}/api/auth/admin/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: '0331 1110001',
          name: 'Founder Admin',
          password: 'FounderPass999!',
        }),
      });
      assert.equal(founderRes.status, 201);
      const founderData = await founderRes.json();
      const founderUser = founderData.user;
      const founderToken = founderData.token;
      assert.equal(founderUser.adminDepth, 1);
      assert.equal(founderUser.adminSequence, 1);
      assert.equal(founderUser.isRootAdmin, true);

      // 2. Register Regular User A (passwordless mobile) & Regular User B & Regular User C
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

      // 3. Founder promotes Regular User A to App Admin (Depth 2, Seq 2, promotedBy Founder)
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
      assert.equal(promAData.user.adminDepth, 2);
      assert.equal(promAData.user.adminSequence, 2);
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

      // 4. Junior Admin A CAN promote Regular User B to App Admin (Depth 3, Seq 3, promotedBy A)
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
      assert.equal(promBData.user.adminDepth, 3);
      assert.equal(promBData.user.adminSequence, 3);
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

      // 5. CRITICAL CHECK: Junior Admin A & Subordinate Admin B CANNOT modify, demote, suspend, overwrite, or delete Founder Admin!
      for (const badToken of [tokenA, tokenB]) {
        const demoteFounder = await fetch(`${baseUrl}/api/admin/users/${founderUser.id}/permissions`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${badToken}` },
          body: JSON.stringify({ role: 'player', isAppAdmin: false, appAdminLevel: 'NONE' }),
        });
        assert.equal(demoteFounder.status, 403);

        const suspendFounder = await fetch(`${baseUrl}/api/admin/users/${founderUser.id}/status`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${badToken}` },
          body: JSON.stringify({ accountStatus: 'SUSPENDED' }),
        });
        assert.equal(suspendFounder.status, 403);

        const deleteFounder = await fetch(`${baseUrl}/api/admin/users/${founderUser.id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${badToken}` },
        });
        assert.equal(deleteFounder.status, 403);

        const overwriteFounderMobile = await fetch(`${baseUrl}/api/admin/users/promote-mobile`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${badToken}` },
          body: JSON.stringify({ phone: '0331 1110001', password: 'HijackedPassword9!' }),
        });
        assert.equal(overwriteFounderMobile.status, 403);
      }

      // 6. CRITICAL CHECK: Subordinate Admin B (Depth 3) CANNOT modify, suspend, or delete Admin A (who appointed B)!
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

      // 7. Junior Admin A CAN manage/delete Regular User C and Subordinate Admin B (whom A created)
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

      // 8. Founder CAN demote/delete Junior Admin A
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
