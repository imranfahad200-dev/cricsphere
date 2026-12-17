import {
  BoardCompetition,
  BoardSeason,
  CricketMatch,
  MatchFormat,
  MatchInnings,
  Player,
  TournamentTeam,
} from '../types';
import { boardService } from './boardService';

export interface BoardTeamRankingEntry {
  rank: number;
  isRanked: boolean;
  teamId: string;
  teamName: string;
  shortName: string;
  logo?: string;
  status: string;
  played: number;
  won: number;
  lost: number;
  tied: number;
  noResult: number;
  points: number;
  netRunRate: number;
  winRate: number;
  runsScored: number;
  oversFaced: number;
  runsConceded: number;
  oversBowled: number;
  recentForm: ('W' | 'L' | 'T' | 'NR')[];
  rating: number;
}

export interface BoardBatsmanRankingEntry {
  rank: number;
  isRanked: boolean;
  playerId: string;
  name: string;
  teamId: string;
  teamName: string;
  teamShortName: string;
  teamLogo?: string;
  photoUrl?: string;
  primaryRole: string;
  matches: number;
  innings: number;
  runs: number;
  balls: number;
  highestScore: number;
  notOuts: number;
  average: number;
  strikeRate: number;
  hundreds: number;
  fifties: number;
  fours: number;
  sixes: number;
  rating: number;
}

export interface BoardBowlerRankingEntry {
  rank: number;
  isRanked: boolean;
  playerId: string;
  name: string;
  teamId: string;
  teamName: string;
  teamShortName: string;
  teamLogo?: string;
  photoUrl?: string;
  primaryRole: string;
  matches: number;
  innings: number;
  overs: string;
  ballsBowled: number;
  maidens: number;
  runsConceded: number;
  wickets: number;
  bestBowling: string;
  economy: number;
  average: number;
  strikeRate: number;
  fourWickets: number;
  fiveWickets: number;
  rating: number;
}

export interface BoardAllRounderRankingEntry {
  rank: number;
  isRanked: boolean;
  playerId: string;
  name: string;
  teamId: string;
  teamName: string;
  teamShortName: string;
  teamLogo?: string;
  photoUrl?: string;
  primaryRole: string;
  matches: number;
  runs: number;
  battingAverage: number;
  battingStrikeRate: number;
  wickets: number;
  bowlingEconomy: number;
  catches: number;
  runOuts: number;
  battingRating: number;
  bowlingRating: number;
  rating: number;
}

export interface BoardKeeperRankingEntry {
  rank: number;
  isRanked: boolean;
  playerId: string;
  name: string;
  teamId: string;
  teamName: string;
  teamShortName: string;
  teamLogo?: string;
  photoUrl?: string;
  primaryRole: string;
  matches: number;
  dismissals: number;
  catches: number;
  stumpings: number;
  runOuts: number;
  runs: number;
  battingAverage: number;
  battingStrikeRate: number;
  rating: number;
}

export interface BoardSeasonRankingsSummary {
  boardId: string;
  seasonId: string;
  seasonLabel: string;
  formatFilter: string;
  registeredTeamsCount: number;
  activeTeamsCount: number;
  registeredPlayersCount: number;
  activePlayersCount: number;
  matchesCount: number;
  completedMatchesCount: number;
  teamRankings: BoardTeamRankingEntry[];
  batsmanRankings: BoardBatsmanRankingEntry[];
  bowlerRankings: BoardBowlerRankingEntry[];
  allRounderRankings: BoardAllRounderRankingEntry[];
  keeperRankings: BoardKeeperRankingEntry[];
}

export interface ComputeBoardSeasonRankingsInput {
  boardId: string;
  teams: TournamentTeam[];
  players: Player[];
  competitions: BoardCompetition[];
  seasons: BoardSeason[];
  matches: CricketMatch[];
  seasonId?: string; // 'ALL' or specific BoardSeason.id
  formatFilter?: 'ALL' | MatchFormat | string;
}

interface InternalPlayerAccumulator {
  player: Player;
  matchesSet: Set<string>;
  baselineMatches: number;
  batInnings: number;
  runs: number;
  balls: number;
  highestScore: number;
  notOuts: number;
  hundreds: number;
  fifties: number;
  fours: number;
  sixes: number;
  bowlInnings: number;
  ballsBowled: number;
  maidens: number;
  runsConceded: number;
  wickets: number;
  bestWickets: number;
  bestRuns: number;
  fourWickets: number;
  fiveWickets: number;
  catches: number;
  stumpings: number;
  runOuts: number;
  designatedKeeperInMatch: boolean;
}

function parseOversToBalls(oversInput: string | number | undefined): number {
  if (oversInput === undefined || oversInput === null) return 0;
  const num = typeof oversInput === 'number' ? oversInput : parseFloat(String(oversInput));
  if (!Number.isFinite(num) || num <= 0) return 0;
  const fullOvers = Math.floor(num);
  const partBalls = Math.round((num - fullOvers) * 10);
  if (partBalls >= 0 && partBalls <= 5) {
    return fullOvers * 6 + partBalls;
  }
  return Math.round(num * 6);
}

function formatBallsToOvers(balls: number): string {
  if (balls <= 0) return '0.0';
  const fullOvers = Math.floor(balls / 6);
  const remBalls = balls % 6;
  return `${fullOvers}.${remBalls}`;
}

function computeBattingRating(params: {
  runs: number;
  batInnings: number;
  average: number;
  strikeRate: number;
  hundreds: number;
  fifties: number;
  fours: number;
  sixes: number;
}): number {
  if (params.runs <= 0 && params.batInnings <= 0) return 0;
  const expWeight = 0.4 + 0.6 * Math.min(1, Math.max(1, params.batInnings) / 5);
  const runVolumeScore = Math.min(420, params.runs * 0.42);
  const avgScore = Math.min(260, params.average * 4.8) * expWeight;
  const srScore = Math.min(160, params.strikeRate * 0.95) * expWeight;
  const milestoneBonus = Math.min(
    160,
    params.hundreds * 45 + params.fifties * 18 + params.sixes * 1.5 + params.fours * 0.5
  );
  return Math.min(999, Math.max(1, Math.round(runVolumeScore + avgScore + srScore + milestoneBonus)));
}

function computeBowlingRating(params: {
  wickets: number;
  ballsBowled: number;
  bowlInnings: number;
  economy: number;
  average: number;
  fourWickets: number;
  fiveWickets: number;
  maidens: number;
}): number {
  if (params.wickets <= 0 && params.ballsBowled <= 0) return 0;
  const expWeight = 0.4 + 0.6 * Math.min(1, Math.max(1, params.bowlInnings) / 5);
  const wicketScore = Math.min(460, params.wickets * 15);
  const econScore =
    params.ballsBowled > 0
      ? Math.max(0, Math.min(200, (11 - Math.min(11, params.economy)) * 22)) * expWeight
      : 0;
  const avgScore =
    params.wickets > 0
      ? Math.max(0, Math.min(180, (42 - Math.min(42, params.average)) * 5.5)) * expWeight
      : 0;
  const haulBonus = Math.min(
    160,
    params.fiveWickets * 55 + params.fourWickets * 30 + params.maidens * 5
  );
  return Math.min(999, Math.max(1, Math.round(wicketScore + econScore + avgScore + haulBonus)));
}

function computeTeamRating(params: {
  played: number;
  won: number;
  tied: number;
  points: number;
  netRunRate: number;
}): number {
  if (params.played <= 0) return 0;
  const winFactor = (params.won + 0.5 * params.tied) / params.played;
  const winScore = winFactor * 165;
  const pointsPerMatchScore = (params.points / params.played) * 28;
  const nrrBonus = Math.max(-25, Math.min(60, params.netRunRate * 22));
  const volumeBonus = Math.min(45, params.won * 8 + params.played * 2);
  return Math.max(10, Math.round(winScore + pointsPerMatchScore + nrrBonus + volumeBonus));
}

function isAllRounderRole(role?: string, secondaryRole?: string): boolean {
  const combined = `${role || ''} ${secondaryRole || ''}`.toLowerCase();
  return combined.includes('all-rounder') || combined.includes('allrounder') || combined.includes('all rounder');
}

function isWicketkeeperPlayer(player: Player): boolean {
  if (player.isWicketkeeper) return true;
  const combined = `${player.primaryRole || ''} ${player.secondaryRole || ''}`.toLowerCase();
  return combined.includes('wicketkeeper') || combined.includes('keeper');
}

function filterMatchesBySeason(
  matches: CricketMatch[],
  competitions: BoardCompetition[],
  selectedSeason: BoardSeason | undefined,
  seasonId: string,
  formatFilter: string
): CricketMatch[] {
  const compById = new Map(competitions.map((c) => [c.id, c]));

  let filtered = matches;

  if (seasonId !== 'ALL' && selectedSeason) {
    const seasonCompIds = new Set<string>(selectedSeason.competitionIds || []);
    for (const c of competitions) {
      if (
        c.seasonId === selectedSeason.id ||
        (selectedSeason.year && c.season === selectedSeason.year)
      ) {
        seasonCompIds.add(c.id);
      }
    }

    filtered = filtered.filter((m) => {
      if (m.competitionId && seasonCompIds.has(m.competitionId)) return true;
      if ((m as any).seasonId && (m as any).seasonId === selectedSeason.id) return true;
      if (m.competitionId) {
        const comp = compById.get(m.competitionId);
        if (comp && selectedSeason.year && comp.season === selectedSeason.year) return true;
      }
      if (m.date && selectedSeason.startDate && selectedSeason.endDate) {
        return m.date >= selectedSeason.startDate && m.date <= selectedSeason.endDate;
      }
      return false;
    });
  }

  if (formatFilter && formatFilter !== 'ALL') {
    filtered = filtered.filter((m) => {
      const mFmt = (m.format || '').toUpperCase();
      if (formatFilter === 'ODI') return mFmt === 'ODI' || mFmt === '50-OVER' || m.totalOvers >= 40;
      if (formatFilter === 'TEST') return mFmt === 'TEST' || mFmt.includes('DAY');
      return mFmt === formatFilter.toUpperCase();
    });
  }

  return filtered;
}

export function computeBoardSeasonRankings(
  input: ComputeBoardSeasonRankingsInput
): BoardSeasonRankingsSummary {
  const {
    boardId,
    teams,
    players,
    competitions,
    seasons,
    matches,
    seasonId = 'ALL',
    formatFilter = 'ALL',
  } = input;

  // Strictly scope to this Cricket Board only
  const boardTeams = teams.filter((t) => !t.boardId || t.boardId === boardId);
  const boardTeamIds = new Set(boardTeams.map((t) => t.id));
  const teamMap = new Map<string, TournamentTeam>();
  boardTeams.forEach((t) => teamMap.set(t.id, t));

  const boardPlayers = players.filter(
    (p) =>
      p.boardId === boardId ||
      (!p.boardId && p.teamId && boardTeamIds.has(p.teamId))
  );

  const selectedSeason =
    seasonId !== 'ALL' ? seasons.find((s) => s.id === seasonId) : undefined;

  const seasonLabel =
    seasonId === 'ALL'
      ? 'All Board Seasons'
      : selectedSeason
      ? `${selectedSeason.name} (${selectedSeason.year})`
      : 'Selected Season';

  const compMap = new Map(competitions.map((c) => [c.id, c]));

  const scopedMatches = filterMatchesBySeason(
    matches.filter((m) => m.boardId === boardId || (m.competitionId && compMap.has(m.competitionId))),
    competitions,
    selectedSeason,
    seasonId,
    formatFilter
  );

  const completedMatches = scopedMatches.filter(
    (m) => m.status === 'Completed' || m.status === 'Abandoned'
  );

  const includeBaselineCareerStats =
    formatFilter === 'ALL' &&
    (seasonId === 'ALL' ||
      Boolean(
        selectedSeason &&
          (selectedSeason.isActive || selectedSeason.status === 'Active') &&
          scopedMatches.length === 0
      ));

  // ======================== 1. TEAM RANKINGS ========================
  const teamAccumulators = new Map<
    string,
    {
      team: TournamentTeam;
      played: number;
      won: number;
      lost: number;
      tied: number;
      noResult: number;
      points: number;
      runsScored: number;
      ballsFaced: number;
      runsConceded: number;
      ballsBowled: number;
      recentForm: ('W' | 'L' | 'T' | 'NR')[];
    }
  >();

  for (const t of boardTeams) {
    teamAccumulators.set(t.id, {
      team: t,
      played: 0,
      won: 0,
      lost: 0,
      tied: 0,
      noResult: 0,
      points: 0,
      runsScored: 0,
      ballsFaced: 0,
      runsConceded: 0,
      ballsBowled: 0,
      recentForm: [],
    });
  }

  // Sort completed matches chronologically so recentForm shows latest 5
  const sortedCompletedMatches = [...completedMatches].sort((a, b) =>
    String(a.date || '').localeCompare(String(b.date || ''))
  );

  for (const m of sortedCompletedMatches) {
    const comp = m.competitionId ? compMap.get(m.competitionId) : undefined;
    const winPts = comp?.pointsForWin ?? 2;
    const tiePts = comp?.pointsForTie ?? 1;
    const nrPts = comp?.pointsForNoResult ?? 1;

    const participants = [m.teamA?.teamId, m.teamB?.teamId].filter(
      (id): id is string => Boolean(id && teamAccumulators.has(id))
    );

    for (const tid of participants) {
      const acc = teamAccumulators.get(tid)!;
      acc.played++;

      if (m.result?.isTie) {
        acc.tied++;
        acc.points += tiePts;
        acc.recentForm.push('T');
      } else if (m.result?.isNoResult || m.status === 'Abandoned') {
        acc.noResult++;
        acc.points += nrPts;
        acc.recentForm.push('NR');
      } else if (m.result?.winnerTeamId === tid) {
        acc.won++;
        acc.points += winPts;
        acc.recentForm.push('W');
      } else if (m.result?.winnerTeamId) {
        acc.lost++;
        acc.recentForm.push('L');
      }

      const batInn =
        m.innings1?.battingTeamId === tid
          ? m.innings1
          : m.innings2?.battingTeamId === tid
          ? m.innings2
          : undefined;
      const bowlInn =
        m.innings1?.bowlingTeamId === tid
          ? m.innings1
          : m.innings2?.bowlingTeamId === tid
          ? m.innings2
          : undefined;

      if (batInn) {
        acc.runsScored += batInn.totalRuns || 0;
        const facedBalls =
          batInn.legalBallsBowled > 0
            ? batInn.legalBallsBowled
            : parseOversToBalls(batInn.oversBowled);
        acc.ballsFaced += facedBalls;
      }
      if (bowlInn) {
        acc.runsConceded += bowlInn.totalRuns || 0;
        const bowledBalls =
          bowlInn.legalBallsBowled > 0
            ? bowlInn.legalBallsBowled
            : parseOversToBalls(bowlInn.oversBowled);
        acc.ballsBowled += bowledBalls;
      }
    }
  }

  // Fallback to team's registered historical stats only if no engine matches recorded for that team in baseline scope
  if (includeBaselineCareerStats) {
    for (const acc of teamAccumulators.values()) {
      if (acc.played === 0 && (acc.team.stats?.matchesPlayed || 0) > 0) {
        const s = acc.team.stats;
        acc.played = s.matchesPlayed;
        acc.won = s.matchesWon;
        acc.lost = s.matchesLost;
        acc.tied = s.matchesTied;
        acc.noResult = s.noResult;
        acc.points = s.points;
        acc.runsScored = s.runsScored || 0;
        acc.ballsFaced = parseOversToBalls(s.oversFaced || 0);
        acc.runsConceded = s.runsConceded || 0;
        acc.ballsBowled = parseOversToBalls(s.oversBowled || 0);
      }
    }
  }

  const rawTeamEntries: BoardTeamRankingEntry[] = Array.from(teamAccumulators.values()).map(
    (acc) => {
      const oversFacedDec = acc.ballsFaced / 6;
      const oversBowledDec = acc.ballsBowled / 6;
      const forRR = oversFacedDec > 0 ? acc.runsScored / oversFacedDec : 0;
      const againstRR = oversBowledDec > 0 ? acc.runsConceded / oversBowledDec : 0;
      const nrr =
        oversFacedDec > 0 || oversBowledDec > 0
          ? Number((forRR - againstRR).toFixed(3))
          : Number((acc.team.stats?.netRunRate || 0).toFixed(3));
      const winRate =
        acc.played > 0 ? Number(((acc.won / acc.played) * 100).toFixed(1)) : 0;
      const rating = computeTeamRating({
        played: acc.played,
        won: acc.won,
        tied: acc.tied,
        points: acc.points,
        netRunRate: nrr,
      });

      return {
        rank: 0,
        isRanked: acc.played > 0,
        teamId: acc.team.id,
        teamName: acc.team.name,
        shortName: acc.team.shortName || acc.team.name.slice(0, 4).toUpperCase(),
        logo: acc.team.logo,
        status: acc.team.status || 'ACTIVE',
        played: acc.played,
        won: acc.won,
        lost: acc.lost,
        tied: acc.tied,
        noResult: acc.noResult,
        points: acc.points,
        netRunRate: nrr,
        winRate,
        runsScored: acc.runsScored,
        oversFaced: Number(oversFacedDec.toFixed(1)),
        runsConceded: acc.runsConceded,
        oversBowled: Number(oversBowledDec.toFixed(1)),
        recentForm: acc.recentForm.slice(-5),
        rating,
      };
    }
  );

  rawTeamEntries.sort((a, b) => {
    if (a.isRanked !== b.isRanked) return a.isRanked ? -1 : 1;
    if (b.rating !== a.rating) return b.rating - a.rating;
    if (b.points !== a.points) return b.points - a.points;
    if (b.netRunRate !== a.netRunRate) return b.netRunRate - a.netRunRate;
    if (b.won !== a.won) return b.won - a.won;
    return a.teamName.localeCompare(b.teamName);
  });

  const teamRankings = rawTeamEntries.map((row, idx) => ({
    ...row,
    rank: idx + 1,
  }));

  // ======================== 2. PLAYER STATS ACCUMULATION ========================
  const playerMap = new Map<string, InternalPlayerAccumulator>();

  for (const p of boardPlayers) {
    const cBat = includeBaselineCareerStats ? p.careerStats?.batting : undefined;
    const cBowl = includeBaselineCareerStats ? p.careerStats?.bowling : undefined;
    const cField = includeBaselineCareerStats ? p.careerStats?.fielding : undefined;

    let bestW = 0;
    let bestR = 999;
    if (cBowl?.bestBowling && cBowl.bestBowling.includes('/')) {
      const parts = cBowl.bestBowling.split('/');
      bestW = parseInt(parts[0], 10) || 0;
      bestR = parseInt(parts[1], 10) || 0;
    }

    playerMap.set(p.id, {
      player: p,
      matchesSet: new Set<string>(),
      baselineMatches: Math.max(cBat?.matches || 0, cBowl?.matches || 0),
      batInnings: cBat?.innings || 0,
      runs: cBat?.runs || 0,
      balls: cBat?.balls || 0,
      highestScore: cBat?.highestScore || 0,
      notOuts: cBat?.notOuts || 0,
      hundreds: cBat?.hundreds || 0,
      fifties: cBat?.fifties || 0,
      fours: cBat?.fours || 0,
      sixes: cBat?.sixes || 0,
      bowlInnings: cBowl?.innings || 0,
      ballsBowled: parseOversToBalls(cBowl?.overs || 0),
      maidens: cBowl?.maidens || 0,
      runsConceded: cBowl?.runs || 0,
      wickets: cBowl?.wickets || 0,
      bestWickets: bestW,
      bestRuns: bestR,
      fourWickets: cBowl?.fourWickets || 0,
      fiveWickets: cBowl?.fiveWickets || 0,
      catches: cField?.catches || 0,
      stumpings: cField?.stumpings || 0,
      runOuts: cField?.runOuts || 0,
      designatedKeeperInMatch: false,
    });
  }

  // Only include scorecard stats from matches in the selected board & season
  const scoreableMatches = scopedMatches.filter(
    (m) => m.status === 'Completed' || m.status === 'Live' || m.status === 'Innings Break'
  );

  for (const m of scoreableMatches) {
    // Mark wicketkeepers from match lineups
    const wkIds = [m.teamA?.wicketkeeperId, m.teamB?.wicketkeeperId].filter(Boolean) as string[];
    for (const wkId of wkIds) {
      const rec = playerMap.get(wkId);
      if (rec) {
        rec.designatedKeeperInMatch = true;
        rec.matchesSet.add(m.id);
      }
    }

    const playingXIEntries: { pid: string; tid: string }[] = [
      ...(m.teamA?.playingXI || []).map((pid) => ({ pid, tid: m.teamA.teamId })),
      ...(m.teamB?.playingXI || []).map((pid) => ({ pid, tid: m.teamB.teamId })),
    ];
    for (const entry of playingXIEntries) {
      const rec = playerMap.get(entry.pid);
      if (rec) rec.matchesSet.add(m.id);
    }

    const inningsList = [m.innings1, m.innings2].filter(Boolean) as MatchInnings[];
    for (const inn of inningsList) {
      // Batters
      for (const b of inn.batsmen || []) {
        let rec = playerMap.get(b.playerId);
        if (!rec && boardTeamIds.has(inn.battingTeamId)) {
          const fallbackTeam = teamMap.get(inn.battingTeamId);
          const syntheticPlayer: Player = {
            id: b.playerId,
            name: b.name,
            teamId: inn.battingTeamId,
            boardId,
            photoUrl: '',
            guardianName: '',
            dob: '',
            age: 20,
            gender: 'Male',
            phone: '',
            guardianPhone: '',
            address: '',
            joiningDate: '',
            emergencyContact: '',
            battingStyle: 'Right-hand bat',
            bowlingStyle: 'None',
            primaryRole: 'Top-order Batter',
            group: 'Performance',
            heightCm: 175,
            weightKg: 70,
            fitnessLevel: 'Good',
            overallRating: 0,
            battingRating: 0,
            bowlingRating: 0,
            fieldingRating: 0,
            fitnessRating: 0,
            mentalRating: 0,
            matchRating: 0,
            attendanceRating: 0,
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
              fielding: { catches: 0, runOuts: 0, stumpings: 0 },
            },
            status: fallbackTeam ? 'ACTIVE' : 'ACTIVE',
          };
          rec = {
            player: syntheticPlayer,
            matchesSet: new Set<string>(),
            baselineMatches: 0,
            batInnings: 0,
            runs: 0,
            balls: 0,
            highestScore: 0,
            notOuts: 0,
            hundreds: 0,
            fifties: 0,
            fours: 0,
            sixes: 0,
            bowlInnings: 0,
            ballsBowled: 0,
            maidens: 0,
            runsConceded: 0,
            wickets: 0,
            bestWickets: 0,
            bestRuns: 999,
            fourWickets: 0,
            fiveWickets: 0,
            catches: 0,
            stumpings: 0,
            runOuts: 0,
            designatedKeeperInMatch: false,
          };
          playerMap.set(b.playerId, rec);
        }
        if (!rec) continue;

        rec.matchesSet.add(m.id);
        rec.batInnings++;
        rec.runs += b.runs || 0;
        rec.balls += b.balls || 0;
        rec.fours += b.fours || 0;
        rec.sixes += b.sixes || 0;
        if ((b.runs || 0) > rec.highestScore) rec.highestScore = b.runs || 0;
        if (!b.isOut) rec.notOuts++;
        if ((b.runs || 0) >= 100) rec.hundreds++;
        else if ((b.runs || 0) >= 50) rec.fifties++;
      }

      // Bowlers
      for (const bw of inn.bowlers || []) {
        let rec = playerMap.get(bw.playerId);
        if (!rec && boardTeamIds.has(inn.bowlingTeamId)) {
          const syntheticPlayer: Player = {
            id: bw.playerId,
            name: bw.name,
            teamId: inn.bowlingTeamId,
            boardId,
            photoUrl: '',
            guardianName: '',
            dob: '',
            age: 20,
            gender: 'Male',
            phone: '',
            guardianPhone: '',
            address: '',
            joiningDate: '',
            emergencyContact: '',
            battingStyle: 'Right-hand bat',
            bowlingStyle: 'Right-arm medium',
            primaryRole: 'Fast Bowler',
            group: 'Performance',
            heightCm: 178,
            weightKg: 72,
            fitnessLevel: 'Good',
            overallRating: 0,
            battingRating: 0,
            bowlingRating: 0,
            fieldingRating: 0,
            fitnessRating: 0,
            mentalRating: 0,
            matchRating: 0,
            attendanceRating: 0,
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
              fielding: { catches: 0, runOuts: 0, stumpings: 0 },
            },
            status: 'ACTIVE',
          };
          rec = {
            player: syntheticPlayer,
            matchesSet: new Set<string>(),
            baselineMatches: 0,
            batInnings: 0,
            runs: 0,
            balls: 0,
            highestScore: 0,
            notOuts: 0,
            hundreds: 0,
            fifties: 0,
            fours: 0,
            sixes: 0,
            bowlInnings: 0,
            ballsBowled: 0,
            maidens: 0,
            runsConceded: 0,
            wickets: 0,
            bestWickets: 0,
            bestRuns: 999,
            fourWickets: 0,
            fiveWickets: 0,
            catches: 0,
            stumpings: 0,
            runOuts: 0,
            designatedKeeperInMatch: false,
          };
          playerMap.set(bw.playerId, rec);
        }
        if (!rec) continue;

        rec.matchesSet.add(m.id);
        rec.bowlInnings++;
        const legalBalls =
          typeof bw.legalBalls === 'number' && bw.legalBalls > 0
            ? bw.legalBalls
            : parseOversToBalls(bw.overs);
        rec.ballsBowled += legalBalls;
        rec.maidens += bw.maidens || 0;
        rec.runsConceded += bw.runs || 0;
        rec.wickets += bw.wickets || 0;

        if (
          (bw.wickets || 0) > rec.bestWickets ||
          ((bw.wickets || 0) === rec.bestWickets && (bw.runs || 0) < rec.bestRuns)
        ) {
          rec.bestWickets = bw.wickets || 0;
          rec.bestRuns = bw.runs || 0;
        }
        if ((bw.wickets || 0) >= 5) rec.fiveWickets++;
        else if ((bw.wickets || 0) >= 4) rec.fourWickets++;
      }

      // Fielding & Keeper dismissals from ball-by-ball records
      for (const ball of inn.balls || []) {
        if (ball.isWicket && ball.wicketDetails?.fielderId) {
          const rec = playerMap.get(ball.wicketDetails.fielderId);
          if (rec) {
            rec.matchesSet.add(m.id);
            if (ball.wicketDetails.type === 'Caught') rec.catches++;
            else if (ball.wicketDetails.type === 'Stumped') {
              rec.stumpings++;
              rec.designatedKeeperInMatch = true;
            } else if (ball.wicketDetails.type === 'Run Out') rec.runOuts++;
          }
        }
      }
    }
  }

  // Build derived discipline metrics per player
  const enrichedPlayers = Array.from(playerMap.values()).map((rec) => {
    const team = rec.player.teamId ? teamMap.get(rec.player.teamId) : undefined;
    const teamName = team?.name || 'Board Squad';
    const teamShortName = team?.shortName || teamName.slice(0, 4).toUpperCase();
    const matchesCount =
      rec.baselineMatches + rec.matchesSet.size ||
      Math.max(rec.batInnings, rec.bowlInnings);

    const dismissals = Math.max(0, rec.batInnings - rec.notOuts);
    const battingAverage =
      dismissals > 0
        ? Number((rec.runs / dismissals).toFixed(2))
        : Number(rec.runs.toFixed(2));
    const battingStrikeRate =
      rec.balls > 0 ? Number(((rec.runs / rec.balls) * 100).toFixed(2)) : 0;

    const oversDec = rec.ballsBowled / 6;
    const bowlingEconomy =
      oversDec > 0 ? Number((rec.runsConceded / oversDec).toFixed(2)) : 0;
    const bowlingAverage =
      rec.wickets > 0 ? Number((rec.runsConceded / rec.wickets).toFixed(2)) : 0;
    const bowlingStrikeRate =
      rec.wickets > 0 ? Number((rec.ballsBowled / rec.wickets).toFixed(1)) : 0;
    const bestBowling =
      rec.bestWickets > 0
        ? `${rec.bestWickets}/${rec.bestRuns === 999 ? 0 : rec.bestRuns}`
        : '0/0';

    const battingRating = computeBattingRating({
      runs: rec.runs,
      batInnings: rec.batInnings,
      average: battingAverage,
      strikeRate: battingStrikeRate,
      hundreds: rec.hundreds,
      fifties: rec.fifties,
      fours: rec.fours,
      sixes: rec.sixes,
    });

    const bowlingRating = computeBowlingRating({
      wickets: rec.wickets,
      ballsBowled: rec.ballsBowled,
      bowlInnings: rec.bowlInnings,
      economy: bowlingEconomy,
      average: bowlingAverage,
      fourWickets: rec.fourWickets,
      fiveWickets: rec.fiveWickets,
      maidens: rec.maidens,
    });

    return {
      rec,
      teamName,
      teamShortName,
      teamLogo: team?.logo,
      matchesCount,
      battingAverage,
      battingStrikeRate,
      bowlingEconomy,
      bowlingAverage,
      bowlingStrikeRate,
      bestBowling,
      battingRating,
      bowlingRating,
    };
  });

  // ======================== 3. BATSMAN RANKINGS ========================
  const batsmanCandidates = enrichedPlayers.filter(
    (e) =>
      e.rec.runs > 0 ||
      e.rec.batInnings > 0 ||
      (e.rec.player.primaryRole || '').toLowerCase().includes('batter') ||
      (e.rec.player.primaryRole || '').toLowerCase().includes('batsman')
  );

  const rawBatsmen: BoardBatsmanRankingEntry[] = batsmanCandidates
    .map((e) => ({
      rank: 0,
      isRanked: e.battingRating > 0,
      playerId: e.rec.player.id,
      name: e.rec.player.name,
      teamId: e.rec.player.teamId || '',
      teamName: e.teamName,
      teamShortName: e.teamShortName,
      teamLogo: e.teamLogo,
      photoUrl: e.rec.player.photoUrl,
      primaryRole: e.rec.player.primaryRole || 'Batter',
      matches: e.matchesCount,
      innings: e.rec.batInnings,
      runs: e.rec.runs,
      balls: e.rec.balls,
      highestScore: e.rec.highestScore,
      notOuts: e.rec.notOuts,
      average: e.battingAverage,
      strikeRate: e.battingStrikeRate,
      hundreds: e.rec.hundreds,
      fifties: e.rec.fifties,
      fours: e.rec.fours,
      sixes: e.rec.sixes,
      rating: e.battingRating,
    }))
    .sort((a, b) => {
      if (a.isRanked !== b.isRanked) return a.isRanked ? -1 : 1;
      if (b.rating !== a.rating) return b.rating - a.rating;
      if (b.runs !== a.runs) return b.runs - a.runs;
      if (b.average !== a.average) return b.average - a.average;
      return b.strikeRate - a.strikeRate;
    });

  const batsmanRankings = rawBatsmen.map((row, idx) => ({ ...row, rank: idx + 1 }));

  // ======================== 4. BOWLER RANKINGS ========================
  const bowlerCandidates = enrichedPlayers.filter(
    (e) =>
      e.rec.wickets > 0 ||
      e.rec.ballsBowled > 0 ||
      (e.rec.player.primaryRole || '').toLowerCase().includes('bowler')
  );

  const rawBowlers: BoardBowlerRankingEntry[] = bowlerCandidates
    .map((e) => ({
      rank: 0,
      isRanked: e.bowlingRating > 0,
      playerId: e.rec.player.id,
      name: e.rec.player.name,
      teamId: e.rec.player.teamId || '',
      teamName: e.teamName,
      teamShortName: e.teamShortName,
      teamLogo: e.teamLogo,
      photoUrl: e.rec.player.photoUrl,
      primaryRole: e.rec.player.primaryRole || 'Bowler',
      matches: e.matchesCount,
      innings: e.rec.bowlInnings,
      overs: formatBallsToOvers(e.rec.ballsBowled),
      ballsBowled: e.rec.ballsBowled,
      maidens: e.rec.maidens,
      runsConceded: e.rec.runsConceded,
      wickets: e.rec.wickets,
      bestBowling: e.bestBowling,
      economy: e.bowlingEconomy,
      average: e.bowlingAverage,
      strikeRate: e.bowlingStrikeRate,
      fourWickets: e.rec.fourWickets,
      fiveWickets: e.rec.fiveWickets,
      rating: e.bowlingRating,
    }))
    .sort((a, b) => {
      if (a.isRanked !== b.isRanked) return a.isRanked ? -1 : 1;
      if (b.rating !== a.rating) return b.rating - a.rating;
      if (b.wickets !== a.wickets) return b.wickets - a.wickets;
      if (a.economy !== b.economy) return a.economy - b.economy;
      return a.average - b.average;
    });

  const bowlerRankings = rawBowlers.map((row, idx) => ({ ...row, rank: idx + 1 }));

  // ======================== 5. ALL-ROUNDER RANKINGS ========================
  const allRounderCandidates = enrichedPlayers.filter((e) => {
    const hasDualPerf = e.rec.runs >= 10 && e.rec.wickets >= 1;
    const roleIsAllRounder = isAllRounderRole(
      e.rec.player.primaryRole,
      e.rec.player.secondaryRole
    );
    return hasDualPerf || roleIsAllRounder;
  });

  const rawAllRounders: BoardAllRounderRankingEntry[] = allRounderCandidates
    .map((e) => {
      const roleMatch = isAllRounderRole(
        e.rec.player.primaryRole,
        e.rec.player.secondaryRole
      );
      let rating = 0;
      if (e.battingRating > 0 && e.bowlingRating > 0) {
        const productBase = ((e.battingRating * e.bowlingRating) / 1000) * 1.65;
        const fieldingBonus = Math.min(45, e.rec.catches * 3 + e.rec.runOuts * 5);
        rating = Math.min(
          999,
          Math.max(1, Math.round(productBase + fieldingBonus + (roleMatch ? 35 : 0)))
        );
      } else if (roleMatch && (e.battingRating > 0 || e.bowlingRating > 0)) {
        rating = Math.min(999, Math.max(1, Math.round((e.battingRating + e.bowlingRating) * 0.28)));
      }

      return {
        rank: 0,
        isRanked: rating > 0,
        playerId: e.rec.player.id,
        name: e.rec.player.name,
        teamId: e.rec.player.teamId || '',
        teamName: e.teamName,
        teamShortName: e.teamShortName,
        teamLogo: e.teamLogo,
        photoUrl: e.rec.player.photoUrl,
        primaryRole: e.rec.player.primaryRole || 'All-rounder',
        matches: e.matchesCount,
        runs: e.rec.runs,
        battingAverage: e.battingAverage,
        battingStrikeRate: e.battingStrikeRate,
        wickets: e.rec.wickets,
        bowlingEconomy: e.bowlingEconomy,
        catches: e.rec.catches,
        runOuts: e.rec.runOuts,
        battingRating: e.battingRating,
        bowlingRating: e.bowlingRating,
        rating,
      };
    })
    .sort((a, b) => {
      if (a.isRanked !== b.isRanked) return a.isRanked ? -1 : 1;
      if (b.rating !== a.rating) return b.rating - a.rating;
      if (b.runs + b.wickets * 20 !== a.runs + a.wickets * 20) {
        return b.runs + b.wickets * 20 - (a.runs + a.wickets * 20);
      }
      return b.runs - a.runs;
    });

  const allRounderRankings = rawAllRounders.map((row, idx) => ({ ...row, rank: idx + 1 }));

  // ======================== 6. WICKETKEEPER RANKINGS ========================
  const keeperCandidates = enrichedPlayers.filter(
    (e) =>
      isWicketkeeperPlayer(e.rec.player) ||
      e.rec.designatedKeeperInMatch ||
      e.rec.stumpings > 0
  );

  const rawKeepers: BoardKeeperRankingEntry[] = keeperCandidates
    .map((e) => {
      const dismissals = e.rec.catches + e.rec.stumpings;
      const hasActivity =
        dismissals > 0 || e.rec.runOuts > 0 || e.rec.runs > 0 || e.rec.batInnings > 0;
      const gloveScore = Math.min(
        580,
        e.rec.stumpings * 42 + e.rec.catches * 22 + e.rec.runOuts * 18
      );
      const batImpact = Math.min(340, e.battingRating * 0.42);
      const rating = hasActivity ? Math.min(999, Math.max(1, Math.round(gloveScore + batImpact))) : 0;

      return {
        rank: 0,
        isRanked: rating > 0,
        playerId: e.rec.player.id,
        name: e.rec.player.name,
        teamId: e.rec.player.teamId || '',
        teamName: e.teamName,
        teamShortName: e.teamShortName,
        teamLogo: e.teamLogo,
        photoUrl: e.rec.player.photoUrl,
        primaryRole: e.rec.player.primaryRole || 'Wicketkeeper Batter',
        matches: e.matchesCount,
        dismissals,
        catches: e.rec.catches,
        stumpings: e.rec.stumpings,
        runOuts: e.rec.runOuts,
        runs: e.rec.runs,
        battingAverage: e.battingAverage,
        battingStrikeRate: e.battingStrikeRate,
        rating,
      };
    })
    .sort((a, b) => {
      if (a.isRanked !== b.isRanked) return a.isRanked ? -1 : 1;
      if (b.rating !== a.rating) return b.rating - a.rating;
      if (b.dismissals !== a.dismissals) return b.dismissals - a.dismissals;
      if (b.stumpings !== a.stumpings) return b.stumpings - a.stumpings;
      return b.runs - a.runs;
    });

  const keeperRankings = rawKeepers.map((row, idx) => ({ ...row, rank: idx + 1 }));

  return {
    boardId,
    seasonId,
    seasonLabel,
    formatFilter,
    registeredTeamsCount: boardTeams.length,
    activeTeamsCount: boardTeams.filter((t) => t.status === 'ACTIVE').length,
    registeredPlayersCount: boardPlayers.length,
    activePlayersCount: boardPlayers.filter((p) => p.status === 'ACTIVE').length,
    matchesCount: scopedMatches.length,
    completedMatchesCount: completedMatches.length,
    teamRankings,
    batsmanRankings,
    bowlerRankings,
    allRounderRankings,
    keeperRankings,
  };
}

/**
 * Convenience wrapper loading authoritative state directly from boardService.
 */
export function getBoardSeasonRankingsFromService(
  boardId: string,
  options?: { seasonId?: string; formatFilter?: string }
): BoardSeasonRankingsSummary {
  return computeBoardSeasonRankings({
    boardId,
    teams: boardService.getTeamsByBoardId(boardId),
    players: boardService.getPlayersByBoardId(boardId),
    competitions: boardService.getCompetitionsByBoardId(boardId),
    seasons: boardService.getSeasonsByBoardId(boardId),
    matches: boardService.getMatchesByBoardId(boardId),
    seasonId: options?.seasonId || 'ALL',
    formatFilter: options?.formatFilter || 'ALL',
  });
}
