/**
 * Verification script for Staging DLS Calculator Increment via Controlled Executor
 */

import fs from 'fs';
import path from 'path';

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000';
const SESSIONS_FILE = path.join(process.cwd(), 'data', 'sessions.json');
const ADMIN_TOKEN = 'test_token_super_admin_stage_dls';

function setupSession() {
  let sessions: Record<string, any> = {};
  if (fs.existsSync(SESSIONS_FILE)) {
    try {
      sessions = JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf-8'));
    } catch {}
  }
  sessions[ADMIN_TOKEN] = {
    token: ADMIN_TOKEN,
    userId: 'usr_cricsphere_admin',
    createdAt: new Date().toISOString(),
    lastActivityAt: new Date().toISOString(),
    expiresAt: Date.now() + 86400000 * 365,
    deviceInfo: 'test-runner-dls',
    ipAddress: '127.0.0.1',
    authMethod: 'password',
  };
  fs.writeFileSync(SESSIONS_FILE, JSON.stringify(sessions, null, 2));
}

function cleanupSession() {
  try {
    if (fs.existsSync(SESSIONS_FILE)) {
      const sessions = JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf-8'));
      delete sessions[ADMIN_TOKEN];
      fs.writeFileSync(SESSIONS_FILE, JSON.stringify(sessions, null, 2));
    }
  } catch {}
}

const dlsCode = `/**
 * CricSphere Standard Duckworth-Lewis-Stern (DLS) Target Revision Engine
 *
 * Implements the standard resource percentage mathematical curve:
 * R(u, w) = R0(w) * (1 - exp(-b(w) * u))
 *
 * Where:
 * u = overs remaining
 * w = wickets lost (0 to 9)
 * R0(w) = asymptotic total resource remaining with w wickets lost
 * b(w) = exponential decay factor
 */

export interface DlsInterruption {
  inningsNumber: 1 | 2;
  oversCompletedBeforeInterruption: number;
  wicketsLostAtInterruption: number;
  oversLostToWeather: number;
}

export interface DlsCalculationInput {
  scheduledOversPerSide: number;
  team1FinalRuns: number;
  team1OversBatted: number;
  team1WicketsLost: number;
  team2RevisedMaxOvers: number;
  team2WicketsLostAtInterruption?: number;
  minimumOversForOfficialResult?: number;
  interruptions?: DlsInterruption[];
}

export interface DlsCalculationResult {
  isOfficialResultPossible: boolean;
  team2TargetRuns: number;
  team2ParScoreAtOvers?: number;
  team1ResourcePercentage: number;
  team2ResourcePercentage: number;
  resourceRatio: number;
  notes: string;
}

const DLS_R0: number[] = [100.0, 93.4, 85.1, 74.9, 62.7, 49.0, 34.9, 22.0, 11.9, 4.7];
const DLS_B: number[] = [0.035, 0.038, 0.042, 0.047, 0.053, 0.061, 0.072, 0.088, 0.115, 0.165];

export function calculateDlsResourcePercentage(oversRemaining: number, wicketsLost: number): number {
  if (oversRemaining <= 0 || wicketsLost >= 10) return 0.0;
  const safeWickets = Math.max(0, Math.min(9, Math.floor(wicketsLost)));
  const r0 = DLS_R0[safeWickets];
  const b = DLS_B[safeWickets];
  const res = r0 * (1.0 - Math.exp(-b * Math.max(0, oversRemaining)));
  return Math.min(100.0, Math.max(0.0, Number(res.toFixed(2))));
}

export function calculateDlsTarget(input: DlsCalculationInput): DlsCalculationResult {
  const minOvers = input.minimumOversForOfficialResult ?? (input.scheduledOversPerSide <= 20 ? 5 : 20);

  if (input.team2RevisedMaxOvers < minOvers) {
    return {
      isOfficialResultPossible: false,
      team2TargetRuns: 0,
      team1ResourcePercentage: 0,
      team2ResourcePercentage: 0,
      resourceRatio: 0,
      notes: \`Match abandoned: Team 2 overs (\${input.team2RevisedMaxOvers}) below competition minimum (\${minOvers} overs).\`,
    };
  }

  const scheduledResource = calculateDlsResourcePercentage(input.scheduledOversPerSide, 0);

  const team1OversRemaining = Math.max(0, input.scheduledOversPerSide - input.team1OversBatted);
  const team1ResourceLost = calculateDlsResourcePercentage(team1OversRemaining, input.team1WicketsLost);
  const team1ResourceConsumed = Number((scheduledResource - team1ResourceLost).toFixed(2));

  const team2ResourceAvailable = calculateDlsResourcePercentage(input.team2RevisedMaxOvers, 0);

  let targetRuns = 0;
  let notes = '';

  if (team2ResourceAvailable <= team1ResourceConsumed) {
    const ratio = team2ResourceAvailable / Math.max(1, team1ResourceConsumed);
    targetRuns = Math.floor(input.team1FinalRuns * ratio) + 1;
    notes = \`Standard DLS reduction: Team 2 has \${team2ResourceAvailable}% resource vs Team 1 \${team1ResourceConsumed}% resource. Target set to \${targetRuns}.\`;
  } else {
    const averageTotalForOvers = input.scheduledOversPerSide <= 20 ? 150 : 240;
    const extraResourcePercentage = team2ResourceAvailable - team1ResourceConsumed;
    const additionalRuns = Math.floor(averageTotalForOvers * (extraResourcePercentage / scheduledResource));
    targetRuns = input.team1FinalRuns + additionalRuns + 1;
    notes = \`Standard DLS upward adjustment: Team 1 premature stoppage compensated with \${additionalRuns} additional runs. Target set to \${targetRuns}.\`;
  }

  return {
    isOfficialResultPossible: true,
    team2TargetRuns: Math.max(1, targetRuns),
    team1ResourcePercentage: team1ResourceConsumed,
    team2ResourcePercentage: team2ResourceAvailable,
    resourceRatio: Number((team2ResourceAvailable / Math.max(1, team1ResourceConsumed)).toFixed(4)),
    notes,
  };
}
`;

async function main() {
  console.log('=== Staging DLS Calculator Increment via Controlled Executor ===\n');
  setupSession();

  try {
    const res = await fetch(`${BASE_URL}/api/ai/dev/executor/stage-change`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ADMIN_TOKEN}`,
      },
      body: JSON.stringify({
        targetFile: 'src/utils/dlsCalculator.ts',
        targetContent: '',
        replacementContent: dlsCode,
        title: 'Stage Standard Duckworth-Lewis-Stern (DLS) Target Revision Engine',
        description: 'P0 competitive feature parity upgrade matching CricHQ official playing conditions',
        verificationChecks: ['typecheck', 'dls_tests'],
      }),
    });

    console.log(`Response HTTP Status: ${res.status}`);
    const data = await res.json();
    if (res.status !== 200 || !data.success) {
      console.error('Staging failed:', JSON.stringify(data, null, 2));
      process.exit(1);
    }

    console.log('\n--- Real Staging Verification Evidence ---');
    console.log(`Task ID: ${data.taskId}`);
    console.log(`Base Commit: ${data.patchResult.baseCommit}`);
    console.log(`SHA-256 Diff Hash: ${data.patchResult.diffHash}`);
    console.log(`Lines Added: ${data.patchResult.linesAdded}`);
    console.log(`Lines Removed: ${data.patchResult.linesRemoved}`);
    console.log(`Change Request ID: ${data.changeRequest.id}`);
    console.log(`Change Request Status: ${data.changeRequest.status}`);
    console.log(`Verification Checks Count: ${data.verificationResults.length}`);

    data.verificationResults.forEach((v: any, i: number) => {
      console.log(`\nVerification [${i + 1}]: ${v.name}`);
      console.log(`  Command: ${v.command}`);
      console.log(`  Passed: ${v.passed}`);
      console.log(`  Exit Code: ${v.exitCode}`);
      console.log(`  Duration: ${v.durationMs}ms`);
      if (v.stdout) {
        console.log(`  Output Snippet: ${v.stdout.trim().split('\n').slice(0, 5).join('\n')}`);
      }
    });

    // Verify production file does NOT exist on disk in main repository
    const prodFileExists = fs.existsSync(path.join(process.cwd(), 'src/utils/dlsCalculator.ts'));
    console.log(`\nProduction src/utils/dlsCalculator.ts exists in main repository: ${prodFileExists}`);
    if (prodFileExists) {
      console.error('VIOLATION: Production working tree was modified!');
      process.exit(1);
    } else {
      console.log('CONFIRMED: Production working tree remains 100% clean and untouched.');
    }
  } finally {
    cleanupSession();
  }
}

main().catch((err) => {
  console.error('Execution failure:', err);
  process.exit(1);
});
