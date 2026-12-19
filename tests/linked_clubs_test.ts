import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  validateExternalClubUrl,
  resolveClubFetchUrl,
  extractFromJsonPayload,
  extractFromHtmlDocument,
  computeMirrorContentHash,
  buildDiffUpdateEvents,
  linkExternalClubUrl,
  loadLinkedClubs,
  removeLinkedClub,
} from '../serverLinkedClubsService.ts';
import type { LinkedClubMirror } from '../src/types/linkedClubTypes.ts';

function testSsrfValidation() {
  console.log('1. Testing SSRF URL Validation & Safe Redirect Targets...');
  assert.equal(validateExternalClubUrl('').valid, false);
  assert.equal(validateExternalClubUrl('ftp://club.example/feed').valid, false);
  assert.equal(validateExternalClubUrl('http://localhost:3000/club').valid, false);
  assert.equal(validateExternalClubUrl('http://127.0.0.1:8080/api').valid, false);
  assert.equal(validateExternalClubUrl('http://169.254.169.254/latest/meta-data/').valid, false);
  assert.equal(validateExternalClubUrl('http://192.168.1.10/club').valid, false);
  assert.equal(validateExternalClubUrl('http://10.0.0.5/club').valid, false);
  assert.equal(validateExternalClubUrl('http://172.16.0.9/club').valid, false);
  assert.equal(validateExternalClubUrl('https://internal-db.local/clubs').valid, false);

  const ok = validateExternalClubUrl('https://cricclubs.com/LahorePremierLeague/viewClub.do?clubId=42');
  assert.equal(ok.valid, true);
  assert.ok(ok.parsedUrl);

  const resolvedRemote = resolveClubFetchUrl(
    new URL('https://partner-cricket.example/?view=board_dashboard&boardId=board_rwp&shareBoard=true')
  );
  assert.equal(resolvedRemote.platform, 'CRICSPHERE_REMOTE');
  assert.equal(resolvedRemote.externalClubId, 'board_rwp');
  assert.equal(resolvedRemote.fetchUrl, 'https://partner-cricket.example/api/boards/board_rwp/public');
  console.log('   OK: SSRF blocks & remote CricSphere URL resolution verified.');
}

function testJsonAndHtmlExtraction() {
  console.log('2. Testing External JSON & HTML Club Extraction...');
  const baseUrl = new URL('https://external-club.example/club/lahore-falcons');

  const jsonSnapshot = extractFromJsonPayload(
    {
      club: {
        name: 'Lahore Falcons Cricket Club',
        shortName: 'LFCC',
        city: 'Lahore',
        country: 'Pakistan',
        season: '2026',
      },
      matches: [
        {
          id: 'm1',
          teamA: 'Lahore Falcons',
          teamB: 'Islamabad Eagles',
          status: 'Live',
          scoreA: '142/3 (15.4 ov)',
          scoreB: '168/7 (20.0 ov)',
          venue: 'Gaddafi Stadium',
        },
      ],
      players: [
        {
          id: 'p1',
          name: 'Hamza Tariq',
          role: 'Top Order Batter',
          teamName: 'Lahore Falcons',
          matches: 12,
          runs: 486,
          wickets: 2,
          average: 44.18,
          strikeRate: 138.4,
        },
      ],
      standings: [
        { teamName: 'Lahore Falcons', played: 6, won: 5, lost: 1, points: 10, nrr: '+1.240' },
      ],
    },
    baseUrl
  );

  assert.equal(jsonSnapshot.clubName, 'Lahore Falcons Cricket Club');
  assert.equal(jsonSnapshot.matches.length, 1);
  assert.equal(jsonSnapshot.matches[0].status, 'Live');
  assert.equal(jsonSnapshot.players.length, 1);
  assert.equal(jsonSnapshot.players[0].runs, 486);
  assert.equal(jsonSnapshot.standings.length, 1);
  assert.equal(jsonSnapshot.standings[0].points, 10);

  const sampleHtml = `
    <!doctype html>
    <html>
      <head>
        <title>Karachi Strikers Club</title>
        <meta property="og:description" content="Official Premier Club Portal" />
        <script type="application/ld+json">
          {
            "@context": "https://schema.org",
            "@type": "SportsTeam",
            "name": "Karachi Strikers CC",
            "location": { "@type": "Place", "address": { "addressLocality": "Karachi", "addressCountry": "Pakistan" } },
            "athlete": [
              { "name": "Bilal Asif", "role": "All-Rounder", "runs": 320, "wickets": 14 }
            ]
          }
        </script>
      </head>
      <body>
        <table>
          <tr><th>Team</th><th>P</th><th>W</th><th>L</th><th>NRR</th><th>Pts</th></tr>
          <tr><td>Karachi Strikers</td><td>8</td><td>6</td><td>2</td><td>+0.88</td><td>12</td></tr>
          <tr><td>Quetta Gladiators CC</td><td>8</td><td>4</td><td>4</td><td>-0.12</td><td>8</td></tr>
        </table>
        <table>
          <tr><th>Match</th><th>Score</th><th>Venue</th></tr>
          <tr><td>Karachi Strikers vs Multan Wolves</td><td>Won by 18 runs - Complete</td><td>National Bank Stadium</td></tr>
        </table>
      </body>
    </html>
  `;

  const htmlSnapshot = extractFromHtmlDocument(sampleHtml, baseUrl);
  assert.equal(htmlSnapshot.clubName, 'Karachi Strikers CC');
  assert.equal(htmlSnapshot.city, 'Karachi');
  assert.equal(htmlSnapshot.players.length, 1);
  assert.equal(htmlSnapshot.standings.length, 2);
  assert.equal(htmlSnapshot.standings[0].points, 12);
  assert.equal(htmlSnapshot.matches.length, 1);
  assert.equal(htmlSnapshot.matches[0].status, 'Completed');
  console.log('   OK: JSON + Schema.org + HTML table extractors verified.');
}

function testSourceOnlyDiffing() {
  console.log('3. Testing Strict Content-Hash Change Detection (Source-Only Updates)...');
  const baseUrl = new URL('https://club-source.example/api/club.json');
  const v1 = extractFromJsonPayload(
    {
      club: { name: 'Peshawar Panthers' },
      matches: [{ id: 'm1', teamA: 'Panthers', teamB: 'Titans', status: 'Live', scoreA: '110/2 (12.0 ov)' }],
      players: [{ id: 'p1', name: 'Salman Khan', runs: 210, wickets: 5 }],
      standings: [{ teamName: 'Panthers', played: 4, won: 3, points: 6 }],
    },
    baseUrl
  );

  const hashV1 = computeMirrorContentHash(v1);
  const hashV1Duplicate = computeMirrorContentHash({ ...v1 });
  assert.equal(hashV1, hashV1Duplicate, 'Unchanged source payload must produce identical SHA-256 hash');

  const fakeMirror: LinkedClubMirror = {
    id: 'lclub_test1',
    sourceUrl: baseUrl.href,
    resolvedFetchUrl: baseUrl.href,
    normalizedOrigin: baseUrl.origin,
    domain: baseUrl.hostname,
    platform: 'JSON_FEED',
    clubName: v1.clubName,
    syncStatus: 'SYNCED',
    syncIntervalSec: 15,
    autoSyncEnabled: true,
    readOnlyMirror: true,
    contentHash: hashV1,
    lastCheckedAt: new Date().toISOString(),
    lastUpdatedFromSourceAt: new Date().toISOString(),
    counts: { matches: 1, liveMatches: 1, players: 1, teams: 0, standings: 1 },
    matches: v1.matches,
    players: v1.players,
    teams: v1.teams,
    standings: v1.standings,
    updatesFeed: [],
  };

  // Source score & roster updated externally
  const v2 = extractFromJsonPayload(
    {
      club: { name: 'Peshawar Panthers' },
      matches: [{ id: 'm1', teamA: 'Panthers', teamB: 'Titans', status: 'Live', scoreA: '116/2 (12.1 ov)' }],
      players: [
        { id: 'p1', name: 'Salman Khan', runs: 216, wickets: 5 },
        { id: 'p2', name: 'Usman Tariq', runs: 95, wickets: 9 },
      ],
      standings: [{ teamName: 'Panthers', played: 4, won: 3, points: 6 }],
    },
    baseUrl
  );

  const hashV2 = computeMirrorContentHash(v2);
  assert.notEqual(hashV1, hashV2, 'Upstream score/roster update must produce new content hash');

  const diffs = buildDiffUpdateEvents(fakeMirror, v2, new Date().toISOString());
  assert.ok(diffs.some((d) => d.category === 'MATCHES'), 'Must emit MATCHES diff event');
  assert.ok(diffs.some((d) => d.category === 'PLAYERS'), 'Must emit PLAYERS diff event');
  assert.equal(diffs.some((d) => d.category === 'STANDINGS'), false, 'Unchanged standings must not emit fake diff');
  console.log('   OK: Cryptographic diff detection verified.');
}

async function testLiveServerEndpoints() {
  console.log('4. Testing Live Server Linked Clubs API & Read-Only Guard...');
  const listRes = await fetch('http://localhost:3000/api/linked-clubs');
  assert.equal(listRes.status, 200);
  const listJson = await listRes.json();
  assert.equal(listJson.success, true);
  assert.ok(Array.isArray(listJson.data));

  // Verify SSRF block over HTTP API
  const ssrfRes = await fetch('http://localhost:3000/api/linked-clubs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sourceUrl: 'http://127.0.0.1:3000/api/health' }),
  });
  assert.equal(ssrfRes.status, 400);

  // Verify strict read-only guard blocks manual edits
  const roPutRes = await fetch('http://localhost:3000/api/linked-clubs/lclub_demo', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clubName: 'Hacked Local Edit' }),
  });
  assert.equal(roPutRes.status, 403);

  const roRecordsRes = await fetch('http://localhost:3000/api/linked-clubs/lclub_demo/records', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ matches: [] }),
  });
  assert.equal(roRecordsRes.status, 403);

  // Verify unauthenticated/logged-out DELETE is blocked (403 App Admin only)
  const unauthDelRes = await fetch('http://localhost:3000/api/linked-clubs/lclub_demo?confirm=true', {
    method: 'DELETE',
    headers: { 'x-admin-unlink-confirm': 'true' },
  });
  assert.equal(unauthDelRes.status, 403);
  console.log('   OK: Live server routes, 403 read-only, and 403 admin-only unlink verified.');
}

function testDeepNestedAndModernHtmlExtraction() {
  console.log('5. Testing Deep Nested JSON, Window Hydration, RSC & Modern Card Extraction...');
  const baseUrl = new URL('https://cricheroes.com/club-profile/lahore-wolves');

  // Deeply nested club payload (e.g. clubDetails, liveMatches, teams[].players, tournaments[].pointsTable)
  const nestedSnap = extractFromJsonPayload(
    {
      clubDetails: {
        clubName: 'Lahore Wolves CC',
        city: 'Lahore',
        country: 'Pakistan',
        season: '2026',
      },
      schedule: {
        liveMatches: [
          {
            matchId: 'lm_1',
            homeTeam: { name: 'Lahore Wolves' },
            awayTeam: { name: 'Multan Tigers' },
            status: 'Live',
            teamAScore: '154/3 (16.2 ov)',
          },
        ],
      },
      registeredTeams: [
        {
          id: 'tm_1',
          teamName: 'Lahore Wolves First XI',
          players: [
            { playerName: 'Babar Azam', role: 'Batter', runs: 612, wickets: 0 },
            { playerName: 'Shaheen Afridi', role: 'Bowler', runs: 45, wickets: 28 },
          ],
        },
      ],
      tournaments: [
        {
          name: 'Premier Cup',
          pointsTable: [
            { team: 'Lahore Wolves First XI', played: 6, won: 5, lost: 1, points: 10, nrr: '+1.42' },
          ],
        },
      ],
    },
    baseUrl
  );

  assert.equal(nestedSnap.clubName, 'Lahore Wolves CC');
  assert.equal(nestedSnap.matches.length, 1);
  assert.equal(nestedSnap.matches[0].status, 'Live');
  assert.equal(nestedSnap.teams.length, 1);
  assert.equal(nestedSnap.players.length, 2);
  assert.equal(nestedSnap.players[0].teamName, 'Lahore Wolves First XI');
  assert.equal(nestedSnap.standings.length, 1);
  assert.equal(nestedSnap.standings[0].points, 10);

  // Modern SPA/SSR HTML with window.__INITIAL_STATE__ + div match cards (no <table>)
  const modernHtml = `
    <!doctype html>
    <html>
      <head><title>Quetta Falcons Club Portal</title></head>
      <body>
        <script>
          window.__INITIAL_STATE__ = {
            "club": { "name": "Quetta Falcons Cricket Club", "city": "Quetta" },
            "playerList": [{ "name": "Saud Shakeel", "role": "Batter", "runs": 410 }]
          };
        </script>
        <div class="match-card">
          <div>Quetta Falcons vs Karachi Kings</div>
          <div>172/5 (20 ov) - 165/8 (20 ov)</div>
          <div>Quetta Falcons won by 7 runs</div>
        </div>
      </body>
    </html>
  `;
  const cardSnap = extractFromHtmlDocument(modernHtml, new URL('https://falcons.example/club'));
  assert.equal(cardSnap.clubName, 'Quetta Falcons Cricket Club');
  assert.equal(cardSnap.players.length, 1);
  assert.equal(cardSnap.matches.length, 1);
  assert.equal(cardSnap.matches[0].teamA, 'Quetta Falcons');
  assert.equal(cardSnap.matches[0].scoreA, '172/5 (20 ov)');
  assert.equal(cardSnap.matches[0].status, 'Completed');
  console.log('   OK: Deep nested JSON, hydration globals, and HTML card parsing verified.');
}

function testJsonLdPriority() {
  console.log('6. Testing JSON-LD SportsTeam Priority Over Platform Organization...');
  const htmlWithPlatformOrg = `
    <!doctype html>
    <html>
      <head>
        <title>Mailsi XI Cricket Club</title>
        <script type="application/ld+json">
          {
            "@context": "https://schema.org",
            "@type": "Organization",
            "name": "Hosting Platform HQ",
            "address": {
              "streetAddress": "Via di Acqua Bullicante, 4",
              "addressLocality": "Roma",
              "addressCountry": "Italy"
            }
          }
        </script>
        <script type="application/ld+json">
          {
            "@context": "https://schema.org",
            "@type": "SportsTeam",
            "name": "Mailsi XI Cricket Club",
            "location": {
              "@type": "Place",
              "address": {
                "addressLocality": "Vehari",
                "addressCountry": "Pakistan"
              }
            }
          }
        </script>
      </head>
      <body><h1>Mailsi XI Cricket Club</h1></body>
    </html>
  `;
  const snap = extractFromHtmlDocument(htmlWithPlatformOrg, new URL('https://portal.example/team/mailsi-xi'));
  assert.equal(snap.clubName, 'Mailsi XI Cricket Club');
  assert.equal(snap.city, 'Vehari');
  assert.equal(snap.country, 'Pakistan');
  assert.equal((snap.city || '').includes('Roma'), false);
  console.log('   OK: SportsTeam metadata beats generic platform Organization HQ.');
}

async function testLiveOneLinkClubExtraction() {
  console.log('7. Testing Live OneLink Redirect & Real Team Data Extraction...');
  const targetUrl = 'https://crickslab.onelink.me/vW0x?s_c=CL23GRGO7N';
  let createdClubId: string | null = null;
  try {
    const result = await linkExternalClubUrl({ sourceUrl: targetUrl, syncIntervalSec: 30 });
    const club = result.club;
    createdClubId = club.id;

    console.log(
      `   Extracted: "${club.clubName}" | City: ${club.city} | Stats: ${JSON.stringify(
        club.teamStats
      )} | Matches: ${club.matches.length} | Players: ${club.players.length}`
    );

    assert.equal(club.clubName.toUpperCase(), 'GHAFOOR CRICKET CLUB MAILSI');
    assert.ok((club.city || '').includes('Vehari'), `Expected Vehari in city, got: ${club.city}`);
    assert.equal((club.city || '').includes('Roma'), false, 'Must not contain platform HQ Roma address');

    assert.ok(club.teamStats, 'teamStats must be populated');
    assert.ok((club.teamStats?.totalMatches ?? 0) >= 9, `Expected >= 9 total matches, got ${club.teamStats?.totalMatches}`);
    assert.ok(club.matches.length >= 6, `Expected >= 6 published matches, got ${club.matches.length}`);

    for (const m of club.matches) {
      const combined = `${m.teamA} ${m.teamB} ${m.title}`;
      assert.equal(combined.includes('Gujar Khan Vikings'), false, 'Must not leak unrelated Match Central fixture');
      assert.equal(combined.includes('Lahore Lions'), false, 'Must not leak unrelated Match Central fixture');
    }

    assert.ok(club.players.length >= 40, `Expected >= 40 squad players, got ${club.players.length}`);
    const imran = club.players.find((p) => p.name.toUpperCase().includes('MUHAMMAD IMRAN'));
    assert.ok(imran, 'Expected MUHAMMAD IMRAN in squad');
    assert.ok((imran?.runs ?? 0) > 0, 'Expected batting runs for MUHAMMAD IMRAN');
    assert.ok((imran?.wickets ?? 0) > 0, 'Expected bowling wickets for MUHAMMAD IMRAN');

    const nasir = club.players.find((p) => p.name.toUpperCase().includes('MUHAMMAD NASIR IQBAL'));
    assert.ok(nasir, 'Expected MUHAMMAD NASIR IQBAL in squad');
    assert.ok((nasir?.runs ?? 0) > 0 && (nasir?.wickets ?? 0) > 0, 'Expected full batting + bowling stats for MUHAMMAD NASIR IQBAL');

    assert.ok(
      (club.teamStats?.fieldingMatchesCompiled ?? 0) >= 6,
      `Expected fielding stats compiled from >= 6 scorecards, got ${club.teamStats?.fieldingMatchesCompiled}`
    );
    const topFielders = [...club.players]
      .filter((p) => (p.catches ?? 0) > 0)
      .sort((a, b) => (b.catches ?? 0) - (a.catches ?? 0));
    assert.ok(topFielders.length >= 5, `Expected at least 5 fielders with catches, got ${topFielders.length}`);
    console.log(
      '   Top 5 Fielders:',
      topFielders.slice(0, 5).map((p) => `${p.name} (${p.catches} ct, ${p.stumpings ?? 0} st, ${p.runOuts ?? 0} ro)`).join(' | ')
    );

    // Verify durable persistence: wiping primary data/linked_clubs.json to [] MUST auto-recover the club
    const primaryFile = path.join(process.cwd(), 'data', 'linked_clubs.json');
    fs.writeFileSync(primaryFile, '[]', 'utf-8');
    const recovered = loadLinkedClubs();
    assert.ok(
      recovered.some((c) => c.id === club.id),
      'Linked club must auto-recover from backup/tmp ledger when primary file is reset to []'
    );
    console.log('   OK: Auto-recovery from backup/ledger verified after simulated primary reset.');

    console.log('   OK: Live OneLink club extraction returned accurate real batting, bowling, and fielding records.');
  } finally {
    if (createdClubId) {
      removeLinkedClub(createdClubId);
    }
  }
}

async function main() {
  testSsrfValidation();
  testJsonAndHtmlExtraction();
  testSourceOnlyDiffing();
  await testLiveServerEndpoints();
  testDeepNestedAndModernHtmlExtraction();
  testJsonLdPriority();
  await testLiveOneLinkClubExtraction();
  console.log('ALL LINKED CLUBS TESTS PASSED!');
}

main().catch((err) => {
  console.error('LINKED CLUBS TEST FAILED:', err);
  process.exit(1);
});
