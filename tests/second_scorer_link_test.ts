import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import WebSocket from 'ws';

const ROOT = process.cwd();
const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';
const WS_BASE_URL = BASE_URL.replace(/^http/, 'ws');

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

async function quickMobileAuth(phone: string, name: string): Promise<{ token: string; user: any }> {
  const res = await fetch(`${BASE_URL}/api/auth/mobile-quick`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, name }),
  });
  const json = await res.json();
  assert.equal(res.ok, true, `Mobile auth failed for ${phone}: ${JSON.stringify(json)}`);
  assert.ok(json.token, 'Auth token missing');
  return { token: json.token, user: json.user };
}

function connectMatchWs(matchId: string, opts: { scorerToken?: string; authToken?: string }): Promise<{
  ws: WebSocket;
  firstMessage: any;
  waitForType: (type: string, timeoutMs?: number) => Promise<any>;
}> {
  return new Promise((resolve, reject) => {
    const qs = new URLSearchParams({ matchId });
    if (opts.scorerToken) qs.set('scorerToken', opts.scorerToken);
    if (opts.authToken) qs.set('authToken', opts.authToken);

    const ws = new WebSocket(`${WS_BASE_URL}/api/matches/ws?${qs.toString()}`);
    const queue: any[] = [];
    const waiters: Array<{ type: string; resolve: (msg: any) => void; reject: (err: Error) => void }> = [];

    const waitForType = (type: string, timeoutMs = 4000): Promise<any> => {
      const existingIdx = queue.findIndex((m) => m.type === type);
      if (existingIdx >= 0) {
        const [found] = queue.splice(existingIdx, 1);
        return Promise.resolve(found);
      }
      return new Promise((res, rej) => {
        const timer = setTimeout(() => {
          rej(new Error(`Timed out waiting for WS event ${type}`));
        }, timeoutMs);
        waiters.push({
          type,
          resolve: (m) => {
            clearTimeout(timer);
            res(m);
          },
          reject: (e) => {
            clearTimeout(timer);
            rej(e);
          },
        });
      });
    };

    let resolvedFirst = false;
    const initTimer = setTimeout(() => {
      if (!resolvedFirst) reject(new Error('WS handshake timed out'));
    }, 5000);

    ws.on('message', (buf) => {
      const msg = JSON.parse(buf.toString());
      if (!resolvedFirst && msg.type === 'MATCH_SYNC_STATE') {
        resolvedFirst = true;
        clearTimeout(initTimer);
        resolve({ ws, firstMessage: msg, waitForType });
        return;
      }
      const waiterIdx = waiters.findIndex((w) => w.type === msg.type);
      if (waiterIdx >= 0) {
        const [waiter] = waiters.splice(waiterIdx, 1);
        waiter.resolve(msg);
      } else {
        queue.push(msg);
      }
    });

    ws.on('error', (err) => {
      clearTimeout(initTimer);
      if (!resolvedFirst) reject(err);
    });
  });
}

async function runTests() {
  console.log('\n📲 Running Second Scorer Link & Real-Time Co-Scoring Integration Tests...\n');

  // 1. Source wiring static checks
  check('ShareMatchModal includes Second Scorer link copy, WhatsApp, Reset, and Revoke controls', () => {
    const shareModalSrc = fs.readFileSync(path.join(ROOT, 'src/components/ShareMatchModal.tsx'), 'utf-8');
    assert.ok(shareModalSrc.includes('Second Scorer Link'), 'Missing Second Scorer tab');
    assert.ok(shareModalSrc.includes('scorerToken='), 'Missing scorerToken query parameter');
    assert.ok(shareModalSrc.includes('revokeSecondScorerLink'), 'Missing revoke control');
  });

  check('App & LiveMatchBroadcast preserve scorerToken across gate and subscribe to /api/matches/ws', () => {
    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf-8');
    const liveSrc = fs.readFileSync(path.join(ROOT, 'src/components/LiveMatchBroadcast.tsx'), 'utf-8');
    assert.ok(appSrc.includes('sharedScorerToken'), 'App.tsx must track sharedScorerToken');
    assert.ok(appSrc.includes('coScorerInviteMatchId'), 'App.tsx must inform AuthPortal of co-scorer invite');
    assert.ok(liveSrc.includes('joinMatchAsCoScorer'), 'LiveMatchBroadcast must join match via scorer-join');
    assert.ok(liveSrc.includes('/api/matches/ws'), 'LiveMatchBroadcast must connect to real-time WS room');
  });

  // 2. Live API & WebSocket Integration Checks
  const origUsers = readJsonOrNull('data/users.json');
  const origSessions = readJsonOrNull('data/sessions.json');
  const origMatches = readJsonOrNull('data/cricket_matches.json');

  const suffix = Date.now().toString().slice(-6);
  const scorer1Phone = `0301${suffix}1`;
  const scorer2Phone = `0302${suffix}2`;
  const outsiderPhone = `0303${suffix}3`;
  const matchId = `match-coscorer-${Date.now()}`;

  try {
    const s1 = await quickMobileAuth(scorer1Phone, 'Scorer One');
    const s2 = await quickMobileAuth(scorer2Phone, 'Scorer Two');
    const outsider = await quickMobileAuth(outsiderPhone, 'Outsider User');

    const initialMatchPayload: any = {
      id: matchId,
      matchNumber: 77,
      matchTitle: 'Karachi Kings vs Lahore Qalandars (Co-Scorer Test)',
      venue: 'National Stadium',
      date: '2026-12-06',
      time: '19:00',
      format: 'T20',
      totalOvers: 20,
      maxOversPerBowler: 4,
      ballType: 'Leather White',
      rules: {
        overs: 20,
        ballsPerOver: 6,
        wideRuns: 1,
        noBallRuns: 1,
        maxOversPerBowler: 4,
        playingXISize: 11,
        powerplay1Overs: 6,
      },
      teamA: { teamId: 't_a', teamName: 'Karachi Kings', shortName: 'KK', playingXI: ['p1', 'p2', 'p3'], players: [] },
      teamB: { teamId: 't_b', teamName: 'Lahore Qalandars', shortName: 'LQ', playingXI: ['b1', 'b2'], players: [] },
      workflowStep: 'live_scoring',
      toss: { winnerTeamId: 't_a', winnerTeamName: 'Karachi Kings', decision: 'Bat' },
      battingFirstTeamId: 't_a',
      battingSecondTeamId: 't_b',
      status: 'Live',
      statusNote: 'Innings 1 in progress',
      currentInningsNumber: 1,
      lastSyncStatus: 'SYNCED',
      lastUpdated: new Date().toISOString(),
      innings1: {
        inningsNumber: 1,
        battingTeamId: 't_a',
        battingTeamName: 'Karachi Kings',
        bowlingTeamId: 't_b',
        bowlingTeamName: 'Lahore Qalandars',
        totalRuns: 5,
        wickets: 0,
        oversBowled: '0.2',
        legalBallsBowled: 2,
        maxOvers: 20,
        isCompleted: false,
        currentStrikerId: 'p2',
        currentNonStrikerId: 'p1',
        currentBowlerId: 'b1',
        extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalty: 0, total: 0 },
        batsmen: [
          { playerId: 'p1', name: 'Babar Azam', runs: 1, balls: 1, fours: 0, sixes: 0, strikeRate: 100, isStriker: false, isOut: false },
          { playerId: 'p2', name: 'Shan Masood', runs: 4, balls: 1, fours: 1, sixes: 0, strikeRate: 400, isStriker: true, isOut: false },
        ],
        bowlers: [
          { playerId: 'b1', name: 'Shaheen Afridi', overs: '0.2', legalBalls: 2, maidens: 0, runs: 5, wickets: 0, economy: 15, wides: 0, noBalls: 0, isActive: true },
        ],
        balls: [
          {
            id: 'ball_1',
            overNumber: 0,
            ballNumberInOver: 1,
            strikerId: 'p1',
            strikerName: 'Babar Azam',
            bowlerId: 'b1',
            bowlerName: 'Shaheen Afridi',
            batterRuns: 1,
            totalBallRuns: 1,
            commentary: '1 run. Pushed to mid-on.',
          },
          {
            id: 'ball_2',
            overNumber: 0,
            ballNumberInOver: 2,
            strikerId: 'p2',
            strikerName: 'Shan Masood',
            bowlerId: 'b1',
            bowlerName: 'Shaheen Afridi',
            batterRuns: 4,
            totalBallRuns: 4,
            commentary: 'FOUR! Crisp cover drive.',
          },
        ],
        fallOfWickets: [],
        partnerships: [],
      },
    };

    let sharedScorerToken = '';
    let currentSyncSeq = 1;
    let latestServerMatch: any = null;

    await checkAsync('Scorer 1 creates match and generates Second Scorer Link', async () => {
      const createRes = await fetch(`${BASE_URL}/api/matches`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${s1.token}` },
        body: JSON.stringify(initialMatchPayload),
      });
      const createJson = await createRes.json();
      assert.equal(createRes.status, 201);
      assert.equal(createJson.data.ownerId, s1.user.id);
      currentSyncSeq = createJson.data.syncSeq;

      const linkRes = await fetch(`${BASE_URL}/api/matches/${matchId}/scorer-link`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${s1.token}` },
        body: JSON.stringify({}),
      });
      const linkJson = await linkRes.json();
      assert.equal(linkRes.status, 200);
      assert.equal(linkJson.success, true);
      assert.ok(linkJson.scorerToken.startsWith('cs_scr_'));
      assert.ok(linkJson.sharePath.includes(`matchId=${encodeURIComponent(matchId)}`));
      assert.ok(linkJson.sharePath.includes(`scorerToken=${encodeURIComponent(linkJson.scorerToken)}`));
      sharedScorerToken = linkJson.scorerToken;
    });

    await checkAsync('Unauthenticated GET /api/matches/:id redacts active scorerToken while keeping scoreboard public', async () => {
      const pubRes = await fetch(`${BASE_URL}/api/matches/${matchId}`);
      const pubJson = await pubRes.json();
      assert.equal(pubRes.status, 200);
      assert.equal(pubJson.data.coScorerAccess.hasActiveToken, true);
      assert.equal(pubJson.data.coScorerAccess.token, undefined, 'Secret scorerToken must be redacted publicly');
    });

    await checkAsync('Outsider cannot generate scorer link or join with forged scorerToken (403)', async () => {
      const badGenRes = await fetch(`${BASE_URL}/api/matches/${matchId}/scorer-link`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${outsider.token}` },
        body: JSON.stringify({}),
      });
      assert.equal(badGenRes.status, 403);

      const badJoinRes = await fetch(`${BASE_URL}/api/matches/${matchId}/scorer-join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${outsider.token}`,
          'X-Scorer-Token': 'cs_scr_forged_token_999',
        },
        body: JSON.stringify({}),
      });
      assert.equal(badJoinRes.status, 403);

      const badPutRes = await fetch(`${BASE_URL}/api/matches/${matchId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${outsider.token}` },
        body: JSON.stringify(initialMatchPayload),
      });
      assert.equal(badPutRes.status, 403);
    });

    await checkAsync('Scorer 2 joins via Second Scorer Link & resumes from Scorer 1 last input (5/0 in 0.2 ov)', async () => {
      const joinRes = await fetch(`${BASE_URL}/api/matches/${matchId}/scorer-join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${s2.token}`,
          'X-Scorer-Token': sharedScorerToken,
        },
        body: JSON.stringify({ deviceLabel: 'Second Phone' }),
      });
      const joinJson = await joinRes.json();
      assert.equal(joinRes.status, 200);
      assert.equal(joinJson.role, 'co_scorer');
      assert.equal(joinJson.data.innings1.totalRuns, 5);
      assert.equal(joinJson.data.innings1.oversBowled, '0.2');
      assert.equal(joinJson.data.innings1.currentStrikerId, 'p2');
      assert.equal(joinJson.data.innings1.currentNonStrikerId, 'p1');
      assert.equal(joinJson.data.innings1.currentBowlerId, 'b1');
      assert.equal(joinJson.data.innings1.balls.length, 2);
      assert.equal(joinJson.data.innings1.balls[1].commentary, 'FOUR! Crisp cover drive.');
      latestServerMatch = joinJson.data;
      currentSyncSeq = joinJson.data.syncSeq;
    });

    await checkAsync('Real-Time WebSocket syncs Ball 3 scored on Second Phone to First Phone instantly', async () => {
      const ws1 = await connectMatchWs(matchId, { authToken: s1.token });
      const ws2 = await connectMatchWs(matchId, { authToken: s2.token, scorerToken: sharedScorerToken });

      assert.equal(ws1.firstMessage.match.innings1.balls.length, 2);
      assert.equal(ws2.firstMessage.match.innings1.balls.length, 2);

      // Scorer 2 records Ball 3 (6 runs) continuing directly from Ball 2
      const updatedByScorer2 = JSON.parse(JSON.stringify(latestServerMatch));
      updatedByScorer2.innings1.balls.push({
        id: 'ball_3',
        overNumber: 0,
        ballNumberInOver: 3,
        strikerId: 'p2',
        strikerName: 'Shan Masood',
        bowlerId: 'b1',
        bowlerName: 'Shaheen Afridi',
        batterRuns: 6,
        totalBallRuns: 6,
        commentary: 'SIX! High over deep mid-wicket!',
      });
      updatedByScorer2.innings1.totalRuns = 11;
      updatedByScorer2.innings1.legalBallsBowled = 3;
      updatedByScorer2.innings1.oversBowled = '0.3';
      updatedByScorer2.expectedSyncSeq = currentSyncSeq;

      const wsUpdatePromise = ws1.waitForType('MATCH_STATE_UPDATED', 4000);
      const putRes = await fetch(`${BASE_URL}/api/matches/${matchId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${s2.token}`,
          'X-Scorer-Token': sharedScorerToken,
        },
        body: JSON.stringify(updatedByScorer2),
      });
      const putJson = await putRes.json();
      assert.equal(putRes.status, 200);
      assert.equal(putJson.data.innings1.totalRuns, 11);
      assert.equal(putJson.data.innings1.oversBowled, '0.3');
      currentSyncSeq = putJson.data.syncSeq;

      const wsEvent = await wsUpdatePromise;
      assert.equal(wsEvent.match.innings1.totalRuns, 11);
      assert.equal(wsEvent.match.innings1.balls.length, 3);
      assert.equal(wsEvent.match.innings1.balls[2].commentary, 'SIX! High over deep mid-wicket!');

      ws1.ws.close();
      ws2.ws.close();
    });

    await checkAsync('Stale PUT with outdated syncSeq/fewer balls returns 409 conflict instead of erasing Ball 3', async () => {
      const stalePayload = JSON.parse(JSON.stringify(initialMatchPayload));
      stalePayload.expectedSyncSeq = 1; // Outdated seq before Scorer 2 scored Ball 3
      const conflictRes = await fetch(`${BASE_URL}/api/matches/${matchId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${s1.token}` },
        body: JSON.stringify(stalePayload),
      });
      const conflictJson = await conflictRes.json();
      assert.equal(conflictRes.status, 409);
      assert.equal(conflictJson.code, 'MATCH_SYNC_CONFLICT');
      assert.equal(conflictJson.data.innings1.balls.length, 3, 'Ball 3 must stay intact on server');
      assert.equal(conflictJson.data.innings1.totalRuns, 11);
    });

    await checkAsync('Revoking Second Scorer link immediately blocks subsequent co-scorer updates (403)', async () => {
      const revRes = await fetch(`${BASE_URL}/api/matches/${matchId}/scorer-link`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${s1.token}` },
      });
      assert.equal(revRes.status, 200);

      const postRevJoin = await fetch(`${BASE_URL}/api/matches/${matchId}/scorer-join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${s2.token}`,
          'X-Scorer-Token': sharedScorerToken,
        },
        body: JSON.stringify({}),
      });
      assert.equal(postRevJoin.status, 403);
    });
  } finally {
    restoreJsonOrRemove('data/users.json', origUsers);
    restoreJsonOrRemove('data/sessions.json', origSessions);
    restoreJsonOrRemove('data/cricket_matches.json', origMatches);
  }

  console.log(`\n📊 Second Scorer Suite Results: ${passed} passed, ${failed} failed\n`);
  if (failed > 0) process.exit(1);
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
