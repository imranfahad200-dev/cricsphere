import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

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
  console.log('CRICSPHERE — PERSISTENT SESSION & TRUSTED DEVICE AUTO-RESUME TEST');
  console.log('================================================================\n');

  check('Static #1: No localStorage tokens stored in authService or trustedDeviceVault', () => {
    const authSrc = fs.readFileSync(path.join(ROOT, 'src/services/authService.ts'), 'utf-8');
    const vaultSrc = fs.readFileSync(path.join(ROOT, 'src/utils/trustedDeviceVault.ts'), 'utf-8');
    assert.doesNotMatch(authSrc, /localStorage\.setItem/);
    assert.doesNotMatch(vaultSrc, /(?:localStorage|sessionStorage)\.(?:getItem|setItem|removeItem|clear)|(?:localStorage|sessionStorage)\[/);
    assert.match(vaultSrc, /false, \/\/ Non-exportable private key/);
    assert.match(authSrc, /resumeWithTrustedDevice/);
  });

  const ping = await fetch(`${BASE_URL}/api/health`);
  assert.equal(ping.ok, true, 'Server must be running on port 3000');

  const usersBackup = readJsonOrNull('data/users.json');
  const sessionsBackup = readJsonOrNull('data/sessions.json');
  const devicesBackup = readJsonOrNull('data/trusted_devices.json');
  const otpsBackup = readJsonOrNull('data/auth_otps.json');
  const auditBackup = readJsonOrNull('data/security_audit_events.json');
  const adminSetupBackup = readJsonOrNull('data/admin_setup.json');

  try {
    let userToken = '';
    let userCookie = '';
    let userId = '';
    const deviceId = `dev_${crypto.randomBytes(12).toString('hex')}`;
    const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
    const publicKeyJwk = publicKey.export({ format: 'jwk' });

    await checkAsync('Test #1: Mobile signup issues 365-day HttpOnly Partitioned cookie', async () => {
      const res = await fetch(`${BASE_URL}/api/auth/mobile-quick`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-Proto': 'https',
          'X-Forwarded-For': '182.185.10.22',
        },
        body: JSON.stringify({ phone: '0315 2233445', name: 'Persistent Player' }),
      });
      assert.equal(res.status, 201);
      const data = await res.json();
      assert.equal(data.success, true);
      assert.equal(data.user.localMobile, '03152233445');
      userToken = data.token;
      userId = data.user.id;

      const setCookie = res.headers.get('set-cookie') || '';
      assert.match(setCookie, /cricsphere_session=/);
      assert.match(setCookie, /Max-Age=31536000/i);
      assert.match(setCookie, /Expires=/i);
      assert.match(setCookie, /HttpOnly/i);
      assert.match(setCookie, /SameSite=None/i);
      assert.match(setCookie, /Secure/i);
      assert.match(setCookie, /Partitioned/i);
      userCookie = setCookie.split(';')[0];
    });

    await checkAsync('Test #2: POST /api/auth/device/trust validates auth, origin, deviceId, and EC P-256 JWK', async () => {
      // Unauthenticated -> 401
      const unauthRes = await fetch(`${BASE_URL}/api/auth/device/trust`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({ deviceId, publicKeyJwk }),
      });
      assert.equal(unauthRes.status, 401);

      // Cross-origin cookie mutation without X-Requested-With -> 403
      const crossOriginRes = await fetch(`${BASE_URL}/api/auth/device/trust`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: userCookie,
          Origin: 'https://evil.example.com',
          Host: 'localhost:3000',
        },
        body: JSON.stringify({ deviceId, publicKeyJwk }),
      });
      assert.equal(crossOriginRes.status, 403);

      // Invalid JWK -> 400
      const badJwkRes = await fetch(`${BASE_URL}/api/auth/device/trust`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ deviceId, publicKeyJwk: { kty: 'RSA', crv: 'P-256' } }),
      });
      assert.equal(badJwkRes.status, 400);

      // Valid registration -> 201
      const okRes = await fetch(`${BASE_URL}/api/auth/device/trust`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
          'X-Requested-With': 'XMLHttpRequest',
          'X-Forwarded-For': '182.185.10.22',
        },
        body: JSON.stringify({
          deviceId,
          publicKeyJwk,
          deviceLabel: 'Android Mobile Device',
        }),
      });
      assert.equal(okRes.status, 201);
      const okData = await okRes.json();
      assert.equal(okData.success, true);
      assert.equal(okData.device.deviceId, deviceId);
      assert.equal(okData.device.registeredIp, '182.185.10.22');
      assert.equal(okData.device.lastIp, '182.185.10.22');
    });

    await checkAsync('Test #3: Challenge-response auto-resume works across mobile IP switches and rejects replay/invalid signatures', async () => {
      // Request challenge 1 and test bad signature rejection + single-use consumption
      const ch1Res = await fetch(`${BASE_URL}/api/auth/device/challenge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId }),
      });
      assert.equal(ch1Res.status, 200);
      const ch1 = await ch1Res.json();
      assert.ok(ch1.challengeId && ch1.nonce);

      const badResume = await fetch(`${BASE_URL}/api/auth/device/resume`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceId,
          challengeId: ch1.challengeId,
          signature: Buffer.from('invalid_signature_bytes').toString('base64'),
        }),
      });
      assert.equal(badResume.status, 401);
      const badData = await badResume.json();
      assert.equal(badData.code, 'INVALID_SIGNATURE');

      // Replaying failed ch1 with a valid signature MUST still fail (single-use deleted on first attempt)
      const validSigForCh1 = crypto
        .sign('sha256', Buffer.from(ch1.nonce, 'utf8'), { key: privateKey, dsaEncoding: 'ieee-p1363' })
        .toString('base64');
      const replayCh1 = await fetch(`${BASE_URL}/api/auth/device/resume`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceId,
          challengeId: ch1.challengeId,
          signature: validSigForCh1,
        }),
      });
      assert.equal(replayCh1.status, 401);
      assert.equal((await replayCh1.json()).code, 'CHALLENGE_INVALID');

      // Request fresh challenge 2 from a completely different mobile IP (e.g. Wi-Fi -> 4G switch)
      const ch2Res = await fetch(`${BASE_URL}/api/auth/device/challenge`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-For': '39.45.102.88',
        },
        body: JSON.stringify({ deviceId }),
      });
      assert.equal(ch2Res.status, 200);
      const ch2 = await ch2Res.json();

      const sig2 = crypto
        .sign('sha256', Buffer.from(ch2.nonce, 'utf8'), { key: privateKey, dsaEncoding: 'ieee-p1363' })
        .toString('base64');

      // Resume with NO cookie and NO Bearer token, simulating reopened app after cookie loss + IP change
      const resumeRes = await fetch(`${BASE_URL}/api/auth/device/resume`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-Proto': 'https',
          'X-Forwarded-For': '39.45.102.88',
        },
        body: JSON.stringify({
          deviceId,
          challengeId: ch2.challengeId,
          signature: sig2,
        }),
      });
      assert.equal(resumeRes.status, 200);
      const resumeData = await resumeRes.json();
      assert.equal(resumeData.success, true);
      assert.equal(resumeData.deviceTrusted, true);
      assert.equal(resumeData.user.id, userId);
      assert.equal(resumeData.user.localMobile, '03152233445');
      assert.ok(resumeData.token && resumeData.token.length >= 24);
      const newCookie = resumeRes.headers.get('set-cookie') || '';
      assert.match(newCookie, /cricsphere_session=/);
      assert.match(newCookie, /Max-Age=31536000/i);

      userToken = resumeData.token;
      userCookie = newCookie.split(';')[0];

      // GET /api/auth/devices shows updated lastIp while keeping registeredIp and hiding JWK
      const listRes = await fetch(`${BASE_URL}/api/auth/devices`, {
        headers: { Authorization: `Bearer ${userToken}` },
      });
      assert.equal(listRes.status, 200);
      const listData = await listRes.json();
      assert.equal(listData.devices.length, 1);
      assert.equal(listData.devices[0].registeredIp, '182.185.10.22');
      assert.equal(listData.devices[0].lastIp, '39.45.102.88');
      assert.equal(listData.devices[0].publicKeyJwk, undefined);
    });

    await checkAsync('Test #4: App Administrators are strictly blocked from silent trusted-device binding/resume', async () => {
      const ownerLogin = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'imranfahad200@gmail.com', password: 'criccoach123' }),
      });
      assert.equal(ownerLogin.status, 200);
      const ownerData = await ownerLogin.json();
      assert.equal(ownerData.user.isAppAdmin, true);

      const adminDevRes = await fetch(`${BASE_URL}/api/auth/device/trust`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerData.token}`,
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({
          deviceId: `dev_admin_${crypto.randomBytes(8).toString('hex')}`,
          publicKeyJwk,
        }),
      });
      assert.equal(adminDevRes.status, 403);
      assert.equal((await adminDevRes.json()).code, 'ADMIN_DEVICE_RESUME_DISABLED');

      // Mobile admin 03026527624 authenticates via simple direct setup/login and is still blocked from silent device trust
      const adminSetupRes = await fetch(`${BASE_URL}/api/auth/admin/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '03026527624', password: 'SimpleAdminPass99' }),
      });
      assert.equal(adminSetupRes.status, 201);
      const adminData = await adminSetupRes.json();

      const mobileAdminTrustRes = await fetch(`${BASE_URL}/api/auth/device/trust`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminData.token}`,
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({
          deviceId: `dev_madmin_${crypto.randomBytes(8).toString('hex')}`,
          publicKeyJwk,
        }),
      });
      assert.equal(mobileAdminTrustRes.status, 403);
      assert.equal((await mobileAdminTrustRes.json()).code, 'ADMIN_DEVICE_RESUME_DISABLED');
    });

    await checkAsync('Test #5: Explicit logout revokes the trusted device so next visit asks for login normally', async () => {
      const logoutRes = await fetch(`${BASE_URL}/api/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ deviceId }),
      });
      assert.equal(logoutRes.status, 200);

      const chAfterLogout = await fetch(`${BASE_URL}/api/auth/device/challenge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId }),
      });
      assert.equal(chAfterLogout.status, 404);
      assert.equal((await chAfterLogout.json()).code, 'DEVICE_NOT_FOUND');
    });
  } finally {
    restoreJsonOrRemove('data/users.json', usersBackup);
    restoreJsonOrRemove('data/sessions.json', sessionsBackup);
    restoreJsonOrRemove('data/trusted_devices.json', devicesBackup);
    restoreJsonOrRemove('data/auth_otps.json', otpsBackup);
    restoreJsonOrRemove('data/security_audit_events.json', auditBackup);
    restoreJsonOrRemove('data/admin_setup.json', adminSetupBackup);
  }

  console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
