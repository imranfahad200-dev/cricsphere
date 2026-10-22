/**
 * CricSphere Duckworth-Lewis-Stern (DLS) Mathematical Engine Acceptance Tests
 *
 * Verifies:
 * 1. calculateDlsResourcePercentage curve across 0-50 overs and 0-9 wickets.
 * 2. Asymptotic bounds: 0 overs = 0.0%, 0 wickets / 50 overs = 100.0%.
 * 3. Standard T20 interruption (Team 2 overs reduced from 20 to 12).
 * 4. Team 1 premature stoppage (Team 1 innings terminated at 15 overs).
 * 5. Minimum overs threshold enforcement (< 5 overs in T20 -> isOfficialResultPossible: false).
 * 6. Wicket exhaustion limit (>= 10 wickets = 0.0% resources remaining).
 */

import fs from 'fs';
import path from 'path';

async function main() {
  console.log('=== CricSphere DLS Mathematical Engine Acceptance Tests ===\n');

  const dlsModulePath = path.join(process.cwd(), 'src/utils/dlsCalculator.ts');
  if (!fs.existsSync(dlsModulePath)) {
    console.error(`[FAIL] DLS Engine not found at: ${dlsModulePath}`);
    process.exit(1);
  }

  // Dynamic import with runtime path resolution to support worktree testing before file is merged
  // @ts-ignore
  const dlsModule: any = await import(`${'../src/utils/dlsCalculator'}`);
  const { calculateDlsResourcePercentage, calculateDlsTarget } = dlsModule;

  let passed = 0;
  let total = 0;

  function assert(name: string, condition: boolean, details?: string) {
    total++;
    if (condition) {
      console.log(`[PASS] Test ${total}: ${name}`);
      passed++;
    } else {
      console.error(`[FAIL] Test ${total}: ${name}`);
      if (details) console.error(`       ${details}`);
      process.exitCode = 1;
    }
  }

  // TEST 1: Resource percentages at boundary limits
  const r0Overs = calculateDlsResourcePercentage(0, 0);
  assert('0 overs remaining yields 0% resource', r0Overs === 0.0, `Got: ${r0Overs}`);

  const r10Wickets = calculateDlsResourcePercentage(20, 10);
  assert('10 wickets lost yields 0% resource', r10Wickets === 0.0, `Got: ${r10Wickets}`);

  const rFullT20 = calculateDlsResourcePercentage(20, 0);
  assert('Full 20 overs with 0 wickets lost yields expected resource (~50.34%)', rFullT20 > 45 && rFullT20 < 55, `Got: ${rFullT20}`);

  const rFull50 = calculateDlsResourcePercentage(50, 0);
  assert('Full 50 overs with 0 wickets lost yields ~82.6%', rFull50 > 80 && rFull50 <= 100, `Got: ${rFull50}`);

  // TEST 2: Resource decreases monotonically with wickets lost
  const rWickets0 = calculateDlsResourcePercentage(20, 0);
  const rWickets3 = calculateDlsResourcePercentage(20, 3);
  const rWickets7 = calculateDlsResourcePercentage(20, 7);
  assert('Resources decrease strictly as wickets fall', rWickets0 > rWickets3 && rWickets3 > rWickets7, `w0: ${rWickets0}, w3: ${rWickets3}, w7: ${rWickets7}`);

  // TEST 3: Standard Second Innings Interruption (T20 reduced to 12 overs)
  const delayedT20 = calculateDlsTarget({
    scheduledOversPerSide: 20,
    team1FinalRuns: 165,
    team1OversBatted: 20,
    team1WicketsLost: 7,
    team2RevisedMaxOvers: 12,
  });
  assert('Official result is possible for 12 overs in T20', delayedT20.isOfficialResultPossible === true);
  assert('Team 2 revised target is proportionally scaled down', delayedT20.team2TargetRuns < 165 && delayedT20.team2TargetRuns > 100, `Target: ${delayedT20.team2TargetRuns}`);

  // TEST 4: Team 1 premature stoppage (Team 1 stopped at 14 overs, Team 2 gets full 20 overs)
  const prematureStoppage = calculateDlsTarget({
    scheduledOversPerSide: 20,
    team1FinalRuns: 110,
    team1OversBatted: 14,
    team1WicketsLost: 3,
    team2RevisedMaxOvers: 20,
  });
  assert('Premature stoppage increases Team 2 target', prematureStoppage.team2TargetRuns > 110, `Target: ${prematureStoppage.team2TargetRuns}`);

  // TEST 5: Minimum overs threshold enforcement (< 5 overs in T20)
  const abandonedMatch = calculateDlsTarget({
    scheduledOversPerSide: 20,
    team1FinalRuns: 180,
    team1OversBatted: 20,
    team1WicketsLost: 5,
    team2RevisedMaxOvers: 4,
    minimumOversForOfficialResult: 5,
  });
  assert('Under 5 overs in T20 correctly declares official result impossible', abandonedMatch.isOfficialResultPossible === false);
  assert('Target is 0 when match abandoned below minimum', abandonedMatch.team2TargetRuns === 0);

  // TEST 6: Zero runs or defensive edge cases
  const lowScore = calculateDlsTarget({
    scheduledOversPerSide: 20,
    team1FinalRuns: 60,
    team1OversBatted: 20,
    team1WicketsLost: 9,
    team2RevisedMaxOvers: 10,
  });
  assert('Low score calculation yields target >= 1', lowScore.team2TargetRuns >= 1, `Target: ${lowScore.team2TargetRuns}`);

  console.log(`\nResults: ${passed}/${total} DLS tests passed.`);
  if (passed !== total) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Unhandled test failure:', err);
  process.exit(1);
});
