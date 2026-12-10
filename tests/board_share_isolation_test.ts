import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  sanitizeBoardForPublicDisplay,
  sanitizeTeamForPublicDisplay,
  sanitizePlayerForPublicDisplay,
} from '../src/services/boardService';
import { buildSharedBoardUrl } from '../src/components/ShareBoardModal';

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
  console.log('CRICSPHERE — BOARD SHARE ISOLATION & PII REDACTION TEST SUITE');
  console.log('================================================================\n');

  // 1. Static Source Verification
  check('Static #1: App.tsx renders isolated shared BoardDashboardView BEFORE AuthPortal without Navbar/BottomNav', () => {
    const appSource = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf-8');
    const sharedIdx = appSource.indexOf('if (isSharedBoardMode && selectedBoardId)');
    const authGateIdx = appSource.indexOf('<AuthPortal');
    assert.ok(sharedIdx > 0, 'isSharedBoardMode check missing in App.tsx');
    assert.ok(authGateIdx > sharedIdx, 'isSharedBoardMode must appear before AuthPortal gate');
    const sharedBranch = appSource.slice(sharedIdx, authGateIdx);
    assert.ok(sharedBranch.includes('<BoardDashboardView'), 'Shared branch must render BoardDashboardView');
    assert.ok(sharedBranch.includes('isSharedView={true}'), 'Shared branch must pass isSharedView={true}');
    assert.equal(sharedBranch.includes('<Navbar'), false, 'Shared branch must NOT render Navbar');
    assert.equal(sharedBranch.includes('<BottomNav'), false, 'Shared branch must NOT render BottomNav');
  });

  check('Static #2: CricketBoardsView allows ANY user to share a board via ShareBoardModal', () => {
    const viewSource = fs.readFileSync(path.join(ROOT, 'src/components/CricketBoardsView.tsx'), 'utf-8');
    assert.ok(viewSource.includes('ShareBoardModal'), 'CricketBoardsView must render ShareBoardModal');
    assert.ok(viewSource.includes('setSharingBoard(board)'), 'Board card must open share modal for any user');
  });

  check('Static #3: BoardDashboardView redacts board, team & player PII in shared/non-admin view', () => {
    const dashSource = fs.readFileSync(path.join(ROOT, 'src/components/BoardDashboardView.tsx'), 'utf-8');
    assert.ok(dashSource.includes('canViewSensitivePii'), 'canViewSensitivePii flag required');
    assert.ok(dashSource.includes('ShareBoardModal'), 'BoardDashboardView must include ShareBoardModal');
    assert.ok(dashSource.includes('sharedPlayerPreview'), 'BoardDashboardView must open in-board preview on shared click');
    assert.ok(dashSource.includes('!isSharedView &&'), 'All Boards back button must be hidden in shared view');
  });

  check('Static #4: PlayerDetailView and PlayerListView gate player.phone behind canManagePlayers', () => {
    const detailSource = fs.readFileSync(path.join(ROOT, 'src/components/PlayerDetailView.tsx'), 'utf-8');
    const listSource = fs.readFileSync(path.join(ROOT, 'src/components/PlayerListView.tsx'), 'utf-8');
    assert.ok(
      detailSource.includes('{canManagePlayers && player.phone && ('),
      'PlayerDetailView must gate player.phone display'
    );
    assert.ok(
      listSource.includes('canManagePlayers && Boolean(p.phone) && p.phone.includes(searchQuery)'),
      'PlayerListView must gate player.phone search'
    );
  });

  // 2. Client Helper & Sanitizer Unit Tests
  check('Unit #1: buildSharedBoardUrl produces deterministic single-board share URL', () => {
    const url = buildSharedBoardUrl('board-rica-01', 'https://cricsphere.example');
    const parsed = new URL(url);
    assert.equal(parsed.searchParams.get('view'), 'board_dashboard');
    assert.equal(parsed.searchParams.get('boardId'), 'board-rica-01');
    assert.equal(parsed.searchParams.get('shareBoard'), 'true');
  });

  check('Unit #2: Public display sanitizers strip CNIC, phone, email, address & team contactNumber', () => {
    const redactedBoard = sanitizeBoardForPublicDisplay({
      id: 'b-test',
      name: 'United Test Board',
      country: 'Pakistan',
      region: 'Punjab',
      city: 'Lahore',
      contactPerson: 'Chairman',
      mobile: '03001112223',
      email: 'secret-board@example.com',
      address: 'Secret HQ 12',
      registrationNumber: 'REG-1',
      status: 'ACTIVE',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      createdBy: 'admin',
      ownerId: 'admin',
      teamIds: [],
    });
    assert.equal(redactedBoard.mobile, '');
    assert.equal(redactedBoard.email, '');
    assert.equal(redactedBoard.address, '');

    const redactedTeam = sanitizeTeamForPublicDisplay({
      id: 't-test',
      name: 'Test Falcons',
      shortName: 'TF',
      logo: 'https://example.com/logo.png',
      contactNumber: '03339990001',
      squadPlayerIds: [],
      stats: {
        matchesPlayed: 0,
        matchesWon: 0,
        matchesLost: 0,
        matchesTied: 0,
        noResult: 0,
        points: 0,
        netRunRate: 0,
        runsScored: 0,
        oversFaced: 0,
        runsConceded: 0,
        oversBowled: 0,
      },
    });
    assert.equal(redactedTeam.contactNumber, undefined);

    const redactedPlayer = sanitizePlayerForPublicDisplay({
      id: 'p-test',
      name: 'Ali Raza',
      dob: '2001-05-10',
      age: 24,
      gender: 'Male',
      guardianName: 'Tariq Raza',
      phone: '03009998877',
      guardianPhone: '03217776655',
      address: 'House 77 Private Street',
      emergencyContact: '03335554433',
      cnic: '35201-5555555-9',
      photoUrl: '',
      primaryRole: 'Top-order Batter',
      battingStyle: 'Right-hand bat',
      bowlingStyle: 'Right-arm medium',
      group: 'Elite',
      heightCm: 178,
      weightKg: 72,
      joiningDate: '2025-01-01',
      overallRating: 85,
      battingRating: 84,
      bowlingRating: 70,
      fieldingRating: 82,
      fitnessRating: 86,
      mentalRating: 85,
      matchRating: 83,
      attendanceRating: 90,
      fitnessLevel: 'Very Good',
      careerStats: {} as any,
      strengths: [],
      weaknesses: [],
      coachNotes: '',
      status: 'ACTIVE',
    });
    const serialized = JSON.stringify(redactedPlayer);
    assert.equal(redactedPlayer.cnic, 'Protected');
    assert.equal(redactedPlayer.phone, 'Hidden');
    assert.equal(serialized.includes('35201'), false);
    assert.equal(serialized.includes('5555555'), false);
    assert.equal(serialized.includes('03009998877'), false);
    assert.equal(serialized.includes('03217776655'), false);
    assert.equal(serialized.includes('03335554433'), false);
    assert.equal(serialized.includes('House 77'), false);
  });

  // 3. Live Server HTTP Privacy & Single-Board Isolation Tests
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
    'data/cricket_board_extras.json',
    'data/board_views.json',
  ].map((rel) => ({ rel, content: readBackup(rel) }));

  try {
    restoreBackup('data/admin_setup.json', null);
    const setupRes = await fetch(`${BASE_URL}/api/auth/admin/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '03026527624', password: 'ShareIsolationPassword2026!' }),
    });
    assert.equal(setupRes.status, 201);
    const setupData = await setupRes.json();
    const adminHeaders = {
      Authorization: `Bearer ${setupData.token}`,
      'Content-Type': 'application/json',
    };

    const userLoginRes = await fetch(`${BASE_URL}/api/auth/mobile-quick`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '03004445566', name: 'Viewer Citizen' }),
    });
    assert.ok([200, 201].includes(userLoginRes.status), `Expected 200 or 201, got ${userLoginRes.status}`);
    const regularUserData = await userLoginRes.json();
    const regularUserHeaders = {
      Authorization: `Bearer ${regularUserData.token}`,
      'Content-Type': 'application/json',
    };

    const boardAId = 'srv-share-board-A';
    const boardBId = 'srv-other-board-B';

    const syncRes = await fetch(`${BASE_URL}/api/boards/sync`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        boards: [
          {
            id: boardAId,
            name: 'United Shareable Cricket Board',
            city: 'Islamabad',
            region: 'ICT',
            country: 'Pakistan',
            contactPerson: 'President Rashid',
            mobile: '03112223344',
            email: 'united.private@example.com',
            address: 'Secret Board HQ Street 7',
            status: 'ACTIVE',
            teamIds: ['team-share-a1'],
            competitionIds: ['comp-share-a1'],
          },
          {
            id: boardBId,
            name: 'Unrelated Private Board B',
            city: 'Karachi',
            region: 'Sindh',
            country: 'Pakistan',
            mobile: '03998887766',
            status: 'ACTIVE',
            teamIds: ['team-other-b1'],
          },
        ],
        teams: [
          {
            id: 'team-share-a1',
            boardId: boardAId,
            name: 'Islamabad Eagles Club',
            shortName: 'IEC',
            logo: 'data:image/png;base64,EAGLES_LOGO',
            contactNumber: '03441112233',
            status: 'ACTIVE',
            squadPlayerIds: ['player-share-a1'],
          },
          {
            id: 'team-other-b1',
            boardId: boardBId,
            name: 'Other Secret Club',
            shortName: 'OSC',
            contactNumber: '03556667788',
            status: 'ACTIVE',
            squadPlayerIds: [],
          },
        ],
        players: [
          {
            id: 'player-share-a1',
            boardId: boardAId,
            teamId: 'team-share-a1',
            name: 'Hamza Khan',
            fatherName: 'Imran Khan',
            cnic: '35201-5555555-9',
            phone: '03009998877',
            guardianPhone: '03217776655',
            emergencyContact: '03335554433',
            address: 'House 99 Private Lane',
            email: 'player.secret@example.com',
            primaryRole: 'Fast Bowler',
            status: 'ACTIVE',
          },
        ],
        competitions: [
          {
            id: 'comp-share-a1',
            boardId: boardAId,
            name: 'Islamabad Premier Trophy',
            format: 'T20',
            status: 'ACTIVE',
          },
        ],
        seasons: [
          {
            id: 'season-share-a1',
            boardId: boardAId,
            name: 'Season 2026',
            status: 'ACTIVE',
          },
        ],
        officials: [
          {
            officialId: 'off-share-a1',
            boardId: boardAId,
            fullName: 'Sajid Mahmood',
            officialRole: 'President',
            designation: 'Board President',
            status: 'ACTIVE',
          },
        ],
        pools: [
          {
            id: 'pool-share-a1',
            boardId: boardAId,
            competitionId: 'comp-share-a1',
            name: 'Pool A',
            teamIds: ['team-share-a1'],
            status: 'ACTIVE',
          },
        ],
      }),
    });
    assert.equal(syncRes.status, 200);

    await checkAsync('Server #1: GET /api/boards/:id/public isolates ONLY shared board and strips ALL CNIC/phone/email/address for guest & regular user', async () => {
      for (const headers of [undefined, regularUserHeaders]) {
        const res = await fetch(`${BASE_URL}/api/boards/${boardAId}/public`, { headers });
        assert.equal(res.status, 200);
        const body = await res.json();
        assert.equal(body.success, true);
        const data = body.data;
        assert.equal(data.board.id, boardAId);
        assert.equal(data.board.name, 'United Shareable Cricket Board');
        assert.equal(data.teams.length, 1);
        assert.equal(data.teams[0].name, 'Islamabad Eagles Club');
        assert.equal(data.teams[0].logo, 'data:image/png;base64,EAGLES_LOGO');
        assert.equal(data.players.length, 1);
        assert.equal(data.players[0].name, 'Hamza Khan');
        assert.equal(data.players[0].cnic, 'Protected');
        assert.equal(data.players[0].phone, 'Hidden');
        assert.equal(data.competitions.length, 1);
        assert.equal(data.seasons.length, 1);
        assert.equal(data.officials.length, 1);
        assert.equal(data.pools.length, 1);

        const raw = JSON.stringify(body);
        assert.equal(raw.includes(boardBId), false, 'Other board ID leaked in single-board endpoint');
        assert.equal(raw.includes('Other Secret Club'), false, 'Other board team leaked');
        assert.equal(raw.includes('35201'), false, 'CNIC prefix leaked');
        assert.equal(raw.includes('5555555'), false, 'CNIC body leaked');
        assert.equal(raw.includes('03009998877'), false, 'Player phone leaked');
        assert.equal(raw.includes('03217776655'), false, 'Guardian phone leaked');
        assert.equal(raw.includes('03335554433'), false, 'Emergency contact leaked');
        assert.equal(raw.includes('03441112233'), false, 'Team contactNumber leaked');
        assert.equal(raw.includes('03112223344'), false, 'Board mobile leaked');
        assert.equal(raw.includes('united.private@example.com'), false, 'Board email leaked');
        assert.equal(raw.includes('player.secret@example.com'), false, 'Player email leaked');
        assert.equal(raw.includes('House 99 Private Lane'), false, 'Player address leaked');
        assert.equal(raw.includes('Secret Board HQ Street 7'), false, 'Board address leaked');
      }
    });

    await checkAsync('Server #2: GET /api/boards/:id and GET /api/teams/:id redact sensitive contact PII for non-admins while App Admin gets full data', async () => {
      const guestBoard = await (await fetch(`${BASE_URL}/api/boards/${boardAId}`)).json();
      assert.equal(guestBoard.data.mobile, undefined);
      assert.equal(guestBoard.data.email, undefined);
      assert.equal(guestBoard.data.address, undefined);

      const guestTeam = await (await fetch(`${BASE_URL}/api/teams/team-share-a1`)).json();
      assert.equal(guestTeam.data.contactNumber, undefined);

      const adminBoard = await (await fetch(`${BASE_URL}/api/boards/${boardAId}`, { headers: adminHeaders })).json();
      assert.equal(adminBoard.data.mobile, '03112223344');
      assert.equal(adminBoard.data.email, 'united.private@example.com');

      const adminTeam = await (await fetch(`${BASE_URL}/api/teams/team-share-a1`, { headers: adminHeaders })).json();
      assert.equal(adminTeam.data.contactNumber, '03441112233');
    });

    await checkAsync('Server #3: Invalid or nonexistent boardId returns safe 400/404 responses', async () => {
      const badRes = await fetch(`${BASE_URL}/api/boards/bad$id!/public`);
      assert.equal(badRes.status, 400);

      const missingRes = await fetch(`${BASE_URL}/api/boards/nonexistent-board-999/public`);
      assert.equal(missingRes.status, 404);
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
  console.error('Fatal error in board_share_isolation_test:', err);
  process.exit(1);
});
