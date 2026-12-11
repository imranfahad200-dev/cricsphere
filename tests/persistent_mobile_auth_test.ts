import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = 'http://127.0.0.1:3000';
const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILES = [
  'users.json',
  'sessions.json',
  'security_audit_events.json',
  'trusted_devices.json',
  'cricket_matches.json',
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

function checkStaticRequirements() {
  const portalSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/auth/AuthPortal.tsx'), 'utf-8');
  assert.ok(portalSrc.includes('id="auth-quick-name"'), 'AuthPortal must have required Name field');
  assert.ok(portalSrc.includes('id="auth-quick-phone"'), 'AuthPortal must have required Mobile Number field');
  assert.ok(portalSrc.includes('id="auth-returning-phone"'), 'AuthPortal must have Mobile-only Sign In field for reinstalls');
  assert.ok(!portalSrc.includes('Mobile Number (Optional)'), 'Phone number must NOT be optional at signup');

  const authSvcSrc = fs.readFileSync(path.join(process.cwd(), 'src/services/authService.ts'), 'utf-8');
  assert.ok(authSvcSrc.includes('loginByMobile'), 'authService must implement loginByMobile');
  assert.ok(authSvcSrc.includes('reestablishStandardUserSession'), 'authService must silently keep standard users logged in');
  assert.doesNotMatch(
    authSvcSrc,
    /localStorage\.setItem\([^)]*(authToken|Bearer|passwordHash)/i,
    'authService must never write authToken or secrets to localStorage'
  );
  console.log('✓ Static UI & token-hygiene checks passed');
}

async function testClientPersistenceAcrossRefreshFailures() {
  // Minimal DOM/Storage shims for client authService test
  const memStorage = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (k: string) => memStorage.get(k) ?? null,
    setItem: (k: string, v: string) => memStorage.set(k, String(v)),
    removeItem: (k: string) => memStorage.delete(k),
    clear: () => memStorage.clear(),
  };
  (globalThis as any).sessionStorage = {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
    clear: () => {},
  };
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { onLine: true, userAgent: 'CricSpherePersistTest/1.0', language: 'en-US', platform: 'Linux' },
  });
  (globalThis as any).window = {
    location: { origin: 'http://127.0.0.1:3000', search: '' },
    screen: { width: 390, height: 844 },
  };

  const { authService } = await import('../src/services/authService');

  // 1. Validate quickNameSignup rejects missing mobile number
  await assert.rejects(
    () => authService.quickNameSignup('Hamza Khan', ''),
    /Mobile number is required/i,
    'quickNameSignup must require mobile number'
  );

  // 2. Sign up with Name + Mobile, then simulate app reopen where /api/auth/refresh returns 401
  let refreshCallCount = 0;
  let relinkCallCount = 0;
  const origFetch = globalThis.fetch;
  (globalThis as any).fetch = async (url: string, init?: RequestInit) => {
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    if (url === '/api/auth/quick-signup') {
      if (refreshCallCount > 0) relinkCallCount++;
      return new Response(
        JSON.stringify({
          success: true,
          isNewUser: relinkCallCount === 0,
          user: {
            id: 'usr_perm_hamza',
            name: 'Hamza Khan',
            phone: body.phone,
            normalizedPhone: '+923005556677',
            localMobile: '03005556677',
            role: 'user',
            isAppAdmin: false,
            authProvider: 'name_signup',
          },
          token: 'ephemeral_tok_1',
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (url === '/api/auth/refresh') {
      refreshCallCount++;
      return new Response(JSON.stringify({ error: 'Cookie missing' }), { status: 401 });
    }
    return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
  };

  try {
    const res = await authService.quickNameSignup('Hamza Khan', '03005556677');
    assert.equal(res.user.name, 'Hamza Khan');
    assert.equal(res.user.localMobile, '03005556677');

    // Simulate cookie lost / app restart -> validateSession MUST NOT wipe profile or log out user
    const restored = await authService.validateSession();
    assert.ok(restored, 'Returning user must remain logged in even if session cookie returned 401');
    assert.equal(restored?.name, 'Hamza Khan');
    assert.equal(restored?.localMobile, '03005556677');
    assert.ok(relinkCallCount >= 1, 'validateSession should silently re-establish session via saved mobile');

    // Ensure cached profile never stores authToken or admin privilege
    const rawCached = memStorage.get('cricsphere_offline_profile_v1') || '';
    assert.ok(rawCached.includes('03005556677'));
    assert.doesNotMatch(rawCached, /ephemeral_tok_1|authToken|super_admin/i);

    console.log('✓ Client persistent stay-logged-in resilience verified');
  } finally {
    globalThis.fetch = origFetch;
  }
}

async function testLiveServerEndpoints() {
  if (!process.argv.includes('--live-http')) return;
  const backups = backupDataFiles();
  try {
    const testPhone = '03459871234';

    // 1. Missing mobile on /api/auth/quick-signup is rejected with 400
    const noPhoneRes = await fetch(`${BASE_URL}/api/auth/quick-signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Bilal Ahmed' }),
    });
    const noPhoneJson: any = await noPhoneRes.json();
    assert.equal(noPhoneRes.status, 400);
    assert.equal(noPhoneJson.code, 'MOBILE_REQUIRED');

    // 2. Missing name on /api/auth/quick-signup is rejected with 400
    const noNameRes = await fetch(`${BASE_URL}/api/auth/quick-signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '', phone: testPhone }),
    });
    const noNameJson: any = await noNameRes.json();
    assert.equal(noNameRes.status, 400);
    assert.equal(noNameJson.code, 'NAME_REQUIRED');

    // 3. Create account with BOTH Name + Mobile
    const signupRes = await fetch(`${BASE_URL}/api/auth/quick-signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Bilal Ahmed', phone: testPhone }),
    });
    const signupJson: any = await signupRes.json();
    assert.equal(signupRes.status, 201);
    assert.equal(signupJson.user.name, 'Bilal Ahmed');
    assert.equal(signupJson.user.localMobile, testPhone);
    const createdUserId = signupJson.user.id;
    const token1 = signupJson.token;

    // 4. Save a match under this user's account
    const matchRes = await fetch(`${BASE_URL}/api/matches`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token1}`,
      },
      body: JSON.stringify({
        id: 'm_reinstall_persist_1',
        matchTitle: 'Karachi Kings vs Lahore Qalandars',
        format: 'T20',
        totalOvers: 20,
        status: 'Upcoming',
        teams: { A: { name: 'Karachi Kings', shortName: 'KK' }, B: { name: 'Lahore Qalandars', shortName: 'LQ' } },
      }),
    });
    assert.equal(matchRes.status, 201);

    // 5. Simulate APP REINSTALL: fresh client enters ONLY Mobile Number (requireExisting: true)
    const reinstallRes = await fetch(`${BASE_URL}/api/auth/mobile-quick`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '+92 345 9871234', requireExisting: true }),
    });
    const reinstallJson: any = await reinstallRes.json();
    assert.equal(reinstallRes.status, 200);
    assert.equal(reinstallJson.isNewUser, false);
    assert.equal(reinstallJson.user.id, createdUserId, 'Reinstall login must restore exact same account ID');
    assert.equal(reinstallJson.user.name, 'Bilal Ahmed', 'Reinstall login must preserve original account name');

    // 6. Calling quick-signup with same mobile & a different name must NEVER overwrite original account name
    const noOverwriteRes = await fetch(`${BASE_URL}/api/auth/quick-signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Different Name', phone: testPhone }),
    });
    const noOverwriteJson: any = await noOverwriteRes.json();
    assert.equal(noOverwriteRes.status, 200);
    assert.equal(noOverwriteJson.user.id, createdUserId);
    assert.equal(noOverwriteJson.user.name, 'Bilal Ahmed', 'Original signup name must be preserved permanently');

    // 7. Verify workspace data is restored for that mobile number
    const wsRes = await fetch(`${BASE_URL}/api/users/mobile/${testPhone}/workspace`, {
      headers: { Authorization: `Bearer ${reinstallJson.token}` },
    });
    const wsJson: any = await wsRes.json();
    assert.equal(wsRes.status, 200);
    assert.ok(
      wsJson.workspace.matches.some((m: any) => m.id === 'm_reinstall_persist_1'),
      'Saved match must be restored from user mobile workspace'
    );

    // 8. Unregistered mobile with requireExisting returns 404 ACCOUNT_NOT_FOUND
    const unknownRes = await fetch(`${BASE_URL}/api/auth/mobile-quick`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '03991112233', requireExisting: true }),
    });
    const unknownJson: any = await unknownRes.json();
    assert.equal(unknownRes.status, 404);
    assert.equal(unknownJson.code, 'ACCOUNT_NOT_FOUND');

    // 9. App Admin mobile strictly rejects passwordless mobile-quick login
    const adminBlock = await fetch(`${BASE_URL}/api/auth/mobile-quick`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '03026527624', requireExisting: true }),
    });
    const adminBlockJson: any = await adminBlock.json();
    assert.equal(adminBlock.status, 403);
    assert.equal(adminBlockJson.code, 'PASSWORD_LOGIN_REQUIRED');

    console.log('✓ Live HTTP persistent mobile account & reinstall recovery tests passed');
  } finally {
    restoreDataFiles(backups);
  }
}

(async () => {
  checkStaticRequirements();
  await testClientPersistenceAcrossRefreshFailures();
  await testLiveServerEndpoints();
  process.exit(0);
})().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
