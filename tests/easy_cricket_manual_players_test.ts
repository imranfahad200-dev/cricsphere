import assert from 'assert';
import { formatCapitalizedPlayerName, normalizeManualPlayerName } from '../src/utils/playerName';
import { cricketEngine } from '../src/services/cricketEngine';

async function runTest(name: string, fn: () => Promise<void> | void) {
  const start = Date.now();
  try {
    process.stdout.write(`[TEST] ${name} ... `);
    await fn();
    console.log(`✓ PASSED (${Date.now() - start}ms)`);
  } catch (err: any) {
    console.log('✗ FAILED');
    console.error('       Error:', err?.message || err);
    throw err;
  }
}

async function runEasyCricketManualPlayersSuite() {
  console.log('================================================================');
  console.log('EASY CRICKET MANUAL PLAYERS & BLANK MATCH ISOLATION SUITE');
  console.log('================================================================');

  await runTest('Auto-capitalization formats first letter of every word cleanly', () => {
    assert.strictEqual(formatCapitalizedPlayerName('babar'), 'Babar');
    assert.strictEqual(formatCapitalizedPlayerName('babar azam'), 'Babar Azam');
    assert.strictEqual(formatCapitalizedPlayerName('ali '), 'Ali ');
    assert.strictEqual(formatCapitalizedPlayerName('  shaheen   afridi'), '  Shaheen   Afridi');
    assert.strictEqual(normalizeManualPlayerName('  fakhar   zaman  '), 'Fakhar Zaman');
    assert.strictEqual(normalizeManualPlayerName('محمد رضوان'), 'محمد رضوان');
    assert.strictEqual(normalizeManualPlayerName('   '), '');
  });

  await runTest('New match without openers starts 100% blank with zero saved/DB squad players', () => {
    const blankMatch = cricketEngine.createSingleMatch({
      teamAName: 'Lahore Falcons',
      teamBName: 'Karachi Kings XI',
      totalOvers: 5,
      maxOversPerBowler: 2,
      tossWinnerSide: 'teamA',
      tossDecision: 'Bat',
      startImmediately: false,
    });

    assert.strictEqual(blankMatch.teamA.squadPlayerIds.length, 0);
    assert.strictEqual(blankMatch.teamA.playingXI.length, 0);
    assert.strictEqual(Object.keys(blankMatch.teamA.playerSnapshots || {}).length, 0);

    assert.strictEqual(blankMatch.teamB.squadPlayerIds.length, 0);
    assert.strictEqual(blankMatch.teamB.playingXI.length, 0);
    assert.strictEqual(Object.keys(blankMatch.teamB.playerSnapshots || {}).length, 0);

    assert.strictEqual(blankMatch.teamA.isConfirmed, true);
    assert.strictEqual(blankMatch.teamB.isConfirmed, true);
    assert.strictEqual(blankMatch.workflowStep, 'openers_selection');

    // autoPopulateMatchSquad must not invent fake players
    const afterAutoCall = cricketEngine.autoPopulateMatchSquad(blankMatch.id, 'A');
    assert.strictEqual(afterAutoCall.teamA.playingXI.length, 0);
    assert.strictEqual(afterAutoCall.teamA.squadPlayerIds.length, 0);
  });

  await runTest('Single match with manual openers capitalizes names and isolates squad from next match', () => {
    const match1 = cricketEngine.createSingleMatch({
      teamAName: 'Street Challengers',
      teamBName: 'City Strikers',
      totalOvers: 6,
      maxOversPerBowler: 2,
      tossWinnerSide: 'teamA',
      tossDecision: 'Bat',
      strikerName: 'babar azam',
      nonStrikerName: 'mohammad rizwan',
      openingBowlerName: 'shaheen afridi',
      startImmediately: true,
    });

    assert.strictEqual(match1.status, 'Live');
    assert.strictEqual(match1.teamA.playingXI.length, 2, 'Only manually entered Team A openers exist');
    assert.strictEqual(match1.teamB.playingXI.length, 1, 'Only manually entered Team B bowler exists');

    assert.strictEqual(
      cricketEngine.getPlayerName(match1.innings1.currentStrikerId!, match1),
      'Babar Azam'
    );
    assert.strictEqual(
      cricketEngine.getPlayerName(match1.innings1.currentNonStrikerId!, match1),
      'Mohammad Rizwan'
    );
    assert.strictEqual(
      cricketEngine.getPlayerName(match1.innings1.currentBowlerId!, match1),
      'Shaheen Afridi'
    );

    // Scorer adds a player manually mid-match during scoring
    const addedBatter = cricketEngine.addManualPlayerToMatch(match1.id, 'batting', 'fakhar zaman', 'Batter');
    assert.strictEqual(addedBatter.name, 'Fakhar Zaman');
    const updatedMatch1 = cricketEngine.getMatch(match1.id)!;
    assert.strictEqual(updatedMatch1.teamA.playingXI.length, 3);
    assert.strictEqual(
      updatedMatch1.teamA.playerSnapshots?.[addedBatter.playerId]?.name,
      'Fakhar Zaman'
    );

    // Record a run, then wicket -> new manual batter, then complete over -> new manual bowler
    cricketEngine.recordBall(match1.id, { batterRuns: 4 });
    const strikerId = cricketEngine.getMatch(match1.id)!.innings1.currentStrikerId!;
    cricketEngine.recordBall(match1.id, {
      batterRuns: 0,
      isWicket: true,
      wicketDetails: {
        type: 'Bowled',
        outPlayerId: strikerId,
        outPlayerName: 'Babar Azam',
      },
      newBatsmanId: addedBatter.playerId,
      newBatsmanName: addedBatter.name,
    });

    const afterWicket = cricketEngine.getMatch(match1.id)!;
    assert.strictEqual(afterWicket.innings1.wickets, 1);
    assert.strictEqual(afterWicket.innings1.currentStrikerId, addedBatter.playerId);

    // Finish the remaining 4 legal balls of over 1
    for (let i = 0; i < 4; i++) {
      cricketEngine.recordBall(match1.id, { batterRuns: 1 });
    }

    const newBowler = cricketEngine.addManualPlayerToMatch(match1.id, 'bowling', 'haris rauf', 'Bowler');
    assert.strictEqual(newBowler.name, 'Haris Rauf');
    cricketEngine.changeBowler(match1.id, newBowler.playerId);
    const afterBowlerChange = cricketEngine.getMatch(match1.id)!;
    assert.strictEqual(afterBowlerChange.innings1.currentBowlerId, newBowler.playerId);

    // Create Match 2 with the EXACT SAME team names -> player list MUST start 100% BLANK
    const match2 = cricketEngine.createSingleMatch({
      teamAName: 'Street Challengers',
      teamBName: 'City Strikers',
      totalOvers: 6,
      maxOversPerBowler: 2,
      tossWinnerSide: 'teamA',
      tossDecision: 'Bat',
      startImmediately: false,
    });

    assert.strictEqual(match2.teamA.squadPlayerIds.length, 0, 'Match 2 Team A squad must start blank');
    assert.strictEqual(match2.teamA.playingXI.length, 0, 'Match 2 Team A XI must start blank');
    assert.strictEqual(Object.keys(match2.teamA.playerSnapshots || {}).length, 0);

    assert.strictEqual(match2.teamB.squadPlayerIds.length, 0, 'Match 2 Team B squad must start blank');
    assert.strictEqual(match2.teamB.playingXI.length, 0, 'Match 2 Team B XI must start blank');
    assert.strictEqual(Object.keys(match2.teamB.playerSnapshots || {}).length, 0);
  });

  await runTest('Over completion blocks unswitched bowler and keeps bowler overs in sync with team overs', () => {
    const match = cricketEngine.createSingleMatch({
      teamAName: 'Ghafoor Cricket Club',
      teamBName: 'United XI',
      totalOvers: 6,
      maxOversPerBowler: 2,
      tossWinnerSide: 'teamA',
      tossDecision: 'Bat',
      strikerName: 'aslma tp',
      nonStrikerName: 'qazi khan',
      openingBowlerName: 'bilal ali',
      startImmediately: true,
    });

    // Over 1: 6 legal balls for 13 runs
    for (const r of [2, 2, 2, 2, 2, 3]) {
      cricketEngine.recordBall(match.id, { batterRuns: r });
    }
    const afterOver1 = cricketEngine.getMatch(match.id)!;
    assert.strictEqual(afterOver1.innings1.oversBowled, '1.0');
    assert.strictEqual(afterOver1.innings1.lastBallCompletedOver, true);

    // Scoring ball 1.1 without switching bowler must be blocked
    assert.throws(
      () => cricketEngine.recordBall(match.id, { batterRuns: 1 }),
      /Over complete/
    );

    // Switch to Zeeshan Ahmed for Over 2
    const zeeshan = cricketEngine.addManualPlayerToMatch(match.id, 'bowling', 'zeeshan ahmed', 'Bowler');
    cricketEngine.changeBowler(match.id, zeeshan.playerId);

    // Over 2: 1, 2, 6, 1, 2, 0
    for (const r of [1, 2, 6, 1, 2, 0]) {
      cricketEngine.recordBall(match.id, { batterRuns: r });
    }

    const afterOver2 = cricketEngine.getMatch(match.id)!;
    assert.strictEqual(afterOver2.innings1.totalRuns, 25);
    assert.strictEqual(afterOver2.innings1.oversBowled, '2.0');
    assert.strictEqual(afterOver2.innings1.legalBallsBowled, 12);

    const zeeshanStats = afterOver2.innings1.bowlers.find((b) => b.playerId === zeeshan.playerId)!;
    assert.strictEqual(zeeshanStats.legalBalls, 6);
    assert.strictEqual(zeeshanStats.overs, '1.0');
    assert.strictEqual(zeeshanStats.runs, 12);
    assert.strictEqual(zeeshanStats.economy, 12);

    const integrity = cricketEngine.validateInningsIntegrity(afterOver2.innings1);
    assert.strictEqual(integrity.isValid, true, `Integrity failed: ${integrity.errors.join('; ')}`);

    // Simulate drifted/stale bowler count & duplicate entry from sync and verify sanitizeMatch repairs it
    const corrupted: any = JSON.parse(JSON.stringify(afterOver2));
    const dupBowler = { ...corrupted.innings1.bowlers[1], legalBalls: 0, overs: '0.0', runs: 0 };
    corrupted.innings1.bowlers[1].legalBalls = 5;
    corrupted.innings1.bowlers[1].overs = '0.5';
    corrupted.innings1.bowlers[1].economy = 14.4;
    corrupted.innings1.bowlers.push(dupBowler);

    const repaired = cricketEngine.sanitizeMatch(corrupted);
    assert.strictEqual(repaired.innings1.bowlers.length, 2, 'Duplicate bowler entry should be deduplicated');
    const repairedZeeshan = repaired.innings1.bowlers.find((b) => b.playerId === zeeshan.playerId)!;
    assert.strictEqual(repairedZeeshan.legalBalls, 6);
    assert.strictEqual(repairedZeeshan.overs, '1.0');
    assert.strictEqual(repairedZeeshan.economy, 12);
  });

  console.log('ALL EASY CRICKET MANUAL PLAYER TESTS PASSED!');
}

runEasyCricketManualPlayersSuite().catch((err) => {
  console.error('Suite failed:', err);
  process.exit(1);
});
