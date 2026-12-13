import { CricketMatch, DetailedBall, InningsBatsman, InningsBowler, MatchInnings, MatchSquad } from '../types';

export interface OverSummaryItem {
  overNumber: number; // 1-indexed display over number
  rawOverIndex: number; // 0-indexed internal overNumber
  bowlerName: string;
  runsInOver: number;
  wicketsInOver: number;
  cumulativeScore: string;
  deliveries: DetailedBall[];
}

export interface DidNotBatPlayer {
  playerId: string;
  name: string;
  roleTag?: string;
}

export interface InningsAnalytics {
  inningsNumber: 1 | 2;
  innings: MatchInnings;
  battingTeamName: string;
  battingShortName: string;
  bowlingTeamName: string;
  bowlingShortName: string;
  runRate: string;
  target?: number;
  runsNeeded?: number;
  ballsRemaining?: number;
  requiredRunRate?: string;
  topBatters: InningsBatsman[];
  topBowlers: InningsBowler[];
  didNotBat: DidNotBatPlayer[];
  overSummaries: OverSummaryItem[];
}

export function buildScorecardShareUrl(origin: string, pathname: string, matchId: string): string {
  const cleanOrigin = (origin || '').replace(/\/+$/, '');
  const cleanPath = pathname && pathname !== '/' ? pathname : '/';
  return `${cleanOrigin}${cleanPath}?view=public_scoreboard&matchId=${encodeURIComponent(matchId)}&public=true`;
}

export function parseOversToBalls(oversStr?: string, ballsPerOver = 6): number {
  if (!oversStr) return 0;
  const parts = String(oversStr).split('.');
  const completedOvers = Math.max(0, parseInt(parts[0] || '0', 10) || 0);
  const partialBalls = Math.max(0, parseInt(parts[1] || '0', 10) || 0);
  return completedOvers * ballsPerOver + partialBalls;
}

export function calculateRunRate(runs: number, oversStr?: string, ballsPerOver = 6): string {
  const totalBalls = parseOversToBalls(oversStr, ballsPerOver);
  if (totalBalls <= 0) return '0.00';
  return ((runs / totalBalls) * ballsPerOver).toFixed(2);
}

export function resolveSafeBatterName(b: Partial<InningsBatsman>): string {
  return ((b as any)?.playerName || b.name || 'Batter').trim();
}

export function resolveSafeBowlerName(bw: Partial<InningsBowler>): string {
  return ((bw as any)?.playerName || bw.name || 'Bowler').trim();
}

function stripDismissalScoreSuffix(raw: string): string {
  return raw
    .replace(/\s+\d+\*?\s*\(\s*\d+\s*b(?:\s+\d+x4)?(?:\s+\d+x6)?[^)]*\)\s*$/i, '')
    .replace(/\s+\d+\s*\(\s*\d+\s*\)\s*$/i, '')
    .trim();
}

export function formatDismissalLine(
  dismissal?: {
    type?: string;
    bowlerName?: string;
    fielderName?: string;
    description?: string;
    text?: string;
    howOut?: string;
  },
  isOut: boolean = true
): string {
  if (!isOut) {
    if (dismissal?.type === 'Retired Hurt') return 'retired hurt';
    return 'Not out';
  }

  const rawSource =
    dismissal?.description ||
    dismissal?.text ||
    dismissal?.howOut ||
    '';
  const cleanedRaw = rawSource ? stripDismissalScoreSuffix(String(rawSource)) : '';

  const type = (dismissal?.type || '').trim();
  const typeLower = type.toLowerCase();
  const bowler = (dismissal?.bowlerName || '').trim();
  const fielder = (dismissal?.fielderName || '').trim();

  if (typeLower === 'caught') {
    if (fielder && bowler) {
      return fielder.toLowerCase() === bowler.toLowerCase()
        ? `c & b ${bowler}`
        : `c ${fielder} b ${bowler}`;
    }
    if (cleanedRaw && /^c\s+/i.test(cleanedRaw)) {
      return cleanedRaw;
    }
    if (bowler) return `caught b ${bowler}`;
    if (fielder) return `c ${fielder}`;
  } else if (typeLower === 'bowled') {
    if (bowler) return `b ${bowler}`;
  } else if (typeLower === 'lbw') {
    if (bowler) return `lbw b ${bowler}`;
    return 'lbw';
  } else if (typeLower === 'stumped') {
    if (fielder && bowler) return `st ${fielder} b ${bowler}`;
    if (cleanedRaw && /^st\s+/i.test(cleanedRaw)) return cleanedRaw;
    if (bowler) return `st b ${bowler}`;
    if (fielder) return `st ${fielder}`;
    return 'stumped';
  } else if (typeLower === 'run out') {
    if (fielder) return `run out (${fielder})`;
    if (cleanedRaw && /^run\s*out/i.test(cleanedRaw)) return cleanedRaw;
    return 'run out';
  } else if (typeLower === 'hit wicket') {
    if (bowler) return `hit wicket b ${bowler}`;
    return 'hit wicket';
  } else if (typeLower === 'retired hurt') {
    return 'retired hurt';
  } else if (typeLower === 'retired out') {
    return 'retired out';
  } else if (typeLower === 'timed out') {
    return 'timed out';
  } else if (typeLower === 'obstructing the field') {
    return 'obstructing the field';
  }

  if (cleanedRaw) return cleanedRaw;
  if (type && bowler) return `${type.toLowerCase()} b ${bowler}`;
  return type ? type.toLowerCase() : 'out';
}

export function resolveSquadPlayerName(squad: MatchSquad | undefined, playerId: string): string {
  const snapName = squad?.playerSnapshots?.[playerId]?.name;
  if (snapName && snapName.trim()) return snapName.trim();
  const cleaned = playerId.replace(/^(ply|rwp|lqe|ijs|usr|p)-/i, '').trim();
  if (!cleaned || /^[a-z0-9]{10,}$/i.test(cleaned)) return 'Squad Player';
  return `Player ${cleaned.slice(0, 8)}`;
}

export function resolveDidNotBatPlayers(match: CricketMatch, innings: MatchInnings): DidNotBatPlayer[] {
  const battingSquad =
    innings.battingTeamId === match.teamA?.teamId
      ? match.teamA
      : innings.battingTeamId === match.teamB?.teamId
      ? match.teamB
      : innings.inningsNumber === 1
      ? match.teamA
      : match.teamB;

  if (!battingSquad) return [];
  const battedIds = new Set((innings.batsmen || []).map((b) => b.playerId));
  const candidates =
    Array.isArray(battingSquad.playingXI) && battingSquad.playingXI.length > 0
      ? battingSquad.playingXI
      : Array.isArray(battingSquad.squadPlayerIds)
      ? battingSquad.squadPlayerIds
      : [];

  return candidates
    .filter((id) => Boolean(id) && !battedIds.has(id))
    .map((id) => {
      const roles: string[] = [];
      if (battingSquad.captainId === id) roles.push('c');
      if (battingSquad.wicketkeeperId === id) roles.push('wk');
      return {
        playerId: id,
        name: resolveSquadPlayerName(battingSquad, id),
        roleTag: roles.length > 0 ? roles.join(' & ') : undefined,
      };
    });
}

export function buildOverSummaries(innings: MatchInnings): OverSummaryItem[] {
  const balls = Array.isArray(innings.balls) ? innings.balls : [];
  if (balls.length === 0) return [];

  const overMap = new Map<number, DetailedBall[]>();
  for (const ball of balls) {
    const rawIdx = typeof ball.overNumber === 'number' && ball.overNumber >= 0 ? ball.overNumber : 0;
    const list = overMap.get(rawIdx) || [];
    list.push(ball);
    overMap.set(rawIdx, list);
  }

  const sortedIndices = Array.from(overMap.keys()).sort((a, b) => a - b);
  let runningRuns = 0;
  let runningWickets = 0;
  const result: OverSummaryItem[] = [];

  for (const idx of sortedIndices) {
    const deliveries = overMap.get(idx) || [];
    let runsInOver = 0;
    let wicketsInOver = 0;
    let bowlerName = 'Bowler';

    for (const d of deliveries) {
      const ballRuns =
        typeof d.totalDeliveryRuns === 'number'
          ? d.totalDeliveryRuns
          : typeof d.totalBallRuns === 'number'
          ? d.totalBallRuns
          : (d.batterRuns || 0) + (d.extraRuns || 0);
      runsInOver += ballRuns;
      if (d.isWicket || d.wicket) wicketsInOver += 1;
      if (d.bowlerName || d.bowler) bowlerName = d.bowlerName || d.bowler || bowlerName;
    }

    runningRuns += runsInOver;
    runningWickets += wicketsInOver;

    result.push({
      overNumber: idx + 1,
      rawOverIndex: idx,
      bowlerName,
      runsInOver,
      wicketsInOver,
      cumulativeScore: `${runningRuns}/${runningWickets}`,
      deliveries,
    });
  }

  return result;
}

export function computeInningsAnalytics(
  match: CricketMatch,
  inningsNumber: 1 | 2
): InningsAnalytics | undefined {
  const innings = inningsNumber === 1 ? match.innings1 : match.innings2;
  if (!innings) return undefined;

  const ballsPerOver = match.rules?.ballsPerOver || 6;
  const maxOvers = innings.maxOvers || match.totalOvers || 20;

  const battingSquad =
    innings.battingTeamId === match.teamA?.teamId
      ? match.teamA
      : innings.battingTeamId === match.teamB?.teamId
      ? match.teamB
      : inningsNumber === 1
      ? match.teamA
      : match.teamB;

  const bowlingSquad =
    innings.bowlingTeamId === match.teamA?.teamId
      ? match.teamA
      : innings.bowlingTeamId === match.teamB?.teamId
      ? match.teamB
      : battingSquad?.teamId === match.teamA?.teamId
      ? match.teamB
      : match.teamA;

  const battingTeamName = innings.battingTeamName || battingSquad?.teamName || `Team ${inningsNumber}`;
  const battingShortName =
    battingSquad?.shortName || battingTeamName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'TM';
  const bowlingTeamName = innings.bowlingTeamName || bowlingSquad?.teamName || 'Bowling Team';
  const bowlingShortName =
    bowlingSquad?.shortName || bowlingTeamName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'BLW';

  const runRate = calculateRunRate(innings.totalRuns ?? 0, innings.oversBowled, ballsPerOver);

  let target = innings.target;
  if (inningsNumber === 2 && !target && match.innings1) {
    target = (match.innings1.totalRuns ?? 0) + 1;
  }

  let runsNeeded: number | undefined;
  let ballsRemaining: number | undefined;
  let requiredRunRate: string | undefined;

  if (inningsNumber === 2 && target && target > 0) {
    const remainingRuns = Math.max(0, target - (innings.totalRuns ?? 0));
    const bowledBalls =
      typeof innings.legalBallsBowled === 'number' && innings.legalBallsBowled > 0
        ? innings.legalBallsBowled
        : parseOversToBalls(innings.oversBowled, ballsPerOver);
    const totalScheduledBalls = maxOvers * ballsPerOver;
    const remBalls = Math.max(0, totalScheduledBalls - bowledBalls);

    runsNeeded = remainingRuns;
    ballsRemaining = remBalls;
    requiredRunRate =
      remBalls > 0 && remainingRuns > 0
        ? ((remainingRuns / remBalls) * ballsPerOver).toFixed(2)
        : '0.00';
  }

  const topBatters = [...(innings.batsmen || [])]
    .filter((b) => (b.balls ?? 0) > 0 || (b.runs ?? 0) > 0 || b.isOut || b.isStriker)
    .sort((a, b) => {
      if ((b.runs ?? 0) !== (a.runs ?? 0)) return (b.runs ?? 0) - (a.runs ?? 0);
      return (a.balls ?? 0) - (b.balls ?? 0);
    })
    .slice(0, 2);

  const topBowlers = [...(innings.bowlers || [])]
    .sort((a, b) => {
      if ((b.wickets ?? 0) !== (a.wickets ?? 0)) return (b.wickets ?? 0) - (a.wickets ?? 0);
      if ((a.runs ?? 0) !== (b.runs ?? 0)) return (a.runs ?? 0) - (b.runs ?? 0);
      return (a.economy ?? 0) - (b.economy ?? 0);
    })
    .slice(0, 2);

  return {
    inningsNumber,
    innings,
    battingTeamName,
    battingShortName,
    bowlingTeamName,
    bowlingShortName,
    runRate,
    target,
    runsNeeded,
    ballsRemaining,
    requiredRunRate,
    topBatters,
    topBowlers,
    didNotBat: resolveDidNotBatPlayers(match, innings),
    overSummaries: buildOverSummaries(innings),
  };
}

function formatInningsSummaryLines(match: CricketMatch, inningsNumber: 1 | 2): string[] {
  const analytics = computeInningsAnalytics(match, inningsNumber);
  if (!analytics) return [];
  const { innings, battingTeamName, runRate, topBatters, topBowlers } = analytics;
  const hasActivity =
    (innings.totalRuns ?? 0) > 0 ||
    (innings.wickets ?? 0) > 0 ||
    (innings.oversBowled && innings.oversBowled !== '0.0') ||
    (innings.batsmen && innings.batsmen.length > 0);
  if (!hasActivity) return [];

  const lines: string[] = [];
  lines.push(
    `${battingTeamName}: ${innings.totalRuns ?? 0}/${innings.wickets ?? 0} (${innings.oversBowled || '0.0'}/${innings.maxOvers || match.totalOvers} ov · RR ${runRate})`
  );

  if (topBatters.length > 0) {
    const batParts = topBatters.map(
      (b) => `${resolveSafeBatterName(b)}${!b.isOut ? '*' : ''} ${b.runs ?? 0}(${b.balls ?? 0})`
    );
    lines.push(`Bat: ${batParts.join(', ')}`);
  }

  if (topBowlers.length > 0) {
    const bowlParts = topBowlers.map(
      (bw) =>
        `${resolveSafeBowlerName(bw)} ${bw.wickets ?? 0}/${bw.runs ?? 0} (${bw.overs || (bw as any).oversBowled || '0.0'})`
    );
    lines.push(`Bowl: ${bowlParts.join(', ')}`);
  }

  return lines;
}

export function buildScorecardTextSummary(match: CricketMatch, shareUrl: string): string {
  const teamAName = match.teamA?.teamName || (match.teamA as any)?.name || 'Team A';
  const teamBName = match.teamB?.teamName || (match.teamB as any)?.name || 'Team B';
  const title = match.matchTitle || `${teamAName} vs ${teamBName}`;
  const contextMeta = [
    match.tournamentName || match.boardName || match.competitionName,
    match.format ? `${match.format} (${match.totalOvers} ov)` : undefined,
    match.venue,
  ]
    .filter(Boolean)
    .join(' · ');

  const lines: string[] = [title];
  if (contextMeta) lines.push(contextMeta);
  lines.push('');

  const inn1Lines = formatInningsSummaryLines(match, 1);
  if (inn1Lines.length > 0) {
    lines.push(...inn1Lines);
    lines.push('');
  }

  const inn2Lines = formatInningsSummaryLines(match, 2);
  if (inn2Lines.length > 0) {
    lines.push(...inn2Lines);
    lines.push('');
  }

  if (match.result?.summaryText) {
    lines.push(`Result: ${match.result.summaryText}`);
    if (match.result.playerOfTheMatchName) {
      lines.push(
        `Player of the Match: ${match.result.playerOfTheMatchName}${
          match.result.playerOfTheMatchPerformance ? ` (${match.result.playerOfTheMatchPerformance})` : ''
        }`
      );
    }
  } else {
    const inn2Analytics = computeInningsAnalytics(match, 2);
    if (
      match.currentInningsNumber === 2 &&
      inn2Analytics?.runsNeeded !== undefined &&
      inn2Analytics.ballsRemaining !== undefined &&
      inn2Analytics.runsNeeded > 0
    ) {
      lines.push(
        `${inn2Analytics.battingTeamName} need ${inn2Analytics.runsNeeded} runs in ${inn2Analytics.ballsRemaining} balls (RRR ${inn2Analytics.requiredRunRate})`
      );
    } else if (match.statusNote) {
      lines.push(`Status: ${match.statusNote}`);
    } else {
      lines.push(`Status: ${match.status}`);
    }
  }

  lines.push('');
  lines.push(`Live Scorecard: ${shareUrl}`);
  return lines.join('\n').trim();
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  }

  return false;
}
