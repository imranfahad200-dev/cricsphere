import { BroadcastMatchState, CricketMatch, InningsBatsman, InningsBowler, MatchInnings } from '../types';
import { cricketEngine } from '../services/cricketEngine';

export interface BroadcastScorecardBatterRow {
  id: string;
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  isOut: boolean;
  isStriker?: boolean;
  isNonStriker?: boolean;
  dismissal: string;
}

export interface BroadcastScorecardBowlerRow {
  id: string;
  name: string;
  overs: string;
  maidens: number;
  runs: number;
  wickets: number;
  economy: number;
  isActive?: boolean;
}

export interface BroadcastScorecardFowItem {
  wicketNumber: number;
  score: string;
  overs: string;
  playerName: string;
}

export interface BroadcastScorecardPayload {
  inningsNumber: number;
  battingTeamName: string;
  battingTeamShort: string;
  battingTeamLogo?: string;
  bowlingTeamName: string;
  bowlingTeamShort: string;
  bowlingTeamLogo?: string;
  totalRuns: number;
  wickets: number;
  overs: string;
  maxOvers: number;
  currentRunRate: string;
  target?: number;
  requiredRunRate?: string;
  runsRequired?: number;
  ballsRemaining?: number;
  extrasTotal: number;
  extrasBreakdown: string;
  isCompleted: boolean;
  statusNote?: string;
  batters: BroadcastScorecardBatterRow[];
  bowlers: BroadcastScorecardBowlerRow[];
  fallOfWickets: BroadcastScorecardFowItem[];
  partnershipRuns?: number;
  partnershipBalls?: number;
}

function getInitials(name?: string): string {
  if (!name) return 'CS';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 3).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function shortenName(name?: string): string {
  if (!name) return '';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return name;
  return `${parts[0][0]}. ${parts[parts.length - 1]}`;
}

export function formatCompactDismissal(b: InningsBatsman): string {
  if (!b.isOut) return b.isStriker ? 'batting*' : 'not out';
  const d = b.dismissal;
  if (!d) return (b as any).dismissalInfo || 'out';

  const bowler = shortenName(d.bowlerName);
  const fielder = shortenName(d.fielderName);

  switch (d.type) {
    case 'Bowled':
      return bowler ? `b ${bowler}` : 'bowled';
    case 'Caught':
      if (fielder && bowler) {
        return d.fielderId && d.bowlerId && d.fielderId === d.bowlerId
          ? `c & b ${bowler}`
          : `c ${fielder} b ${bowler}`;
      }
      return bowler ? `c & b ${bowler}` : 'caught';
    case 'LBW':
      return bowler ? `lbw b ${bowler}` : 'lbw';
    case 'Stumped':
      return bowler ? `st ${fielder ? `${fielder} ` : ''}b ${bowler}` : 'stumped';
    case 'Run Out':
      return fielder ? `run out (${fielder})` : 'run out';
    case 'Hit Wicket':
      return bowler ? `hit wkt b ${bowler}` : 'hit wicket';
    case 'Retired Hurt':
      return 'retired hurt';
    case 'Retired Out':
      return 'retired out';
    case 'Obstructing the Field':
      return 'obstr. field';
    case 'Timed Out':
      return 'timed out';
    default: {
      const desc = (d.description || '').trim();
      return desc.length > 28 ? `${desc.slice(0, 27)}…` : desc || 'out';
    }
  }
}

function findTeamMeta(match: CricketMatch | null | undefined, teamId: string, fallbackName: string) {
  if (!match) {
    return {
      name: fallbackName,
      short: getInitials(fallbackName),
      logo: undefined as string | undefined,
    };
  }
  const team = match.teamA.teamId === teamId ? match.teamA : match.teamB.teamId === teamId ? match.teamB : null;
  if (!team) {
    return {
      name: fallbackName,
      short: getInitials(fallbackName),
      logo: undefined as string | undefined,
    };
  }
  return {
    name: team.teamName || fallbackName,
    short: team.shortName || getInitials(team.teamName || fallbackName),
    logo: team.logo || team.teamLogo,
  };
}

function calcRunRate(runs: number, legalBalls: number): string {
  if (!legalBalls || legalBalls <= 0) return '0.00';
  return ((runs * 6) / legalBalls).toFixed(2);
}

function formatExtrasBreakdown(extras?: MatchInnings['extras']): string {
  if (!extras) return 'b 0, lb 0, w 0, nb 0';
  const parts: string[] = [];
  if (extras.byes) parts.push(`b ${extras.byes}`);
  if (extras.legByes) parts.push(`lb ${extras.legByes}`);
  if (extras.wides) parts.push(`w ${extras.wides}`);
  if (extras.noBalls) parts.push(`nb ${extras.noBalls}`);
  if (extras.penalty) parts.push(`p ${extras.penalty}`);
  return parts.length > 0 ? parts.join(', ') : 'b 0, lb 0, w 0, nb 0';
}

export function buildMatchScorecardData(
  matchId: string,
  matchState?: BroadcastMatchState | null,
  preferredInnings?: 1 | 2
): BroadcastScorecardPayload {
  const match = matchId ? cricketEngine.getMatch(matchId) : undefined;
  const targetInnNum: 1 | 2 =
    preferredInnings ||
    ((match?.currentInningsNumber === 2 ? 2 : 1) as 1 | 2);

  const inn: MatchInnings | undefined = match
    ? targetInnNum === 2 && match.innings2 && (match.innings2.batsmen.length > 0 || match.innings2.legalBallsBowled > 0)
      ? match.innings2
      : match.innings1
    : undefined;

  if (inn && (inn.batsmen.length > 0 || inn.bowlers.length > 0 || inn.totalRuns > 0)) {
    const batMeta = findTeamMeta(match, inn.battingTeamId, inn.battingTeamName);
    const bowlMeta = findTeamMeta(match, inn.bowlingTeamId, inn.bowlingTeamName);
    const maxOvers = inn.maxOvers || match?.totalOvers || matchState?.totalOvers || 20;
    const totalBallsAllowed = maxOvers * 6;
    const ballsRemaining = Math.max(0, totalBallsAllowed - (inn.legalBallsBowled || 0));
    const target = inn.target || (inn.inningsNumber === 2 && match?.innings1 ? match.innings1.totalRuns + 1 : undefined);
    const runsRequired = target ? Math.max(0, target - inn.totalRuns) : undefined;
    const requiredRunRate =
      target && ballsRemaining > 0 && runsRequired !== undefined
        ? ((runsRequired * 6) / ballsRemaining).toFixed(2)
        : undefined;

    const batters: BroadcastScorecardBatterRow[] = [...inn.batsmen]
      .sort((a, b) => (a.battingPosition || 99) - (b.battingPosition || 99))
      .map((b: InningsBatsman) => ({
        id: b.playerId,
        name: b.name,
        runs: b.runs || 0,
        balls: b.balls || 0,
        fours: b.fours || 0,
        sixes: b.sixes || 0,
        strikeRate: b.balls > 0 ? Number(((b.runs / b.balls) * 100).toFixed(1)) : b.strikeRate || 0,
        isOut: Boolean(b.isOut),
        isStriker: b.playerId === inn.currentStrikerId || b.isStriker,
        isNonStriker: b.playerId === inn.currentNonStrikerId,
        dismissal: formatCompactDismissal(b),
      }));

    const bowlers: BroadcastScorecardBowlerRow[] = [...inn.bowlers]
      .filter((bw) => (bw.legalBalls || 0) > 0 || bw.runs > 0 || bw.wickets > 0 || bw.isActive)
      .map((bw: InningsBowler) => ({
        id: bw.playerId,
        name: bw.name,
        overs: bw.overs || '0.0',
        maidens: bw.maidens || 0,
        runs: bw.runs || 0,
        wickets: bw.wickets || 0,
        economy: bw.legalBalls > 0 ? Number(((bw.runs * 6) / bw.legalBalls).toFixed(2)) : bw.economy || 0,
        isActive: bw.playerId === inn.currentBowlerId || bw.isActive,
      }));

    const fallOfWickets: BroadcastScorecardFowItem[] = (inn.fallOfWickets || []).slice(-6).map((f) => ({
      wicketNumber: f.wicketNumber,
      score: `${f.wicketNumber}-${f.teamScore}`,
      overs: f.overs,
      playerName: shortenName(f.playerName),
    }));

    const currentPartnership = (inn.partnerships || []).find((p) => p.isCurrent);

    return {
      inningsNumber: inn.inningsNumber,
      battingTeamName: batMeta.name,
      battingTeamShort: batMeta.short,
      battingTeamLogo: batMeta.logo || matchState?.battingTeamLogo,
      bowlingTeamName: bowlMeta.name,
      bowlingTeamShort: bowlMeta.short,
      bowlingTeamLogo: bowlMeta.logo || matchState?.bowlingTeamLogo,
      totalRuns: inn.totalRuns || 0,
      wickets: inn.wickets || 0,
      overs: inn.oversBowled || '0.0',
      maxOvers,
      currentRunRate: calcRunRate(inn.totalRuns || 0, inn.legalBallsBowled || 0),
      target,
      runsRequired,
      ballsRemaining,
      requiredRunRate,
      extrasTotal: inn.extras?.total || 0,
      extrasBreakdown: formatExtrasBreakdown(inn.extras),
      isCompleted: Boolean(inn.isCompleted),
      statusNote: matchState?.statusNote,
      batters,
      bowlers,
      fallOfWickets,
      partnershipRuns: currentPartnership?.runs ?? matchState?.partnershipRuns,
      partnershipBalls: currentPartnership?.balls ?? matchState?.partnershipBalls,
    };
  }

  // Fallback directly to live BroadcastMatchState (never fabricated names/stats)
  const batters: BroadcastScorecardBatterRow[] = [];
  if (matchState?.striker?.name) {
    batters.push({
      id: matchState.striker.id || 'striker',
      name: matchState.striker.name,
      runs: matchState.striker.runs || 0,
      balls: matchState.striker.balls || 0,
      fours: matchState.striker.fours || 0,
      sixes: matchState.striker.sixes || 0,
      strikeRate: matchState.striker.strikeRate || 0,
      isOut: Boolean(matchState.striker.isOut),
      isStriker: true,
      dismissal: matchState.striker.isOut ? matchState.striker.dismissalNote || 'out' : 'batting*',
    });
  }
  if (matchState?.nonStriker?.name) {
    batters.push({
      id: matchState.nonStriker.id || 'non_striker',
      name: matchState.nonStriker.name,
      runs: matchState.nonStriker.runs || 0,
      balls: matchState.nonStriker.balls || 0,
      fours: matchState.nonStriker.fours || 0,
      sixes: matchState.nonStriker.sixes || 0,
      strikeRate: matchState.nonStriker.strikeRate || 0,
      isOut: Boolean(matchState.nonStriker.isOut),
      isNonStriker: true,
      dismissal: matchState.nonStriker.isOut ? matchState.nonStriker.dismissalNote || 'out' : 'not out',
    });
  }

  const bowlers: BroadcastScorecardBowlerRow[] = [];
  if (matchState?.bowler?.name) {
    bowlers.push({
      id: matchState.bowler.id || 'bowler',
      name: matchState.bowler.name,
      overs: matchState.bowler.overs || '0.0',
      maidens: matchState.bowler.maidens || 0,
      runs: matchState.bowler.runsConceded ?? matchState.bowler.runs ?? 0,
      wickets: matchState.bowler.wickets || 0,
      economy: matchState.bowler.economy || 0,
      isActive: true,
    });
  }

  return {
    inningsNumber: matchState?.innings || 1,
    battingTeamName: matchState?.battingTeamName || 'Batting Team',
    battingTeamShort: matchState?.battingTeamShort || 'BAT',
    battingTeamLogo: matchState?.battingTeamLogo,
    bowlingTeamName: matchState?.bowlingTeamName || 'Bowling Team',
    bowlingTeamShort: matchState?.bowlingTeamShort || 'BOWL',
    bowlingTeamLogo: matchState?.bowlingTeamLogo,
    totalRuns: matchState?.runs || 0,
    wickets: matchState?.wickets || 0,
    overs: matchState?.overs || '0.0',
    maxOvers: matchState?.totalOvers || 20,
    currentRunRate: (matchState?.currentRunRate ?? 0).toFixed(2),
    target: matchState?.target,
    runsRequired: matchState?.runsRequired,
    ballsRemaining: matchState?.ballsRemaining,
    requiredRunRate:
      matchState?.requiredRunRate !== undefined ? matchState.requiredRunRate.toFixed(2) : undefined,
    extrasTotal: 0,
    extrasBreakdown: 'b 0, lb 0, w 0, nb 0',
    isCompleted: false,
    statusNote: matchState?.statusNote,
    batters,
    bowlers,
    fallOfWickets: [],
    partnershipRuns: matchState?.partnershipRuns,
    partnershipBalls: matchState?.partnershipBalls,
  };
}
