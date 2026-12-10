import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { LOCKS_FILE, REGISTRY_BACKUP_FILE, REGISTRY_FILE, TMP_LOCKS_FILE } from '../serverAppFunctionsService';

const BASE_URL = 'http://127.0.0.1:3000';
const SNAPSHOT_FILE = path.join(os.tmpdir(), 'cricsphere_fn_e2e_backup.json');
const SESSIONS_FILE = path.join(process.cwd(), 'data', 'sessions.json');
const ADMIN_SETUP_FILE = path.join(process.cwd(), 'data', 'admin_setup.json');
const SECURITY_AUDIT_FILE = path.join(process.cwd(), 'data', 'security_audit_events.json');

const FILES_TO_BACKUP = [
  REGISTRY_FILE,
  REGISTRY_BACKUP_FILE,
  LOCKS_FILE,
  TMP_LOCKS_FILE,
  SESSIONS_FILE,
  ADMIN_SETUP_FILE,
  SECURITY_AUDIT_FILE,
];

function saveSnapshot() {
  const data: Record<string, string | null> = {};
  for (const file of FILES_TO_BACKUP) {
    data[file] = fs.existsSync(file) ? fs.readFileSync(file, 'utf-8') : null;
  }
  fs.writeFileSync(SNAPSHOT_FILE, JSON.stringify(data), 'utf-8');
}

function restoreSnapshot() {
  if (!fs.existsSync(SNAPSHOT_FILE)) return;
  const data = JSON.parse(fs.readFileSync(SNAPSHOT_FILE, 'utf-8')) as Record<string, string | null>;
  for (const [file, content] of Object.entries(data)) {
    if (content === null) {
      if (fs.existsSync(file)) fs.unlinkSync(file);
    } else {
      fs.writeFileSync(file, content, 'utf-8');
    }
  }
  fs.unlinkSync(SNAPSHOT_FILE);
}

async function loginAdmin(): Promise<string> {
  const password = process.env.TEST_ADMIN_PASS;
  assert.ok(password && password.length >= 6, 'TEST_ADMIN_PASS env var required.');
  const res = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: '03026527624', password }),
  });
  const json: any = await res.json();
  assert.equal(res.status, 200, `Expected admin login 200, got ${res.status}: ${JSON.stringify(json)}`);
  assert.equal(json.success, true);
  assert.ok(json.token, 'Admin login must return bearer token');
  return json.token;
}

async function runSetupLocksPhase() {
  saveSnapshot();
  const token = await loginAdmin();
  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
    'X-Requested-With': 'XMLHttpRequest',
  };

  // 1. Temporarily disable fn_live_advertising
  const disableRes = await fetch(`${BASE_URL}/api/app/functions/fn_live_advertising/status`, {
    method: 'PATCH',
    headers: authHeaders,
    body: JSON.stringify({ status: 'DISABLED', reason: 'E2E Persistent Maintenance' }),
  });
  const disableJson: any = await disableRes.json();
  assert.equal(disableRes.status, 200);
  assert.equal(disableJson.updated.status, 'DISABLED');
  assert.ok(disableJson.signedLockToken, 'Admin mutation must return signedLockToken');

  // 2. Soft delete fn_ai_coach
  const softDelRes = await fetch(`${BASE_URL}/api/app/functions/fn_ai_coach`, {
    method: 'DELETE',
    headers: authHeaders,
  });
  const softDelJson: any = await softDelRes.json();
  assert.equal(softDelRes.status, 200);
  assert.equal(softDelJson.verification.persistedStatus, 'DELETED');

  // 3. Permanently delete built-in fn_broadcast_center
  const permDelRes = await fetch(`${BASE_URL}/api/app/functions/fn_broadcast_center?permanent=true`, {
    method: 'DELETE',
    headers: authHeaders,
  });
  const permDelJson: any = await permDelRes.json();
  assert.equal(permDelRes.status, 200);
  assert.ok(permDelJson.permanentlyDeletedIds.includes('fn_broadcast_center'));
  assert.ok(permDelJson.permanentlyDeletedTargets.includes('broadcast_center'));

  // 4. Call Reset Order (POST /api/app/functions/reset) and confirm locks stay untouched
  const resetOrderRes = await fetch(`${BASE_URL}/api/app/functions/reset`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ preserveStatuses: true }),
  });
  const resetOrderJson: any = await resetOrderRes.json();
  assert.equal(resetOrderRes.status, 200);
  assert.equal(resetOrderJson.preservedStatuses, true);
  assert.equal(
    resetOrderJson.functions.find((f: any) => f.id === 'fn_live_advertising')?.status,
    'DISABLED',
  );
  assert.equal(
    resetOrderJson.functions.find((f: any) => f.id === 'fn_ai_coach')?.status,
    'DELETED',
  );
  assert.ok(resetOrderJson.permanentlyDeletedIds.includes('fn_broadcast_center'));

  // 5. Public GET must NOT expose signedLockToken, MUST expose permanentlyDeletedIds & locked statuses
  const publicRes = await fetch(`${BASE_URL}/api/app/functions?_t=${Date.now()}`);
  const publicJson: any = await publicRes.json();
  assert.equal(publicRes.status, 200);
  assert.equal(publicJson.signedLockToken, undefined, 'Public GET must never leak signedLockToken');
  assert.equal(
    publicJson.functions.find((f: any) => f.id === 'fn_live_advertising')?.status,
    'DISABLED',
  );
  assert.ok(publicJson.permanentlyDeletedIds.includes('fn_broadcast_center'));

  // 6. Store token temporarily inside snapshot metadata for post-restart verification
  const snap = JSON.parse(fs.readFileSync(SNAPSHOT_FILE, 'utf-8'));
  snap.__signedLockToken = resetOrderJson.signedLockToken;
  snap.__adminToken = token;
  fs.writeFileSync(SNAPSHOT_FILE, JSON.stringify(snap), 'utf-8');

  console.log('PASS: setup-locks phase complete (ready for server restart verification).');
}

async function runVerifyAfterRestartPhase() {
  const snap = JSON.parse(fs.readFileSync(SNAPSHOT_FILE, 'utf-8'));
  const signedLockToken: string = snap.__signedLockToken;
  const adminToken: string = snap.__adminToken;

  // 1. After server restart, public GET /api/app/functions MUST STILL report all locks
  const res = await fetch(`${BASE_URL}/api/app/functions?_t=${Date.now()}`);
  const json: any = await res.json();
  assert.equal(res.status, 200);
  assert.equal(
    json.functions.find((f: any) => f.id === 'fn_live_advertising')?.status,
    'DISABLED',
    'fn_live_advertising must stay DISABLED after server restart',
  );
  assert.equal(
    json.functions.find((f: any) => f.id === 'fn_ai_coach')?.status,
    'DELETED',
    'fn_ai_coach must stay DELETED after server restart',
  );
  assert.equal(
    json.functions.some((f: any) => f.id === 'fn_broadcast_center'),
    false,
    'fn_broadcast_center must remain permanently deleted after server restart',
  );
  assert.ok(json.permanentlyDeletedIds.includes('fn_broadcast_center'));
  assert.ok(json.permanentlyDeletedTargets.includes('broadcast_center'));

  // 2. Runtime endpoints MUST remain blocked after restart
  const adsRes = await fetch(`${BASE_URL}/api/ads/offers`);
  assert.equal(adsRes.status, 423, 'Disabled module API must still reject with 423 Locked after restart');

  const aiCoachRes = await fetch(`${BASE_URL}/api/ai/coach-knowledge`);
  assert.equal(aiCoachRes.status, 410, 'Deleted module API must still reject with 410 Gone after restart');

  const permProbeRes = await fetch(`${BASE_URL}/api/app/functions/fn_broadcast_center/probe`);
  assert.equal(permProbeRes.status, 410, 'Permanently deleted built-in must probe 410 Gone after restart');

  // 3. Reconcile endpoint must reject unauthenticated callers (401) & accept valid admin caller
  const unauthReconcile = await fetch(`${BASE_URL}/api/app/functions/reconcile`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
    body: JSON.stringify({ signedLockToken }),
  });
  assert.equal(unauthReconcile.status, 401);

  const authReconcile = await fetch(`${BASE_URL}/api/app/functions/reconcile`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify({ signedLockToken }),
  });
  const authReconcileJson: any = await authReconcile.json();
  assert.equal(authReconcile.status, 200);
  assert.equal(authReconcileJson.success, true);

  console.log('PASS: verify-after-restart phase complete — all locks persisted cleanly across server restart.');
}

async function main() {
  const phaseArg = process.argv.find((a) => a.startsWith('--phase='));
  const phase = phaseArg ? phaseArg.split('=')[1] : 'setup-locks';

  if (phase === 'setup-locks') {
    await runSetupLocksPhase();
  } else if (phase === 'verify-after-restart') {
    await runVerifyAfterRestartPhase();
  } else if (phase === 'cleanup') {
    restoreSnapshot();
    console.log('PASS: cleanup phase restored pre-test disk snapshot.');
  } else {
    throw new Error(`Unknown phase: ${phase}`);
  }
}

main().catch((err) => {
  console.error('LIVE HTTP PERSISTENCE TEST FAILED:', err);
  try {
    restoreSnapshot();
  } catch {
    // ignore
  }
  process.exit(1);
});
