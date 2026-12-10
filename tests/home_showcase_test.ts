import assert from 'node:assert/strict';
import type { BoardCompetition, BoardOfficial, CricketBoard, Player, TournamentTeam } from '../src/types';
import {
  buildBoardShowcaseSlides,
  buildOfficialShowcaseSlides,
  buildTopPerformerShowcaseSlides,
  getOfficialHierarchyWeight,
} from '../src/utils/homeShowcase';

const BOARD_EMPTY: CricketBoard = {
  id: 'board_empty',
  name: 'Empty Regional Board',
  country: 'Pakistan',
  region: 'Punjab',
  city: 'Multan',
  registrationNumber: 'PCB-MTN-001',
  contactPerson: 'Board Admin',
  mobile: '+92 300 0000001',
  email: 'empty@example.com',
  address: 'Sports Complex, Multan',
  status: 'ACTIVE',
  createdBy: 'admin_1',
  ownerId: 'admin_1',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const BOARD_ACTIVE: CricketBoard = {
  id: 'board_united',
  name: 'United Cricket Board',
  logo: 'https://example.com/united-logo.png',
  country: 'Pakistan',
  region: 'Potohar',
  city: 'Rawalpindi',
  registrationNumber: 'UCB-RWP-2026',
  contactPerson: 'United Secretary',
  mobile: '+92 300 0000002',
  email: 'united@example.com',
  address: 'Cricket Complex, Rawalpindi',
  status: 'ACTIVE',
  createdBy: 'admin_1',
  ownerId: 'admin_1',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const TEAM_A: TournamentTeam = {
  id: 'team_1',
  boardId: 'board_united',
  name: 'Potohar Falcons',
  shortName: 'PF',
  logo: '',
  squadPlayerIds: ['p_low', 'p_top'],
  status: 'ACTIVE',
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
};

function makePlayer(overrides: Partial<Player> & { id: string; name: string }): Player {
  return {
    id: overrides.id,
    boardId: overrides.boardId ?? 'board_united',
    teamId: overrides.teamId ?? 'team_1',
    name: overrides.name,
    photoUrl: '',
    guardianName: 'Guardian',
    dob: '2000-01-01',
    age: 26,
    gender: 'Male',
    phone: '03000000000',
    guardianPhone: '03000000001',
    address: 'Rawalpindi',
    joiningDate: '2025-01-01',
    emergencyContact: '03000000002',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm fast',
    primaryRole: 'Top-order Batter',
    status: 'ACTIVE',
    group: 'Senior',
    heightCm: 178,
    weightKg: 74,
    fitnessLevel: 'Good',
    overallRating: 75,
    battingRating: 75,
    bowlingRating: 70,
    fieldingRating: 74,
    fitnessRating: 78,
    mentalRating: 76,
    matchRating: 75,
    attendanceRating: 90,
    strengths: ['Timing'],
    weaknesses: [],
    careerStats: {
      batting: {
        matches: 12,
        innings: 12,
        runs: 300,
        balls: 220,
        fours: 28,
        sixes: 10,
        fifties: 2,
        hundreds: 0,
        highestScore: 78,
        average: 30.0,
        strikeRate: 136.3,
        notOuts: 2,
        ducks: 0,
      },
      bowling: {
        matches: 12,
        innings: 5,
        overs: 10,
        maidens: 0,
        runs: 80,
        wickets: 2,
        economy: 8.0,
        average: 40.0,
        strikeRate: 30.0,
        bestBowling: '1/18',
        fourWickets: 0,
        fiveWickets: 0,
      },
      fielding: { catches: 4, stumpings: 0, runOuts: 1 },
    },
    ...overrides,
  };
}

function makeOfficial(
  overrides: Partial<BoardOfficial> & { officialId: string; fullName: string; officialRole: string },
): BoardOfficial {
  return {
    officialId: overrides.officialId,
    boardId: overrides.boardId ?? 'board_united',
    fullName: overrides.fullName,
    officialRole: overrides.officialRole,
    designation: overrides.designation ?? overrides.officialRole,
    status: 'ACTIVE',
    displayOrder: overrides.displayOrder ?? 10,
    broadcastPublic: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function testUnitShowcaseBuilders() {
  // 1. Empty players & officials yield [] so App Showcase Promo slides run cleanly
  assert.deepEqual(
    buildTopPerformerShowcaseSlides({
      boards: [BOARD_EMPTY],
      players: [],
      teams: [],
    }),
    [],
    'Empty board with 0 players must return [] to activate App Promo slides',
  );

  assert.deepEqual(
    buildOfficialShowcaseSlides({
      boards: [BOARD_EMPTY],
      officials: [],
    }),
    [],
    'Empty board with 0 officials must return [] to activate App Promo slides',
  );

  // 2. Adding players immediately switches board into ranked Top Performer slides with Board heading
  const pLow = makePlayer({
    id: 'p_low',
    name: 'Bilal Tariq',
    overallRating: 72,
    careerStats: {
      batting: {
        matches: 8,
        innings: 8,
        runs: 180,
        balls: 150,
        fours: 16,
        sixes: 4,
        fifties: 1,
        hundreds: 0,
        highestScore: 54,
        average: 25.7,
        strikeRate: 120,
        notOuts: 1,
        ducks: 0,
      },
      bowling: {
        matches: 8,
        innings: 0,
        overs: 0,
        maidens: 0,
        runs: 0,
        wickets: 0,
        economy: 0,
        average: 0,
        strikeRate: 0,
        bestBowling: '0/0',
        fourWickets: 0,
        fiveWickets: 0,
      },
      fielding: { catches: 2, stumpings: 0, runOuts: 0 },
    },
  });

  const pTop = makePlayer({
    id: 'p_top',
    name: 'Hamza Afridi',
    primaryRole: 'All-rounder (Batting)',
    overallRating: 94,
    careerStats: {
      batting: {
        matches: 15,
        innings: 15,
        runs: 640,
        balls: 410,
        fours: 58,
        sixes: 29,
        fifties: 5,
        hundreds: 1,
        highestScore: 112,
        average: 49.2,
        strikeRate: 156.1,
        notOuts: 2,
        ducks: 0,
      },
      bowling: {
        matches: 15,
        innings: 14,
        overs: 52,
        maidens: 2,
        runs: 350,
        wickets: 21,
        economy: 6.73,
        average: 16.6,
        strikeRate: 14.8,
        bestBowling: '4/19',
        fourWickets: 1,
        fiveWickets: 0,
      },
      fielding: { catches: 9, stumpings: 0, runOuts: 3 },
    },
  });

  const pDeactive = makePlayer({ id: 'p_deactive', name: 'Inactive Player', status: 'DEACTIVE' });

  const perfSlides = buildTopPerformerShowcaseSlides({
    boards: [BOARD_EMPTY, BOARD_ACTIVE],
    players: [pLow, pTop, pDeactive],
    teams: [TEAM_A],
  });

  assert.equal(perfSlides.length, 2, 'Should include only active non-deleted players');
  assert.equal(perfSlides[0].playerId, 'p_top');
  assert.equal(perfSlides[0].boardRank, 1);
  assert.equal(perfSlides[0].boardName, 'United Cricket Board');
  assert.equal(perfSlides[0].teamName, 'Potohar Falcons');
  assert.equal(perfSlides[1].playerId, 'p_low');
  assert.equal(perfSlides[1].boardRank, 2);

  // Scoped to BOARD_EMPTY -> yields [] (Promo slides for empty board), scoped to BOARD_ACTIVE -> yields 2 ranked slides
  assert.deepEqual(
    buildTopPerformerShowcaseSlides({
      boards: [BOARD_EMPTY, BOARD_ACTIVE],
      players: [pLow, pTop],
      teams: [TEAM_A],
      selectedBoardId: 'board_empty',
    }),
    [],
  );

  // 3. Officials must sort strictly by executive hierarchy weight (President -> Chairman -> General Secretary -> Committee Member)
  const offMember = makeOfficial({
    officialId: 'off_4',
    fullName: 'Asif Member',
    officialRole: 'Committee Member',
    displayOrder: 1,
  });
  const offSecretary = makeOfficial({
    officialId: 'off_3',
    fullName: 'Saad Secretary',
    officialRole: 'General Secretary',
    displayOrder: 4,
  });
  const offPresident = makeOfficial({
    officialId: 'off_1',
    fullName: 'Imran President',
    officialRole: 'President',
    displayOrder: 3,
  });
  const offChairman = makeOfficial({
    officialId: 'off_2',
    fullName: 'Tariq Chairman',
    officialRole: 'Chairman',
    displayOrder: 2,
  });
  const offPrivate = makeOfficial({
    officialId: 'off_hidden',
    fullName: 'Private Official',
    officialRole: 'President',
    broadcastPublic: false,
  });
  const offInactive = makeOfficial({
    officialId: 'off_inactive',
    fullName: 'Inactive Official',
    officialRole: 'Chairman',
    status: 'INACTIVE',
  });

  assert.ok(
    getOfficialHierarchyWeight(offPresident) < getOfficialHierarchyWeight(offChairman) &&
      getOfficialHierarchyWeight(offChairman) < getOfficialHierarchyWeight(offSecretary) &&
      getOfficialHierarchyWeight(offSecretary) < getOfficialHierarchyWeight(offMember),
    'Hierarchy weights must respect President < Chairman < General Secretary < Committee Member',
  );

  const officialSlides = buildOfficialShowcaseSlides({
    boards: [BOARD_EMPTY, BOARD_ACTIVE],
    officials: [offMember, offSecretary, offPresident, offChairman, offPrivate, offInactive],
  });

  assert.equal(officialSlides.length, 4, 'Only ACTIVE and broadcastPublic officials may appear');
  assert.deepEqual(
    officialSlides.map((s) => ({ name: s.fullName, rank: s.boardRank, role: s.officialRole })),
    [
      { name: 'Imran President', rank: 1, role: 'President' },
      { name: 'Tariq Chairman', rank: 2, role: 'Chairman' },
      { name: 'Saad Secretary', rank: 3, role: 'General Secretary' },
      { name: 'Asif Member', rank: 4, role: 'Committee Member' },
    ],
  );
  assert.equal(officialSlides[0].boardName, 'United Cricket Board');

  // 4. Board slides aggregate counts accurately
  const comp: BoardCompetition = {
    id: 'comp_1',
    boardId: 'board_united',
    boardName: 'United Cricket Board',
    name: 'Potohar Premier Cup',
    season: '2026',
    type: 'League',
    format: 'T20',
    ballType: 'Leather White',
    totalOvers: 20,
    maxOversPerBowler: 4,
    venueCity: 'Rawalpindi',
    status: 'Upcoming',
    participatingTeamIds: ['team_1'],
    startDate: '2026-03-01',
    endDate: '2026-03-20',
    pointsForWin: 2,
    pointsForTie: 1,
    pointsForNoResult: 1,
    createdBy: 'admin_1',
    ownerId: 'admin_1',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
  const boardSlides = buildBoardShowcaseSlides({
    boards: [BOARD_EMPTY, BOARD_ACTIVE],
    teams: [TEAM_A],
    players: [pTop, pLow, pDeactive],
    officials: [offPresident, offChairman, offPrivate],
    competitions: [comp],
  });
  assert.equal(boardSlides.length, 2);
  const unitedSlide = boardSlides.find((b) => b.boardId === 'board_united')!;
  assert.equal(unitedSlide.teamsCount, 1);
  assert.equal(unitedSlide.playersCount, 2);
  assert.equal(unitedSlide.officialsCount, 2);
  assert.equal(unitedSlide.competitionsCount, 1);

  console.log('PASS: Home showcase unit tests verified (rankings, board headings, promo fallbacks).');
}

async function testLiveShowcaseHttpEndpoint() {
  const res = await fetch('http://127.0.0.1:3000/api/boards/home-showcase');
  assert.equal(res.status, 200, `Expected 200 from /api/boards/home-showcase, got ${res.status}`);
  const json: any = await res.json();
  assert.equal(json.success, true);
  assert.ok(Array.isArray(json.data?.boards));
  assert.ok(Array.isArray(json.data?.teams));
  assert.ok(Array.isArray(json.data?.players));
  assert.ok(Array.isArray(json.data?.officials));
  assert.ok(Array.isArray(json.data?.competitions));

  for (const player of json.data.players) {
    assert.equal(player.cnic, 'Protected', 'Public showcase must mask player CNIC');
    assert.equal(player.phone, 'Hidden', 'Public showcase must mask player phone');
    assert.equal(player.email, undefined, 'Public showcase must omit player email');
    assert.equal(player.mobile, undefined, 'Public showcase must omit player mobile');
  }

  for (const official of json.data.officials) {
    assert.equal(official.status, 'ACTIVE');
    assert.notEqual(official.broadcastPublic, false);
    assert.equal(official.phone, undefined);
    assert.equal(official.mobile, undefined);
    assert.equal(official.email, undefined);
    assert.equal(official.cnic, undefined);
  }

  console.log(
    `PASS: Live GET /api/boards/home-showcase verified (${json.data.boards.length} boards, ${json.data.players.length} players, ${json.data.officials.length} public officials, 0 PII leaked).`,
  );
}

async function main() {
  testUnitShowcaseBuilders();
  if (process.argv.includes('--live-http')) {
    await testLiveShowcaseHttpEndpoint();
  }
}

main().catch((err) => {
  console.error('HOME SHOWCASE TEST FAILED:', err);
  process.exit(1);
});
