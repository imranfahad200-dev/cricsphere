import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildAdminUsersAnalytics,
  maskIpAddress,
  normalizeClientIp,
  resolveLocationFromRequest,
} from '../serverLocationAnalytics';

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
  console.log('CRICSPHERE — USERS & LIVE LOCATION ANALYTICS TEST SUITE');
  console.log('================================================================\n');

  // 1. Location Resolution & Telemetry Unit Tests
  check('Telemetry #1: Proxy geo headers take highest accuracy priority without mocking', () => {
    const loc = resolveLocationFromRequest({
      rawIp: '::ffff:185.22.10.5',
      headers: {
        'user-agent': 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/125.0.0.0 Mobile Safari/537.36',
        'x-appengine-country': 'AE',
        'x-appengine-region': 'DU',
        'x-appengine-city': 'Dubai',
      },
      clientHints: { timezone: 'Asia/Dubai', language: 'en-AE' },
      normalizedPhone: '+971501234567',
      timestamp: '2026-12-08T10:00:00.000Z',
    });

    assert.equal(loc.source, 'proxy_geo');
    assert.equal(loc.countryCode, 'AE');
    assert.equal(loc.country, 'United Arab Emirates');
    assert.equal(loc.city, 'Dubai');
    assert.equal(loc.ipAddress, '185.22.10.5');
    assert.equal(loc.maskedIp, '185.22.***.5');
    assert.equal(loc.deviceType, 'Mobile');
    assert.equal(loc.os, 'Android');
    assert.equal(loc.browser, 'Chrome');
  });

  check('Telemetry #2: IANA Timezone fallback resolves exact region/city when proxy geo is absent', () => {
    const loc = resolveLocationFromRequest({
      rawIp: '103.255.4.88',
      headers: {
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Edg/126.0.0.0',
        'x-cricsphere-tz': 'Asia/Karachi',
        'accept-language': 'ur-PK,en;q=0.8',
      },
      timestamp: '2026-12-08T10:00:00.000Z',
    });

    assert.equal(loc.source, 'timezone_inferred');
    assert.equal(loc.countryCode, 'PK');
    assert.equal(loc.country, 'Pakistan');
    assert.equal(loc.city, 'Karachi');
    assert.equal(loc.os, 'Windows');
    assert.equal(loc.browser, 'Edge');
    assert.equal(loc.deviceType, 'Desktop');
  });

  check('Telemetry #3: Phone dial-code prefix identifies Pakistan without fabricating a fake city', () => {
    const loc = resolveLocationFromRequest({
      rawIp: '::1',
      headers: {},
      normalizedPhone: '+923026527624',
      timestamp: '2026-12-08T10:00:00.000Z',
    });

    assert.equal(loc.source, 'phone_prefix');
    assert.equal(loc.countryCode, 'PK');
    assert.equal(loc.country, 'Pakistan');
    assert.equal(loc.city, 'City Pending Sync');
    assert.equal(normalizeClientIp('::ffff:192.168.1.44'), '192.168.1.44');
    assert.equal(maskIpAddress('192.168.1.44'), '192.168.***.44');
    assert.equal(maskIpAddress('2001:0db8:85a3:0000:0000:8a2e:0370:7334'), '2001:0db8:***:7334');
  });

  check('Analytics #1: buildAdminUsersAnalytics aggregates counts, online status, countries, and cities accurately', () => {
    const nowMs = Date.parse('2026-12-08T12:00:00.000Z');
    const users = [
      {
        id: 'u1',
        name: 'Admin PK',
        localMobile: '03026527624',
        role: 'super_admin',
        isAppAdmin: true,
        appAdminLevel: 'SUPER_APP_ADMIN',
        accountStatus: 'ACTIVE',
        createdAt: '2026-12-08T08:00:00.000Z',
        securityMetadata: { lastLoginAt: '2026-12-08T11:58:00.000Z' },
        locationTelemetry: resolveLocationFromRequest({
          rawIp: '39.50.10.22',
          headers: { 'x-appengine-country': 'PK', 'x-appengine-city': 'Lahore' },
          timestamp: '2026-12-08T11:58:00.000Z',
        }),
      },
      {
        id: 'u2',
        name: 'Scorer UAE',
        localMobile: '+971501112233',
        role: 'player',
        isAppAdmin: false,
        accountStatus: 'ACTIVE',
        createdAt: '2026-12-01T08:00:00.000Z',
        securityMetadata: { lastLoginAt: '2026-12-08T10:00:00.000Z' },
        locationTelemetry: resolveLocationFromRequest({
          rawIp: '185.22.10.9',
          headers: { 'x-appengine-country': 'AE', 'x-appengine-city': 'Dubai' },
          timestamp: '2026-12-08T10:00:00.000Z',
        }),
      },
    ];
    const sessions = {
      tok_1: {
        userId: 'u1',
        createdAt: '2026-12-08T11:50:00.000Z',
        lastActivityAt: '2026-12-08T11:59:00.000Z',
        expiresAt: nowMs + 3_600_000,
        ipAddress: '39.50.10.22',
      },
    };

    const result = buildAdminUsersAnalytics({
      users,
      sessions,
      matches: [{ ownerId: 'u1' }, { ownerId: 'u1' }, { ownerId: 'u1' }, { ownerId: 'u2' }],
      tournaments: [{ createdBy: 'u1' }],
      isAdminFn: (u) => !!u.isAppAdmin,
      nowMs,
    });

    assert.equal(result.summary.totalUsers, 2);
    assert.equal(result.summary.onlineNowCount, 1);
    assert.equal(result.summary.activeTodayCount, 2);
    assert.equal(result.summary.newTodayCount, 1);
    assert.equal(result.summary.appAdminsCount, 1);
    assert.equal(result.summary.regularMembersCount, 1);
    assert.equal(result.summary.countriesCount, 2);
    assert.equal(result.summary.citiesCount, 2);
    assert.equal(result.byCountry.length, 2);
    assert.equal(result.byCity.length, 2);
    assert.equal(result.users[0].id, 'u1');
    assert.equal(result.users[0].onlineNow, true);
    assert.equal(result.users[0].matchesCreated, 3);
    assert.equal(result.users[0].tournamentsCreated, 1);
  });

  // 2. Static Security Checks
  check('Security #1: Strict App Admin gating & CSV formula sanitization are enforced', () => {
    const serverSrc = fs.readFileSync(path.join(ROOT, 'server.ts'), 'utf-8');
    const analyticsSectionSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/admin/UsersAnalyticsSection.tsx'),
      'utf-8'
    );
    const hubSrc = fs.readFileSync(path.join(ROOT, 'src/components/admin/AppAdminHubView.tsx'), 'utf-8');

    assert.match(serverSrc, /app\.get\('\/api\/admin\/analytics\/users'/);
    assert.match(serverSrc, /requireStrictAppAdmin\(req\)/);
    assert.match(analyticsSectionSrc, /sanitizeCsvCell/);
    assert.ok(analyticsSectionSrc.includes('/^[=+\\-@\\t\\r]/'));
    assert.match(hubSrc, /UsersAnalyticsSection/);
    assert.match(hubSrc, /if\s*\(!userIsAdmin\)/);
  });

  // 3. Live Server Checks
  const ping = await fetch(`${BASE_URL}/api/health`);
  assert.equal(ping.ok, true, 'Server must be running on port 3000');

  const backups = [
    'data/users.json',
    'data/sessions.json',
    'data/security_audit_events.json',
    'data/admin_setup.json',
  ].map((rel) => ({ rel, content: readBackup(rel) }));

  try {
    await checkAsync('Server #1: Unauthenticated callers get 401 on presence and admin analytics', async () => {
      const pres = await fetch(`${BASE_URL}/api/auth/presence`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ timezone: 'Asia/Karachi' }),
      });
      assert.equal(pres.status, 401);

      const analytics = await fetch(`${BASE_URL}/api/admin/analytics/users`);
      assert.equal(analytics.status, 401);
    });

    await checkAsync('Server #2: Regular mobile user sends location heartbeat (200) and gets 403 on analytics', async () => {
      const regRes = await fetch(`${BASE_URL}/api/auth/mobile-quick`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-cricsphere-tz': 'Asia/Karachi',
          'x-client-language': 'ur-PK',
          'x-forwarded-for': '103.255.4.12',
        },
        body: JSON.stringify({
          phone: '03441122888',
          name: 'Lahore Regular User',
          clientTelemetry: { timezone: 'Asia/Karachi', language: 'ur-PK' },
        }),
      });
      assert.ok(regRes.status === 200 || regRes.status === 201, `Unexpected status ${regRes.status}`);
      const regData = await regRes.json();
      const regularToken = regData.token;

      const presRes = await fetch(`${BASE_URL}/api/auth/presence`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${regularToken}`,
          'x-cricsphere-tz': 'Asia/Karachi',
          'x-forwarded-for': '103.255.4.12',
        },
        body: JSON.stringify({ timezone: 'Asia/Karachi', language: 'ur-PK' }),
      });
      assert.equal(presRes.status, 200);
      const presData = await presRes.json();
      assert.equal(presData.success, true);
      assert.ok(presData.lastSeenAt);

      const forbiddenRes = await fetch(`${BASE_URL}/api/admin/analytics/users`, {
        headers: { Authorization: `Bearer ${regularToken}` },
      });
      assert.equal(forbiddenRes.status, 403);
    });

    await checkAsync('Server #3: Edge Geo location user + App Admin inspects complete Users & Locations report safely', async () => {
      const dubaiUserRes = await fetch(`${BASE_URL}/api/auth/mobile-quick`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-appengine-country': 'AE',
          'x-appengine-city': 'Dubai',
          'x-forwarded-for': '185.22.10.5',
          'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1',
        },
        body: JSON.stringify({ phone: '03441122889', name: 'Dubai Scorer' }),
      });
      assert.equal(dubaiUserRes.status, 201);

      const adminLogin = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'imranfahad200@gmail.com', password: 'criccoach123' }),
      });
      assert.equal(adminLogin.status, 200);
      const adminData = await adminLogin.json();
      const adminHeaders = { Authorization: `Bearer ${adminData.token}` };

      const analyticsRes = await fetch(`${BASE_URL}/api/admin/analytics/users`, { headers: adminHeaders });
      assert.equal(analyticsRes.status, 200);
      const payload = await analyticsRes.json();

      assert.equal(payload.success, true);
      assert.ok(payload.summary.totalUsers >= 2);
      assert.ok(payload.summary.onlineNowCount >= 2);
      assert.ok(payload.summary.countriesCount >= 2);

      const hasAE = payload.byCountry.some((c: any) => c.countryCode === 'AE' && c.country === 'United Arab Emirates');
      const hasPK = payload.byCountry.some((c: any) => c.countryCode === 'PK' && c.country === 'Pakistan');
      assert.equal(hasAE, true, 'UAE bucket missing in byCountry');
      assert.equal(hasPK, true, 'Pakistan bucket missing in byCountry');

      const karachiUser = payload.users.find((u: any) => u.localMobile === '03441122888');
      assert.ok(karachiUser, 'Lahore/Karachi Regular User missing in analytics users list');
      assert.equal(karachiUser.location.country, 'Pakistan');
      assert.equal(karachiUser.location.city, 'Karachi');
      assert.equal(karachiUser.onlineNow, true);

      const dubaiUser = payload.users.find((u: any) => u.localMobile === '03441122889');
      assert.ok(dubaiUser, 'Dubai Scorer user missing in analytics users list');
      assert.equal(dubaiUser.location.city, 'Dubai');
      assert.equal(dubaiUser.location.country, 'United Arab Emirates');
      assert.equal(dubaiUser.location.source, 'proxy_geo');
      assert.equal(dubaiUser.location.os, 'iOS');
      assert.equal(dubaiUser.location.maskedIp, '185.22.***.5');
      assert.equal((dubaiUser as any).passwordHash, undefined, 'passwordHash must never be exposed');
      assert.equal((dubaiUser as any).salt, undefined, 'salt must never be exposed');

      // Also check App Admin overview summary includes online/country metrics
      const ovRes = await fetch(`${BASE_URL}/api/admin/system/overview`, { headers: adminHeaders });
      assert.equal(ovRes.status, 200);
      const ov = await ovRes.json();
      assert.ok(ov.usersSummary.onlineNowCount >= 2);
      assert.ok(ov.usersSummary.countriesCount >= 2);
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
