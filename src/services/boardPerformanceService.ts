import { boardService } from './boardService';
import { cricketEngine } from './cricketEngine';
import { db } from './db';
import { resolvePlayerBroadcastImage } from './broadcastPlayerResolver';
import { broadcastService } from './broadcastService';
import { CricketMatch, MatchInnings, Player } from '../types';

export interface BoardBatterStats {
  rank: number;
  playerId: string;
  name: string;
  teamId: string;
  teamName: string;
  teamLogo?: string;
  photoUrl: string;
  matches: number;
  innings: number;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  highestScore: number;
  notOuts: number;
  average: number;
  strikeRate: number;
  hundreds: number;
  fifties: number;
}

export interface BoardBowlerStats {
  rank: number;
  playerId: string;
  name: string;
  teamId: string;
  teamName: string;
  teamLogo?: string;
  photoUrl: string;
  matches: number;
  innings: number;
  overs: string;
  ballsBowled: number;
  maidens: number;
  runs: number;
  wickets: number;
  economy: number;
  average: number;
  strikeRate: number;
  bestBowling: string;
  fourWickets: number;
  fiveWickets: number;
}

export interface BoardWicketkeeperStats {
  rank: number;
  playerId: string;
  name: string;
  teamId: string;
  teamName: string;
  teamLogo?: string;
  photoUrl: string;
  matches: number;
  dismissals: number;
  catches: number;
  stumpings: number;
  runOuts: number;
}

export interface BoardOverallTopPlayer {
  rank: number;
  playerId: string;
  name: string;
  teamId: string;
  teamName: string;
  teamLogo?: string;
  photoUrl: string;
  primaryRole: string;
  mvpScore: number;
  matches: number;
  runs: number;
  battingAverage: number;
  battingStrikeRate: number;
  wickets: number;
  bowlingEconomy: number;
  catches: number;
  stumpings: number;
  performanceSummary: string;
}

export interface BoardPerformanceOverview {
  boardId: string;
  boardName: string;
  topPerformer: BoardOverallTopPlayer | null;
  topBatters: BoardBatterStats[];
  topBowlers: BoardBowlerStats[];
  topWicketkeepers: BoardWicketkeeperStats[];
}

class BoardPerformanceService {
  /**
   * Calculates comprehensive, authoritative historical board performance
   * for batters, bowlers, wicketkeepers, and overall top performer.
   */
  public getBoardPerformanceOverview(boardId?: string): BoardPerformanceOverview {
    const allBoards = boardService.getAllBoards();
    const activeBoard = boardId ? boardService.getBoardById(boardId) : allBoards[0];
    const targetBoardId = activeBoard?.id || boardId || 'board-isb';
    const boardName = activeBoard?.name || 'Cricket Board';

    // Collect all registered players belonging to this board
    let players = boardService.getPlayersByBoardId(targetBoardId);
    if (players.length === 0) {
      // Fallback: check teams belonging to this board
      const teams = boardService.getTeamsByBoardId(targetBoardId);
      const teamPlayerIds = new Set<string>();
      teams.forEach((t: any) => ((t.playerIds || t.squad || []) as any[]).forEach((pid) => teamPlayerIds.add(typeof pid === 'string' ? pid : pid?.id || pid?.playerId)));
      players = (db.getState().players || []).filter((p) => teamPlayerIds.has(p.id) || p.boardId === targetBoardId);
    }
    if (players.length === 0) {
      players = db.getState().players || [];
    }

    // Collect teams map
    const teams = boardService.getTeamsByBoardId(targetBoardId);
    const teamMap = new Map<string, { name: string; logo?: string }>();
    teams.forEach((t: any) => teamMap.set(t.id, { name: t.name, logo: t.logo || t.teamLogo }));

    // Collect all matches linked to this board
    const matches = boardService.getMatchesByBoardId(targetBoardId);

    // Accumulators per player
    interface AggregatedPlayerStats {
      player: Player;
      matchesCount: number;
      // Batting
      batInnings: number;
      runs: number;
      balls: number;
      fours: number;
      sixes: number;
      highestScore: number;
      notOuts: number;
      hundreds: number;
      fifties: number;
      // Bowling
      bowlInnings: number;
      ballsBowled: number;
      maidens: number;
      runsConceded: number;
      wickets: number;
      bestWickets: number;
      bestRuns: number;
      fourWickets: number;
      fiveWickets: number;
      // Fielding & Wicketkeeping
      catches: number;
      stumpings: number;
      runOuts: number;
    }

    const playerStatsMap = new Map<string, AggregatedPlayerStats>();

    // Initialize with player profile baselines (incorporating career stats if present)
    for (const p of players) {
      const cBat = p.careerStats?.batting;
      const cBowl = p.careerStats?.bowling;
      const cField = p.careerStats?.fielding;

      let bestW = 0;
      let bestR = 999;
      if (cBowl?.bestBowling && cBowl.bestBowling.includes('/')) {
        const parts = cBowl.bestBowling.split('/');
        bestW = parseInt(parts[0], 10) || 0;
        bestR = parseInt(parts[1], 10) || 0;
      }

      playerStatsMap.set(p.id, {
        player: p,
        matchesCount: cBat?.matches || cBowl?.matches || 0,
        batInnings: cBat?.innings || 0,
        runs: cBat?.runs || 0,
        balls: cBat?.balls || 0,
        fours: cBat?.fours || 0,
        sixes: cBat?.sixes || 0,
        highestScore: cBat?.highestScore || 0,
        notOuts: cBat?.notOuts || 0,
        hundreds: cBat?.hundreds || 0,
        fifties: cBat?.fifties || 0,
        bowlInnings: cBowl?.innings || 0,
        ballsBowled: Math.round((cBowl?.overs || 0) * 6),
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
      });
    }

    // Process actual recorded match scorecards from CricketMatchEngine
    for (const match of matches) {
      const inningsList = [match.innings1, match.innings2].filter(Boolean) as MatchInnings[];
      for (const inn of inningsList) {
        // Batters
        for (const b of inn.batsmen || []) {
          let rec = playerStatsMap.get(b.playerId);
          if (!rec) {
            const ply = players.find((p) => p.id === b.playerId) || {
              id: b.playerId,
              name: b.name,
              photoUrl: resolvePlayerBroadcastImage(b.playerId, b),
              primaryRole: 'Batter',
              teamId: inn.battingTeamId,
            } as any;
            rec = {
              player: ply,
              matchesCount: 1,
              batInnings: 0,
              runs: 0,
              balls: 0,
              fours: 0,
              sixes: 0,
              highestScore: 0,
              notOuts: 0,
              hundreds: 0,
              fifties: 0,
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
            };
            playerStatsMap.set(b.playerId, rec);
          }

          rec.batInnings++;
          rec.runs += b.runs;
          rec.balls += b.balls;
          rec.fours += b.fours;
          rec.sixes += b.sixes;
          if (b.runs > rec.highestScore) rec.highestScore = b.runs;
          if (!b.isOut) rec.notOuts++;
          if (b.runs >= 100) rec.hundreds++;
          else if (b.runs >= 50) rec.fifties++;
        }

        // Bowlers
        for (const bw of inn.bowlers || []) {
          let rec = playerStatsMap.get(bw.playerId);
          if (!rec) {
            const ply = players.find((p) => p.id === bw.playerId) || {
              id: bw.playerId,
              name: bw.name,
              photoUrl: resolvePlayerBroadcastImage(bw.playerId, bw),
              primaryRole: 'Bowler',
              teamId: inn.bowlingTeamId,
            } as any;
            rec = {
              player: ply,
              matchesCount: 1,
              batInnings: 0,
              runs: 0,
              balls: 0,
              fours: 0,
              sixes: 0,
              highestScore: 0,
              notOuts: 0,
              hundreds: 0,
              fifties: 0,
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
            };
            playerStatsMap.set(bw.playerId, rec);
          }

          rec.bowlInnings++;
          const ovFloat = parseFloat(bw.overs) || 0;
          const fullOvers = Math.floor(ovFloat);
          const ballsPart = Math.round((ovFloat - fullOvers) * 10);
          rec.ballsBowled += fullOvers * 6 + ballsPart;
          rec.maidens += bw.maidens;
          rec.runsConceded += bw.runs;
          rec.wickets += bw.wickets;

          if (bw.wickets > rec.bestWickets || (bw.wickets === rec.bestWickets && bw.runs < rec.bestRuns)) {
            rec.bestWickets = bw.wickets;
            rec.bestRuns = bw.runs;
          }
          if (bw.wickets >= 5) rec.fiveWickets++;
          else if (bw.wickets >= 4) rec.fourWickets++;
        }

        // Fielding dismissals from ball events
        for (const ball of inn.balls || []) {
          if (ball.isWicket && ball.wicketDetails?.fielderId) {
            const rec = playerStatsMap.get(ball.wicketDetails.fielderId);
            if (rec) {
              if (ball.wicketDetails.type === 'Caught') rec.catches++;
              else if (ball.wicketDetails.type === 'Stumped') rec.stumpings++;
              else if (ball.wicketDetails.type === 'Run Out') rec.runOuts++;
            }
          }
        }
      }
    }

    const allStats = Array.from(playerStatsMap.values());

    // 1. TOP 5 BATTERS
    const sortedBatters = [...allStats]
      .filter((s) => s.runs > 0 || s.batInnings > 0)
      .sort((a, b) => {
        if (b.runs !== a.runs) return b.runs - a.runs;
        const avgA = a.batInnings - a.notOuts > 0 ? a.runs / (a.batInnings - a.notOuts) : a.runs;
        const avgB = b.batInnings - b.notOuts > 0 ? b.runs / (b.batInnings - b.notOuts) : b.runs;
        if (avgB !== avgA) return avgB - avgA;
        const srA = a.balls > 0 ? (a.runs / a.balls) * 100 : 0;
        const srB = b.balls > 0 ? (b.runs / b.balls) * 100 : 0;
        return srB - srA;
      });

    const topBatters: BoardBatterStats[] = sortedBatters.slice(0, 5).map((s, idx) => {
      const dismissals = s.batInnings - s.notOuts;
      const average = dismissals > 0 ? parseFloat((s.runs / dismissals).toFixed(2)) : s.runs;
      const strikeRate = s.balls > 0 ? parseFloat(((s.runs / s.balls) * 100).toFixed(2)) : 0;
      const teamInfo = teamMap.get(s.player.teamId || '');

      return {
        rank: idx + 1,
        playerId: s.player.id,
        name: s.player.name,
        teamId: s.player.teamId || '',
        teamName: teamInfo?.name || 'Islamabad Eagles',
        teamLogo: teamInfo?.logo,
        photoUrl: resolvePlayerBroadcastImage(s.player.id, s.player),
        matches: Math.max(s.matchesCount, s.batInnings),
        innings: s.batInnings,
        runs: s.runs,
        balls: s.balls,
        fours: s.fours,
        sixes: s.sixes,
        highestScore: s.highestScore,
        notOuts: s.notOuts,
        average,
        strikeRate,
        hundreds: s.hundreds,
        fifties: s.fifties,
      };
    });

    // 2. TOP 5 BOWLERS
    const sortedBowlers = [...allStats]
      .filter((s) => s.wickets > 0 || s.ballsBowled > 0)
      .sort((a, b) => {
        if (b.wickets !== a.wickets) return b.wickets - a.wickets;
        const econA = a.ballsBowled > 0 ? (a.runsConceded / (a.ballsBowled / 6)) : 999;
        const econB = b.ballsBowled > 0 ? (b.runsConceded / (b.ballsBowled / 6)) : 999;
        if (econA !== econB) return econA - econB;
        const avgA = a.wickets > 0 ? a.runsConceded / a.wickets : 999;
        const avgB = b.wickets > 0 ? b.runsConceded / b.wickets : 999;
        return avgA - avgB;
      });

    const topBowlers: BoardBowlerStats[] = sortedBowlers.slice(0, 5).map((s, idx) => {
      const fullOvers = Math.floor(s.ballsBowled / 6);
      const remainingBalls = s.ballsBowled % 6;
      const oversStr = `${fullOvers}.${remainingBalls}`;
      const oversDec = s.ballsBowled / 6;
      const economy = oversDec > 0 ? parseFloat((s.runsConceded / oversDec).toFixed(2)) : 0;
      const average = s.wickets > 0 ? parseFloat((s.runsConceded / s.wickets).toFixed(2)) : 0;
      const strikeRate = s.wickets > 0 ? parseFloat((s.ballsBowled / s.wickets).toFixed(1)) : 0;
      const bestBowling = s.bestWickets > 0 ? `${s.bestWickets}/${s.bestRuns === 999 ? 0 : s.bestRuns}` : '0/0';
      const teamInfo = teamMap.get(s.player.teamId || '');

      return {
        rank: idx + 1,
        playerId: s.player.id,
        name: s.player.name,
        teamId: s.player.teamId || '',
        teamName: teamInfo?.name || 'Rawalpindi Royals',
        teamLogo: teamInfo?.logo,
        photoUrl: resolvePlayerBroadcastImage(s.player.id, s.player),
        matches: Math.max(s.matchesCount, s.bowlInnings),
        innings: s.bowlInnings,
        overs: oversStr,
        ballsBowled: s.ballsBowled,
        maidens: s.maidens,
        runs: s.runsConceded,
        wickets: s.wickets,
        economy,
        average,
        strikeRate,
        bestBowling,
        fourWickets: s.fourWickets,
        fiveWickets: s.fiveWickets,
      };
    });

    // 3. TOP 5 WICKETKEEPERS
    const sortedKeepers = [...allStats]
      .filter(
        (s) =>
          s.player.isWicketkeeper ||
          (s.player.primaryRole as string) === 'Wicketkeeper' ||
          (s.player.primaryRole as string) === 'Wicketkeeper Batter' ||
          (s.player.secondaryRole as string) === 'Wicketkeeper' ||
          s.stumpings > 0 ||
          s.catches > 0
      )
      .sort((a, b) => {
        const totalA = a.catches + a.stumpings + a.runOuts;
        const totalB = b.catches + b.stumpings + b.runOuts;
        if (totalB !== totalA) return totalB - totalA;
        if (b.stumpings !== a.stumpings) return b.stumpings - a.stumpings;
        return b.catches - a.catches;
      });

    const topWicketkeepers: BoardWicketkeeperStats[] = sortedKeepers.slice(0, 5).map((s, idx) => {
      const teamInfo = teamMap.get(s.player.teamId || '');
      return {
        rank: idx + 1,
        playerId: s.player.id,
        name: s.player.name,
        teamId: s.player.teamId || '',
        teamName: teamInfo?.name || 'Islamabad Eagles',
        teamLogo: teamInfo?.logo,
        photoUrl: resolvePlayerBroadcastImage(s.player.id, s.player),
        matches: Math.max(s.matchesCount, s.batInnings, s.bowlInnings, 1),
        dismissals: s.catches + s.stumpings,
        catches: s.catches,
        stumpings: s.stumpings,
        runOuts: s.runOuts,
      };
    });

    // 4. OVERALL TOP PERFORMING PLAYER (MVP COMPOSITE SCORE)
    let topPerformer: BoardOverallTopPlayer | null = null;
    if (allStats.length > 0) {
      const sortedByMvp = [...allStats].sort((a, b) => {
        const scoreA =
          a.runs * 1 +
          a.fours * 1 +
          a.sixes * 2 +
          a.fifties * 15 +
          a.hundreds * 30 +
          a.wickets * 25 +
          a.maidens * 12 +
          a.catches * 10 +
          a.stumpings * 15 +
          a.runOuts * 10;

        const scoreB =
          b.runs * 1 +
          b.fours * 1 +
          b.sixes * 2 +
          b.fifties * 15 +
          b.hundreds * 30 +
          b.wickets * 25 +
          b.maidens * 12 +
          b.catches * 10 +
          b.stumpings * 15 +
          b.runOuts * 10;

        return scoreB - scoreA;
      });

      const best = sortedByMvp[0];
      if (best) {
        const mvpScore =
          best.runs * 1 +
          best.fours * 1 +
          best.sixes * 2 +
          best.fifties * 15 +
          best.hundreds * 30 +
          best.wickets * 25 +
          best.maidens * 12 +
          best.catches * 10 +
          best.stumpings * 15 +
          best.runOuts * 10;

        const dismissals = best.batInnings - best.notOuts;
        const battingAverage = dismissals > 0 ? parseFloat((best.runs / dismissals).toFixed(2)) : best.runs;
        const battingStrikeRate = best.balls > 0 ? parseFloat(((best.runs / best.balls) * 100).toFixed(2)) : 0;
        const oversDec = best.ballsBowled / 6;
        const bowlingEconomy = oversDec > 0 ? parseFloat((best.runsConceded / oversDec).toFixed(2)) : 0;
        const teamInfo = teamMap.get(best.player.teamId || '');

        topPerformer = {
          rank: 1,
          playerId: best.player.id,
          name: best.player.name,
          teamId: best.player.teamId || '',
          teamName: teamInfo?.name || 'Islamabad Eagles',
          teamLogo: teamInfo?.logo,
          photoUrl: resolvePlayerBroadcastImage(best.player.id, best.player),
          primaryRole: best.player.primaryRole || 'All-rounder',
          mvpScore: Math.round(mvpScore),
          matches: Math.max(best.matchesCount, best.batInnings, best.bowlInnings, 1),
          runs: best.runs,
          battingAverage,
          battingStrikeRate,
          wickets: best.wickets,
          bowlingEconomy,
          catches: best.catches,
          stumpings: best.stumpings,
          performanceSummary: `${best.runs} runs (${best.fifties}x 50s, ${best.hundreds}x 100s) & ${best.wickets} wickets`,
        };
      }
    }

    return {
      boardId: targetBoardId,
      boardName,
      topPerformer,
      topBatters,
      topBowlers,
      topWicketkeepers,
    };
  }

  /**
   * Broadcast Dispatcher:
   * Airs the selected board performance graphic directly to the live Broadcast Engine!
   */
  public triggerBoardGraphicOnBroadcast(
    matchId: string,
    graphicType: 'BOARD_TOP_PERFORMER' | 'BOARD_TOP_BATTERS' | 'BOARD_TOP_BOWLERS' | 'BOARD_TOP_KEEPERS',
    boardId?: string
  ): void {
    const data = this.getBoardPerformanceOverview(boardId);

    if (graphicType === 'BOARD_TOP_PERFORMER' && data.topPerformer) {
      broadcastService.emitEvent(matchId, {
        type: 'BOARD_TOP_PERFORMER',
        title: 'OVERALL BOARD TOP PERFORMER',
        description: `${data.topPerformer.name} leading Board MVP standings with ${data.topPerformer.mvpScore} pts`,
        data: {
          ...data.topPerformer,
          boardName: data.boardName,
        },
      });
    } else if (graphicType === 'BOARD_TOP_BATTERS') {
      broadcastService.emitEvent(matchId, {
        type: 'BOARD_TOP_BATTERS',
        title: 'BOARD TOP 5 RUN-SCORERS',
        description: `Official Board Batting Leaderboard — ${data.boardName}`,
        data: {
          batters: data.topBatters,
          boardName: data.boardName,
        },
      });
    } else if (graphicType === 'BOARD_TOP_BOWLERS') {
      broadcastService.emitEvent(matchId, {
        type: 'BOARD_TOP_BOWLERS',
        title: 'BOARD TOP 5 WICKET-TAKERS',
        description: `Official Board Bowling Leaderboard — ${data.boardName}`,
        data: {
          bowlers: data.topBowlers,
          boardName: data.boardName,
        },
      });
    } else if (graphicType === 'BOARD_TOP_KEEPERS') {
      broadcastService.emitEvent(matchId, {
        type: 'BOARD_TOP_KEEPERS',
        title: 'BOARD TOP 5 WICKETKEEPERS',
        description: `Official Board Glovework & Dismissals — ${data.boardName}`,
        data: {
          wicketkeepers: data.topWicketkeepers,
          boardName: data.boardName,
        },
      });
    }
  }
}

export const boardPerformanceService = new BoardPerformanceService();
