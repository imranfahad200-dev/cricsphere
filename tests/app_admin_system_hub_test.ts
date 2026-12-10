import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  canAccessAdminHub,
  canAccessFunctionTarget,
  isAppAdmin,
} from '../src/utils/rbac';
import type { UserAccount } from '../src/types';

const ROOT = process.cwd();
const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';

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

function readBackup(relPath: string): string | null {
  const full = path.join(ROOT, relPath);
  return fs.existsSync(full) ? fs.readFileSync(full, 'utf-8') : null;
}

function restoreBackup(relPath: string, content: string | null) {
  const full = path.join(ROOT, relPath);
  if (content === null) {
    if (fs.existsSync(full)) fs.unlinkSync(full);
  } else {
    fs.writeFileSync(full, content, 'utf-8');
  }
}

async function main() {
  console.log('================================================================');
  console.log('CRICSPHERE — UNIFIED APP ADMIN CONTROL SYSTEM TEST SUITE');
  console.log('================================================================\n');

  const regularPlayer: UserAccount = {
    id: 'usr_player_1',
    name: 'Player One',
    email: 'player1@cricsphere.local',
    role: 'player',
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  const coachUser: UserAccount = {
    id: 'usr_coach_1',
    name: 'Coach One',
    email: 'coach1@cricsphere.local',
    role: 'coach',
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  const boardAdmin: UserAccount = {
    id: 'usr_board_1',
    name: 'Board Official',
    email: 'board@cricsphere.local',
    role: 'board_admin',
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  const unverifiedRoleAdmin: UserAccount = {
    id: 'usr_fake_admin',
    name: 'Fake Admin',
    email: 'fake@cricsphere.local',
    role: 'admin',
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  const mobileAppAdmin: UserAccount = {
    id: 'usr_cricsphere_mobile_admin',
    name: 'Mobile Admin',
    email: 'admin.03026527624@cricsphere.local',
    localMobile: '03026527624',
    role: 'super_admin',
    isAppAdmin: true,
    appAdminLevel: 'SUPER_APP_ADMIN',
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  // 1. Frontend RBAC Strict Separation
  check('RBAC #1: Non-admins, board_admins, and guests are strictly denied Admin Hub access', () => {
    for (const actor of [null, regularPlayer, coachUser, boardAdmin, unverifiedRoleAdmin]) {
      assert.equal(isAppAdmin(actor), false);
      assert.equal(canAccessAdminHub(actor), false);
      const hubAccess = canAccessFunctionTarget(actor, 'admin_hub');
      assert.equal(hubAccess.allowed, false);
      assert.equal(hubAccess.requiresAdmin, true);

      const aliasAccess = canAccessFunctionTarget(actor, 'admin');
      assert.equal(aliasAccess.allowed, false);
      assert.equal(aliasAccess.requiresAdmin, true);
    }

    assert.equal(canAccessAdminHub(mobileAppAdmin), true);
    assert.equal(canAccessFunctionTarget(mobileAppAdmin, 'admin_hub').allowed, true);
  });

  // 2. UI Gating Invariants
  check('UI #1: Zero non-admin Admin Setup prompts leak in Home, MoreDrawer, Navbar, or App shell', () => {
    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf-8');
    const homeSrc = fs.readFileSync(path.join(ROOT, 'src/components/home/HomeDashboardView.tsx'), 'utf-8');
    const moreSrc = fs.readFileSync(path.join(ROOT, 'src/components/more/MoreDrawerModal.tsx'), 'utf-8');
    const navSrc = fs.readFileSync(path.join(ROOT, 'src/components/Navbar.tsx'), 'utf-8');

    for (const src of [appSrc, homeSrc, moreSrc, navSrc]) {
      assert.doesNotMatch(src, /canClaimAdminSetup/);
      assert.doesNotMatch(src, /Admin Access &amp; Setup|Admin Access & Setup/);
    }
    assert.doesNotMatch(homeSrc, /App Admin Controls Hidden/);
    assert.match(appSrc, /currentView === 'admin_hub' && canAccessAdminHub\(currentUser\)/);
  });

  check('UI #2: AppAdminHubView fails closed cleanly and AdminPaymentDashboardModal avoids window.alert', () => {
    const hubSrc = fs.readFileSync(path.join(ROOT, 'src/components/admin/AppAdminHubView.tsx'), 'utf-8');
    const payModalSrc = fs.readFileSync(path.join(ROOT, 'src/components/payment/AdminPaymentDashboardModal.tsx'), 'utf-8');

    assert.match(hubSrc, /const userIsAdmin = isAppAdmin\(user\)/);
    assert.match(hubSrc, /if\s*\(!userIsAdmin\)/);
    assert.doesNotMatch(hubSrc, /\balert\s*\(/);
    assert.doesNotMatch(payModalSrc, /\balert\s*\(/);
    assert.match(payModalSrc, /actionBanner/);
  });

  // 3. Live Server Checks
  const ping = await fetch(`${BASE_URL}/api/health`);
  assert.equal(ping.ok, true, 'Server must be running on port 3000');

  const backups = [
    'data/users.json',
    'data/sessions.json',
    'data/security_audit_events.json',
    'data/admin_setup.json',
    'data/app_global_settings.json',
    'data/app_global_settings.backup.json',
  ].map((rel) => ({ rel, content: readBackup(rel) }));

  try {
    await checkAsync('Server #1: Unauthenticated callers get 401 from /api/admin/system/overview & theme mutations', async () => {
      const ov = await fetch(`${BASE_URL}/api/admin/system/overview`);
      assert.equal(ov.status, 401);

      const th = await fetch(`${BASE_URL}/api/app/config/theme`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ themeId: 'classic_emerald' }),
      });
      assert.equal(th.status, 401);
    });

    await checkAsync('Server #2: Regular mobile users get 403 from /api/admin/system/overview, security overview, payment admin, and theme mutations', async () => {
      const regRes = await fetch(`${BASE_URL}/api/auth/mobile-quick`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '03441122399', name: 'Regular Tester' }),
      });
      assert.equal(regRes.status, 201);
      const regData = await regRes.json();
      const headers = { Authorization: `Bearer ${regData.token}` };

      const ov = await fetch(`${BASE_URL}/api/admin/system/overview`, { headers });
      assert.equal(ov.status, 403);

      const adminUsers = await fetch(`${BASE_URL}/api/admin/users`, { headers });
      assert.equal(adminUsers.status, 403);

      const secOv = await fetch(`${BASE_URL}/api/security/overview`, { headers });
      assert.equal(secOv.status, 200);
      const secData = await secOv.json();
      assert.equal(secData.overview.isAppAdmin, false);

      const payOv = await fetch(`${BASE_URL}/api/admin/payments/overview`, { headers });
      assert.equal(payOv.status, 403);

      const th = await fetch(`${BASE_URL}/api/app/config/theme`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ themeId: 'clean_light' }),
      });
      assert.equal(th.status, 403);
    });

    await checkAsync('Server #3: Registered mobile App Admin (03026527624) receives complete 200 /api/admin/system/overview & mutates theme', async () => {
      restoreBackup('data/admin_setup.json', null);
      const setupRes = await fetch(`${BASE_URL}/api/auth/admin/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '03026527624', password: 'SimpleAdminHub2026!' }),
      });
      assert.equal(setupRes.status, 201);
      const setupData = await setupRes.json();
      const headers = { Authorization: `Bearer ${setupData.token}` };

      const ovRes = await fetch(`${BASE_URL}/api/admin/system/overview`, { headers });
      assert.equal(ovRes.status, 200);
      const ov = await ovRes.json();
      assert.equal(ov.success, true);
      assert.equal(ov.adminIdentity.localMobile, '03026527624');
      assert.equal(ov.adminIdentity.isAppAdmin, true);
      assert.ok(ov.usersSummary.totalUsers >= 1);
      assert.ok(ov.usersSummary.adminUsersCount >= 1);
      assert.ok(ov.functionsSummary.total >= 17);
      assert.ok(typeof ov.paymentsSummary.totalRevenuePKR === 'number');
      assert.ok(typeof ov.adsSummary.totalCampaigns === 'number');
      assert.ok(ov.themeSummary.activeThemeId);
      assert.ok(Array.isArray(ov.securitySummary.recentEvents));

      const targetTheme = ov.themeSummary.activeThemeId === 'premium_dark' ? 'clean_light' : 'premium_dark';
      const thRes = await fetch(`${BASE_URL}/api/app/config/theme`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ themeId: targetTheme }),
      });
      assert.equal(thRes.status, 200);
      const thData = await thRes.json();
      assert.equal(thData.config.activeThemeId, targetTheme);
    });

    await checkAsync('Server #4: Owner (imranfahad200@gmail.com) accesses unified overview cleanly', async () => {
      const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'imranfahad200@gmail.com', password: 'criccoach123' }),
      });
      assert.equal(loginRes.status, 200);
      const loginData = await loginRes.json();
      const ovRes = await fetch(`${BASE_URL}/api/admin/system/overview`, {
        headers: { Authorization: `Bearer ${loginData.token}` },
      });
      assert.equal(ovRes.status, 200);
      const ov = await ovRes.json();
      assert.equal(ov.adminIdentity.isAppAdmin, true);
    });
  } finally {
    for (const item of backups) {
      restoreBackup(item.rel, item.content);
    }
  }

  console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Unhandled test failure:', err);
  process.exit(1);
});
