import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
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
  console.log('CRICSPHERE — CLUB CUT & MOVE TRANSFER & SERVER SYNC TEST SUITE');
  console.log('================================================================\n');

  const regularPlayer: UserAccount = {
    id: 'usr_player_regular',
    name: 'Regular Player',
    email: 'player@cricsphere.local',
    role: 'player',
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

  let oldBoardId = '';
  let unitedBoardId = '';
  const createdTeamIds: string[] = [];
  const customLogos = new Map<string, string>();

  check('Unit #1: Setup source board with 26 clubs + logos & target United Cricket Board (App Admin only)', () => {
    const oldBoard = boardService.createBoard(
      {
        name: `Previous District Board ${Date.now()}`,
        city: 'Lahore',
        region: 'Punjab',
        country: 'Pakistan',
        email: 'oldboard@example.com',
      },
      strictAppAdmin
    );
    oldBoardId = oldBoard.id;

    const unitedBoard = boardService.createBoard(
      {
        name: `United Cricket Board ${Date.now()}`,
        city: 'Islamabad',
        region: 'Federal',
        country: 'Pakistan',
        email: 'unitedcricketboard@gmail.com',
      },
      strictAppAdmin
    );
    unitedBoardId = unitedBoard.id;

    for (let i = 1; i <= 26; i++) {
      const logoPayload = `data:image/png;base64,CLUB_LOGO_${i}_DATA`;
      const team = boardService.registerTeamToBoard(
        oldBoardId,
        {
          name: `Test Club Alpha ${i}`,
          shortName: `TC${i}`,
          logo: logoPayload,
          location: 'Lahore, Punjab',
          managerName: `Manager ${i}`,
        },
        strictAppAdmin
      );
      createdTeamIds.push(team.id);
      customLogos.set(team.id, logoPayload);
    }

    assert.equal(boardService.getTeamsByBoardId(oldBoardId).length, 26);
    assert.equal(boardService.getTeamsByBoardId(unitedBoardId).length, 0);

    // Register a player inside Club #1 to verify linked player boardId migration
    boardService.registerPlayerToTeam(
      createdTeamIds[0],
      oldBoardId,
      {
        name: 'Hamza Tariq',
        fatherName: 'Tariq Mahmood',
        cnic: '35201-9988776-1',
        phone: '03001122334',
        photoUrl: 'data:image/png;base64,PLY_PHOTO_1',
      },
      strictAppAdmin
    );
  });

  check('Unit #2: Non-App-Admin cannot call moveTeamsToBoard', () => {
    assert.throws(
      () =>
        boardService.moveTeamsToBoard(
          {
            teamIds: createdTeamIds,
            sourceBoardId: oldBoardId,
            targetBoardId: unitedBoardId,
          },
          regularPlayer
        ),
      /Unauthorized/
    );
    assert.equal(boardService.getTeamsByBoardId(oldBoardId).length, 26);
    assert.equal(boardService.getTeamsByBoardId(unitedBoardId).length, 0);
  });

  check('Unit #3: App Admin CUT & MOVE transfers all 26 clubs + logos + players cleanly with zero duplicate copies', () => {
    const result = boardService.moveTeamsToBoard(
      {
        teamIds: createdTeamIds,
        sourceBoardId: oldBoardId,
        targetBoardId: unitedBoardId,
      },
      strictAppAdmin
    );

    assert.equal(result.movedTeams.length, 26);
    assert.equal(result.playersMoved, 1);

    // Zero clubs remain on old board
    assert.equal(boardService.getTeamsByBoardId(oldBoardId).length, 0);
    assert.equal(boardService.getBoardById(oldBoardId)?.teamIds.length, 0);

    // All 26 clubs now exist on United Cricket Board with exact original IDs & logos
    const targetTeams = boardService.getTeamsByBoardId(unitedBoardId);
    assert.equal(targetTeams.length, 26);
    assert.equal(boardService.getBoardById(unitedBoardId)?.teamIds.length, 26);

    for (const id of createdTeamIds) {
      const moved = targetTeams.find((t) => t.id === id);
      assert.ok(moved, `Expected club ${id} in United Cricket Board`);
      assert.equal(moved.boardId, unitedBoardId);
      assert.equal(moved.logo, customLogos.get(id), 'Logo must be preserved intact');
    }

    // Linked player migrated cleanly to United Cricket Board
    assert.equal(boardService.getPlayersByBoardId(oldBoardId).length, 0);
    const targetPlayers = boardService.getPlayersByBoardId(unitedBoardId);
    assert.equal(targetPlayers.length, 1);
    assert.equal(targetPlayers[0].name, 'Hamza Tariq');
  });

  check('Unit #4: Duplicate name guard aborts safely without mutating boards', () => {
    const collisionBoard = boardService.createBoard(
      {
        name: `Collision Test Board ${Date.now()}`,
        city: 'Karachi',
        region: 'Sindh',
        country: 'Pakistan',
      },
      strictAppAdmin
    );
    boardService.registerTeamToBoard(
      collisionBoard.id,
      {
        name: 'Test Club Alpha 1',
        managerName: 'Manager Dup',
      },
      strictAppAdmin
    );

    assert.throws(
      () =>
        boardService.moveTeamsToBoard(
          {
            teamIds: [createdTeamIds[0]],
            sourceBoardId: unitedBoardId,
            targetBoardId: collisionBoard.id,
          },
          strictAppAdmin
        ),
      /already exist/
    );

    // Target count unchanged
    assert.equal(boardService.getTeamsByBoardId(unitedBoardId).length, 26);
  });

  // 5. Server HTTP Sync & Transfer Tests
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
  ].map((rel) => ({ rel, content: readBackup(rel) }));

  try {
    await checkAsync('Server #1: Unauthenticated callers get 401 on /api/boards/sync and /api/boards/transfer-teams', async () => {
      const syncRes = await fetch(`${BASE_URL}/api/boards/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ boards: [], teams: [] }),
      });
      assert.equal(syncRes.status, 401);

      const xferRes = await fetch(`${BASE_URL}/api/boards/transfer-teams`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sourceBoardId: 'a', targetBoardId: 'b', teamIds: ['t1'] }),
      });
      assert.equal(xferRes.status, 401);
    });

    await checkAsync('Server #2: App Admin can sync local boards/clubs & atomically transfer all 26 clubs to unitedcricketboard@gmail.com', async () => {
      restoreBackup('data/admin_setup.json', null);
      const setupRes = await fetch(`${BASE_URL}/api/auth/admin/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '03026527624', password: 'TransferSuitePassword2026!' }),
      });
      assert.equal(setupRes.status, 201);
      const setupData = await setupRes.json();
      const adminHeaders = {
        Authorization: `Bearer ${setupData.token}`,
        'Content-Type': 'application/json',
      };

      const srvSourceId = 'srv-old-board-01';
      const srvTargetId = 'srv-united-board-01';
      const srvTeams = Array.from({ length: 26 }, (_, idx) => ({
        id: `srv-club-${idx + 1}`,
        boardId: srvSourceId,
        name: `Server Club ${idx + 1}`,
        logo: `data:image/png;base64,SRV_LOGO_${idx + 1}`,
        status: 'ACTIVE',
      }));

      const syncRes = await fetch(`${BASE_URL}/api/boards/sync`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          boards: [
            { id: srvSourceId, name: 'Previous Regional Board', country: 'Pakistan', city: 'Lahore', teamIds: srvTeams.map((t) => t.id) },
            { id: srvTargetId, name: 'United Cricket Board', email: 'unitedcricketboard@gmail.com', country: 'Pakistan', city: 'Islamabad', teamIds: [] },
          ],
          teams: srvTeams,
        }),
      });
      assert.equal(syncRes.status, 200);

      const xferRes = await fetch(`${BASE_URL}/api/boards/transfer-teams`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          sourceBoardId: srvSourceId,
          targetBoardId: srvTargetId,
          teamIds: srvTeams.map((t) => t.id),
        }),
      });
      assert.equal(xferRes.status, 200);
      const xferData = await xferRes.json();
      assert.equal(xferData.success, true);
      assert.equal(xferData.movedCount, 26);
      assert.equal(xferData.sourceBoard.teamIds.length, 0);
      assert.equal(xferData.targetBoard.teamIds.length, 26);

      // Verify zero teams remain on sourceBoard and all 26 with logos are on United Cricket Board
      const oldList = await (await fetch(`${BASE_URL}/api/teams?boardId=${srvSourceId}`)).json();
      const newList = await (await fetch(`${BASE_URL}/api/teams?boardId=${srvTargetId}`)).json();
      assert.equal(oldList.data.length, 0);
      assert.equal(newList.data.length, 26);
      assert.equal(newList.data[0].logo, 'data:image/png;base64,SRV_LOGO_1');
    });
  } finally {
    for (const b of backups) {
      restoreBackup(b.rel, b.content);
    }
  }

  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed.`);
  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal error in board_club_transfer_test:', err);
  process.exit(1);
});
