import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = 'http://127.0.0.1:3000';
const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILES = [
  'users.json',
  'sessions.json',
  'security_audit_events.json',
  'admin_setup.json',
  'trusted_devices.json',
];

function backupDataFiles(): Record<string, string | null> {
  const backups: Record<string, string | null> = {};
  for (const file of DATA_FILES) {
    const full = path.join(DATA_DIR, file);
    backups[file] = fs.existsSync(full) ? fs.readFileSync(full, 'utf-8') : null;
  }
  return backups;
}

function restoreDataFiles(backups: Record<string, string | null>): void {
  for (const [file, content] of Object.entries(backups)) {
    const full = path.join(DATA_DIR, file);
    if (content === null) {
      if (fs.existsSync(full)) fs.unlinkSync(full);
    } else {
      fs.writeFileSync(full, content, 'utf-8');
    }
  }
}

async function runTests() {
  const expectedAdminPass = process.env.TEST_ADMIN_PASS;
  assert.ok(expectedAdminPass && expectedAdminPass.length >= 6, 'TEST_ADMIN_PASS env var must be supplied to verify exclusive admin password.');

  const backups = backupDataFiles();
  let passed = 0;

  try {
    // 1. Static checks on AuthPortal.tsx and source hygiene (no plaintext admin secret in code)
    const authPortalSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/auth/AuthPortal.tsx'), 'utf-8');
    assert.ok(authPortalSrc.includes("useState<EntryView>('signup')"), 'AuthPortal must default to simple name signup view.');
    assert.ok(authPortalSrc.includes('id="auth-quick-name"'), 'AuthPortal must show prominent Name input.');
    assert.ok(!authPortalSrc.includes('admin_setup'), 'AuthPortal must not contain open admin_setup view.');

    const filesToScan = [
      path.join(process.cwd(), 'server.ts'),
      path.join(process.cwd(), 'src/components/auth/AuthPortal.tsx'),
      path.join(process.cwd(), 'src/services/authService.ts'),
      path.join(process.cwd(), 'tests/admin_fixed_password_and_name_signup_test.ts'),
    ];
    for (const filePath of filesToScan) {
      const text = fs.readFileSync(filePath, 'utf-8');
      assert.ok(!text.includes(expectedAdminPass), `Plaintext admin secret must never appear in ${path.basename(filePath)}`);
    }
    passed++;

    // 2. General user Name + Mobile signup succeeds with 201 and zero password needed
    const signupRes = await fetch(`${BASE_URL}/api/auth/quick-signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Usman Tariq', phone: '03112233445' }),
    });
    const signupJson: any = await signupRes.json();
    assert.equal(signupRes.status, 201);
    assert.equal(signupJson.success, true);
    assert.equal(signupJson.user.name, 'Usman Tariq');
    assert.equal(signupJson.user.role, 'user');
    assert.equal(signupJson.user.isAppAdmin, false);
    assert.equal(signupJson.user.authProvider, 'name_signup');
    assert.ok(signupJson.token, 'Name signup must issue persistent session token.');

    // Verify persistent session works seamlessly without logging in again
    const sessionRes = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${signupJson.token}` },
    });
    const sessionJson: any = await sessionRes.json();
    assert.equal(sessionRes.status, 200);
    assert.equal(sessionJson.user.name, 'Usman Tariq');
    assert.equal(sessionJson.user.isAppAdmin, false);
    passed++;

    // 3. Name-only signup rejects missing or 1-char name
    const badNameRes = await fetch(`${BASE_URL}/api/auth/quick-signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A' }),
    });
    const badNameJson: any = await badNameRes.json();
    assert.equal(badNameRes.status, 400);
    assert.equal(badNameJson.code, 'NAME_REQUIRED');
    passed++;

    // 4. Name-only & mobile-quick signup block App Admin mobile 03026527624
    const quickAdminRes = await fetch(`${BASE_URL}/api/auth/quick-signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Fake Admin', phone: '03026527624' }),
    });
    const quickAdminJson: any = await quickAdminRes.json();
    assert.equal(quickAdminRes.status, 403);
    assert.equal(quickAdminJson.code, 'PASSWORD_LOGIN_REQUIRED');

    const mobileAdminRes = await fetch(`${BASE_URL}/api/auth/mobile-quick`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '03026527624' }),
    });
    const mobileAdminJson: any = await mobileAdminRes.json();
    assert.equal(mobileAdminRes.status, 403);
    assert.equal(mobileAdminJson.code, 'PASSWORD_LOGIN_REQUIRED');
    passed++;

    // 5. Open /api/auth/admin/setup is permanently locked (403 ADMIN_SETUP_LOCKED)
    const setupRes = await fetch(`${BASE_URL}/api/auth/admin/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '03026527624', password: 'arbitraryPassword123' }),
    });
    const setupJson: any = await setupRes.json();
    assert.equal(setupRes.status, 403);
    assert.equal(setupJson.code, 'ADMIN_SETUP_LOCKED');

    // Setup status must report claimed & passwordConfigured
    const setupStatusRes = await fetch(`${BASE_URL}/api/auth/admin/setup-status`);
    const setupStatusJson: any = await setupStatusRes.json();
    assert.equal(setupStatusRes.status, 200);
    assert.equal(setupStatusJson.claimed, true);
    assert.equal(setupStatusJson.requiresFirstRunSetup, false);
    assert.equal(setupStatusJson.passwordConfigured, true);
    passed++;

    // 6. SMS recovery cannot reset App Admin password
    const recRes = await fetch(`${BASE_URL}/api/auth/recover-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '03026527624', verificationToken: 'fake-token', newPassword: 'newPassword123' }),
    });
    const recJson: any = await recRes.json();
    assert.equal(recRes.status, 403);
    assert.equal(recJson.code, 'ADMIN_RECOVERY_BLOCKED');
    passed++;

    // 7. App Admin login (03026527624) REJECTS every wrong password with 401
    const wrongPasswords = ['123456', 'criccoach123', 'WrongAdmin99', expectedAdminPass.toLowerCase()];
    for (const badPwd of wrongPasswords) {
      const badLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: '03026527624', password: badPwd }),
      });
      const badLoginJson: any = await badLoginRes.json();
      assert.equal(badLoginRes.status, 401, `Wrong password "${badPwd}" must return 401`);
      assert.equal(badLoginJson.code, 'INVALID_CREDENTIALS');
    }
    passed++;

    // 8. App Admin login (0302 6527624 with space) SUCCEEDS ONLY with exact server-hashed password
    const goodLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: '0302 6527624', password: expectedAdminPass }),
    });
    const goodLoginJson: any = await goodLoginRes.json();
    assert.equal(goodLoginRes.status, 200);
    assert.equal(goodLoginJson.success, true);
    assert.equal(goodLoginJson.user.isAppAdmin, true);
    assert.equal(goodLoginJson.user.role, 'super_admin');
    assert.equal(goodLoginJson.user.localMobile, '03026527624');
    passed++;

    console.log(`ALL ${passed} ADMIN FIXED PASSWORD & NAME SIGNUP TESTS PASSED!`);
  } finally {
    restoreDataFiles(backups);
  }
}

runTests().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
