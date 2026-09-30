import { cricketEngine } from './cricketEngine';
import { db } from './db';
import { boardService } from './boardService';
import {
  PlayerImageResolver,
  NormalizedPlayerImage,
  CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE,
} from './broadcastPlayerResolver';
import { CricketMatch, TournamentTeam, Tournament } from '../types';

export interface TournamentBatterPerformer {
  playerId: string;
  playerName: string;
  teamId: string;
  teamName: string;
  tournamentId: string;
  tournamentName: string;
  role: string;
  profilePhoto: string;
  normalizedPhoto: NormalizedPlayerImage;
  battingRuns: number;
  tournamentBalls: number;
  inningsPlayed: number;
  matchesPlayed: number;
  average: string;
  strikeRate: string;
  fours: number;
  sixes: number;
  highestScore: string;
  notOuts: number;
  rank: 1 | 2 | number;
}

export interface TournamentBowlerPerformer {
  playerId: string;
  playerName: string;
  teamId: string;
  teamName: string;
  tournamentId: string;
  tournamentName: string;
  role: string;
  profilePhoto: string;
  normalizedPhoto: NormalizedPlayerImage;
  wickets: number;
  runsConceded: number;
  legalBalls: number;
  overs: string;
  maidens: number;
  inningsPlayed: number;
  matchesPlayed: number;
  economy: string;
  average: string;
  strikeRate: string;
  bestBowling: string;
  rank: 1 | 2 | number;
}

export interface TournamentTopPerformersResult {
  tournamentId: string;
  tournamentName: string;
  teamId: string;
  teamName: string;
  teamLogo?: string;
  teamShortName?: string;
  teamRole: 'batting' | 'bowling' | 'custom';
  top2Batters: TournamentBatterPerformer[];
  top2Bowlers: TournamentBowlerPerformer[];
  totalTeamMatchesInTournament: number;
  calculatedAt: number;
}

/**
 * Parses cricket overs string (e.g. "3.4") to total legal deliveries (22)
 */
function parseOversToBalls(oversStr?: string): number {
  if (!oversStr) return 0;
  const parts = String(oversStr).split('.');
  const overs = parseInt(parts[0], 10) || 0;
  const balls = parseInt(parts[1], 10) || 0;
  return overs * 6 + balls;
}

/**
 * Format total balls into overs string (e.g. 22 balls -> "3.4")
 */
function formatBallsToOvers(totalBalls: number): string {
  const overs = Math.floor(totalBalls / 6);
  const balls = totalBalls % 6;
  return `${overs}.${balls}`;
}

export class TournamentTopPerformerResolver {
  /**
   * Resolve team and tournament context for a live or selected match
   */
  public static resolveTeamContext(
    matchId: string,
    teamRole: 'batting' | 'bowling' | 'teamA' | 'teamB' = 'batting',
    explicitTeamId?: string
  ): {
    match: CricketMatch | undefined;
    tournamentId: string;
    tournamentName: string;
    teamId: string;
    teamName: string;
    teamLogo?: string;
    teamShortName?: string;
    resolvedRole: 'batting' | 'bowling' | 'custom';
  } {
    const match = cricketEngine.getMatch(matchId);

    // Resolve tournament ID
    let tournamentId = match?.tournamentId;
    let tournamentName = match?.tournamentName || match?.competitionName || 'Championship Tournament';

    if (!tournamentId) {
      const activeTournaments = cricketEngine.getTournaments();
      if (activeTournaments.length > 0) {
        tournamentId = activeTournaments[0].id;
        tournamentName = activeTournaments[0].name;
      } else {
        tournamentId = 'default_tournament';
      }
    } else {
      const tourObj = cricketEngine.getTournament(tournamentId);
      if (tourObj) {
        tournamentName = tourObj.name;
      }
    }

    // Resolve target team
    let teamId = explicitTeamId;
    let teamName = 'Selected Team';
    let teamLogo: string | undefined;
    let teamShortName: string | undefined;
    let resolvedRole: 'batting' | 'bowling' | 'custom' = 'batting';

    if (match) {
      const currentInnings = match.currentInningsNumber === 2 && match.innings2 ? match.innings2 : match.innings1;
      const battingSquad = currentInnings.battingTeamId === match.teamA.teamId ? match.teamA : match.teamB;
      const bowlingSquad = currentInnings.bowlingTeamId === match.teamA.teamId ? match.teamA : match.teamB;

      if (teamId) {
        resolvedRole = 'custom';
        if (teamId === match.teamA.teamId) {
          teamName = match.teamA.teamName;
          teamLogo = match.teamA.teamLogo || match.teamA.logo;
          teamShortName = match.teamA.shortName;
        } else if (teamId === match.teamB.teamId) {
          teamName = match.teamB.teamName;
          teamLogo = match.teamB.teamLogo || match.teamB.logo;
          teamShortName = match.teamB.shortName;
        }
      } else if (teamRole === 'bowling') {
        resolvedRole = 'bowling';
        teamId = bowlingSquad.teamId;
        teamName = bowlingSquad.teamName;
        teamLogo = bowlingSquad.teamLogo || bowlingSquad.logo;
        teamShortName = bowlingSquad.shortName;
      } else if (teamRole === 'teamA') {
        resolvedRole = 'custom';
        teamId = match.teamA.teamId;
        teamName = match.teamA.teamName;
        teamLogo = match.teamA.teamLogo || match.teamA.logo;
        teamShortName = match.teamA.shortName;
      } else if (teamRole === 'teamB') {
        resolvedRole = 'custom';
        teamId = match.teamB.teamId;
        teamName = match.teamB.teamName;
        teamLogo = match.teamB.teamLogo || match.teamB.logo;
        teamShortName = match.teamB.shortName;
      } else {
        // default: batting team
        resolvedRole = 'batting';
        teamId = battingSquad.teamId;
        teamName = battingSquad.teamName;
        teamLogo = battingSquad.teamLogo || battingSquad.logo;
        teamShortName = battingSquad.shortName;
      }
    }

    if (!teamId) {
      const teams = cricketEngine.getTeams();
      if (teams.length > 0) {
        teamId = teams[0].id;
        teamName = teams[0].name;
        teamLogo = teams[0].logo;
        teamShortName = teams[0].shortName;
      } else {
        teamId = 'default_team';
        teamName = 'Team';
      }
    }

    // Try finding tournament team object if logo is missing
    if (!teamLogo && teamId) {
      const tourTeam = cricketEngine.getTeam(teamId);
      if (tourTeam) {
        teamLogo = tourTeam.logo;
        if (!teamName || teamName === 'Selected Team') teamName = tourTeam.name;
        if (!teamShortName) teamShortName = tourTeam.shortName;
      }
    }

    return {
      match,
      tournamentId,
      tournamentName,
      teamId,
      teamName,
      teamLogo,
      teamShortName,
      resolvedRole,
    };
  }

  /**
   * Calculate team's Top 2 Batters in the CURRENT tournament strictly scoped to:
   * tournamentId + teamId + playerId
   */
  public static calculateTournamentTopBatters(
    tournamentId: string,
    teamId: string,
    teamName: string,
    tournamentName: string
  ): TournamentBatterPerformer[] {
    // 1. Gather all matches in this tournament
    const allMatches = cricketEngine.getMatchesByTournament(tournamentId);

    // Also include any matches currently tagged with this tournament
    const allEngineMatches = (cricketEngine as any).matches || [];
    const tournamentMatches: CricketMatch[] = [];
    const seenMatchIds = new Set<string>();

    allMatches.forEach((m) => {
      if (!seenMatchIds.has(m.id)) {
        seenMatchIds.add(m.id);
        tournamentMatches.push(m);
      }
    });

    allEngineMatches.forEach((m: CricketMatch) => {
      if (m.tournamentId === tournamentId && !seenMatchIds.has(m.id)) {
        seenMatchIds.add(m.id);
        tournamentMatches.push(m);
      }
    });

    // 2. Aggregate stats per player for this team in this tournament
    interface PlayerBattingAgg {
      playerId: string;
      playerName: string;
      runs: number;
      balls: number;
      fours: number;
      sixes: number;
      timesOut: number;
      highestScore: number;
      highestNotOut: boolean;
      inningsPlayed: number;
      matchesSet: Set<string>;
      role?: string;
      photoUrl?: string;
    }

    const playerMap = new Map<string, PlayerBattingAgg>();

    // Seed player map from team roster if available
    const registeredTeam = cricketEngine.getTeam(teamId);
    if (registeredTeam && registeredTeam.squadPlayerIds) {
      registeredTeam.squadPlayerIds.forEach((pid) => {
        const boardPlayer = boardService.getPlayerById(pid);
        const dbPlayer = db.getPlayer(pid);
        const name = boardPlayer?.name || dbPlayer?.name || `Player ${pid.substring(0, 4)}`;
        playerMap.set(pid, {
          playerId: pid,
          playerName: name,
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          timesOut: 0,
          highestScore: 0,
          highestNotOut: false,
          inningsPlayed: 0,
          matchesSet: new Set<string>(),
          role: boardPlayer?.primaryRole || (dbPlayer as any)?.primaryRole || 'Batter',
          photoUrl: boardPlayer?.photoUrl || dbPlayer?.photoUrl,
        });
      });
    }

    // Process every match in tournament
    let teamMatchesCount = 0;
    tournamentMatches.forEach((match) => {
      const isTeamPlaying = match.teamA.teamId === teamId || match.teamB.teamId === teamId;
      if (!isTeamPlaying) return;

      teamMatchesCount++;

      const processInnings = (inn?: any) => {
        if (!inn || !Array.isArray(inn.batsmen)) return;
        // Verify this innings was batted by this team
        if (inn.battingTeamId !== teamId) return;

        inn.batsmen.forEach((b: any) => {
          const pid = String(b.playerId || b.id || b.name);
          if (!pid) return;

          let agg = playerMap.get(pid);
          if (!agg) {
            agg = {
              playerId: pid,
              playerName: b.name || 'Batter',
              runs: 0,
              balls: 0,
              fours: 0,
              sixes: 0,
              timesOut: 0,
              highestScore: 0,
              highestNotOut: false,
              inningsPlayed: 0,
              matchesSet: new Set<string>(),
              role: 'Batter',
            };
            playerMap.set(pid, agg);
          }

          const r = Number(b.runs) || 0;
          const bl = Number(b.balls) || 0;
          const f = Number(b.fours) || 0;
          const s = Number(b.sixes) || 0;
          const isOut = Boolean(b.isOut);

          agg.runs += r;
          agg.balls += bl;
          agg.fours += f;
          agg.sixes += s;
          if (isOut) agg.timesOut += 1;
          if (bl > 0 || r > 0 || isOut) agg.inningsPlayed += 1;
          agg.matchesSet.add(match.id);

          if (r > agg.highestScore) {
            agg.highestScore = r;
            agg.highestNotOut = !isOut;
          }
        });
      };

      processInnings(match.innings1);
      if (match.innings2) processInnings(match.innings2);
    });

    // If map is completely empty (no match data yet), seed active match squad
    if (playerMap.size === 0) {
      tournamentMatches.forEach((m) => {
        const squad = m.teamA.teamId === teamId ? m.teamA : m.teamB.teamId === teamId ? m.teamB : null;
        if (squad && squad.playingXI) {
          squad.playingXI.forEach((pName, idx) => {
            const cleanName = typeof pName === 'string' ? pName.replace(/\s*\([a-zA-Z]+\)/g, '') : `Player ${idx + 1}`;
            const pid = `p_${teamId}_${idx + 1}`;
            playerMap.set(pid, {
              playerId: pid,
              playerName: cleanName,
              runs: 0,
              balls: 0,
              fours: 0,
              sixes: 0,
              timesOut: 0,
              highestScore: 0,
              highestNotOut: false,
              inningsPlayed: 0,
              matchesSet: new Set<string>([m.id]),
              role: idx < 3 ? 'Top-Order Batter' : idx < 6 ? 'Middle-Order Batter' : 'All-Rounder',
            });
          });
        }
      });
    }

    // Convert map to ranked list
    const candidates = Array.from(playerMap.values());

    // Sort descending by:
    // 1. Total Tournament Runs
    // 2. Batting Average
    // 3. Strike Rate
    // 4. Sixes count
    candidates.sort((a, b) => {
      if (b.runs !== a.runs) return b.runs - a.runs;

      const avgA = a.timesOut > 0 ? a.runs / a.timesOut : a.runs;
      const avgB = b.timesOut > 0 ? b.runs / b.timesOut : b.runs;
      if (avgB !== avgA) return avgB - avgA;

      const srA = a.balls > 0 ? (a.runs * 100) / a.balls : 0;
      const srB = b.balls > 0 ? (b.runs * 100) / b.balls : 0;
      if (srB !== srA) return srB - srA;

      return b.sixes - a.sixes;
    });

    // Take Top 2
    const top2 = candidates.slice(0, 2);

    // If fewer than 2 candidates exist, backfill placeholders
    while (top2.length < 2) {
      const idx = top2.length + 1;
      top2.push({
        playerId: `team_${teamId}_batter_${idx}`,
        playerName: `${teamName} Batter ${idx}`,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        timesOut: 0,
        highestScore: 0,
        highestNotOut: false,
        inningsPlayed: 0,
        matchesSet: new Set<string>(),
        role: 'Top-Order Batter',
      });
    }

    return top2.map((c, index) => {
      const normalizedPhoto = PlayerImageResolver.resolve(c.playerId, {
        name: c.playerName,
        photoUrl: c.photoUrl,
      });

      const avg =
        c.timesOut > 0
          ? (c.runs / c.timesOut).toFixed(2)
          : c.runs > 0
          ? `${c.runs}.00*`
          : '0.00';

      const sr = c.balls > 0 ? ((c.runs * 100) / c.balls).toFixed(1) : '0.0';
      const hs = c.highestScore > 0 ? `${c.highestScore}${c.highestNotOut ? '*' : ''}` : '-';

      return {
        playerId: c.playerId,
        playerName: c.playerName,
        teamId,
        teamName,
        tournamentId,
        tournamentName,
        role: c.role || 'Top Order Batter',
        profilePhoto: normalizedPhoto.imageUrl,
        normalizedPhoto,
        battingRuns: c.runs,
        tournamentBalls: c.balls,
        inningsPlayed: c.inningsPlayed,
        matchesPlayed: c.matchesSet.size || Math.max(1, c.inningsPlayed),
        average: avg,
        strikeRate: sr,
        fours: c.fours,
        sixes: c.sixes,
        highestScore: hs,
        notOuts: Math.max(0, c.inningsPlayed - c.timesOut),
        rank: (index + 1) as 1 | 2,
      };
    });
  }

  /**
   * Calculate team's Top 2 Bowlers in the CURRENT tournament strictly scoped to:
   * tournamentId + teamId + playerId
   */
  public static calculateTournamentTopBowlers(
    tournamentId: string,
    teamId: string,
    teamName: string,
    tournamentName: string
  ): TournamentBowlerPerformer[] {
    const allMatches = cricketEngine.getMatchesByTournament(tournamentId);
    const allEngineMatches = (cricketEngine as any).matches || [];
    const tournamentMatches: CricketMatch[] = [];
    const seenMatchIds = new Set<string>();

    allMatches.forEach((m) => {
      if (!seenMatchIds.has(m.id)) {
        seenMatchIds.add(m.id);
        tournamentMatches.push(m);
      }
    });

    allEngineMatches.forEach((m: CricketMatch) => {
      if (m.tournamentId === tournamentId && !seenMatchIds.has(m.id)) {
        seenMatchIds.add(m.id);
        tournamentMatches.push(m);
      }
    });

    interface PlayerBowlingAgg {
      playerId: string;
      playerName: string;
      wickets: number;
      runsConceded: number;
      legalBalls: number;
      maidens: number;
      inningsPlayed: number;
      matchesSet: Set<string>;
      bestWickets: number;
      bestRuns: number;
      role?: string;
      photoUrl?: string;
    }

    const playerMap = new Map<string, PlayerBowlingAgg>();

    // Seed player map from team roster if available
    const registeredTeam = cricketEngine.getTeam(teamId);
    if (registeredTeam && registeredTeam.squadPlayerIds) {
      registeredTeam.squadPlayerIds.forEach((pid) => {
        const boardPlayer = boardService.getPlayerById(pid);
        const dbPlayer = db.getPlayer(pid);
        const name = boardPlayer?.name || dbPlayer?.name || `Player ${pid.substring(0, 4)}`;
        playerMap.set(pid, {
          playerId: pid,
          playerName: name,
          wickets: 0,
          runsConceded: 0,
          legalBalls: 0,
          maidens: 0,
          inningsPlayed: 0,
          matchesSet: new Set<string>(),
          bestWickets: 0,
          bestRuns: 999,
          role: boardPlayer?.bowlingStyle || boardPlayer?.primaryRole || 'Bowler',
          photoUrl: boardPlayer?.photoUrl || dbPlayer?.photoUrl,
        });
      });
    }

    tournamentMatches.forEach((match) => {
      const isTeamPlaying = match.teamA.teamId === teamId || match.teamB.teamId === teamId;
      if (!isTeamPlaying) return;

      const processInnings = (inn?: any) => {
        if (!inn || !Array.isArray(inn.bowlers)) return;
        // Verify this innings was bowled by this team
        if (inn.bowlingTeamId !== teamId) return;

        inn.bowlers.forEach((bw: any) => {
          const pid = String(bw.playerId || bw.id || bw.name);
          if (!pid) return;

          let agg = playerMap.get(pid);
          if (!agg) {
            agg = {
              playerId: pid,
              playerName: bw.name || 'Bowler',
              wickets: 0,
              runsConceded: 0,
              legalBalls: 0,
              maidens: 0,
              inningsPlayed: 0,
              matchesSet: new Set<string>(),
              bestWickets: 0,
              bestRuns: 999,
              role: bw.bowlingStyle || 'Bowler',
            };
            playerMap.set(pid, agg);
          }

          const w = Number(bw.wickets) || 0;
          const r = Number(bw.runs) || 0;
          const balls = bw.legalBalls !== undefined ? Number(bw.legalBalls) : parseOversToBalls(bw.overs);
          const m = Number(bw.maidens) || 0;

          agg.wickets += w;
          agg.runsConceded += r;
          agg.legalBalls += balls;
          agg.maidens += m;
          if (balls > 0 || w > 0 || r > 0) agg.inningsPlayed += 1;
          agg.matchesSet.add(match.id);

          // Track best bowling figures
          if (w > agg.bestWickets || (w === agg.bestWickets && r < agg.bestRuns)) {
            agg.bestWickets = w;
            agg.bestRuns = r;
          }
        });
      };

      processInnings(match.innings1);
      if (match.innings2) processInnings(match.innings2);
    });

    if (playerMap.size === 0) {
      tournamentMatches.forEach((m) => {
        const squad = m.teamA.teamId === teamId ? m.teamA : m.teamB.teamId === teamId ? m.teamB : null;
        if (squad && squad.playingXI) {
          squad.playingXI.forEach((pName, idx) => {
            const cleanName = typeof pName === 'string' ? pName.replace(/\s*\([a-zA-Z]+\)/g, '') : `Bowler ${idx + 1}`;
            const pid = `p_${teamId}_bw_${idx + 1}`;
            playerMap.set(pid, {
              playerId: pid,
              playerName: cleanName,
              wickets: 0,
              runsConceded: 0,
              legalBalls: 0,
              maidens: 0,
              inningsPlayed: 0,
              matchesSet: new Set<string>([m.id]),
              bestWickets: 0,
              bestRuns: 0,
              role: idx >= 7 ? 'Strike Fast Bowler' : 'Bowling All-Rounder',
            });
          });
        }
      });
    }

    const candidates = Array.from(playerMap.values());

    // Sort descending by:
    // 1. Total Tournament Wickets (Primary)
    // 2. Economy Rate (Lower is better)
    // 3. Bowling Average (Lower is better)
    candidates.sort((a, b) => {
      if (b.wickets !== a.wickets) return b.wickets - a.wickets;

      const econA = a.legalBalls > 0 ? (a.runsConceded / a.legalBalls) * 6 : 999;
      const econB = b.legalBalls > 0 ? (b.runsConceded / b.legalBalls) * 6 : 999;
      if (econA !== econB) return econA - econB;

      const avgA = a.wickets > 0 ? a.runsConceded / a.wickets : 999;
      const avgB = b.wickets > 0 ? b.runsConceded / b.wickets : 999;
      return avgA - avgB;
    });

    const top2 = candidates.slice(0, 2);

    while (top2.length < 2) {
      const idx = top2.length + 1;
      top2.push({
        playerId: `team_${teamId}_bowler_${idx}`,
        playerName: `${teamName} Bowler ${idx}`,
        wickets: 0,
        runsConceded: 0,
        legalBalls: 0,
        maidens: 0,
        inningsPlayed: 0,
        matchesSet: new Set<string>(),
        bestWickets: 0,
        bestRuns: 0,
        role: 'Strike Bowler',
      });
    }

    return top2.map((c, index) => {
      const normalizedPhoto = PlayerImageResolver.resolve(c.playerId, {
        name: c.playerName,
        photoUrl: c.photoUrl,
      });

      const oversStr = formatBallsToOvers(c.legalBalls);
      const econ = c.legalBalls > 0 ? ((c.runsConceded / c.legalBalls) * 6).toFixed(2) : '0.00';
      const avg = c.wickets > 0 ? (c.runsConceded / c.wickets).toFixed(2) : '-';
      const sr = c.wickets > 0 ? (c.legalBalls / c.wickets).toFixed(1) : '-';
      const best = c.bestWickets > 0 ? `${c.bestWickets}/${c.bestRuns}` : '-';

      return {
        playerId: c.playerId,
        playerName: c.playerName,
        teamId,
        teamName,
        tournamentId,
        tournamentName,
        role: c.role || 'Opening / Strike Bowler',
        profilePhoto: normalizedPhoto.imageUrl,
        normalizedPhoto,
        wickets: c.wickets,
        runsConceded: c.runsConceded,
        legalBalls: c.legalBalls,
        overs: oversStr,
        maidens: c.maidens,
        inningsPlayed: c.inningsPlayed,
        matchesPlayed: c.matchesSet.size || Math.max(1, c.inningsPlayed),
        economy: econ,
        average: avg,
        strikeRate: sr,
        bestBowling: best,
        rank: (index + 1) as 1 | 2,
      };
    });
  }

  /**
   * Universal resolver returning both Top 2 Batters and Top 2 Bowlers
   * for the relevant team in the current tournament.
   */
  public static resolveTournamentPerformers(params: {
    matchId: string;
    teamId?: string;
    teamRole?: 'batting' | 'bowling' | 'teamA' | 'teamB';
  }): TournamentTopPerformersResult {
    const ctx = this.resolveTeamContext(params.matchId, params.teamRole, params.teamId);

    const top2Batters = this.calculateTournamentTopBatters(
      ctx.tournamentId,
      ctx.teamId,
      ctx.teamName,
      ctx.tournamentName
    );

    const top2Bowlers = this.calculateTournamentTopBowlers(
      ctx.tournamentId,
      ctx.teamId,
      ctx.teamName,
      ctx.tournamentName
    );

    return {
      tournamentId: ctx.tournamentId,
      tournamentName: ctx.tournamentName,
      teamId: ctx.teamId,
      teamName: ctx.teamName,
      teamLogo: ctx.teamLogo,
      teamShortName: ctx.teamShortName,
      teamRole: ctx.resolvedRole,
      top2Batters,
      top2Bowlers,
      totalTeamMatchesInTournament: Math.max(
        1,
        top2Batters[0]?.matchesPlayed || 1,
        top2Bowlers[0]?.matchesPlayed || 1
      ),
      calculatedAt: Date.now(),
    };
  }
}

export const tournamentTopPerformerResolver = TournamentTopPerformerResolver;
