import assert from 'assert';
import { formatDeliveryBadge } from '../src/utils/deliveryNotation';
import { cricketEngine } from '../src/services/cricketEngine';
import { broadcastService } from '../src/services/broadcastService';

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

async function runDeliveryNotationSuite() {
  console.log('================================================================');
  console.log('CRICKSLAB EXTRA & DELIVERY NOTATION TEST SUITE');
  console.log('================================================================');

  await runTest('formatDeliveryBadge formats normal deliveries accurately', () => {
    assert.strictEqual(formatDeliveryBadge({ batterRuns: 0, totalBallRuns: 0 }).label, '•');
    assert.strictEqual(formatDeliveryBadge({ batterRuns: 1, totalBallRuns: 1 }).label, '1');
    assert.strictEqual(formatDeliveryBadge({ batterRuns: 2, totalBallRuns: 2 }).label, '2');
    assert.strictEqual(formatDeliveryBadge({ batterRuns: 3, totalBallRuns: 3 }).label, '3');

    const four = formatDeliveryBadge({ batterRuns: 4, totalBallRuns: 4 });
    assert.strictEqual(four.label, '4');
    assert.strictEqual(four.isBoundary, true);
    assert.strictEqual(four.kind, 'four');

    const six = formatDeliveryBadge({ batterRuns: 6, totalBallRuns: 6 });
    assert.strictEqual(six.label, '6');
    assert.strictEqual(six.isBoundary, true);
    assert.strictEqual(six.kind, 'six');
  });

  await runTest('formatDeliveryBadge formats Wides with running & boundary extras (WD, WD+1..WD+5)', () => {
    assert.strictEqual(formatDeliveryBadge({ extraType: 'wide', wideRuns: 1, totalBallRuns: 1 }).label, 'WD');
    assert.strictEqual(formatDeliveryBadge({ extraType: 'wide', wideRuns: 2, totalBallRuns: 2 }).label, 'WD+1');
    assert.strictEqual(formatDeliveryBadge({ extraType: 'wide', wideRuns: 3, totalBallRuns: 3 }).label, 'WD+2');
    assert.strictEqual(formatDeliveryBadge({ extraType: 'wide', wideRuns: 4, totalBallRuns: 4 }).label, 'WD+3');

    const wdFour = formatDeliveryBadge({ extraType: 'wide', wideRuns: 5, totalBallRuns: 5, boundaryType: 'FOUR' });
    assert.strictEqual(wdFour.label, 'WD+4');
    assert.strictEqual(wdFour.isBoundary, true);
    assert.strictEqual(wdFour.runsCount, 5);

    // Custom rule: 2-run wide penalty + 2 running runs = 4 total wideRuns -> WD+2
    const customWd = formatDeliveryBadge(
      { extraType: 'wide', wideRuns: 4, totalBallRuns: 4 },
      { widePenalty: 2 }
    );
    assert.strictEqual(customWd.label, 'WD+2');
  });

  await runTest('formatDeliveryBadge formats No Balls with bat, bye, and leg-bye runs', () => {
    assert.strictEqual(formatDeliveryBadge({ extraType: 'noball', noBallRuns: 1, batterRuns: 0, totalBallRuns: 1 }).label, 'NB');
    assert.strictEqual(formatDeliveryBadge({ extraType: 'noball', noBallRuns: 1, batterRuns: 1, totalBallRuns: 2 }).label, 'NB+1');

    const nbFour = formatDeliveryBadge({ extraType: 'noball', noBallRuns: 1, batterRuns: 4, totalBallRuns: 5, boundaryType: 'FOUR' });
    assert.strictEqual(nbFour.label, 'NB+4');
    assert.strictEqual(nbFour.isBoundary, true);

    const nbSix = formatDeliveryBadge({ extraType: 'noball', noBallRuns: 1, batterRuns: 6, totalBallRuns: 7, boundaryType: 'SIX' });
    assert.strictEqual(nbSix.label, 'NB+6');
    assert.strictEqual(nbSix.isBoundary, true);

    const nbBye = formatDeliveryBadge({ extraType: 'noball', noBallRuns: 1, byeRuns: 2, batterRuns: 0, totalBallRuns: 3 });
    assert.strictEqual(nbBye.label, 'NB+2B');

    const nbByeBoundary = formatDeliveryBadge({ extraType: 'noball', noBallRuns: 1, byeRuns: 4, batterRuns: 0, totalBallRuns: 5, boundaryType: 'FOUR' });
    assert.strictEqual(nbByeBoundary.label, 'NB+4B');
    assert.strictEqual(nbByeBoundary.isBoundary, true);

    const nbLb = formatDeliveryBadge({ extraType: 'noball', noBallRuns: 1, legByeRuns: 1, batterRuns: 0, totalBallRuns: 2 });
    assert.strictEqual(nbLb.label, 'NB+1LB');
  });

  await runTest('formatDeliveryBadge formats Byes, Leg Byes, Penalties, and Wicket combinations', () => {
    assert.strictEqual(formatDeliveryBadge({ extraType: 'bye', byeRuns: 1, totalBallRuns: 1 }).label, '1B');
    assert.strictEqual(formatDeliveryBadge({ extraType: 'bye', byeRuns: 2, totalBallRuns: 2 }).label, '2B');
    const bFour = formatDeliveryBadge({ extraType: 'bye', byeRuns: 4, totalBallRuns: 4 });
    assert.strictEqual(bFour.label, '4B');
    assert.strictEqual(bFour.isBoundary, true);

    assert.strictEqual(formatDeliveryBadge({ extraType: 'legbye', legByeRuns: 1, totalBallRuns: 1 }).label, '1LB');
    assert.strictEqual(formatDeliveryBadge({ extraType: 'legbye', legByeRuns: 2, totalBallRuns: 2 }).label, '2LB');
    const lbFour = formatDeliveryBadge({ extraType: 'legbye', legByeRuns: 4, totalBallRuns: 4 });
    assert.strictEqual(lbFour.label, '4LB');
    assert.strictEqual(lbFour.isBoundary, true);

    assert.strictEqual(formatDeliveryBadge({ extraType: 'penalty', penaltyRuns: 5, totalBallRuns: 5 }).label, '5P');

    assert.strictEqual(formatDeliveryBadge({ isWicket: true, batterRuns: 0, totalBallRuns: 0 }).label, 'W');
    assert.strictEqual(formatDeliveryBadge({ isWicket: true, batterRuns: 1, totalBallRuns: 1 }).label, 'W+1');
    assert.strictEqual(formatDeliveryBadge({ isWicket: true, extraType: 'wide', wideRuns: 1, totalBallRuns: 1 }).label, 'WD+W');
    assert.strictEqual(formatDeliveryBadge({ isWicket: true, extraType: 'wide', wideRuns: 2, totalBallRuns: 2 }).label, 'WD+1+W');
    assert.strictEqual(formatDeliveryBadge({ isWicket: true, extraType: 'noball', noBallRuns: 1, batterRuns: 1, totalBallRuns: 2 }).label, 'NB+1+W');
    assert.strictEqual(formatDeliveryBadge({ isWicket: true, extraType: 'bye', byeRuns: 2, totalBallRuns: 2 }).label, '2B+W');
    assert.strictEqual(formatDeliveryBadge({ isWicket: true, extraType: 'legbye', legByeRuns: 1, totalBallRuns: 1 }).label, '1LB+W');
  });

  await runTest('formatDeliveryBadge normalizes legacy BroadcastBallRecord strings cleanly', () => {
    assert.strictEqual(formatDeliveryBadge({ text: '3Wd', extraType: 'WD', runs: 3 }).label, 'WD+2');
    assert.strictEqual(formatDeliveryBadge({ text: 'Wd', extraType: 'WD', runs: 1 }).label, 'WD');
    assert.strictEqual(formatDeliveryBadge({ text: 'WD+2', extraType: 'WD', runs: 3 }).label, 'WD+2');
    assert.strictEqual(formatDeliveryBadge({ text: 'B', extraType: 'B', runs: 2 }).label, '2B');
    assert.strictEqual(formatDeliveryBadge({ text: 'LB', extraType: 'LB', runs: 3 }).label, '3LB');
    assert.strictEqual(formatDeliveryBadge({ text: '5Nb', extraType: 'NB', runs: 5 }).label, 'NB+4');
  });

  await runTest('Live engine recordBall + This Over + Broadcast state preserve exact extra breakdown & math', () => {
    const match = cricketEngine.createSingleMatch({
      teamAName: 'Lahore Lions',
      teamBName: 'Karachi Eagles',
      totalOvers: 5,
      maxOversPerBowler: 2,
      tossWinnerSide: 'teamA',
      tossDecision: 'Bat',
      strikerName: 'Babar Azam',
      nonStrikerName: 'Fakhar Zaman',
      openingBowlerName: 'Shaheen Afridi',
      startImmediately: true,
    });

    const strikerId = match.innings1.currentStrikerId!;
    const nonStrikerId = match.innings1.currentNonStrikerId!;

    // 1. Wide + 0 -> WD (1 run, striker stays)
    cricketEngine.recordBall(match.id, { extraType: 'wide', extraRuns: 1 });
    assert.strictEqual(cricketEngine.getMatch(match.id)!.innings1.currentStrikerId, strikerId);

    // 2. Wide + 1 -> WD+1 (2 runs total, odd running run -> strike swaps!)
    cricketEngine.recordBall(match.id, { extraType: 'wide', extraRuns: 2 });
    assert.strictEqual(cricketEngine.getMatch(match.id)!.innings1.currentStrikerId, nonStrikerId);

    // 3. Wide + 2 -> WD+2 (3 runs total, even running runs -> strike stays on nonStrikerId)
    cricketEngine.recordBall(match.id, { extraType: 'wide', extraRuns: 3 });
    assert.strictEqual(cricketEngine.getMatch(match.id)!.innings1.currentStrikerId, nonStrikerId);

    // 4. Wide + 4 boundary -> WD+4 (5 runs total, boundary -> strike stays on nonStrikerId)
    cricketEngine.recordBall(match.id, { extraType: 'wide', extraRuns: 5, isBoundary: true });
    assert.strictEqual(cricketEngine.getMatch(match.id)!.innings1.currentStrikerId, nonStrikerId);

    // 5. 2 Byes -> 2B (legal ball 1, strike stays on nonStrikerId)
    cricketEngine.recordBall(match.id, { extraType: 'bye', extraRuns: 2, byeRuns: 2 });
    assert.strictEqual(cricketEngine.getMatch(match.id)!.innings1.currentStrikerId, nonStrikerId);

    // 6. 4 Byes boundary -> 4B (legal ball 2, boundary, strike stays)
    cricketEngine.recordBall(match.id, { extraType: 'bye', extraRuns: 4, byeRuns: 4, isBoundary: true });
    assert.strictEqual(cricketEngine.getMatch(match.id)!.innings1.currentStrikerId, nonStrikerId);

    // 7. 1 Leg Bye -> 1LB (legal ball 3, odd -> strike swaps back to strikerId)
    cricketEngine.recordBall(match.id, { extraType: 'legbye', extraRuns: 1, legByeRuns: 1 });
    assert.strictEqual(cricketEngine.getMatch(match.id)!.innings1.currentStrikerId, strikerId);

    // 8. 4 Leg Byes boundary -> 4LB (legal ball 4, strike stays on strikerId)
    cricketEngine.recordBall(match.id, { extraType: 'legbye', extraRuns: 4, legByeRuns: 4, isBoundary: true });
    assert.strictEqual(cricketEngine.getMatch(match.id)!.innings1.currentStrikerId, strikerId);

    // 9. No Ball -> NB (1 run, striker stays)
    cricketEngine.recordBall(match.id, { extraType: 'noball', batterRuns: 0 });
    assert.strictEqual(cricketEngine.getMatch(match.id)!.innings1.currentStrikerId, strikerId);

    // 10. No Ball + 4 off bat -> NB+4 (5 runs total, batter gets 4, strike stays)
    cricketEngine.recordBall(match.id, { extraType: 'noball', batterRuns: 4 });
    assert.strictEqual(cricketEngine.getMatch(match.id)!.innings1.currentStrikerId, strikerId);

    // 11. No Ball + 2 Byes -> NB+2B (3 runs total, batter gets 0, strike stays)
    cricketEngine.recordBall(match.id, { extraType: 'noball', batterRuns: 0, byeRuns: 2 });
    assert.strictEqual(cricketEngine.getMatch(match.id)!.innings1.currentStrikerId, strikerId);

    // 12. No Ball + 1 Leg Bye -> NB+1LB (2 runs total, batter gets 0, strike swaps to nonStrikerId)
    cricketEngine.recordBall(match.id, { extraType: 'noball', batterRuns: 0, legByeRuns: 1 });
    assert.strictEqual(cricketEngine.getMatch(match.id)!.innings1.currentStrikerId, nonStrikerId);

    const updated = cricketEngine.getMatch(match.id)!;
    const inn = updated.innings1;

    // Legal balls = 4 (2B, 4B, 1LB, 4LB) -> 0.4 overs
    assert.strictEqual(inn.legalBallsBowled, 4);
    assert.strictEqual(inn.oversBowled, '0.4');

    // Total runs: Wides (1+2+3+5=11) + Byes (2+4=6) + LegByes (1+4=5) + NB (1 + (1+4) + (1+2) + (1+1) = 11) = 33
    assert.strictEqual(inn.totalRuns, 33);
    assert.strictEqual(inn.extras.wides, 11);
    assert.strictEqual(inn.extras.byes, 8); // 2 + 4 + 2 (from NB+2B)
    assert.strictEqual(inn.extras.legByes, 6); // 1 + 4 + 1 (from NB+1LB)
    assert.strictEqual(inn.extras.noBalls, 4); // 4 no balls
    assert.strictEqual(inn.extras.total, 29);

    // Babar (strikerId) got only the 4 off bat from NB+4 (no runs from NB+2B or NB+1LB)
    const babar = inn.batsmen.find((b) => b.playerId === strikerId)!;
    assert.strictEqual(babar.runs, 4);
    assert.strictEqual(babar.fours, 1);

    // Check This Over deliveries formatting
    const thisOver = cricketEngine.getThisOverDeliveriesFromInnings(updated, inn);
    const labels = thisOver.map((b) => formatDeliveryBadge(b).label);
    assert.deepStrictEqual(labels, [
      'WD',
      'WD+1',
      'WD+2',
      'WD+4',
      '2B',
      '4B',
      '1LB',
      '4LB',
      'NB',
      'NB+4',
      'NB+2B',
      'NB+1LB',
    ]);

    // Check Broadcast State transformation preserves all 12 ball labels and doesn't mark WD+4 / 4B as bat fours
    const broadcastState = (broadcastService as any).transformMatchToBroadcastState(updated);
    const broadcastLabels = broadcastState.currentOverBalls.map((b: any) => b.text);
    assert.deepStrictEqual(broadcastLabels, labels);
    assert.strictEqual(broadcastState.currentOverBalls[3].isFour, false, 'WD+4 must NOT be tagged as batter four');
    assert.strictEqual(broadcastState.currentOverBalls[5].isFour, false, '4B must NOT be tagged as batter four');
    assert.strictEqual(broadcastState.currentOverBalls[9].isFour, true, 'NB+4 off bat MUST be tagged as batter four');

    const integrity = cricketEngine.validateInningsIntegrity(inn);
    assert.strictEqual(integrity.isValid, true, `Integrity check failed: ${integrity.errors.join('; ')}`);
  });

  console.log('ALL CRICKSLAB EXTRA & DELIVERY NOTATION TESTS PASSED!');
}

runDeliveryNotationSuite().catch((err) => {
  console.error('Suite failed:', err);
  process.exit(1);
});
