import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Minimal DOM/Storage shims before importing app services
const memStorage = new Map<string, string>();
const memSessionStorage = new Map<string, string>();
const windowListeners = new Map<string, Array<(ev?: any) => void>>();

let simulatedOnline = false;

(globalThis as any).localStorage = {
  getItem: (k: string) => memStorage.get(k) ?? null,
  setItem: (k: string, v: string) => {
    memStorage.set(k, String(v));
  },
  removeItem: (k: string) => {
    memStorage.delete(k);
  },
  clear: () => memStorage.clear(),
};

(globalThis as any).sessionStorage = {
  getItem: (k: string) => memSessionStorage.get(k) ?? null,
  setItem: (k: string, v: string) => {
    memSessionStorage.set(k, String(v));
  },
  removeItem: (k: string) => {
    memSessionStorage.delete(k);
  },
  clear: () => memSessionStorage.clear(),
};

Object.defineProperty(globalThis, 'navigator', {
  configurable: true,
  value: {
    get onLine() {
      return simulatedOnline;
    },
    userAgent: 'CricSphereOfflineTest/1.0',
  },
});

(globalThis as any).document = {
  visibilityState: 'visible',
  addEventListener: () => {},
  removeEventListener: () => {},
};

(globalThis as any).window = {
  location: { origin: 'http://127.0.0.1:3000', search: '' },
  addEventListener: (event: string, fn: (ev?: any) => void) => {
    const arr = windowListeners.get(event) || [];
    arr.push(fn);
    windowListeners.set(event, arr);
  },
  removeEventListener: () => {},
  dispatchEvent: (ev: { type: string }) => {
    const arr = windowListeners.get(ev.type) || [];
    arr.forEach((fn) => fn(ev));
  },
};

function checkStaticOfflinePwaSetup() {
  const viteConfig = fs.readFileSync(path.resolve('vite.config.ts'), 'utf-8');
  assert.match(viteConfig, /VitePWA\(/, 'vite.config.ts must configure VitePWA');
  assert.match(viteConfig, /devOptions:\s*\{\s*enabled:\s*true/, 'VitePWA devOptions must be enabled for preview offline support');
  assert.match(viteConfig, /api-read-cache/, 'VitePWA must cache GET API reads for offline continuity');
  assert.doesNotMatch(viteConfig, /next-pwa/, 'Vite project must not use next-pwa');

  const mainTsx = fs.readFileSync(path.resolve('src/main.tsx'), 'utf-8');
  assert.match(mainTsx, /from\s+['"]virtual:pwa-register['"]/, 'src/main.tsx must import virtual:pwa-register');
  assert.match(mainTsx, /registerSW\(\s*\{\s*immediate:\s*true/, 'src/main.tsx must register Service Worker immediately');
  assert.doesNotMatch(mainTsx, /registration\.unregister\(/, 'src/main.tsx must not unregister Service Worker');

  const manifest = JSON.parse(fs.readFileSync(path.resolve('public/manifest.json'), 'utf-8'));
  assert.ok(manifest.short_name && manifest.short_name.length <= 12, 'manifest short_name must be <= 12 chars');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2, 'manifest must include icons');
  for (const icon of manifest.icons) {
    const cleanSrc = String(icon.src).split('?')[0].replace(/^\//, '');
    const iconFile = path.resolve('public', cleanSrc);
    assert.ok(fs.existsSync(iconFile), `Manifest icon missing: ${icon.src}`);
  }
  console.log('✓ PWA manifest, icons, VitePWA devOptions, and registerSW config verified');
}

async function testOfflineAuthAndSyncQueue() {
  const { authService } = await import('../src/services/authService');
  const { syncService } = await import('../src/services/syncService');

  syncService.clearQueueForTests();

  // 1. Offline general signup works cleanly without hitting network; admin mobile blocked offline
  simulatedOnline = false;
  await assert.rejects(
    () => authService.quickNameSignup('Admin Fake', '03026527624'),
    /network verification|password|internet|offline/i,
    'Admin number must never sign in offline'
  );

  const signupRes = await authService.quickNameSignup('Ali Raza Offline', '03001234567');
  assert.equal(signupRes.success, true);
  assert.equal(signupRes.user.name, 'Ali Raza Offline');
  assert.equal(signupRes.user.offlinePendingSync, true);
  assert.equal(signupRes.user.role, 'user');

  // Verify no sensitive token or admin role cached in localStorage
  const cachedProfileRaw = memStorage.get('cricsphere_offline_profile_v1') || '';
  assert.ok(cachedProfileRaw.includes('Ali Raza Offline'));
  assert.doesNotMatch(cachedProfileRaw, /authToken|Bearer|super_admin|passwordHash/i);

  // Reload simulation: validateSession while offline restores cached non-admin profile instead of wiping session
  const restoredOffline = await authService.validateSession();
  assert.equal(restoredOffline?.name, 'Ali Raza Offline');
  assert.equal(restoredOffline?.role, 'user');

  // 2. Enqueue every entity type while offline
  syncService.queueMatchSync({ id: 'm_off_1', matchTitle: 'Offline T20' } as any);
  syncService.queueMatchSync({ id: 'm_off_1', matchTitle: 'Offline T20 Updated' } as any); // should dedupe!
  syncService.queueDeliverySync('m_off_1', { id: 'ball_1', runs: 4 } as any);
  syncService.queueDeliverySync('m_off_1', { id: 'ball_2', runs: 6 } as any);
  syncService.queueTournamentSync({ id: 't_off_1', name: 'Offline Cup' } as any, 'create');
  syncService.queueLeagueSync({ id: 'l_off_1', name: 'Offline League' } as any, 'create');
  syncService.queueTeamSync({ id: 'tm_off_1', name: 'Offline XI' } as any, 'update');
  syncService.queueBoardsSync({
    boards: [{ id: 'b1' }],
    teams: [],
    players: [],
    competitions: [],
    seasons: [],
    officials: [],
    pools: [],
  });
  syncService.queueAcademyStateSync({ players: [], sessions: [{ id: 's1' }] } as any);
  syncService.queueLiveMatchSync({ id: 'live_1', status: 'Live' } as any);
  syncService.queueApiMutation({
    method: 'POST',
    url: '/api/sponsors',
    body: { id: 'sp_off_1', businessName: 'Offline Sponsor' },
    dedupeKey: 'sp_1',
  });

  // Deduplicated count = 1 match + 2 balls + 1 tournament + 1 league + 1 team + 1 boards + 1 academy + 1 live + 1 api = 10
  assert.equal(syncService.getPendingCount(), 10, 'Expected 10 queued offline operations');
  assert.equal(syncService.getStatus(), 'OFFLINE');

  // 3. Reconnect! Mock fetch and verify profile registers first + all 10 items upload cleanly
  const recordedCalls: Array<{ method: string; url: string; body: any }> = [];
  (globalThis as any).fetch = async (url: string, init?: RequestInit) => {
    const parsedBody = init?.body ? JSON.parse(String(init.body)) : undefined;
    recordedCalls.push({ method: init?.method || 'GET', url, body: parsedBody });

    if (url === '/api/auth/quick-signup') {
      return new Response(
        JSON.stringify({
          success: true,
          user: {
            id: 'usr_synced_ali',
            name: 'Ali Raza Offline',
            role: 'viewer',
            isAppAdmin: false,
            localMobile: '03001234567',
          },
          token: 'ephemeral_mem_token',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Simulate PUT /api/matches/m_off_1 or /api/teams/tm_off_1 returning 404 so fallback POST triggers
    if (init?.method === 'PUT' && (url.includes('/api/matches/m_off_1') || url.includes('/api/teams/tm_off_1'))) {
      return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  simulatedOnline = true;
  const result = await syncService.processQueue();

  assert.equal(result.remaining, 0, 'All offline queued operations must drain when back online');
  assert.equal(result.uploaded, 10, 'All 10 deduplicated offline operations must upload');
  assert.equal(syncService.getStatus(), 'SYNCED');
  assert.equal(authService.getUser()?.id, 'usr_synced_ali', 'Offline profile should sync to server ID');
  assert.equal(authService.getUser()?.offlinePendingSync, false);

  // Confirm quick-signup happened BEFORE match upload and match ID inherited real user ID
  assert.equal(recordedCalls[0].url, '/api/auth/quick-signup');
  const matchPostCall = recordedCalls.find((c) => c.method === 'POST' && c.url === '/api/matches');
  assert.ok(matchPostCall, 'PUT 404 fallback should POST offline-created match');
  assert.equal(matchPostCall.body.matchTitle, 'Offline T20 Updated');
  assert.equal(matchPostCall.body.ownerId, 'usr_synced_ali');

  assert.ok(recordedCalls.some((c) => c.url === '/api/matches/m_off_1/deliveries'));
  assert.ok(recordedCalls.some((c) => c.url === '/api/tournaments'));
  assert.ok(recordedCalls.some((c) => c.url === '/api/leagues'));
  assert.ok(recordedCalls.some((c) => c.url === '/api/teams' && c.method === 'POST'));
  assert.ok(recordedCalls.some((c) => c.url === '/api/boards/sync'));
  assert.ok(recordedCalls.some((c) => c.url === '/api/sync'));
  assert.ok(recordedCalls.some((c) => c.url === '/api/live-match'));
  assert.ok(recordedCalls.some((c) => c.url === '/api/sponsors'));

  console.log('✓ Offline signup, session recovery, IndexedDB/localStorage queue & full online auto-upload verified');
}

async function testLiveServerSyncSecurity() {
  if (!process.argv.includes('--live-http')) return;
  const { default: fetchImpl } = { default: undefined as any };
  // Use Node 20 native http request via standard Node http to avoid mocked global fetch
  const http = await import('node:http');
  const reqJson = (method: string, pathUrl: string, body?: any, headers: Record<string, string> = {}) =>
    new Promise<{ status: number; json: any }>((resolve, reject) => {
      const payload = body !== undefined ? JSON.stringify(body) : undefined;
      const req = http.request(
        {
          hostname: '127.0.0.1',
          port: 3000,
          path: pathUrl,
          method,
          headers: {
            ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}),
            ...headers,
          },
        },
        (res) => {
          let raw = '';
          res.on('data', (chunk) => (raw += chunk));
          res.on('end', () => {
            try {
              resolve({ status: res.statusCode || 0, json: raw ? JSON.parse(raw) : {} });
            } catch (e) {
              reject(e);
            }
          });
        }
      );
      req.on('error', reject);
      if (payload) req.write(payload);
      req.end();
    });

  // 1. Register a regular user via quick-signup (name + mobile mandatory)
  const signup = await reqJson('POST', '/api/auth/quick-signup', {
    name: 'Offline Sync Tester',
    phone: '03009876543',
  });
  assert.ok(signup.status === 200 || signup.status === 201, `Expected 200 or 201, got ${signup.status}`);
  const userToken = signup.json.token;

  // 2. Non-admin sync attempts to sneak a fake player AND includes a valid training session
  const syncRes = await reqJson(
    'POST',
    '/api/sync',
    {
      clientTimestamp: Date.now(),
      state: {
        players: [{ id: 'hack_ply_999', name: 'Unauthorized Player', cnic: '12345-6789012-3' }],
        sessions: [
          {
            id: 'sess_offline_test_1',
            date: new Date().toISOString().split('T')[0],
            playerId: 'player-1',
            playerName: 'Demo',
            category: 'Batting',
            drillName: 'Offline Net Drill',
            durationMinutes: 30,
            intensity: 'High',
            coachNotes: 'Merged from offline',
          },
        ],
      },
    },
    { Authorization: `Bearer ${userToken}` }
  );
  assert.equal(syncRes.status, 200);
  assert.equal(syncRes.json.success, true);
  assert.ok(
    !syncRes.json.data.players.some((p: any) => p.id === 'hack_ply_999'),
    'Non-admin /api/sync MUST NOT inject players'
  );
  assert.ok(
    syncRes.json.data.sessions.some((s: any) => s.id === 'sess_offline_test_1'),
    'Authenticated non-admin /api/sync should merge non-player training sessions'
  );

  // Restore/verify health
  const health = await reqJson('GET', '/api/health');
  assert.equal(health.status, 200);
  console.log('✓ Live /api/sync non-admin training merge & player governance protection verified');
}

(async () => {
  checkStaticOfflinePwaSetup();
  await testOfflineAuthAndSyncQueue();
  await testLiveServerSyncSecurity();
  process.exit(0);
})();
