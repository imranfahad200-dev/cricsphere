import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import WebSocket from 'ws';
import { canAccessFunctionTarget, isAppAdmin } from '../src/utils/rbac';
import type { UserAccount } from '../src/types';

const ROOT = process.cwd();
const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';
const WS_URL = BASE_URL.replace(/^http/, 'ws');

let passed = 0;
let failed = 0;

function check(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err: any) {
    failed++;
    console.error(`FAIL: ${name}: ${err?.message || err}`);
  }
}

async function checkAsync(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err: any) {
    failed++;
    console.error(`FAIL: ${name}: ${err?.message || err}`);
  }
}

function readBackup(relPath: string): string | null {
  const full = path.join(ROOT, relPath);
  return fs.existsSync(full) ? fs.readFileSync(full, 'utf-8') : null;
}

function restoreBackup(relPath: string, content: string | null) {
  const full = path.join(ROOT, relPath);
  if (content === null) {
    if (fs.existsSync(full)) fs.unlinkSync(full);
  } else {
    fs.writeFileSync(full, content, 'utf-8');
  }
}

function connectWsExpectClose(url: string): Promise<{ code: number; reason: string }> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const timer = setTimeout(() => {
      ws.terminate();
      reject(new Error('WebSocket did not close in time'));
    }, 5000);
    ws.on('close', (code, reason) => {
      clearTimeout(timer);
      resolve({ code, reason: reason.toString() });
    });
    ws.on('error', () => {
      // handled cleanly via close
    });
  });
}

function connectWsFirstSnapshot(url: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const timer = setTimeout(() => {
      ws.terminate();
      reject(new Error('Timed out waiting for TELEMETRY_SNAPSHOT'));
    }, 6000);
    ws.on('message', (data) => {
      try {
        const parsed = JSON.parse(data.toString());
        if (parsed?.type === 'TELEMETRY_SNAPSHOT' && parsed?.snapshot) {
          clearTimeout(timer);
          ws.close();
          resolve(parsed.snapshot);
        }
      } catch (err) {
        clearTimeout(timer);
        ws.close();
        reject(err);
      }
    });
    ws.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

async function main() {
  console.log('CRICSPHERE — 3D ARCHITECTURE & LIVE TELEMETRY TEST SUITE');

  const regularPlayer: UserAccount = {
    id: 'usr_player_arch',
    name: 'Regular Player',
    email: 'player.arch@cricsphere.local',
    role: 'player',
    createdAt: '2026-01-01T00:00:00.000Z',
  };
  const boardAdmin: UserAccount = {
    id: 'usr_board_arch',
    name: 'Board Official',
    email: 'board.arch@cricsphere.local',
    role: 'board_admin',
    createdAt: '2026-01-01T00:00:00.000Z',
  };
  const appAdmin: UserAccount = {
    id: 'usr_cricsphere_owner',
    name: 'App Admin',
    email: 'imranfahad200@gmail.com',
    role: 'super_admin',
    isAppAdmin: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  check('RBAC: architecture_3d strictly allows App Admin and blocks non-admins', () => {
    assert.equal(isAppAdmin(null), false);
    assert.equal(canAccessFunctionTarget(null, 'architecture_3d').allowed, false);
    assert.equal(canAccessFunctionTarget(regularPlayer, 'architecture_3d').allowed, false);
    assert.equal(canAccessFunctionTarget(boardAdmin, 'architecture_3d').allowed, false);
    assert.equal(canAccessFunctionTarget(appAdmin, 'architecture_3d').allowed, true);
  });

  const ping = await fetch(`${BASE_URL}/api/health`);
  assert.equal(ping.ok, true, 'Server must be running on port 3000');

  const backups = [
    'data/users.json',
    'data/sessions.json',
    'data/telemetry_stats.json',
    'data/app_functions.json',
  ].map((rel) => ({ rel, content: readBackup(rel) }));

  try {
    await checkAsync('Security: Unauthenticated HTTP & WS requests to telemetry fail closed', async () => {
      const res = await fetch(`${BASE_URL}/api/admin/architecture/telemetry`);
      assert.equal(res.status, 401);

      const wsClosed = await connectWsExpectClose(`${WS_URL}/api/telemetry/ws`);
      assert.equal(wsClosed.code, 1008);
    });

    await checkAsync('Security: Standard user gets 403 HTTP and 1008 WS close', async () => {
      const regRes = await fetch(`${BASE_URL}/api/auth/mobile-quick`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '03445566778', name: 'Arch Tester' }),
      });
      assert.equal(regRes.status, 201);
      const regData = await regRes.json();

      const snapRes = await fetch(`${BASE_URL}/api/admin/architecture/telemetry`, {
        headers: { Authorization: `Bearer ${regData.token}` },
      });
      assert.equal(snapRes.status, 403);

      const wsClosed = await connectWsExpectClose(
        `${WS_URL}/api/telemetry/ws?authToken=${encodeURIComponent(regData.token)}`
      );
      assert.equal(wsClosed.code, 1008);
    });

    await checkAsync('Real-Time Telemetry & Weak/MostUsed Diagnostics work with real API/UI traffic', async () => {
      const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'imranfahad200@gmail.com', password: 'criccoach123' }),
      });
      assert.equal(loginRes.status, 200);
      const loginData = await loginRes.json();
      const adminHeaders = { Authorization: `Bearer ${loginData.token}` };

      // 1. Capture initial snapshot
      const beforeRes = await fetch(`${BASE_URL}/api/admin/architecture/telemetry`, { headers: adminHeaders });
      assert.equal(beforeRes.status, 200);
      const beforeBody = await beforeRes.json();
      assert.equal(beforeBody.success, true);
      const beforeMatchesNode = beforeBody.snapshot.nodes.find((n: any) => n.id === 'fn_matches_center');
      const beforeHits = beforeMatchesNode?.hitsTotal || 0;
      const beforeViews = beforeMatchesNode?.clientViewsTotal || 0;

      // 2. Generate real workflow traffic on /api/matches & /api/boards + client view track
      const mRes1 = await fetch(`${BASE_URL}/api/matches`);
      assert.equal(mRes1.status, 200);
      const mRes2 = await fetch(`${BASE_URL}/api/matches`);
      assert.equal(mRes2.status, 200);
      const trackRes = await fetch(`${BASE_URL}/api/telemetry/track`, {
        method: 'POST',
        headers: { ...adminHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: 'matches', action: 'view', detail: 'Telemetry verification view' }),
      });
      assert.equal(trackRes.status, 200);

      // 3. Generate real 4xx errors on non-existent resource so error telemetry triggers cleanly
      const errRes = await fetch(`${BASE_URL}/api/boards/nonexistent_board_id_xyz`);
      assert.ok(errRes.status >= 400);

      // 4. Verify live HTTP snapshot reflects real traffic deltas & topology
      const afterRes = await fetch(`${BASE_URL}/api/admin/architecture/telemetry`, { headers: adminHeaders });
      assert.equal(afterRes.status, 200);
      const afterSnap = (await afterRes.json()).snapshot;
      const afterMatchesNode = afterSnap.nodes.find((n: any) => n.id === 'fn_matches_center');

      assert.ok(afterMatchesNode, 'fn_matches_center node must exist');
      assert.ok(afterMatchesNode.hitsTotal >= beforeHits + 2, 'Real /api/matches requests must increment hitsTotal');
      assert.ok(afterMatchesNode.clientViewsTotal >= beforeViews + 1, 'Client track event must increment views');
      assert.ok(Array.isArray(afterSnap.edges) && afterSnap.edges.length >= 10, 'Workflow edges must be populated');
      assert.ok(Array.isArray(afterSnap.mostUsed) && afterSnap.mostUsed.length > 0, 'Most used rankings must populate');
      assert.ok(Array.isArray(afterSnap.weakFunctions), 'Weak functions array must be present');

      // 5. Verify live WebSocket push stream for App Admin
      const wsSnap = await connectWsFirstSnapshot(
        `${WS_URL}/api/telemetry/ws?authToken=${encodeURIComponent(loginData.token)}`
      );
      assert.ok(Array.isArray(wsSnap.nodes) && wsSnap.nodes.length >= 20, 'WS stream pushes full node graph');
      assert.ok(wsSnap.activeWsClients.telemetry >= 1, 'Active telemetry WS count must include active client');
    });
  } finally {
    for (const item of backups) {
      restoreBackup(item.rel, item.content);
    }
  }

  console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Unhandled telemetry test failure:', err);
  process.exit(1);
});
