import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildScorecardShareUrl,
  buildScorecardTextSummary,
  computeInningsAnalytics,
  calculateRunRate,
  formatDismissalLine,
} from '../src/utils/scorecardShare';
import {
  buildScorecardFilename,
  computeExportLayoutMetrics,
} from '../src/utils/scorecardExport';
import { CricketMatch } from '../src/types';

const sampleMatch: CricketMatch = {
  id: 'match-test-scorecard-1',
  boardName: 'United Cricket Board',
  tournamentName: 'United Champions Cup 2026',
  matchNumber: 4,
  matchTitle: 'Lahore Strikers vs Karachi Kings',
  venue: 'Gaddafi Ground',
  date: '2026-12-10',
  time: '15:00',
  format: 'T20',
  totalOvers: 20,
  maxOversPerBowler: 4,
  ballType: 'Leather White',
  rules: {
    totalOvers: 20,
    maxOversPerBowler: 4,
    playersPerTeam: 15,
    playingXISize: 11,
    wideRuns: 1,
    wideRebowl: true,
    noBallRuns: 1,
    noBallRebowl: true,
    freeHitOnNoBall: true,
    byeAllowed: true,
    legByeAllowed: true,
    superOverOnTie: false,
    dlsAllowed: false,
    ballsPerOver: 6,
    powerplay1Overs: 6,
  },
  teamA: {
    teamId: 'team-ls',
    teamName: 'Lahore Strikers',
    shortName: 'LS',
    captainId: 'p1',
    viceCaptainId: 'p2',
    wicketkeeperId: 'p3',
    squadPlayerIds: ['p1', 'p2', 'p3'],
    playingXI: ['p1', 'p2', 'p3'],
    substitutes: [],
    isConfirmed: true,
    playerSnapshots: {
      p1: { id: 'p1', name: 'Babar Azam', primaryRole: 'Batter' },
      p2: { id: 'p2', name: 'Fakhar Zaman', primaryRole: 'Batter' },
      p3: { id: 'p3', name: 'Mohammad Rizwan', primaryRole: 'Wicketkeeper' },
    },
  },
  teamB: {
    teamId: 'team-kk',
    teamName: 'Karachi Kings',
    shortName: 'KK',
    captainId: 'p4',
    viceCaptainId: 'p5',
    wicketkeeperId: 'p6',
    squadPlayerIds: ['p4', 'p5', 'p6'],
    playingXI: ['p4', 'p5', 'p6'],
    substitutes: [],
    isConfirmed: true,
    playerSnapshots: {
      p4: { id: 'p4', name: 'Shan Masood', primaryRole: 'Batter' },
      p5: { id: 'p5', name: 'Shaheen Afridi', primaryRole: 'Bowler' },
      p6: { id: 'p6', name: 'Sarfaraz Ahmed', primaryRole: 'Wicketkeeper' },
    },
  },
  workflowStep: 'match_completed',
  toss: {
    winnerTeamId: 'team-ls',
    winnerTeamName: 'Lahore Strikers',
    decision: 'Bat',
    electedBy: 'Babar Azam',
    timestamp: '2026-12-10T10:00:00Z',
  },
  status: 'Completed',
  statusNote: 'Lahore Strikers won by 14 runs',
  currentInningsNumber: 2,
  lastSyncStatus: 'SYNCED',
  lastUpdated: '2026-12-10T14:00:00Z',
  innings1: {
    inningsNumber: 1,
    battingTeamId: 'team-ls',
    battingTeamName: 'Lahore Strikers',
    bowlingTeamId: 'team-kk',
    bowlingTeamName: 'Karachi Kings',
    totalRuns: 174,
    wickets: 5,
    oversBowled: '20.0',
    legalBallsBowled: 120,
    maxOvers: 20,
    isCompleted: true,
    extras: { wides: 4, noBalls: 1, byes: 2, legByes: 3, penalty: 0, total: 10 },
    batsmen: [
      {
        playerId: 'p1',
        name: 'Babar Azam',
        runs: 82,
        balls: 54,
        fours: 9,
        sixes: 2,
        strikeRate: 151.85,
        isStriker: false,
        isOut: true,
        battingPosition: 1,
        dismissal: { type: 'Caught', description: 'c Shan b Shaheen' },
      },
      {
        playerId: 'p2',
        name: 'Fakhar Zaman',
        runs: 46,
        balls: 28,
        fours: 4,
        sixes: 3,
        strikeRate: 164.28,
        isStriker: false,
        isOut: false,
        battingPosition: 2,
      },
    ],
    bowlers: [
      {
        playerId: 'p5',
        name: 'Shaheen Afridi',
        overs: '4.0',
        legalBalls: 24,
        maidens: 0,
        runs: 29,
        wickets: 3,
        economy: 7.25,
        wides: 1,
        noBalls: 0,
        isActive: false,
      },
    ],
    balls: [
      {
        id: 'b1',
        matchId: 'match-test-scorecard-1',
        inningsNumber: 1,
        legalBallSequence: 1,
        overNumber: 0,
        ballNumberInOver: 1,
        strikerId: 'p1',
        strikerName: 'Babar Azam',
        nonStrikerId: 'p2',
        nonStrikerName: 'Fakhar Zaman',
        bowlerId: 'p5',
        bowlerName: 'Shaheen Afridi',
        batterRuns: 4,
        extraRuns: 0,
        totalBallRuns: 4,
        isLegalDelivery: true,
        isWicket: false,
        commentary: 'FOUR through covers',
        timestamp: '2026-12-10T10:05:00Z',
      },
    ],
    fallOfWickets: [
      {
        wicketNumber: 1,
        teamScore: 112,
        overs: '12.4',
        playerId: 'p1',
        playerName: 'Babar Azam',
      },
    ],
    partnerships: [
      {
        batter1Id: 'p1',
        batter1Name: 'Babar Azam',
        batter2Id: 'p2',
        batter2Name: 'Fakhar Zaman',
        runs: 112,
        balls: 76,
        isCurrent: false,
      },
    ],
  },
  innings2: {
    inningsNumber: 2,
    battingTeamId: 'team-kk',
    battingTeamName: 'Karachi Kings',
    bowlingTeamId: 'team-ls',
    bowlingTeamName: 'Lahore Strikers',
    totalRuns: 160,
    wickets: 8,
    oversBowled: '20.0',
    legalBallsBowled: 120,
    maxOvers: 20,
    isCompleted: true,
    target: 175,
    extras: { wides: 3, noBalls: 0, byes: 0, legByes: 2, penalty: 0, total: 5 },
    batsmen: [
      {
        playerId: 'p4',
        name: 'Shan Masood',
        runs: 64,
        balls: 45,
        fours: 7,
        sixes: 1,
        strikeRate: 142.2,
        isStriker: false,
        isOut: true,
        battingPosition: 1,
      },
    ],
    bowlers: [
      {
        playerId: 'p2',
        name: 'Fakhar Zaman',
        overs: '4.0',
        legalBalls: 24,
        maidens: 0,
        runs: 31,
        wickets: 2,
        economy: 7.75,
        wides: 0,
        noBalls: 0,
        isActive: false,
      },
    ],
    balls: [],
    fallOfWickets: [],
    partnerships: [],
  },
  result: {
    winnerTeamId: 'team-ls',
    winnerTeamName: 'Lahore Strikers',
    marginType: 'runs',
    margin: 14,
    summaryText: 'Lahore Strikers won by 14 runs',
    playerOfTheMatchId: 'p1',
    playerOfTheMatchName: 'Babar Azam',
    playerOfTheMatchPerformance: '82 (54)',
    confirmedByAdmin: true,
  },
};

// 1. Share URL format test
const shareUrl = buildScorecardShareUrl('https://example.app/', '/', 'match-test-scorecard-1');
assert.equal(
  shareUrl,
  'https://example.app/?view=public_scoreboard&matchId=match-test-scorecard-1&public=true'
);

// 1.5 Clean dismissal formatting tests (never show batter score under batter name)
assert.equal(
  formatDismissalLine({ type: 'Caught', fielderName: 'Carey', bowlerName: 'Starc', description: 'Caught Starc 2 (3b)' }, true),
  'c Carey b Starc'
);
assert.equal(
  formatDismissalLine({ type: 'Caught', fielderName: 'Starc', bowlerName: 'Starc' }, true),
  'c & b Starc'
);
assert.equal(
  formatDismissalLine({ type: 'LBW', bowlerName: 'Rocchiccioli', description: 'LBW Rocchiccioli 68 (156b)' }, true),
  'lbw b Rocchiccioli'
);
assert.equal(
  formatDismissalLine({ type: 'Bowled', bowlerName: 'Starc', description: 'b Starc 12 (20b 2x4)' }, true),
  'b Starc'
);
assert.equal(
  formatDismissalLine({ type: 'Stumped', fielderName: 'Carey', bowlerName: 'Rocchiccioli' }, true),
  'st Carey b Rocchiccioli'
);
assert.equal(
  formatDismissalLine({ type: 'Run Out', fielderName: 'Smith' }, true),
  'run out (Smith)'
);
assert.equal(
  formatDismissalLine({ description: 'c Daniyal Ahmed b Hamza Rashid 54 (39b 5x4 2x6)' }, true),
  'c Daniyal Ahmed b Hamza Rashid'
);
assert.equal(
  formatDismissalLine({ type: 'Caught', description: 'c Shan b Shaheen' }, true),
  'c Shan b Shaheen'
);
assert.equal(formatDismissalLine(undefined, false), 'Not out');

// 2. Analytics calculation tests
assert.equal(calculateRunRate(174, '20.0'), '8.70');
const inn1Analytics = computeInningsAnalytics(sampleMatch, 1);
assert.ok(inn1Analytics);
assert.equal(inn1Analytics.runRate, '8.70');
assert.equal(inn1Analytics.topBatters[0].name, 'Babar Azam');
assert.equal(inn1Analytics.topBowlers[0].name, 'Shaheen Afridi');
assert.equal(inn1Analytics.didNotBat.length, 1);
assert.equal(inn1Analytics.didNotBat[0].name, 'Mohammad Rizwan');
assert.equal(inn1Analytics.didNotBat[0].roleTag, 'wk');
assert.equal(inn1Analytics.overSummaries.length, 1);
assert.equal(inn1Analytics.overSummaries[0].runsInOver, 4);

const inn2Analytics = computeInningsAnalytics(sampleMatch, 2);
assert.ok(inn2Analytics);
assert.equal(inn2Analytics.target, 175);
assert.equal(inn2Analytics.runsNeeded, 15);
assert.equal(inn2Analytics.ballsRemaining, 0);

// 3. Formatted text share summary checks
const summary = buildScorecardTextSummary(sampleMatch, shareUrl);
assert.ok(summary.includes('Lahore Strikers: 174/5 (20.0/20 ov · RR 8.70)'));
assert.ok(summary.includes('Karachi Kings: 160/8 (20.0/20 ov · RR 8.00)'));
assert.ok(summary.includes('Result: Lahore Strikers won by 14 runs'));
assert.ok(summary.includes('Player of the Match: Babar Azam (82 (54))'));
assert.ok(summary.includes(shareUrl));
assert.ok(!/crickslab|spotlight|اسپاٹ لائٹ/i.test(summary));

// 3.5 Export layout & filename tests
assert.equal(buildScorecardFilename(sampleMatch, 'pdf'), 'lahore-strikers-vs-karachi-kings-scorecard.pdf');
assert.equal(buildScorecardFilename(sampleMatch, 'png'), 'lahore-strikers-vs-karachi-kings-scorecard.png');
const exportMetrics = computeExportLayoutMetrics(sampleMatch);
assert.equal(exportMetrics.width, 1240);
assert.equal(exportMetrics.inningsCount, 2);
assert.equal(exportMetrics.innings1Batters, 2);
assert.equal(exportMetrics.innings2Batters, 1);
assert.equal(exportMetrics.hasPlayerOfMatch, true);
assert.ok(exportMetrics.height > 900);

// 4. Static compliance checks across modified UI files
const uiFiles = [
  'src/utils/scorecardShare.ts',
  'src/utils/scorecardExport.ts',
  'src/components/ShareScorecardModal.tsx',
  'src/components/ScorecardView.tsx',
  'src/components/PublicScoreboardView.tsx',
];
for (const rel of uiFiles) {
  const full = path.join(process.cwd(), rel);
  const content = fs.readFileSync(full, 'utf8');
  assert.ok(!/crickslab|cricheroes|spotlight|اسپاٹ لائٹ/i.test(content), `Disallowed term found in ${rel}`);
  assert.ok(!/window\.(open|alert)\s*\(/i.test(content), `Disallowed window.open/alert found in ${rel}`);
  assert.ok(!/animate-pulse/i.test(content), `Decorative animate-pulse found in ${rel}`);
}

// 5. CREX Scorecard Layout & Exact Terminology Assertions
const scorecardViewSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/ScorecardView.tsx'), 'utf8');
const exportSrc = fs.readFileSync(path.join(process.cwd(), 'src/utils/scorecardExport.ts'), 'utf8');
const publicSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/PublicScoreboardView.tsx'), 'utf8');

for (const [label, src] of [
  ['ScorecardView', scorecardViewSrc],
  ['scorecardExport', exportSrc],
] as const) {
  assert.ok(src.includes('Batter'), `${label} must use "Batter" column`);
  assert.ok(src.includes('Not out'), `${label} must show "Not out" subline`);
  assert.ok(src.includes('Did Not Bat') && src.includes('Yet to Bat'), `${label} must include Did Not Bat / Yet to Bat`);
  assert.ok(src.includes('Bowler') && src.includes('ER'), `${label} must use Bowler + ER terminology`);
  assert.ok(src.includes('Fall of Wickets') && src.includes('Score') && src.includes('Overs'), `${label} must include Fall of Wickets (Batter | Score | Overs)`);
  assert.ok(src.includes('Partnerships'), `${label} must include Partnerships section`);
  assert.ok(src.includes('opt to'), `${label} must use "opt to" toss phrasing`);
}
assert.ok(publicSrc.includes('ER '), 'PublicScoreboardView must use ER terminology');
assert.ok(scorecardViewSrc.includes('Playing XI'), 'ScorecardView must include Playing XI tab');

async function runLiveHttpChecks() {
  if (!process.argv.includes('--live-http')) return;
  const baseUrl = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';
  const listRes = await fetch(`${baseUrl}/api/matches`);
  assert.equal(listRes.status, 200, `Expected /api/matches 200, got ${listRes.status}`);
  const listJson = await listRes.json();
  const matches = Array.isArray(listJson?.data) ? listJson.data : [];

  if (matches.length > 0) {
    const firstId = matches[0].id;
    const singleRes = await fetch(`${baseUrl}/api/matches/${encodeURIComponent(firstId)}`);
    assert.equal(singleRes.status, 200);
    const singleJson = await singleRes.json();
    const matchData = singleJson?.data;
    assert.ok(matchData && matchData.id === firstId);
    assert.equal(matchData.ownerMobile, undefined, 'ownerMobile must not be exposed publicly');
    for (const squadKey of ['teamA', 'teamB'] as const) {
      const snaps = matchData?.[squadKey]?.playerSnapshots || {};
      for (const snap of Object.values(snaps) as any[]) {
        assert.equal(snap.mobile, undefined);
        assert.equal(snap.phone, undefined);
        assert.equal(snap.cnic, undefined);
        assert.equal(snap.cnicNumber, undefined);
        assert.equal(snap.email, undefined);
      }
    }
  }
}

runLiveHttpChecks()
  .then(() => {
    console.log('ALL SCORECARD & SHARE CHECKS PASSED');
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
