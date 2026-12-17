import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = 'http://127.0.0.1:3000';
const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILES = [
  'users.json',
  'sessions.json',
  'security_audit_events.json',
  'cricket_matches.json',
  'cricket_tournaments.json',
  'academy_db.json',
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
  const adminPass = process.env.TEST_ADMIN_PASS;
  assert.ok(adminPass && adminPass.length >= 6, 'TEST_ADMIN_PASS env var must be supplied.');

  const backups = backupDataFiles();
  let passed = 0;

  try {
    // 1. UI & Source checks
    const authPortalSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/auth/AuthPortal.tsx'), 'utf-8');
    assert.ok(authPortalSrc.includes("useState<EntryView>('signup')"), 'AuthPortal must default to simple signup view.');
    assert.ok(authPortalSrc.includes('id="auth-quick-name"'), 'AuthPortal must have name input.');
    assert.ok(authPortalSrc.includes('id="auth-quick-phone"'), 'AuthPortal must have quick mobile input.');
    assert.ok(authPortalSrc.includes('id="auth-quick-gmail"'), 'AuthPortal must have quick gmail input.');
    assert.ok(authPortalSrc.includes('id="auth-returning-phone"'), 'AuthPortal must have returning mobile input.');
    assert.ok(authPortalSrc.includes('id="auth-returning-gmail"'), 'AuthPortal must have returning gmail input.');
    assert.ok(authPortalSrc.includes('{knownAdminDevice && ('), 'AuthPortal must hide App Admin button on non-admin devices.');
    assert.ok(!authPortalSrc.includes(adminPass), 'Plaintext admin password must not appear in AuthPortal.tsx');

    const moreDrawerSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/more/MoreDrawerModal.tsx'), 'utf-8');
    assert.ok(moreDrawerSrc.includes('authService.isKnownAdminDevice()'), 'MoreDrawerModal must hide App Admin unlock on general users devices.');

    const navbarSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/Navbar.tsx'), 'utf-8');
    assert.ok(!navbarSrc.includes('Admin Sign In'), 'Navbar must not expose Admin Sign In text to general users.');

    const adminHubSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/admin/AppAdminHubView.tsx'), 'utf-8');
    assert.ok(adminHubSrc.includes('All App Data'), 'AppAdminHubView must expose All App Data tab.');
    assert.ok(adminHubSrc.includes('fetchDataExplorer'), 'AppAdminHubView must fetch unified data explorer.');
    assert.ok(adminHubSrc.includes('updateAdminDataRecord'), 'AppAdminHubView must allow editing any record.');
    assert.ok(adminHubSrc.includes('deleteAdminDataRecord'), 'AppAdminHubView must allow deleting any record.');
    passed++;

    // 2. General user 1-step Mobile Sign-Up + Mobile Login + Identity Link
    const mobSignupRes = await fetch(`${BASE_URL}/api/auth/quick-signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Bilal Raza', phone: '03219988776' }),
    });
    const mobSignupJson: any = await mobSignupRes.json();
    assert.equal(mobSignupRes.status, 201);
    assert.equal(mobSignupJson.success, true);
    assert.equal(mobSignupJson.user.localMobile, '03219988776');
    assert.ok(mobSignupJson.user.mobileBackendLink.includes('/api/users/mobile/03219988776'));
    const mobileUserToken = mobSignupJson.token;
    const mobileUserId = mobSignupJson.user.id;

    const mobLoginRes = await fetch(`${BASE_URL}/api/auth/mobile-quick`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '0321 9988776' }),
    });
    const mobLoginJson: any = await mobLoginRes.json();
    assert.equal(mobLoginRes.status, 200);
    assert.equal(mobLoginJson.user.id, mobileUserId);
    assert.equal(mobLoginJson.user.name, 'Bilal Raza');

    const mobIdLinkRes = await fetch(`${BASE_URL}/api/auth/identity-link`, {
      headers: { Authorization: `Bearer ${mobileUserToken}` },
    });
    const mobIdLinkJson: any = await mobIdLinkRes.json();
    assert.equal(mobIdLinkRes.status, 200);
    assert.equal(mobIdLinkJson.success, true);
    assert.equal(mobIdLinkJson.localMobile, '03219988776');
    assert.ok(mobIdLinkJson.mobileBackendLink.includes('/api/users/mobile/03219988776'));
    passed++;

    // 3. General user 1-step Gmail Sign-Up + Returning Login + Gmail Workspace Endpoint
    const testGmail = 'hamza.cricket.e2e@gmail.com';
    const gmailSignupRes = await fetch(`${BASE_URL}/api/auth/gmail-signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Hamza Afridi', email: testGmail }),
    });
    const gmailSignupJson: any = await gmailSignupRes.json();
    assert.equal(gmailSignupRes.status, 201);
    assert.equal(gmailSignupJson.success, true);
    assert.equal(gmailSignupJson.user.email, testGmail);
    assert.equal(gmailSignupJson.user.role, 'user');
    assert.equal(gmailSignupJson.user.isAppAdmin, false);
    assert.ok(gmailSignupJson.user.gmailBackendLink.includes(`/api/users/gmail/${encodeURIComponent(testGmail)}`));
    const gmailUserToken = gmailSignupJson.token;
    const gmailUserId = gmailSignupJson.user.id;

    // Returning Gmail login preserves original signup name
    const gmailLoginRes = await fetch(`${BASE_URL}/api/auth/gmail-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testGmail, name: 'Different Name' }),
    });
    const gmailLoginJson: any = await gmailLoginRes.json();
    assert.equal(gmailLoginRes.status, 200);
    assert.equal(gmailLoginJson.user.id, gmailUserId);
    assert.equal(gmailLoginJson.user.name, 'Hamza Afridi');

    // Gmail workspace lookup with owner token succeeds; another user gets 403
    const gmailWsRes = await fetch(`${BASE_URL}/api/users/gmail/${encodeURIComponent(testGmail)}/workspace`, {
      headers: { Authorization: `Bearer ${gmailUserToken}` },
    });
    const gmailWsJson: any = await gmailWsRes.json();
    assert.equal(gmailWsRes.status, 200);
    assert.equal(gmailWsJson.success, true);
    assert.equal(gmailWsJson.owner.email, testGmail);

    const crossUserWsRes = await fetch(`${BASE_URL}/api/users/gmail/${encodeURIComponent(testGmail)}/workspace`, {
      headers: { Authorization: `Bearer ${mobileUserToken}` },
    });
    assert.equal(crossUserWsRes.status, 403);
    passed++;

    // 4. App Admin protection on passwordless Mobile & Gmail endpoints
    const blockedAdminGmailSignup = await fetch(`${BASE_URL}/api/auth/gmail-signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Spoofer', email: 'imranfahad200@gmail.com' }),
    });
    assert.equal(blockedAdminGmailSignup.status, 403);
    assert.equal(((await blockedAdminGmailSignup.json()) as any).code, 'PASSWORD_LOGIN_REQUIRED');

    const blockedAdminGmailLogin = await fetch(`${BASE_URL}/api/auth/gmail-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'imranfahad200@gmail.com' }),
    });
    assert.equal(blockedAdminGmailLogin.status, 403);
    assert.equal(((await blockedAdminGmailLogin.json()) as any).code, 'PASSWORD_LOGIN_REQUIRED');
    passed++;

    // 5. App Admin login via password works using both Mobile AND Owner Gmail
    const adminMobLogin = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: '0302 6527624', password: adminPass }),
    });
    const adminMobJson: any = await adminMobLogin.json();
    assert.equal(adminMobLogin.status, 200);
    assert.equal(adminMobJson.user.isAppAdmin, true);

    const adminEmailLogin = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'imranfahad200@gmail.com', password: adminPass }),
    });
    const adminEmailJson: any = await adminEmailLogin.json();
    assert.equal(adminEmailLogin.status, 200);
    assert.equal(adminEmailJson.user.isAppAdmin, true);
    const adminToken = adminEmailJson.token;
    passed++;

    // 6. General users create matches; only App Admin can explore, edit, reassign, and delete ALL app data
    const gmailMatchId = `m_e2e_gmail_${Date.now()}`;
    const mobMatchId = `m_e2e_mob_${Date.now()}`;

    const createGmailMatch = await fetch(`${BASE_URL}/api/matches`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${gmailUserToken}`,
      },
      body: JSON.stringify({
        id: gmailMatchId,
        matchTitle: 'Lahore Qalandars vs Karachi Kings Test',
        status: 'UPCOMING',
        venue: 'Gaddafi Stadium',
        teamA: { name: 'Lahore Qalandars', players: [] },
        teamB: { name: 'Karachi Kings', players: [] },
      }),
    });
    assert.equal(createGmailMatch.status, 201);

    const createMobMatch = await fetch(`${BASE_URL}/api/matches`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${mobileUserToken}`,
      },
      body: JSON.stringify({
        id: mobMatchId,
        matchTitle: 'Peshawar Zalmi vs Quetta Test',
        status: 'UPCOMING',
        venue: 'Rawalpindi Stadium',
        teamA: { name: 'Peshawar Zalmi', players: [] },
        teamB: { name: 'Quetta Gladiators', players: [] },
      }),
    });
    assert.equal(createMobMatch.status, 201);

    // Non-admin user MUST be blocked from Admin Data Explorer endpoints
    const nonAdminExplorer = await fetch(`${BASE_URL}/api/admin/data/explorer`, {
      headers: { Authorization: `Bearer ${gmailUserToken}` },
    });
    assert.equal(nonAdminExplorer.status, 403);

    const nonAdminPatch = await fetch(`${BASE_URL}/api/admin/data/matches/${gmailMatchId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${gmailUserToken}`,
      },
      body: JSON.stringify({ name: 'Hijacked Match' }),
    });
    assert.equal(nonAdminPatch.status, 403);

    const nonAdminDelete = await fetch(`${BASE_URL}/api/admin/data/matches/${gmailMatchId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${gmailUserToken}` },
    });
    assert.equal(nonAdminDelete.status, 403);
    passed++;

    // App Admin inspects both user-submitted matches with Mobile & Gmail attribution
    const adminExplorerRes = await fetch(`${BASE_URL}/api/admin/data/explorer?collection=matches`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const adminExplorerJson: any = await adminExplorerRes.json();
    assert.equal(adminExplorerRes.status, 200);
    assert.equal(adminExplorerJson.success, true);

    const gmailRec = adminExplorerJson.records.find((r: any) => r.id === gmailMatchId);
    const mobRec = adminExplorerJson.records.find((r: any) => r.id === mobMatchId);
    assert.ok(gmailRec, 'Admin explorer must include match submitted by Gmail user.');
    assert.equal(gmailRec.ownerEmail, testGmail);
    assert.equal(gmailRec.ownerName, 'Hamza Afridi');

    assert.ok(mobRec, 'Admin explorer must include match submitted by Mobile user.');
    assert.equal(mobRec.ownerMobile, '03219988776');
    assert.equal(mobRec.ownerName, 'Bilal Raza');

    // App Admin edits match title, status, venue, and reassigns owner to Mobile user
    const patchRes = await fetch(`${BASE_URL}/api/admin/data/matches/${gmailMatchId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: 'Admin Approved Final',
        status: 'LIVE',
        venue: 'National Stadium Karachi',
        ownerId: mobileUserId,
      }),
    });
    assert.equal(patchRes.status, 200);

    const verifyEditRes = await fetch(`${BASE_URL}/api/admin/data/explorer?collection=matches&q=${gmailMatchId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const verifyEditJson: any = await verifyEditRes.json();
    const updatedRec = verifyEditJson.records.find((r: any) => r.id === gmailMatchId);
    assert.ok(updatedRec);
    assert.equal(updatedRec.title, 'Admin Approved Final');
    assert.equal(updatedRec.status, 'LIVE');
    assert.equal(updatedRec.ownerId, mobileUserId);
    assert.equal(updatedRec.ownerMobile, '03219988776');

    // App Admin deletes both test matches
    const del1 = await fetch(`${BASE_URL}/api/admin/data/matches/${gmailMatchId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(del1.status, 200);

    const del2 = await fetch(`${BASE_URL}/api/admin/data/matches/${mobMatchId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(del2.status, 200);

    const afterDeleteRes = await fetch(`${BASE_URL}/api/admin/data/explorer?collection=matches&q=${gmailMatchId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const afterDeleteJson: any = await afterDeleteRes.json();
    assert.equal(afterDeleteJson.records.some((r: any) => r.id === gmailMatchId), false);
    passed++;

    console.log(`ALL ${passed} MOBILE/GMAIL AUTH & ADMIN DATA CONTROL TESTS PASSED!`);
  } finally {
    restoreDataFiles(backups);
  }
}

runTests().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
