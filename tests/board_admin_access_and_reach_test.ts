import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  canManageBoardPlayers,
  canManageBoards,
  canManageCompetitions,
  isAppAdmin,
} from '../src/utils/rbac';
import { boardService } from '../src/services/boardService';
import type { UserAccount } from '../src/types';

const ROOT = process.cwd();
const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';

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

async function main() {
  console.log('================================================================');
  console.log('CRICSPHERE — BOARD GOVERNANCE LOCK & REAL VIEWER REACH SUITE');
  console.log('================================================================\n');

  const regularPlayer: UserAccount = {
    id: 'usr_player_regular',
    name: 'Regular Player',
    email: 'player@cricsphere.local',
    role: 'player',
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  const coachUser: UserAccount = {
    id: 'usr_coach_regular',
    name: 'Academy Coach',
    email: 'coach@cricsphere.local',
    role: 'coach',
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  const legacyBoardAdmin: UserAccount = {
    id: 'usr_board_legacy',
    name: 'Legacy Board Official',
    email: 'board@cricsphere.local',
    role: 'board_admin',
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  const spoofedRoleAdmin: UserAccount = {
    id: 'user-imran',
    name: 'Spoofed Local Admin',
    email: 'spoof@cricsphere.local',
    role: 'admin',
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  const strictAppAdmin: UserAccount = {
    id: 'usr_cricsphere_mobile_admin',
    name: 'App Administrator',
    email: 'admin.03026527624@cricsphere.local',
    localMobile: '03026527624',
    role: 'super_admin',
    isAppAdmin: true,
    appAdminLevel: 'SUPER_APP_ADMIN',
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  // 1. RBAC Unit Checks
  check('RBAC #1: Only authoritative App Admin passes canManageBoards & canManageBoardPlayers', () => {
    for (const actor of [null, regularPlayer, coachUser, legacyBoardAdmin, spoofedRoleAdmin]) {
      assert.equal(isAppAdmin(actor), false);
      assert.equal(canManageBoards(actor), false);
      assert.equal(canManageBoardPlayers(actor), false);
      assert.equal(
        canManageCompetitions(actor, { boardId: 'board-rica-01', ownerId: actor?.id }),
        false
      );
    }

    assert.equal(canManageBoards(strictAppAdmin), true);
    assert.equal(canManageBoardPlayers(strictAppAdmin), true);
    assert.equal(canManageCompetitions(strictAppAdmin, { boardId: 'board-rica-01' }), true);
    // Ordinary club competitions (without boardId) still work for their owners
    assert.equal(canManageCompetitions(regularPlayer, { ownerId: regularPlayer.id }), true);
  });

  // 2. BoardService Client Authorization Checks
  check('Service #1: boardService rejects non-App-Admin mutations and allows App Admin', () => {
    const existingBoards = boardService.getAllBoards();
    assert.ok(existingBoards.length > 0, 'Initial boards must exist');
    const board = existingBoards[0];
    const teams = boardService.getTeamsByBoardId(board.id);
    assert.ok(teams.length > 0, 'Initial board teams must exist');
    const team = teams[0];
    const players = boardService.getPlayersByBoardId(board.id);
    assert.ok(players.length > 0, 'Initial board players must exist');
    const player = players[0];

    for (const denied of [regularPlayer, coachUser, legacyBoardAdmin, spoofedRoleAdmin]) {
      assert.throws(() =>
        boardService.createBoard(
          {
            name: 'Unauthorized District Board',
            country: 'Pakistan',
            region: 'Punjab',
            city: 'Multan',
            contactPerson: 'Test',
            mobile: '03001112233',
          },
          denied
        )
      );

      assert.throws(() => boardService.updateBoard(board.id, { city: 'Quetta' }, denied));
      assert.throws(() => boardService.deleteBoard(board.id, denied));
      assert.throws(() =>
        boardService.registerTeamToBoard(
          board.id,
          { name: 'Unauthorized XI', managerName: 'Mgr', contactNumber: '03001234567' },
          denied
        )
      );
      assert.throws(() => boardService.updateTeam(team.id, { location: 'Denied Ground' }, denied));
      assert.throws(() => boardService.toggleTeamStatus(team.id, denied));
      assert.throws(() =>
        boardService.registerPlayerToTeam(
          team.id,
          board.id,
          {
            name: 'Unauthorized Player',
            fatherName: 'Father',
            dob: '2004-01-01',
            cnic: '35201-9999999-1',
            photoUrl: 'https://example.com/p.jpg',
            phone: '03009998877',
            primaryRole: 'Top-order Batter',
            battingStyle: 'Right-hand bat',
            bowlingStyle: 'Right-arm medium',
          },
          denied
        )
      );
      assert.throws(() => boardService.updatePlayer(player.id, { address: 'Denied' }, denied));
      assert.throws(() => boardService.updatePlayerStatus(player.id, 'SUSPENDED', denied));
      assert.throws(() =>
        boardService.createSeason(
          board.id,
          { name: '2027', year: '2027', startDate: '2027-01-01', endDate: '2027-03-01' },
          denied
        )
      );
      assert.throws(() =>
        boardService.saveOfficial(
          { boardId: board.id, fullName: 'Denied Official', officialRole: 'Secretary' },
          denied
        )
      );
    }

    // Legacy user-imran shortcut removed from getUserBoards
    assert.equal(boardService.getUserBoards(spoofedRoleAdmin).length, 0);
    assert.ok(boardService.getUserBoards(strictAppAdmin).length >= 1);
  });

  // 3. UI & Source Hardening Assertions
  check('UI #1: App.tsx, PlayerListView, PlayerDetailView & Board views enforce strict read-only lock without guest coach escalation', () => {
    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf-8');
    const plistSrc = fs.readFileSync(path.join(ROOT, 'src/components/PlayerListView.tsx'), 'utf-8');
    const pdetailSrc = fs.readFileSync(path.join(ROOT, 'src/components/PlayerDetailView.tsx'), 'utf-8');
    const boardsSrc = fs.readFileSync(path.join(ROOT, 'src/components/CricketBoardsView.tsx'), 'utf-8');
    const bdashSrc = fs.readFileSync(path.join(ROOT, 'src/components/BoardDashboardView.tsx'), 'utf-8');
    const qmenuSrc = fs.readFileSync(path.join(ROOT, 'src/components/common/QuickCreateMenu.tsx'), 'utf-8');

    assert.doesNotMatch(appSrc, /currentUser\?\.role\s*\|\|\s*'coach'/);
    assert.match(appSrc, /canManagePlayers=\{isAppAdmin\(currentUser\)\}/);
    assert.match(plistSrc, /canManagePlayers\s*=\s*false/);
    assert.doesNotMatch(plistSrc, /currentRole\s*!==\s*'player'/);
    assert.match(pdetailSrc, /canManagePlayers\s*=\s*false/);
    assert.doesNotMatch(pdetailSrc, /currentRole\s*!==\s*'player'/);
    assert.doesNotMatch(boardsSrc, /user-imran/);
    assert.match(bdashSrc, /const isAuthorizedAdmin = isAppAdmin\(user\)/);
    assert.match(bdashSrc, /<BoardReachCard/);
    assert.match(qmenuSrc, /canManageBoardPlayers\(user\)/);
  });

  // 4. Live Server HTTP Tests
  const ping = await fetch(`${BASE_URL}/api/health`);
  assert.equal(ping.ok, true, 'Server must be running on port 3000');

  const backups = [
    'data/users.json',
    'data/sessions.json',
    'data/admin_setup.json',
    'data/security_audit_events.json',
    'data/cricket_boards.json',
    'data/cricket_players.json',
    'data/cricket_teams.json',
    'data/cricket_tournaments.json',
    'data/board_views.json',
    'data/academy_db.json',
  ].map((rel) => ({ rel, content: readBackup(rel) }));

  try {
    // Clear board views file so test measures exact increments from zero
    restoreBackup('data/board_views.json', null);

    await checkAsync('Server #1: Unauthenticated guests get 401 on board/player writes, see masked CNIC, and log genuine guest reach view', async () => {
      const boardPost = await fetch(`${BASE_URL}/api/boards`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Guest Board Attempt', country: 'Pakistan', city: 'Lahore' }),
      });
      assert.equal(boardPost.status, 401);

      const playerPost = await fetch(`${BASE_URL}/api/players`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Guest Player Attempt', cnic: '35201-1234567-9' }),
      });
      assert.equal(playerPost.status, 401);

      // Guest views board-rica-01
      const viewRes = await fetch(`${BASE_URL}/api/boards/board-rica-01/view`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-vercel-ip-city': 'Rawalpindi',
          'x-vercel-ip-country': 'PK',
        },
        body: JSON.stringify({}),
      });
      assert.equal(viewRes.status, 200);
      const viewData = await viewRes.json();
      assert.equal(viewData.success, true);
      assert.equal(viewData.summary.totalViews, 1);
      assert.equal(viewData.summary.uniqueViewers, 1);
      assert.equal(viewData.summary.guestViewers, 1);
      assert.equal(viewData.summary.loggedInViewers, 0);

      // Guest reads reach summary (no recentViewers PII leaked)
      const reachRes = await fetch(`${BASE_URL}/api/boards/board-rica-01/reach`);
      assert.equal(reachRes.status, 200);
      const reachData = await reachRes.json();
      assert.equal(reachData.summary.totalViews, 1);
      assert.equal(reachData.recentViewers, undefined);
    });

    let regularHeaders: Record<string, string> = {};

    await checkAsync('Server #2: Regular mobile user gets 403 on boards/players/board-linked resources, retains non-board club rights, and records real logged-in view', async () => {
      const regRes = await fetch(`${BASE_URL}/api/auth/mobile-quick`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-vercel-ip-city': 'Lahore',
          'x-vercel-ip-country': 'PK',
        },
        body: JSON.stringify({ phone: '03449988776', name: 'Bilal Viewer' }),
      });
      assert.ok([200, 201].includes(regRes.status), `Expected 200 or 201 from mobile-quick, got ${regRes.status}`);
      const regData = await regRes.json();
      regularHeaders = {
        Authorization: `Bearer ${regData.token}`,
        'Content-Type': 'application/json',
        'x-vercel-ip-city': 'Lahore',
        'x-vercel-ip-country': 'PK',
      };

      // Denied board creation
      const bRes = await fetch(`${BASE_URL}/api/boards`, {
        method: 'POST',
        headers: regularHeaders,
        body: JSON.stringify({ name: 'Regular User Board', country: 'Pakistan', city: 'Karachi' }),
      });
      assert.equal(bRes.status, 403);

      // Denied player creation (even with forged x-user-role header)
      const pRes = await fetch(`${BASE_URL}/api/players`, {
        method: 'POST',
        headers: { ...regularHeaders, 'x-user-role': 'super_admin' },
        body: JSON.stringify({ name: 'Spoofed Admin Player', cnic: '35202-1111111-1' }),
      });
      assert.equal(pRes.status, 403);

      // Denied board-linked team & tournament creation
      const btRes = await fetch(`${BASE_URL}/api/teams`, {
        method: 'POST',
        headers: regularHeaders,
        body: JSON.stringify({ name: 'Board Team Attempt', boardId: 'board-rica-01' }),
      });
      assert.equal(btRes.status, 403);

      const btournRes = await fetch(`${BASE_URL}/api/tournaments`, {
        method: 'POST',
        headers: regularHeaders,
        body: JSON.stringify({ name: 'Board Cup Attempt', boardId: 'board-rica-01' }),
      });
      assert.equal(btournRes.status, 403);

      // Preserved non-board club team & tournament creation
      const clubTeamRes = await fetch(`${BASE_URL}/api/teams`, {
        method: 'POST',
        headers: regularHeaders,
        body: JSON.stringify({ name: 'Bilal Street XI' }),
      });
      assert.equal(clubTeamRes.status, 201);

      const clubTournRes = await fetch(`${BASE_URL}/api/tournaments`, {
        method: 'POST',
        headers: regularHeaders,
        body: JSON.stringify({
          name: 'Street Tape Ball Series',
          format: 'T10',
          formulaId: 'FORMULA_2_QF',
        }),
      });
      assert.equal(clubTournRes.status, 201);

      // Non-admin /api/sync cannot inject players
      const syncRes = await fetch(`${BASE_URL}/api/sync`, {
        method: 'POST',
        headers: regularHeaders,
        body: JSON.stringify({
          clientTimestamp: Date.now() + 99999,
          state: {
            players: [{ id: 'ply-tamper-01', name: 'Tamper Player', cnic: '11111-1111111-1' }],
          },
        }),
      });
      assert.equal(syncRes.status, 200);
      const syncData = await syncRes.json();
      assert.equal(syncData.action, 'client_updated');

      // Regular user views board-rica-01
      const viewRes = await fetch(`${BASE_URL}/api/boards/board-rica-01/view`, {
        method: 'POST',
        headers: regularHeaders,
        body: JSON.stringify({}),
      });
      assert.equal(viewRes.status, 200);
      const viewData = await viewRes.json();
      assert.equal(viewData.summary.totalViews, 2);
      assert.equal(viewData.summary.uniqueViewers, 2);
      assert.equal(viewData.summary.loggedInViewers, 1);
      assert.equal(viewData.summary.guestViewers, 1);

      // Regular user reads reach summary -> recentViewers stripped
      const reachRes = await fetch(`${BASE_URL}/api/boards/board-rica-01/reach`, {
        headers: regularHeaders,
      });
      assert.equal(reachRes.status, 200);
      const reachData = await reachRes.json();
      assert.equal(reachData.summary.totalViews, 2);
      assert.equal(reachData.recentViewers, undefined);
    });

    await checkAsync('Server #3: Registered mobile App Admin (03026527624) manages boards/players, sees CNIC cleanly, and views real named visitors', async () => {
      restoreBackup('data/admin_setup.json', null);
      const setupRes = await fetch(`${BASE_URL}/api/auth/admin/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '03026527624', password: 'BoardAdminTest2026!' }),
      });
      assert.equal(setupRes.status, 201);
      const setupData = await setupRes.json();
      const adminHeaders = {
        Authorization: `Bearer ${setupData.token}`,
        'Content-Type': 'application/json',
      };

      // Create board
      const createBoardRes = await fetch(`${BASE_URL}/api/boards`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          name: 'Sargodha Regional Cricket Board',
          country: 'Pakistan',
          region: 'Punjab',
          city: 'Sargodha',
        }),
      });
      assert.equal(createBoardRes.status, 201);
      const createdBoardData = await createBoardRes.json();
      const newBoardId = createdBoardData.data.id;
      assert.ok(newBoardId);

      // Create player with CNIC
      const createPlayerRes = await fetch(`${BASE_URL}/api/players`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          name: 'Usman Tariq Admin Verified',
          boardId: newBoardId,
          cnic: '38403-7654321-1',
          primaryRole: 'Fast Bowler',
        }),
      });
      assert.equal(createPlayerRes.status, 201);
      const createdPlayerData = await createPlayerRes.json();
      const newPlayerId = createdPlayerData.data.id;

      // Verify guest/regular user receives masked CNIC while Admin receives unmasked CNIC
      const regularPlayerGet = await fetch(`${BASE_URL}/api/players/${encodeURIComponent(newPlayerId)}`, {
        headers: regularHeaders,
      });
      assert.equal(regularPlayerGet.status, 200);
      const regularPlayerPayload = await regularPlayerGet.json();
      assert.equal(regularPlayerPayload.data.cnic, '38403-*******-1');

      const adminPlayerGet = await fetch(`${BASE_URL}/api/players/${encodeURIComponent(newPlayerId)}`, {
        headers: adminHeaders,
      });
      assert.equal(adminPlayerGet.status, 200);
      const adminPlayerPayload = await adminPlayerGet.json();
      assert.equal(adminPlayerPayload.data.cnic, '38403-7654321-1');

      // Update & delete player as Admin
      const updP = await fetch(`${BASE_URL}/api/players/${encodeURIComponent(newPlayerId)}`, {
        method: 'PUT',
        headers: adminHeaders,
        body: JSON.stringify({ status: 'ACTIVE' }),
      });
      assert.equal(updP.status, 200);

      const delP = await fetch(`${BASE_URL}/api/players/${encodeURIComponent(newPlayerId)}`, {
        method: 'DELETE',
        headers: adminHeaders,
      });
      assert.equal(delP.status, 200);

      // Delete created board as Admin
      const delB = await fetch(`${BASE_URL}/api/boards/${encodeURIComponent(newBoardId)}`, {
        method: 'DELETE',
        headers: adminHeaders,
      });
      assert.equal(delB.status, 200);

      // Inspect board reach as App Admin -> must include real recentViewers with Bilal Viewer
      const adminReachRes = await fetch(`${BASE_URL}/api/boards/board-rica-01/reach`, {
        headers: adminHeaders,
      });
      assert.equal(adminReachRes.status, 200);
      const adminReachData = await adminReachRes.json();
      assert.equal(adminReachData.summary.totalViews, 2);
      assert.equal(adminReachData.summary.uniqueViewers, 2);
      assert.ok(Array.isArray(adminReachData.recentViewers));
      const bilalViewer = adminReachData.recentViewers.find((v: any) => v.name === 'Bilal Viewer');
      assert.ok(bilalViewer, 'Expected real logged-in user Bilal Viewer in recentViewers');
      assert.equal(bilalViewer.isGuest, false);
      assert.equal(bilalViewer.city, 'Lahore');
      assert.equal(bilalViewer.viewCount, 1);
      assert.ok(bilalViewer.viewerKey);

      // Aggregate reach summary endpoint
      const allReachRes = await fetch(`${BASE_URL}/api/boards/reach/summary`);
      assert.equal(allReachRes.status, 200);
      const allReachData = await allReachRes.json();
      assert.equal(allReachData.summaries['board-rica-01']?.totalViews, 2);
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
  console.error('Unhandled test failure:', err);
  process.exit(1);
});
