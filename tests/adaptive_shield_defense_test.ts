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
    console.log(`PASS: ${name}`);
  } catch (err: any) {
    failed++;
    console.error(`FAIL: ${name}: ${err?.message || err}`);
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
  console.log('CRICSPHERE — ADAPTIVE 7-SHIELD MOVING-TARGET DEFENSE TEST SUITE');

  const ping = await fetch(`${BASE_URL}/api/health`);
  assert.equal(ping.ok, true, 'Server must be running on port 3000');

  const backups = [
    'data/users.json',
    'data/sessions.json',
    'data/shield_forensics.json',
    'data/security_audit_events.json',
    'data/telemetry_stats.json',
  ].map((rel) => ({ rel, content: readBackup(rel) }));

  try {
    await checkAsync('Security #1: Admin Shield status, rotate & unblock fail closed for guests and regular users', async () => {
      const pulse = await fetch(`${BASE_URL}/api/shields/matrix-pulse`);
      assert.equal(pulse.status, 200);
      const pulseData = await pulse.json();
      assert.equal(pulseData.shieldsActive, 7);
      assert.ok(pulseData.mutationEpoch >= 1);

      const unauth = await fetch(`${BASE_URL}/api/admin/shields/status`);
      assert.equal(unauth.status, 401);

      const regRes = await fetch(`${BASE_URL}/api/auth/mobile-quick`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '03448877665', name: 'Shield NonAdmin' }),
      });
      assert.equal(regRes.status, 201);
      const regData = await regRes.json();

      const regStatus = await fetch(`${BASE_URL}/api/admin/shields/status`, {
        headers: { Authorization: `Bearer ${regData.token}` },
      });
      assert.equal(regStatus.status, 403);

      const regRotate = await fetch(`${BASE_URL}/api/admin/shields/rotate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${regData.token}` },
      });
      assert.equal(regRotate.status, 403);
    });

    await checkAsync('Intrusion #1: Forged header triggers Shield 1, captures IP/fingerprint, and shifts remaining shields', async () => {
      const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'imranfahad200@gmail.com', password: 'criccoach123' }),
      });
      assert.equal(loginRes.status, 200);
      const adminToken = (await loginRes.json()).token;
      const adminHeaders = { Authorization: `Bearer ${adminToken}` };

      const beforeRes = await fetch(`${BASE_URL}/api/admin/shields/status`, { headers: adminHeaders });
      assert.equal(beforeRes.status, 200);
      const before = (await beforeRes.json()).status;
      const prevCodes = new Map<string, string>(
        before.shields.map((s: any) => [s.id, String(s.polymorphicCode)])
      );
      const prevDecoyPrefix = before.activeDecoyPrefix;

      // Simulated attacker from IP 203.0.113.77 with forged privilege header
      const attack1 = await fetch(`${BASE_URL}/api/matches`, {
        headers: {
          'X-Forwarded-For': '203.0.113.77',
          'X-User-Role': 'super_admin',
          'User-Agent': 'sqlmap/1.7 AttackTestScanner',
        },
      });
      assert.equal(attack1.status, 403);
      const a1Body = await attack1.json();
      assert.equal(a1Body.blockedByAdaptiveShield, true);
      assert.equal(a1Body.attackVector, 'HEADER_FORGERY');
      assert.ok(a1Body.mutationEpoch > before.mutationEpoch);

      const afterRes = await fetch(`${BASE_URL}/api/admin/shields/status`, { headers: adminHeaders });
      const after = (await afterRes.json()).status;

      // Every single shield must now have a fresh polymorphic code
      for (const sh of after.shields) {
        assert.notEqual(
          sh.polymorphicCode,
          prevCodes.get(sh.id),
          `Shield ${sh.id} must rotate its polymorphic code after intrusion`
        );
      }
      assert.notEqual(after.activeDecoyPrefix, prevDecoyPrefix, 'Honeypot decoy route must shift after breach');

      const latestInc = after.recentIncidents[0];
      assert.equal(latestInc.attackVector, 'HEADER_FORGERY');
      assert.equal(latestInc.footprint.ipAddress, '203.0.113.77');
      assert.ok(latestInc.footprint.fingerprintHash.length >= 16);
      assert.ok(latestInc.howItHappened.includes('x-user-role'));
    });

    await checkAsync('Intrusion #2: Honeypot decoy probe quarantines external IP, rotates shields again, and Admin can unblock', async () => {
      const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'imranfahad200@gmail.com', password: 'criccoach123' }),
      });
      const adminToken = (await loginRes.json()).token;
      const adminHeaders = { Authorization: `Bearer ${adminToken}` };

      const curStatus = (await (await fetch(`${BASE_URL}/api/admin/shields/status`, { headers: adminHeaders })).json()).status;
      const decoyTarget = `${curStatus.activeDecoyPrefix}/secrets`;

      // Hit current active shifting decoy trap from 198.51.100.42
      const trapRes = await fetch(`${BASE_URL}${decoyTarget}`, {
        headers: {
          'X-Forwarded-For': '198.51.100.42',
          'User-Agent': 'curl/8.4.0',
        },
      });
      assert.equal(trapRes.status, 403);
      const trapData = await trapRes.json();
      assert.equal(trapData.attackVector, 'HONEYPOT_DECOY_HIT');
      assert.ok(trapData.mutationEpoch > curStatus.mutationEpoch);

      // Same attacker IP attempting even a normal endpoint now gets quarantined
      const blockedFollowup = await fetch(`${BASE_URL}/api/matches`, {
        headers: { 'X-Forwarded-For': '198.51.100.42' },
      });
      assert.equal(blockedFollowup.status, 403);
      const bBody = await blockedFollowup.json();
      assert.equal(bBody.attackVector, 'QUARANTINE_EVASION');

      // Admin sees IP in quarantine list and releases it cleanly
      const postSnap = (await (await fetch(`${BASE_URL}/api/admin/shields/status`, { headers: adminHeaders })).json()).status;
      assert.ok(postSnap.quarantinedIps.some((q: any) => q.ipAddress === '198.51.100.42'));

      const unblockRes = await fetch(`${BASE_URL}/api/admin/shields/unblock`, {
        method: 'POST',
        headers: { ...adminHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ipAddress: '198.51.100.42' }),
      });
      assert.equal(unblockRes.status, 200);
      const unblockData = await unblockRes.json();
      assert.equal(unblockData.unblocked, true);
      assert.equal(
        unblockData.status.quarantinedIps.some((q: any) => q.ipAddress === '198.51.100.42'),
        false
      );

      // Released IP can make normal clean requests again
      const okRes = await fetch(`${BASE_URL}/api/matches`, {
        headers: { 'X-Forwarded-For': '198.51.100.42' },
      });
      assert.equal(okRes.status, 200);
    });

    await checkAsync('Auth Continuity #3: Quarantined proxy IP never blocks App Admin login, regular signup, or homepage boot', async () => {
      const proxyIp = '203.0.113.99';
      const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'imranfahad200@gmail.com', password: 'criccoach123' }),
      });
      const adminToken = (await loginRes.json()).token;
      const curStatus = (
        await (await fetch(`${BASE_URL}/api/admin/shields/status`, { headers: { Authorization: `Bearer ${adminToken}` } })).json()
      ).status;

      // Trigger quarantine on proxyIp via honeypot trap
      const trapRes = await fetch(`${BASE_URL}${curStatus.activeDecoyPrefix}/admin-probe`, {
        headers: { 'X-Forwarded-For': proxyIp },
      });
      assert.equal(trapRes.status, 403);

      // Data route is blocked for that IP...
      const blockedMatches = await fetch(`${BASE_URL}/api/matches`, {
        headers: { 'X-Forwarded-For': proxyIp },
      });
      assert.equal(blockedMatches.status, 403);

      // ...but homepage boot & regular user signup/login still work!
      const homeRes = await fetch(`${BASE_URL}/`, {
        headers: { 'X-Forwarded-For': proxyIp },
      });
      assert.equal(homeRes.status, 200);

      const regSignup = await fetch(`${BASE_URL}/api/auth/quick-signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': proxyIp },
        body: JSON.stringify({ name: 'Regular Member', phone: '03441239876' }),
      });
      assert.equal(regSignup.status, 201);

      // Complex punctuation in password on login is not falsely flagged as SQLi
      const complexWrong = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': proxyIp },
        body: JSON.stringify({ identifier: 'imranfahad200@gmail.com', password: 'Pass; -- <script>' }),
      });
      assert.equal(complexWrong.status, 401);

      // Verified App Admin login succeeds on proxyIp AND clears quarantine for that IP
      const adminLoginFromProxy = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': proxyIp },
        body: JSON.stringify({ identifier: 'imranfahad200@gmail.com', password: 'criccoach123' }),
      });
      assert.equal(adminLoginFromProxy.status, 200);

      const unblockedMatches = await fetch(`${BASE_URL}/api/matches`, {
        headers: { 'X-Forwarded-For': proxyIp },
      });
      assert.equal(unblockedMatches.status, 200);
    });
  } finally {
    await new Promise((resolve) => setTimeout(resolve, 750));
    for (const item of backups) {
      restoreBackup(item.rel, item.content);
    }
  }

  console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Unhandled adaptive shield test failure:', err);
  process.exit(1);
});
