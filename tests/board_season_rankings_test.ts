import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { computeBoardSeasonRankings } from '../src/services/boardSeasonRankingsService';
import {
  BoardCompetition,
  BoardSeason,
  CricketMatch,
  Player,
  TournamentTeam,
} from '../src/types';

function makeEmptyTeam(id: string, boardId: string, name: string, shortName: string): TournamentTeam {
  return {
    id,
    boardId,
    name,
    shortName,
    logo: '',
    status: 'ACTIVE',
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
  };
}

function makePlayer(
  id: string,
  boardId: string,
  teamId: string,
  name: string,
  primaryRole: any,
  isWicketkeeper = false
): Player {
  return {
    id,
    boardId,
    teamId,
    name,
    photoUrl: '',
    guardianName: 'Guardian',
    dob: '2003-01-01',
    age: 23,
    gender: 'Male',
    phone: '03000000000',
    guardianPhone: '03000000000',
    address: 'City',
    joiningDate: '2026-01-01',
    emergencyContact: '03000000000',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm fast',
    primaryRole,
    isWicketkeeper,
    status: 'ACTIVE',
    group: 'Performance',
    heightCm: 178,
    weightKg: 72,
    fitnessLevel: 'Very Good',
    overallRating: 80,
    battingRating: 80,
    bowlingRating: 80,
    fieldingRating: 80,
    fitnessRating: 80,
    mentalRating: 80,
    matchRating: 80,
    attendanceRating: 90,
    strengths: [],
    weaknesses: [],
    careerStats: {
      batting: {
        matches: 0,
        innings: 0,
        runs: 0,
        balls: 0,
        highestScore: 0,
        notOuts: 0,
        average: 0,
        strikeRate: 0,
        hundreds: 0,
        fifties: 0,
        fours: 0,
        sixes: 0,
        ducks: 0,
      },
      bowling: {
        matches: 0,
        innings: 0,
        overs: 0,
        maidens: 0,
        runs: 0,
        wickets: 0,
        bestBowling: '0/0',
        economy: 0,
        average: 0,
        strikeRate: 0,
        fourWickets: 0,
        fiveWickets: 0,
      },
      fielding: {
        catches: 0,
        runOuts: 0,
        stumpings: 0,
      },
    },
  };
}

function runUnitTests() {
  const boardA = 'board-alpha';
  const boardB = 'board-beta';

  const teamA1 = makeEmptyTeam('t-a1', boardA, 'Lahore Falcons', 'LHF');
  const teamA2 = makeEmptyTeam('t-a2', boardA, 'Karachi Sharks', 'KRS');
  const teamB1 = makeEmptyTeam('t-b1', boardB, 'External Other Board XI', 'EXT');

  const batterA1 = makePlayer('p-bat-1', boardA, 't-a1', 'Ali Raza', 'Top-order Batter', false);
  const allRounderA1 = makePlayer('p-ar-1', boardA, 't-a1', 'Usman Tariq', 'All-rounder (Batting)', false);
  const keeperA1 = makePlayer('p-wk-1', boardA, 't-a1', 'Kamran Rizwan', 'Wicketkeeper Batter', true);
  const bowlerA2 = makePlayer('p-bowl-2', boardA, 't-a2', 'Shaheen Afridi Jr', 'Fast Bowler', false);
  const outfieldA2 = makePlayer('p-out-2', boardA, 't-a2', 'Fielder One', 'Middle-order Batter', false);

  // External board player with massive career stats — MUST NEVER leak into Board Alpha!
  const externalStar = makePlayer('p-ext-1', boardB, 't-b1', 'Outsider Star', 'Top-order Batter', true);
  externalStar.careerStats!.batting.runs = 5000;
  externalStar.careerStats!.batting.innings = 50;

  const seasons: BoardSeason[] = [
    {
      id: 'season-2026',
      boardId: boardA,
      name: 'Season 2026',
      year: '2026',
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      status: 'Active',
      isActive: true,
      competitionIds: ['comp-2026'],
    },
    {
      id: 'season-2025-empty',
      boardId: boardA,
      name: 'Season 2025 Archive',
      year: '2025',
      startDate: '2025-01-01',
      endDate: '2025-12-31',
      status: 'Archived',
      competitionIds: [],
    },
  ];

  const competitions: BoardCompetition[] = [
    {
      id: 'comp-2026',
      boardId: boardA,
      boardName: 'Alpha Board',
      name: 'Alpha Premier T20',
      season: '2026',
      seasonId: 'season-2026',
      type: 'Tournament',
      format: 'T20',
      ballType: 'Leather White',
      totalOvers: 20,
      maxOversPerBowler: 4,
      venueCity: 'Lahore',
      status: 'Active',
      participatingTeamIds: ['t-a1', 't-a2'],
      startDate: '2026-03-01',
      endDate: '2026-04-01',
      pointsForWin: 2,
      pointsForTie: 1,
      pointsForNoResult: 1,
      createdBy: 'admin',
      ownerId: 'admin',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    },
  ];

  const match1: CricketMatch = {
    id: 'm-alpha-1',
    boardId: boardA,
    competitionId: 'comp-2026',
    matchNumber: 1,
    matchTitle: 'Lahore Falcons vs Karachi Sharks',
    tournamentName: 'Alpha Premier T20',
    venue: 'Gaddafi Ground',
    date: '2026-03-10',
    time: '15:00',
    format: 'T20',
    totalOvers: 20,
    maxOversPerBowler: 4,
    ballType: 'Leather White',
    rules: {
      totalOvers: 20,
      maxOversPerBowler: 4,
      playersPerTeam: 11,
      playingXISize: 11,
      wideRuns: 1,
      wideRebowl: true,
      noBallRuns: 1,
      noBallRebowl: true,
      freeHitOnNoBall: true,
      byeAllowed: true,
      legByeAllowed: true,
      superOverOnTie: true,
      dlsAllowed: false,
    },
    workflowStep: 'match_completed',
    currentInningsNumber: 2,
    status: 'Completed',
    statusNote: 'Match Completed',
    lastSyncStatus: 'SYNCED',
    lastUpdated: '2026-03-10T18:00:00Z',
    teamA: {
      teamId: 't-a1',
      teamName: 'Lahore Falcons',
      shortName: 'LHF',
      captainId: 'p-bat-1',
      viceCaptainId: 'p-ar-1',
      wicketkeeperId: 'p-wk-1',
      squadPlayerIds: ['p-bat-1', 'p-ar-1', 'p-wk-1'],
      playingXI: ['p-bat-1', 'p-ar-1', 'p-wk-1'],
      substitutes: [],
      isConfirmed: true,
    },
    teamB: {
      teamId: 't-a2',
      teamName: 'Karachi Sharks',
      shortName: 'KRS',
      captainId: 'p-bowl-2',
      viceCaptainId: 'p-out-2',
      wicketkeeperId: '',
      squadPlayerIds: ['p-bowl-2', 'p-out-2'],
      playingXI: ['p-bowl-2', 'p-out-2'],
      substitutes: [],
      isConfirmed: true,
    },
    innings1: {
      inningsNumber: 1,
      battingTeamId: 't-a1',
      battingTeamName: 'Lahore Falcons',
      bowlingTeamId: 't-a2',
      bowlingTeamName: 'Karachi Sharks',
      totalRuns: 185,
      wickets: 4,
      oversBowled: '20.0',
      legalBallsBowled: 120,
      maxOvers: 20,
      isCompleted: true,
      extras: { wides: 5, noBalls: 0, byes: 0, legByes: 0, penalty: 0, total: 5 },
      batsmen: [
        { playerId: 'p-bat-1', name: 'Ali Raza', runs: 82, balls: 48, fours: 8, sixes: 4, strikeRate: 170.83, isOut: true, isStriker: false, battingPosition: 1 },
        { playerId: 'p-ar-1', name: 'Usman Tariq', runs: 64, balls: 35, fours: 5, sixes: 3, strikeRate: 182.86, isOut: false, isStriker: true, battingPosition: 2 },
        { playerId: 'p-wk-1', name: 'Kamran Rizwan', runs: 34, balls: 22, fours: 4, sixes: 1, strikeRate: 154.55, isOut: true, isStriker: false, battingPosition: 3 },
      ],
      bowlers: [
        { playerId: 'p-bowl-2', name: 'Shaheen Afridi Jr', overs: '4.0', legalBalls: 24, maidens: 0, runs: 26, wickets: 3, economy: 6.5, wides: 1, noBalls: 0, isActive: false },
      ],
      balls: [
        {
          id: 'b-catch-outfield',
          matchId: 'm-alpha-1',
          inningsNumber: 1,
          legalBallSequence: 61,
          overNumber: 10,
          ballNumberInOver: 1,
          strikerId: 'p-bat-1',
          strikerName: 'Ali Raza',
          nonStrikerId: 'p-ar-1',
          nonStrikerName: 'Usman Tariq',
          bowlerId: 'p-bowl-2',
          bowlerName: 'Shaheen Afridi Jr',
          batterRuns: 0,
          extraRuns: 0,
          totalBallRuns: 0,
          isLegalDelivery: true,
          isWicket: true,
          wicketDetails: {
            type: 'Caught',
            outPlayerId: 'p-bat-1',
            outPlayerName: 'Ali Raza',
            fielderId: 'p-out-2',
            fielderName: 'Fielder One',
          },
          commentary: 'Caught in the deep',
          timestamp: '2026-03-10T15:30:00Z',
        },
      ],
      fallOfWickets: [],
      partnerships: [],
    },
    innings2: {
      inningsNumber: 2,
      battingTeamId: 't-a2',
      battingTeamName: 'Karachi Sharks',
      bowlingTeamId: 't-a1',
      bowlingTeamName: 'Lahore Falcons',
      totalRuns: 140,
      wickets: 8,
      oversBowled: '20.0',
      legalBallsBowled: 120,
      maxOvers: 20,
      isCompleted: true,
      extras: { wides: 4, noBalls: 0, byes: 0, legByes: 0, penalty: 0, total: 4 },
      batsmen: [
        { playerId: 'p-out-2', name: 'Fielder One', runs: 41, balls: 34, fours: 4, sixes: 1, strikeRate: 120.59, isOut: true, isStriker: false, battingPosition: 1 },
      ],
      bowlers: [
        { playerId: 'p-ar-1', name: 'Usman Tariq', overs: '4.0', legalBalls: 24, maidens: 1, runs: 22, wickets: 2, economy: 5.5, wides: 0, noBalls: 0, isActive: false },
      ],
      balls: [
        {
          id: 'b-stump-wk',
          matchId: 'm-alpha-1',
          inningsNumber: 2,
          legalBallSequence: 76,
          overNumber: 12,
          ballNumberInOver: 4,
          strikerId: 'p-out-2',
          strikerName: 'Fielder One',
          nonStrikerId: 'p-bowl-2',
          nonStrikerName: 'Shaheen Afridi Jr',
          bowlerId: 'p-ar-1',
          bowlerName: 'Usman Tariq',
          batterRuns: 0,
          extraRuns: 0,
          totalBallRuns: 0,
          isLegalDelivery: true,
          isWicket: true,
          wicketDetails: {
            type: 'Stumped',
            outPlayerId: 'p-out-2',
            outPlayerName: 'Fielder One',
            fielderId: 'p-wk-1',
            fielderName: 'Kamran Rizwan',
          },
          commentary: 'Quick stumping by Kamran Rizwan',
          timestamp: '2026-03-10T17:10:00Z',
        },
        {
          id: 'b-catch-wk',
          matchId: 'm-alpha-1',
          inningsNumber: 2,
          legalBallSequence: 86,
          overNumber: 14,
          ballNumberInOver: 2,
          strikerId: 'p-bowl-2',
          strikerName: 'Shaheen Afridi Jr',
          nonStrikerId: 'p-out-2',
          nonStrikerName: 'Fielder One',
          bowlerId: 'p-ar-1',
          bowlerName: 'Usman Tariq',
          batterRuns: 0,
          extraRuns: 0,
          totalBallRuns: 0,
          isLegalDelivery: true,
          isWicket: true,
          wicketDetails: {
            type: 'Caught',
            outPlayerId: 'p-bowl-2',
            outPlayerName: 'Shaheen Afridi Jr',
            fielderId: 'p-wk-1',
            fielderName: 'Kamran Rizwan',
          },
          commentary: 'Edged behind to keeper',
          timestamp: '2026-03-10T17:20:00Z',
        },
      ],
      fallOfWickets: [],
      partnerships: [],
    },
    result: {
      winnerTeamId: 't-a1',
      winnerTeamName: 'Lahore Falcons',
      marginType: 'runs',
      margin: 45,
      summaryText: 'Lahore Falcons won by 45 runs',
      confirmedByAdmin: true,
    },
  };

  // Run calculation for Board Alpha (passing ALL mixed teams/players to verify strict board isolation)
  const summary = computeBoardSeasonRankings({
    boardId: boardA,
    teams: [teamA1, teamA2, teamB1],
    players: [batterA1, allRounderA1, keeperA1, bowlerA2, outfieldA2, externalStar],
    competitions,
    seasons,
    matches: [match1],
    seasonId: 'season-2026',
    formatFilter: 'ALL',
  });

  // 1. Strict Board Isolation
  assert.equal(summary.registeredTeamsCount, 2, 'Should strictly exclude Board Beta teams');
  assert.equal(summary.registeredPlayersCount, 5, 'Should strictly exclude Board Beta players');
  assert.ok(!summary.batsmanRankings.some((b) => b.playerId === 'p-ext-1'), 'Outsider star must not appear');

  // 2. Team Rankings
  assert.equal(summary.teamRankings[0].teamId, 't-a1', 'Lahore Falcons should be #1 Team');
  assert.equal(summary.teamRankings[0].won, 1);
  assert.equal(summary.teamRankings[0].points, 2);
  assert.equal(summary.teamRankings[0].netRunRate, 2.25);
  assert.equal(summary.teamRankings[1].teamId, 't-a2');
  assert.equal(summary.teamRankings[1].netRunRate, -2.25);
  assert.ok(summary.teamRankings[0].rating > summary.teamRankings[1].rating);

  // 3. Batsman Rankings
  assert.equal(summary.batsmanRankings[0].playerId, 'p-bat-1', 'Ali Raza (82 runs) should be #1 Batter');
  assert.equal(summary.batsmanRankings[0].runs, 82);
  assert.equal(summary.batsmanRankings[0].fifties, 1);
  assert.ok(summary.batsmanRankings[0].rating > summary.batsmanRankings[1].rating);

  // 4. Bowler Rankings
  assert.equal(summary.bowlerRankings[0].playerId, 'p-bowl-2', 'Shaheen Afridi Jr (3 wkts) should rank #1 Bowler');
  assert.equal(summary.bowlerRankings[0].wickets, 3);
  assert.equal(summary.bowlerRankings[0].bestBowling, '3/26');
  assert.equal(summary.bowlerRankings[1].playerId, 'p-ar-1');
  assert.equal(summary.bowlerRankings[1].wickets, 2);

  // 5. All-Rounder Rankings
  assert.equal(summary.allRounderRankings.length, 1, 'Usman Tariq is the dual-discipline All-Rounder');
  assert.equal(summary.allRounderRankings[0].playerId, 'p-ar-1');
  assert.equal(summary.allRounderRankings[0].runs, 64);
  assert.equal(summary.allRounderRankings[0].wickets, 2);
  assert.ok(summary.allRounderRankings[0].rating > 0);

  // 6. Wicketkeeper Rankings (Outfield fielder p-out-2 with 1 catch MUST NOT appear!)
  assert.equal(summary.keeperRankings.length, 1, 'Only designated wicketkeeper should rank as Keeper');
  assert.equal(summary.keeperRankings[0].playerId, 'p-wk-1');
  assert.equal(summary.keeperRankings[0].stumpings, 1);
  assert.equal(summary.keeperRankings[0].catches, 1);
  assert.equal(summary.keeperRankings[0].dismissals, 2);
  assert.equal(summary.keeperRankings[0].runs, 34);
  assert.ok(summary.keeperRankings[0].rating > 0);

  // 7. Empty archived season cleanly yields 0 matches and unranked entries (no false bleed from 2026!)
  const emptySeasonSummary = computeBoardSeasonRankings({
    boardId: boardA,
    teams: [teamA1, teamA2],
    players: [batterA1, allRounderA1, keeperA1, bowlerA2, outfieldA2],
    competitions,
    seasons,
    matches: [match1],
    seasonId: 'season-2025-empty',
    formatFilter: 'ALL',
  });
  assert.equal(emptySeasonSummary.matchesCount, 0);
  assert.equal(emptySeasonSummary.teamRankings[0].isRanked, false);
  assert.equal(emptySeasonSummary.teamRankings[0].rating, 0);
  assert.equal(emptySeasonSummary.batsmanRankings[0].isRanked, false);
  assert.equal(emptySeasonSummary.batsmanRankings[0].runs, 0);

  // 8. Static UI structure & anti-slop checks on BoardSeasonsTab & BoardDashboardView
  const tabPath = path.resolve('src/components/BoardSeasonsTab.tsx');
  const tabSrc = fs.readFileSync(tabPath, 'utf8');
  assert.ok(!/[\u0600-\u06FF]/.test(tabSrc), 'No Urdu characters allowed in BoardSeasonsTab');
  assert.ok(
    tabSrc.includes('AllRankingsEmblem') &&
      tabSrc.includes('TeamRankingSign') &&
      tabSrc.includes('BatsmanPostureSign') &&
      tabSrc.includes('BowlerPostureSign') &&
      tabSrc.includes('AllRounderPostureSign') &&
      tabSrc.includes('KeeperPostureSign'),
    'All ranking tabs and headings must render bespoke cricket signs/postures'
  );
  assert.ok(tabSrc.includes('Team Ranking') && tabSrc.includes('Official Team Rankings'));
  assert.ok(tabSrc.includes('Batsman Ranking') && tabSrc.includes('Official Batsman Rankings'));
  assert.ok(tabSrc.includes('Bowler Ranking') && tabSrc.includes('Official Bowler Rankings'));
  assert.ok(tabSrc.includes('All-Rounder Ranking') && tabSrc.includes('Official All-Rounder Rankings'));
  assert.ok(tabSrc.includes('Keeper Ranking') && tabSrc.includes('Official Wicketkeeper Rankings'));
  assert.ok(tabSrc.includes('tabular-nums'));
  assert.ok(tabSrc.includes('referrerPolicy="no-referrer"'));
  assert.ok(!tabSrc.includes('animate-pulse'), 'No decorative pulsing dots allowed');
  assert.ok(!tabSrc.includes('border-l-4'), 'No thick left accent stripe allowed');

  const dashPath = path.resolve('src/components/BoardDashboardView.tsx');
  const dashSrc = fs.readFileSync(dashPath, 'utf8');
  assert.ok(dashSrc.includes('teams={displayTeams}'));
  assert.ok(dashSrc.includes('players={displayPlayers}'));
  assert.ok(dashSrc.includes('matches={matches}'));

  console.log('✓ All Board Season Rankings tests passed (8/8 groups)');
}

runUnitTests();
