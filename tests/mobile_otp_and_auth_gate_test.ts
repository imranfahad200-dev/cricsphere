import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  formatOtpSmsMessage,
  getSmsGatewayStatus,
  sendSmsOtp,
  validateGatewayWebhookUrl,
} from '../serverSmsGateway';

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
  console.log('CRICSPHERE — MOBILE SMS OTP, BACKEND LINK & AUTH GATE TEST SUITE');
  console.log('================================================================\n');

  // 1. SMS Gateway Unit & SSRF Protection Tests
  check('SMS Gateway #1: Detects unconfigured state cleanly when env vars absent', () => {
    const status = getSmsGatewayStatus({});
    assert.equal(status.configured, false);
    assert.equal(status.provider, 'unconfigured');
  });

  check('SMS Gateway #2: SSRF validation rejects HTTP, localhost, loopback, metadata, and private RFC1918 URLs', () => {
    const blockedUrls = [
      'http://sms.provider.com/send',
      'https://localhost/send',
      'https://127.0.0.1/send',
      'https://169.254.169.254/latest/meta-data',
      'https://10.0.0.1/send',
      'https://192.168.1.50/send',
      'https://172.16.0.10/send',
      'https://internal.service.local/send',
    ];
    for (const u of blockedUrls) {
      assert.throws(() => validateGatewayWebhookUrl(u), `Expected SSRF rejection for ${u}`);
    }
    const valid = validateGatewayWebhookUrl('https://sms-api.example.com/v1/messages');
    assert.equal(valid.protocol, 'https:');
  });

  check('SMS Gateway #3: Formats WebOTP / iOS autofill domain-bound transactional SMS', () => {
    const msg = formatOtpSmsMessage('482910', 'signup', 'cricsphere.app:3000');
    assert.match(msg, /482910/);
    assert.match(msg, /Valid for 5 minutes/);
    assert.match(msg, /@cricsphere\.app #482910/);
  });

  await checkAsync('SMS Gateway #4: Dispatches Twilio Programmable SMS with Basic Auth when configured', async () => {
    let capturedUrl = '';
    let capturedAuth = '';
    let capturedBody = '';

    const mockFetch: typeof fetch = async (url: any, init?: RequestInit) => {
      capturedUrl = String(url);
      const headers = init?.headers as Record<string, string>;
      capturedAuth = headers?.Authorization || '';
      capturedBody = String(init?.body || '');
      return new Response(JSON.stringify({ sid: 'SM1234567890' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    const result = await sendSmsOtp(
      {
        toE164: '+923001234567',
        localPhone: '03001234567',
        otp: '654321',
        reason: 'signup',
        originHost: 'cricsphere.app',
      },
      {
        env: {
          TWILIO_ACCOUNT_SID: 'ACtest000000000000000000000000',
          TWILIO_AUTH_TOKEN: 'test_auth_token_value',
          TWILIO_FROM_NUMBER: '+15005550006',
        },
        fetchImpl: mockFetch,
      }
    );

    assert.equal(result.sent, true);
    assert.equal(result.provider, 'twilio');
    assert.equal(result.providerMessageId, 'SM1234567890');
    assert.match(capturedUrl, /api\.twilio\.com\/2010-04-01\/Accounts\/ACtest/);
    assert.match(capturedAuth, /^Basic /);
    assert.match(capturedBody, /To=%2B923001234567/);
    assert.match(capturedBody, /654321/);
  });

  await checkAsync('SMS Gateway #5: Dispatches HTTPS Webhook SMS gateway payload cleanly', async () => {
    let capturedPayload: any = null;
    const mockFetch: typeof fetch = async (_url: any, init?: RequestInit) => {
      capturedPayload = JSON.parse(String(init?.body || '{}'));
      return new Response(JSON.stringify({ messageId: 'msg_9988' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    const result = await sendSmsOtp(
      {
        toE164: '+923129876543',
        localPhone: '03129876543',
        otp: '192837',
        reason: 'login',
        originHost: 'cricsphere.app',
      },
      {
        env: {
          SMS_GATEWAY_URL: 'https://sms-gateway.example.com/v1/send',
          SMS_GATEWAY_API_KEY: 'gw_test_key',
          SMS_GATEWAY_SENDER_ID: 'CricSphere',
        },
        fetchImpl: mockFetch,
      }
    );

    assert.equal(result.sent, true);
    assert.equal(result.provider, 'webhook');
    assert.equal(capturedPayload.to, '+923129876543');
    assert.equal(capturedPayload.localPhone, '03129876543');
    assert.equal(capturedPayload.senderId, 'CricSphere');
    assert.match(capturedPayload.message, /#192837/);
  });

  // 2. Static Client & Security Audit Assertions
  check('UI Security #1: Dedicated App Administrator Sign In completely removed from UI & client', () => {
    const filesToCheck = [
      'src/App.tsx',
      'src/components/AuthModal.tsx',
      'src/components/auth/AuthPortal.tsx',
      'src/components/Navbar.tsx',
      'src/components/more/MoreDrawerModal.tsx',
      'src/components/ai/AiCommandCenterView.tsx',
      'src/components/AppFunctionsDashboardView.tsx',
    ];
    for (const rel of filesToCheck) {
      const content = fs.readFileSync(path.join(ROOT, rel), 'utf-8');
      assert.doesNotMatch(content, /App Administrator Sign In/, `Found App Administrator Sign In in ${rel}`);
      assert.doesNotMatch(content, /handleOpenAuth\(['"]admin['"]\)/, `Found handleOpenAuth('admin') in ${rel}`);
      assert.doesNotMatch(content, /onOpenAuth\(['"]admin['"]\)/, `Found onOpenAuth('admin') in ${rel}`);
    }
  });

  check('UI Security #2: No plaintext OTP leakage or localStorage auth token / OTP bypasses remain', () => {
    const serverSrc = fs.readFileSync(path.join(ROOT, 'server.ts'), 'utf-8');
    const authServiceSrc = fs.readFileSync(path.join(ROOT, 'src/services/authService.ts'), 'utf-8');
    const securityModalSrc = fs.readFileSync(path.join(ROOT, 'src/components/security/SecurityCenterModal.tsx'), 'utf-8');
    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf-8');

    assert.doesNotMatch(serverSrc, /otpCode:\s*rawOtp/);
    assert.doesNotMatch(authServiceSrc, /localStorage\.setItem/);
    assert.doesNotMatch(authServiceSrc, /fallbackOtp|criccoach_otp_\$\{/);
    assert.doesNotMatch(securityModalSrc, /Demo OTP Code/);
    assert.match(appSrc, /if\s*\(!currentUser\)\s*\{\s*return\s*\(\s*<AuthPortal\s+isGate/);
  });

  // 3. Live Server HTTP Verification (Port 3000)
  const ping = await fetch(`${BASE_URL}/api/health`);
  assert.equal(ping.ok, true, 'Server must be running on port 3000');

  const usersBackup = readJsonOrNull('data/users.json');
  const sessionsBackup = readJsonOrNull('data/sessions.json');
  const otpsBackup = readJsonOrNull('data/auth_otps.json');
  const verificationBackup = readJsonOrNull('data/auth_verification_tokens.json');
  const auditBackup = readJsonOrNull('data/security_audit_events.json');
  const matchesBackup = readJsonOrNull('data/cricket_matches.json');
  const tournamentsBackup = readJsonOrNull('data/cricket_tournaments.json');

  try {
    await checkAsync('Server #1: GET /api/auth/sms-status reports gateway readiness without leaking secrets', async () => {
      const res = await fetch(`${BASE_URL}/api/auth/sms-status`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, true);
      assert.equal(typeof data.configured, 'boolean');
      assert.ok(['twilio', 'webhook', 'unconfigured'].includes(data.provider));
    });

    await checkAsync('Server #2: POST /api/auth/send-otp fails closed without SMS gateway and never leaks otpCode', async () => {
      const res = await fetch(`${BASE_URL}/api/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '0312 9876543', reason: 'signup' }),
      });
      const text = await res.text();
      const data = JSON.parse(text);
      assert.equal(data.otpCode, undefined, 'Response must never include otpCode');
      assert.equal(res.status, 503);
      assert.equal(data.code, 'SMS_GATEWAY_NOT_CONFIGURED');
    });

    await checkAsync('Server #3: POST /api/auth/register blocks signup without valid server verificationToken (403)', async () => {
      const noTokenRes = await fetch(`${BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Bypass Attempt',
          phone: '03129876543',
          password: 'StrongPassword123!',
          role: 'coach',
        }),
      });
      assert.equal(noTokenRes.status, 403);
      const noTokenData = await noTokenRes.json();
      assert.equal(noTokenData.code, 'PHONE_VERIFICATION_REQUIRED');

      const forgedRes = await fetch(`${BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Forged Attempt',
          phone: '03129876543',
          password: 'StrongPassword123!',
          verificationToken: 'forged_token_00000000000000000000000000000000000000',
          role: 'coach',
        }),
      });
      assert.equal(forgedRes.status, 403);
    });

    await checkAsync('Server #4: OTP scrypt hash verification, attempt lockout, single-use replay protection, and local mobile backend link creation', async () => {
      const testLocalPhone = '03129876543';
      const normalized = '+923129876543';
      const rawOtp = '739104';
      const salt = crypto.randomBytes(16).toString('hex');
      const codeHash = crypto.scryptSync(rawOtp, salt, 32).toString('hex');

      const currentOtps = otpsBackup ? JSON.parse(otpsBackup) : {};
      currentOtps[normalized] = {
        phone: testLocalPhone,
        normalizedPhone: normalized,
        codeHash,
        salt,
        hashAlgo: 'scrypt-v1',
        expiresAt: Date.now() + 300 * 1000,
        requestedAt: Date.now(),
        attemptsCount: 0,
        reason: 'signup',
        cooldownUntil: Date.now() + 60 * 1000,
      };
      fs.writeFileSync(path.join(ROOT, 'data/auth_otps.json'), JSON.stringify(currentOtps, null, 2), 'utf-8');

      // 4 incorrect attempts + 5th attempt triggers lockout invalidation (429)
      for (let i = 1; i <= 5; i++) {
        const badRes = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: testLocalPhone, otp: '000000', reason: 'signup' }),
        });
        if (i < 5) {
          assert.equal(badRes.status, 400);
        } else {
          assert.equal(badRes.status, 429);
          const badData = await badRes.json();
          assert.equal(badData.code, 'TOO_MANY_ATTEMPTS');
        }
      }

      // Now seed a fresh OTP and verify the real OTP -> single-use verificationToken
      currentOtps[normalized] = {
        phone: testLocalPhone,
        normalizedPhone: normalized,
        codeHash,
        salt,
        hashAlgo: 'scrypt-v1',
        expiresAt: Date.now() + 300 * 1000,
        requestedAt: Date.now(),
        attemptsCount: 0,
        reason: 'signup',
        cooldownUntil: Date.now() + 60 * 1000,
      };
      fs.writeFileSync(path.join(ROOT, 'data/auth_otps.json'), JSON.stringify(currentOtps, null, 2), 'utf-8');

      const okVerify = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: testLocalPhone, otp: rawOtp, reason: 'signup' }),
      });
      assert.equal(okVerify.status, 200);
      const verifyData = await okVerify.json();
      assert.equal(verifyData.verified, true);
      assert.equal(verifyData.localMobile, '03129876543');
      assert.equal(verifyData.mobileBackendLink, '/api/users/mobile/03129876543');
      assert.ok(verifyData.verificationToken && verifyData.verificationToken.length >= 32);

      // Replaying the same OTP code must fail immediately (single-use)
      const replayRes = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: testLocalPhone, otp: rawOtp, reason: 'signup' }),
      });
      assert.equal(replayRes.status, 400);

      // Complete signup with verificationToken -> receives unique mobileBackendLink + HttpOnly session cookie
      const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Verified Local Player',
          phone: testLocalPhone,
          password: 'SecureUserPass123!',
          role: 'coach',
          verificationToken: verifyData.verificationToken,
        }),
      });
      assert.equal(regRes.status, 201);
      const regData = await regRes.json();
      assert.equal(regData.user.localMobile, '03129876543');
      assert.equal(regData.user.mobileBackendLink, '/api/users/mobile/03129876543');
      assert.equal(regData.user.phoneVerified, true);
      assert.equal(regData.user.passwordHash, undefined);
      assert.equal(regData.user.salt, undefined);
      const setCookie = regRes.headers.get('set-cookie') || '';
      assert.match(setCookie, /cricsphere_session=/);
      assert.match(setCookie, /HttpOnly/i);

      // Reusing verificationToken must fail
      const replaySignup = await fetch(`${BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Replay Attempt',
          phone: '03129876544',
          password: 'SecureUserPass123!',
          verificationToken: verifyData.verificationToken,
        }),
      });
      assert.equal(replaySignup.status, 403);

      // Access personal backend link with Bearer token
      const unauthLinkRes = await fetch(`${BASE_URL}/api/users/mobile/03129876543`);
      assert.equal(unauthLinkRes.status, 401);

      const selfLinkRes = await fetch(`${BASE_URL}/api/users/mobile/03129876543`, {
        headers: { Authorization: `Bearer ${regData.token}` },
      });
      assert.equal(selfLinkRes.status, 200);
      const selfLinkData = await selfLinkRes.json();
      assert.equal(selfLinkData.mobileBackendLink, '/api/users/mobile/03129876543');
      assert.equal(selfLinkData.profile.name, 'Verified Local Player');

      const wsRes = await fetch(`${BASE_URL}/api/users/mobile/03129876543/workspace`, {
        headers: { Authorization: `Bearer ${regData.token}` },
      });
      assert.equal(wsRes.status, 200);
      const wsData = await wsRes.json();
      assert.ok(Array.isArray(wsData.workspace.matches));

      // Horizontal isolation: another user cannot read another user's mobile backend link (403)
      const crossUserRes = await fetch(`${BASE_URL}/api/users/mobile/03000000200`, {
        headers: { Authorization: `Bearer ${regData.token}` },
      });
      assert.equal(crossUserRes.status, 403);

      // Cookie-only session refresh works cleanly without Bearer header
      const cookieVal = setCookie.split(';')[0];
      const refreshRes = await fetch(`${BASE_URL}/api/auth/refresh`, {
        method: 'POST',
        headers: { Cookie: cookieVal },
      });
      assert.equal(refreshRes.status, 200);
      const refreshData = await refreshRes.json();
      assert.equal(refreshData.user.mobileBackendLink, '/api/users/mobile/03129876543');
    });

    await checkAsync('Server #5: POST /api/auth/mobile-quick creates account & signs in with only mobile number, while guarding admin accounts', async () => {
      const quickPhone = '0345 5566778';
      const signupRes = await fetch(`${BASE_URL}/api/auth/mobile-quick`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: quickPhone }),
      });
      assert.equal(signupRes.status, 201);
      const signupData = await signupRes.json();
      assert.equal(signupData.success, true);
      assert.equal(signupData.isNewUser, true);
      assert.equal(signupData.user.localMobile, '03455566778');
      assert.equal(signupData.user.mobileBackendLink, '/api/users/mobile/03455566778');
      assert.equal(signupData.user.isAppAdmin, false);
      assert.equal(signupData.user.passwordHash, undefined);
      assert.equal(signupData.user.salt, undefined);
      const setCookie = signupRes.headers.get('set-cookie') || '';
      assert.match(setCookie, /cricsphere_session=/);
      assert.match(setCookie, /HttpOnly/i);

      // Returning sign-in with formatted E.164 version of same mobile returns existing user with zero password
      const returningRes = await fetch(`${BASE_URL}/api/auth/mobile-quick`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '+923455566778' }),
      });
      assert.equal(returningRes.status, 200);
      const returningData = await returningRes.json();
      assert.equal(returningData.success, true);
      assert.equal(returningData.isNewUser, false);
      assert.equal(returningData.user.id, signupData.user.id);
      assert.equal(returningData.user.mobileBackendLink, '/api/users/mobile/03455566778');

      // Invalid mobile rejects cleanly
      const invalidRes = await fetch(`${BASE_URL}/api/auth/mobile-quick`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '1234' }),
      });
      assert.equal(invalidRes.status, 400);

      // Security check: App Admin mobile (03000000200) MUST require password (403 PASSWORD_LOGIN_REQUIRED)
      const adminBlockRes = await fetch(`${BASE_URL}/api/auth/mobile-quick`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '03000000200' }),
      });
      assert.equal(adminBlockRes.status, 403);
      const adminBlockData = await adminBlockRes.json();
      assert.equal(adminBlockData.code, 'PASSWORD_LOGIN_REQUIRED');
      assert.equal(adminBlockData.requiresPassword, true);
    });
    await checkAsync('Server #6: Partitioned HTTPS session cookie persists across refresh and created matches/tournaments stay bound to mobile account', async () => {
      const mobilePhone = '0333 7788990';
      const loginRes = await fetch(`${BASE_URL}/api/auth/mobile-quick`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-Proto': 'https',
        },
        body: JSON.stringify({ phone: mobilePhone, name: 'Persistent Scorer' }),
      });
      assert.equal(loginRes.status, 201);
      const loginData = await loginRes.json();
      const httpsCookie = loginRes.headers.get('set-cookie') || '';
      assert.match(httpsCookie, /cricsphere_session=/);
      assert.match(httpsCookie, /SameSite=None/i);
      assert.match(httpsCookie, /Secure/i);
      assert.match(httpsCookie, /Partitioned/i);
      const cookiePair = httpsCookie.split(';')[0];

      // Session refresh succeeds using only the Partitioned HttpOnly cookie
      const refreshRes = await fetch(`${BASE_URL}/api/auth/refresh`, {
        method: 'POST',
        headers: {
          Cookie: cookiePair,
          'X-Forwarded-Proto': 'https',
        },
      });
      assert.equal(refreshRes.status, 200);
      const refreshData = await refreshRes.json();
      assert.equal(refreshData.user.localMobile, '03337788990');

      // Create match & tournament while authenticated via cookie
      const testMatchId = `match_persist_${Date.now()}`;
      const matchCreateRes = await fetch(`${BASE_URL}/api/matches`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: cookiePair,
        },
        body: JSON.stringify({
          id: testMatchId,
          matchTitle: 'Lahore vs Islamabad Quick Match',
          totalOvers: 10,
          status: 'Live',
          workflowStep: 'innings1_live',
        }),
      });
      assert.equal(matchCreateRes.status, 201);
      const createdMatch = await matchCreateRes.json();
      assert.equal(createdMatch.data.ownerId, loginData.user.id);
      assert.equal(createdMatch.data.ownerMobile, '03337788990');

      const testTournId = `tourn_persist_${Date.now()}`;
      const tournCreateRes = await fetch(`${BASE_URL}/api/tournaments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: cookiePair,
        },
        body: JSON.stringify({
          id: testTournId,
          name: `Persistent Cup ${Date.now()}`,
          formulaId: 'FORMULA_3_SF',
        }),
      });
      assert.equal(tournCreateRes.status, 201);
      const createdTourn = await tournCreateRes.json();
      assert.equal(createdTourn.data.ownerId, loginData.user.id);
      assert.equal(createdTourn.data.ownerMobile, '03337788990');

      // Simulate logout, then returning sign-in with same mobile number -> workspace must still hold both records
      await fetch(`${BASE_URL}/api/auth/logout`, {
        method: 'POST',
        headers: { Cookie: cookiePair },
      });

      const reloginRes = await fetch(`${BASE_URL}/api/auth/mobile-quick`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '+923337788990' }),
      });
      assert.equal(reloginRes.status, 200);
      const reloginCookie = (reloginRes.headers.get('set-cookie') || '').split(';')[0];

      const wsRes = await fetch(`${BASE_URL}/api/users/mobile/03337788990/workspace`, {
        headers: { Cookie: reloginCookie },
      });
      assert.equal(wsRes.status, 200);
      const wsData = await wsRes.json();
      assert.ok(wsData.workspace.matches.some((m: any) => m.id === testMatchId), 'Expected user match to persist in workspace');
      assert.ok(wsData.workspace.tournaments.some((t: any) => t.id === testTournId), 'Expected user tournament to persist in workspace');
    });
  } finally {
    restoreJsonOrRemove('data/users.json', usersBackup);
    restoreJsonOrRemove('data/sessions.json', sessionsBackup);
    restoreJsonOrRemove('data/auth_otps.json', otpsBackup);
    restoreJsonOrRemove('data/auth_verification_tokens.json', verificationBackup);
    restoreJsonOrRemove('data/security_audit_events.json', auditBackup);
    restoreJsonOrRemove('data/cricket_matches.json', matchesBackup);
    restoreJsonOrRemove('data/cricket_tournaments.json', tournamentsBackup);
  }

  console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
