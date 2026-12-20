import {
  Tournament,
  TournamentTeam,
  CricketMatch,
  MatchInnings,
  DetailedBall,
  InningsBatsman,
  InningsBowler,
  MatchResult,
  WicketType,
  Player,
  PlayerCareerStats,
  League,
  CompetitionType,
  DeliveryType,
  BoundaryType,
  PhysicalEnd,
  CricketRuleConfig,
  CompetitionStructure,
  TournamentPool,
  KnockoutMatchLink,
  BroadcastOverlayConfig,
  TournamentFormulaId,
  KnockoutStageName,
  CrossPoolPairing,
  TournamentAuditLog,
  UserAccount,
  PrimaryRole,
  BattingStyle,
  BowlingStyle,
} from '../types';
import {
  INITIAL_TOURNAMENTS,
  INITIAL_TOURNAMENT_TEAMS,
  INITIAL_MATCHES,
  DEFAULT_T20_RULES,
} from '../data/initialCricketData';
import { INITIAL_BOARD_PLAYERS } from '../data/initialBoardData';
import { db } from './db';
import { authService } from './authService';
import { syncService } from './syncService';
import { tournamentFormulaService } from './tournamentFormulaService';
import {
  isDuplicateTournamentName,
  isDuplicateLeagueName,
  isDuplicateTeamName,
  DUPLICATE_ERROR_MESSAGE,
} from '../utils/duplicatePrevention';
import { normalizeManualPlayerName } from '../utils/playerName';
import { formatDismissalLine } from '../utils/scorecardShare';
import { isAppAdmin } from '../utils/rbac';

function getRealOwnerEmail(user: any): string | undefined {
  const email = typeof user?.email === 'string' ? user.email.trim().toLowerCase() : '';
  if (!email || email.endsWith('@cricsphere.phone') || email.endsWith('@member.cricsphere.local')) {
    return undefined;
  }
  return email;
}

export interface MatchDetailsUpdate {
  matchTitle?: string;
  teamAName?: string;
  teamBName?: string;
  venue?: string;
  city?: string;
  date?: string;
  time?: string;
  scheduledDate?: string;
  scheduledTime?: string;
  format?: CricketMatch['format'];
  totalOvers?: number;
  maxOversPerBowler?: number;
  ballType?: CricketMatch['ballType'];
  status?: CricketMatch['status'];
  statusNote?: string;
}

export function isMatchCompleted(match: { status?: string } | null | undefined): boolean {
  const s = String(match?.status || '').trim().toLowerCase();
  return s === 'completed' || s === 'finished';
}

export function isMatchActivelyLive(
  match: {
    status?: string;
    innings1?: { balls?: any[]; legalBallsBowled?: number };
    innings2?: { balls?: any[]; legalBallsBowled?: number };
  } | null | undefined,
): boolean {
  if (!match) return false;
  const s = String(match.status || '').trim().toLowerCase();
  if (s === 'completed' || s === 'finished' || s === 'abandoned') return false;
  if (s === 'live' || s === 'innings break' || s === 'toss' || s === 'in progress') return true;
  const inn1Balls = Number(match.innings1?.balls?.length || 0);
  const inn1Legal = Number(match.innings1?.legalBallsBowled || 0);
  const inn2Balls = Number(match.innings2?.balls?.length || 0);
  const inn2Legal = Number(match.innings2?.legalBallsBowled || 0);
  return inn1Balls > 0 || inn1Legal > 0 || inn2Balls > 0 || inn2Legal > 0;
}

export function isAppAdminMatchUser(user: any): boolean {
  if (!user) return false;
  return Boolean(
    isAppAdmin(user) ||
      user.isAppAdmin === true ||
      user.role === 'super_admin' ||
      user.role === 'admin' ||
      user.id === 'usr_muhammad_imran' ||
      user.id === 'user-imran'
  );
}

export function canDeleteMatch(user: any): boolean {
  return isAppAdminMatchUser(user);
}

export function canManageMatch(
  record: { ownerId?: string; createdBy?: string; ownerMobile?: string; ownerEmail?: string; scorerId?: string; status?: string } | null | undefined,
  user: any,
  isBoardOfficial = false,
): boolean {
  if (!record || !user) return false;
  if (isAppAdminMatchUser(user)) return true;
  if (isMatchCompleted(record)) return false;
  const userEmail = getRealOwnerEmail(user);
  return Boolean(
    isBoardOfficial ||
      user.id === record.ownerId ||
      user.id === record.createdBy ||
      user.id === (record as any).scorerId ||
      (user.localMobile && record.ownerMobile === user.localMobile) ||
      (userEmail && record.ownerEmail?.toLowerCase() === userEmail),
  );
}

function checkEngineAuthorization(
  record: { ownerId?: string; createdBy?: string; ownerMobile?: string; ownerEmail?: string; scorerId?: string; status?: string },
  user: any,
  entityName: string
): void {
  if (!user) {
    throw new Error(`Authentication required: Please sign in to modify or delete this ${entityName}.`);
  }
  if (isMatchCompleted(record) && !isAppAdminMatchUser(user)) {
    throw new Error(`This ${entityName} is completed and locked. Only App Admin can modify a completed ${entityName}.`);
  }
  if (!canManageMatch(record, user)) {
    throw new Error(`Unauthorized: Only the match owner, an appointed Board Official, or an App Administrator can modify this ${entityName}.`);
  }
}

const STORAGE_KEY_MATCHES = 'imran_fahad_cricket_matches_v2';
const STORAGE_KEY_TOURNAMENTS = 'imran_fahad_tournaments_v2';
const STORAGE_KEY_TEAMS = 'imran_fahad_teams_v2';
const STORAGE_KEY_LEAGUES = 'imran_fahad_leagues_v2';

export interface BallInput {
  deliveryType?: DeliveryType;
  batterRuns?: number;
  extraRuns?: number;
  extraType?: 'wide' | 'noball' | 'bye' | 'legbye' | 'penalty';
  noBallRuns?: number;
  wideRuns?: number;
  byeRuns?: number;
  legByeRuns?: number;
  penaltyRuns?: number;
  completedRuns?: number;
  boundaryType?: BoundaryType;
  boundaryRuns?: number;
  isBoundary?: boolean;
  battersCrossedBeforeRunOut?: boolean;
  isWicket?: boolean;
  wicketDetails?: {
    type: WicketType;
    outPlayerId: string;
    outPlayerName: string;
    fielderId?: string;
    fielderName?: string;
    runsCompleted?: number;
    battersCrossed?: boolean;
  };
  customCommentary?: string;
  shotZone?: string;
  newBatsmanId?: string;
  newBatsmanName?: string;
}

export interface NormalizedDelivery {
  deliveryType: DeliveryType;
  batterRuns: number;
  noBallRuns: number;
  wideRuns: number;
  byeRuns: number;
  legByeRuns: number;
  penaltyRuns: number;
  totalDeliveryRuns: number;
  legalDelivery: boolean;
  completedRuns: number;
  boundaryType: BoundaryType;
  boundaryRuns: number;
  isBoundary: boolean;
  extraType?: 'wide' | 'noball' | 'bye' | 'legbye' | 'penalty';
  extraRuns: number;
}

/**
 * Validates whether a wicket dismissal is legally permitted on this delivery type
 * according to MCC Law 21.18 (No Ball) and Law 22.17 (Wide).
 */
export function validateWicketDismissal(
  deliveryType: DeliveryType,
  wicketType: WicketType
): { valid: boolean; error?: string } {
  if (deliveryType === 'NO_BALL') {
    const allowed = ['Run Out', 'Obstructing the Field', 'Hit the Ball Twice', 'Retired Hurt', 'Retired Out'];
    if (!allowed.includes(wicketType)) {
      return {
        valid: false,
        error: `Under MCC Law 21.18, a batter cannot be dismissed '${wicketType}' off a No Ball. Permitted dismissals: Run Out, Obstructing the Field, or Hit the Ball Twice.`,
      };
    }
  }
  if (deliveryType === 'WIDE') {
    const allowed = ['Stumped', 'Run Out', 'Hit Wicket', 'Obstructing the Field', 'Retired Hurt', 'Retired Out'];
    if (!allowed.includes(wicketType)) {
      return {
        valid: false,
        error: `Under MCC Law 22.17, a batter cannot be dismissed '${wicketType}' off a Wide. Permitted dismissals: Stumped, Run Out, Hit Wicket, or Obstructing the Field.`,
      };
    }
  }
  return { valid: true };
}

/**
 * Normalizes any ball input into strictly separate MCC Laws delivery components.
 * Separates batter runs, no ball penalty, wide penalty/extras, byes, leg byes, and penalty runs.
 */
export function normalizeDeliveryComponents(
  input: BallInput,
  rules?: Partial<CricketRuleConfig>
): NormalizedDelivery {
  // Determine delivery type
  let deliveryType: DeliveryType = input.deliveryType || 'NORMAL';
  if (!input.deliveryType) {
    if (input.extraType === 'wide') deliveryType = 'WIDE';
    else if (input.extraType === 'noball') deliveryType = 'NO_BALL';
    else if (input.extraType === 'bye') deliveryType = 'BYE';
    else if (input.extraType === 'legbye') deliveryType = 'LEG_BYE';
    else if (input.extraType === 'penalty') deliveryType = 'PENALTY';
    else if (input.isWicket) deliveryType = 'WICKET';
    else deliveryType = 'NORMAL';
  }

  // Specific components
  const baseNoBallPenalty = rules?.noBallRuns || 1;
  const baseWidePenalty = rules?.wideRuns || 1;

  let noBallRuns = 0;
  if (deliveryType === 'NO_BALL') {
    noBallRuns = input.noBallRuns !== undefined ? input.noBallRuns : baseNoBallPenalty;
  }

  let wideRuns = 0;
  if (deliveryType === 'WIDE') {
    wideRuns = input.wideRuns !== undefined
      ? input.wideRuns
      : (input.extraRuns !== undefined && input.extraRuns > 0 ? input.extraRuns : baseWidePenalty);
  }

  let byeRuns = 0;
  if (deliveryType === 'BYE') {
    byeRuns = input.byeRuns !== undefined
      ? input.byeRuns
      : (input.extraRuns !== undefined && input.extraRuns > 0 ? input.extraRuns : (input.batterRuns > 0 ? input.batterRuns : 1));
  } else if (deliveryType === 'NO_BALL' && input.byeRuns) {
    byeRuns = input.byeRuns;
  }

  let legByeRuns = 0;
  if (deliveryType === 'LEG_BYE') {
    legByeRuns = input.legByeRuns !== undefined
      ? input.legByeRuns
      : (input.extraRuns !== undefined && input.extraRuns > 0 ? input.extraRuns : (input.batterRuns > 0 ? input.batterRuns : 1));
  } else if (deliveryType === 'NO_BALL' && input.legByeRuns) {
    legByeRuns = input.legByeRuns;
  }

  let penaltyRuns = 0;
  if (deliveryType === 'PENALTY') {
    penaltyRuns = input.penaltyRuns !== undefined
      ? input.penaltyRuns
      : (input.extraRuns || rules?.penaltyRuns || 5);
  }

  // Batter runs: strictly 0 on Wides, Byes, Leg Byes, Penalty, or No Balls with Byes/Leg Byes
  let batterRuns = 0;
  if (deliveryType === 'WIDE' || deliveryType === 'BYE' || deliveryType === 'LEG_BYE' || deliveryType === 'PENALTY') {
    batterRuns = 0;
  } else if (deliveryType === 'NO_BALL') {
    if (byeRuns > 0 || legByeRuns > 0) {
      batterRuns = 0;
    } else {
      batterRuns = input.batterRuns || 0;
    }
  } else {
    batterRuns = input.batterRuns || 0;
  }

  // Boundaries
  let boundaryType: BoundaryType = input.boundaryType || 'NONE';
  let boundaryRuns = input.boundaryRuns || 0;

  if (boundaryType === 'NONE') {
    if (input.isBoundary) {
      if (batterRuns === 6) {
        boundaryType = 'SIX';
        boundaryRuns = 6;
      } else {
        boundaryType = 'FOUR';
        boundaryRuns = 4;
      }
    } else if (deliveryType === 'NORMAL' || deliveryType === 'NO_BALL' || deliveryType === 'WICKET') {
      if (batterRuns === 4) {
        boundaryType = 'FOUR';
        boundaryRuns = 4;
      } else if (batterRuns === 6) {
        boundaryType = 'SIX';
        boundaryRuns = 6;
      }
    } else if (deliveryType === 'WIDE') {
      if (wideRuns === 5 || input.isBoundary) {
        boundaryType = 'FOUR';
        boundaryRuns = 4;
      }
    } else if (deliveryType === 'BYE' && (byeRuns === 4 || input.isBoundary)) {
      boundaryType = 'FOUR';
      boundaryRuns = 4;
    } else if (deliveryType === 'LEG_BYE' && (legByeRuns === 4 || input.isBoundary)) {
      boundaryType = 'FOUR';
      boundaryRuns = 4;
    }
  }

  // Completed physical runs between wickets
  let completedRuns = 0;
  if (input.completedRuns !== undefined) {
    completedRuns = input.completedRuns;
  } else if (boundaryType !== 'NONE') {
    completedRuns = 0; // Batters return to original ends on boundaries per Law 18.11 / Law 19
  } else if (deliveryType === 'WIDE') {
    completedRuns = Math.max(0, wideRuns - baseWidePenalty);
  } else if (deliveryType === 'BYE') {
    completedRuns = byeRuns;
  } else if (deliveryType === 'LEG_BYE') {
    completedRuns = legByeRuns;
  } else if (deliveryType === 'NO_BALL') {
    if (byeRuns > 0) completedRuns = byeRuns;
    else if (legByeRuns > 0) completedRuns = legByeRuns;
    else completedRuns = batterRuns;
  } else {
    completedRuns = batterRuns;
  }

  const totalDeliveryRuns = batterRuns + noBallRuns + wideRuns + byeRuns + legByeRuns + penaltyRuns;
  const legalDelivery = deliveryType !== 'WIDE' && deliveryType !== 'NO_BALL' && deliveryType !== 'PENALTY';

  const extraRuns = noBallRuns + wideRuns + byeRuns + legByeRuns + penaltyRuns;
  let extraType: 'wide' | 'noball' | 'bye' | 'legbye' | 'penalty' | undefined;
  if (wideRuns > 0) extraType = 'wide';
  else if (noBallRuns > 0) extraType = 'noball';
  else if (byeRuns > 0) extraType = 'bye';
  else if (legByeRuns > 0) extraType = 'legbye';
  else if (penaltyRuns > 0) extraType = 'penalty';

  const isBoundary = boundaryType === 'FOUR' || boundaryType === 'SIX';

  return {
    deliveryType,
    batterRuns,
    noBallRuns,
    wideRuns,
    byeRuns,
    legByeRuns,
    penaltyRuns,
    totalDeliveryRuns,
    legalDelivery,
    completedRuns,
    boundaryType,
    boundaryRuns,
    isBoundary,
    extraType,
    extraRuns,
  };
}

export interface CalculateNextBattersParams {
  currentStrikerId: string;
  currentNonStrikerId: string;
  deliveryType: DeliveryType;
  completedRuns: number;
  isBoundary?: boolean;
  boundaryRuns?: number;
  isWicket?: boolean;
  wicketType?: WicketType;
  outPlayerId?: string;
  newBatterId?: string;
  battersCrossedBeforeRunOut?: boolean;
  isOverCompleted?: boolean;
  newBatterAlwaysTakesStrike?: boolean;
}

export interface NextBattersResult {
  nextStrikerId: string;
  nextNonStrikerId: string;
  strikerEndBefore: PhysicalEnd;
  nonStrikerEndBefore: PhysicalEnd;
  strikerEndAfter: PhysicalEnd;
  nonStrikerEndAfter: PhysicalEnd;
  strikeSwapped: boolean;
}

/**
 * Dedicated strike rotation & physical end tracking engine.
 * Adheres strictly to MCC Law 18 (Scoring runs), Law 19 (Boundaries),
 * and ICC International Playing Conditions Clause 18.11 (Oct 2022).
 */
export function calculateNextBatters(params: CalculateNextBattersParams): NextBattersResult {
  const {
    currentStrikerId,
    currentNonStrikerId,
    completedRuns,
    isBoundary = false,
    isWicket = false,
    wicketType,
    outPlayerId,
    newBatterId,
    battersCrossedBeforeRunOut,
    isOverCompleted = false,
    newBatterAlwaysTakesStrike = true,
  } = params;

  let playerAtStrikerEnd = currentStrikerId;
  let playerAtNonStrikerEnd = currentNonStrikerId;

  // 1. Running between wickets & Boundaries (MCC Law 18 & Law 19)
  if (isBoundary) {
    // Law 18.11 & Law 19: On boundary, batters return to their original ends
    playerAtStrikerEnd = currentStrikerId;
    playerAtNonStrikerEnd = currentNonStrikerId;
  } else {
    // Law 18.1: Batters swap ends for each completed run
    if (completedRuns % 2 === 1) {
      playerAtStrikerEnd = currentNonStrikerId;
      playerAtNonStrikerEnd = currentStrikerId;
    } else {
      playerAtStrikerEnd = currentStrikerId;
      playerAtNonStrikerEnd = currentNonStrikerId;
    }
  }

  const strikerEndAfterDelivery: PhysicalEnd =
    playerAtStrikerEnd === currentStrikerId ? 'STRIKER_END' : 'NON_STRIKER_END';
  const nonStrikerEndAfterDelivery: PhysicalEnd =
    strikerEndAfterDelivery === 'STRIKER_END' ? 'NON_STRIKER_END' : 'STRIKER_END';

  // 2. Wicket Fall (MCC Law 18.11 & ICC Playing Conditions Clause 18.11)
  if (isWicket && outPlayerId) {
    const isStrikerOut = outPlayerId === currentStrikerId;
    const isNonStrikerOut = outPlayerId === currentNonStrikerId;

    if (wicketType === 'Run Out') {
      const crossed = (completedRuns % 2 === 1) || !!battersCrossedBeforeRunOut;
      if (isStrikerOut) {
        // Striker is run out. Survivor is non-striker.
        if (crossed) {
          playerAtStrikerEnd = currentNonStrikerId;
          playerAtNonStrikerEnd = newBatterId || '';
        } else {
          playerAtNonStrikerEnd = currentNonStrikerId;
          playerAtStrikerEnd = newBatterId || '';
        }
      } else if (isNonStrikerOut) {
        // Non-striker is run out. Survivor is striker.
        if (crossed) {
          playerAtNonStrikerEnd = currentStrikerId;
          playerAtStrikerEnd = newBatterId || '';
        } else {
          playerAtStrikerEnd = currentStrikerId;
          playerAtNonStrikerEnd = newBatterId || '';
        }
      } else {
        playerAtStrikerEnd = newBatterId || playerAtStrikerEnd;
      }
    } else {
      // Dismissal other than Run Out (Caught, Bowled, LBW, Stumped, Hit Wicket, Retired)
      // Under ICC Oct 2022 Playing Conditions Clause 18.11: New batter always takes strike
      if (newBatterAlwaysTakesStrike) {
        playerAtStrikerEnd = newBatterId || '';
        playerAtNonStrikerEnd = isStrikerOut ? currentNonStrikerId : currentStrikerId;
      } else {
        if (wicketType === 'Caught' && completedRuns % 2 === 1) {
          playerAtStrikerEnd = currentNonStrikerId;
          playerAtNonStrikerEnd = newBatterId || '';
        } else {
          playerAtStrikerEnd = newBatterId || '';
          playerAtNonStrikerEnd = currentNonStrikerId;
        }
      }
    }
  }

  // 3. Over completion: ends swap for the new over
  let nextStrikerId = playerAtStrikerEnd;
  let nextNonStrikerId = playerAtNonStrikerEnd;

  if (isOverCompleted) {
    nextStrikerId = playerAtNonStrikerEnd;
    nextNonStrikerId = playerAtStrikerEnd;
  }

  return {
    nextStrikerId,
    nextNonStrikerId,
    strikerEndBefore: 'STRIKER_END',
    nonStrikerEndBefore: 'NON_STRIKER_END',
    strikerEndAfter: strikerEndAfterDelivery,
    nonStrikerEndAfter: nonStrikerEndAfterDelivery,
    strikeSwapped: nextStrikerId !== currentStrikerId,
  };
}

/**
 * Generates authoritative commentary based on normalized MCC delivery components.
 */
export function generateAuthoritativeCommentary(params: {
  norm: NormalizedDelivery;
  strikerName: string;
  bowlerName: string;
  isWicket: boolean;
  wicketType?: WicketType;
  outPlayerName?: string;
}): string {
  const { norm, strikerName, bowlerName, isWicket, wicketType, outPlayerName } = params;

  if (isWicket) {
    return `WICKET! ${wicketType || 'Out'}! ${outPlayerName || strikerName} departs!`;
  }

  if (norm.deliveryType === 'WIDE') {
    if (norm.boundaryType === 'FOUR' || norm.wideRuns === 5) {
      return `Wide ball to the fence! 5 wides (1 wide penalty + 4 boundary).`;
    }
    if (norm.wideRuns === 1) {
      return `Wide ball. 1 wide extra added to total.`;
    }
    const completed = norm.wideRuns - 1;
    return `Wide ball! ${norm.wideRuns} wides (1 penalty + ${completed} completed run${completed > 1 ? 's' : ''}, strike ${completed % 2 === 1 ? 'swapped' : 'retained'}).`;
  }

  if (norm.deliveryType === 'NO_BALL') {
    if (norm.byeRuns > 0) {
      return `NO BALL + ${norm.byeRuns} Bye${norm.byeRuns > 1 ? 's' : ''}! 1 NB penalty + ${norm.byeRuns} Bye${norm.byeRuns > 1 ? 's' : ''} = ${norm.totalDeliveryRuns} total runs. Free hit next delivery.`;
    }
    if (norm.legByeRuns > 0) {
      return `NO BALL + ${norm.legByeRuns} Leg Bye${norm.legByeRuns > 1 ? 's' : ''}! 1 NB penalty + ${norm.legByeRuns} Leg Bye${norm.legByeRuns > 1 ? 's' : ''} = ${norm.totalDeliveryRuns} total runs. Free hit next delivery.`;
    }
    if (norm.batterRuns > 0) {
      const desc = norm.boundaryType === 'SIX' ? 'SIX off the bat!' : norm.boundaryType === 'FOUR' ? 'FOUR off the bat!' : `${norm.batterRuns} run(s) off the bat.`;
      return `NO BALL + ${norm.batterRuns} RUN${norm.batterRuns > 1 ? 'S' : ''}! (${desc}) 1 NB extra + ${norm.batterRuns} batter = ${norm.totalDeliveryRuns} total runs. Free hit next delivery!`;
    }
    return `NO BALL! 1 run penalty, Free hit next delivery.`;
  }

  if (norm.deliveryType === 'BYE') {
    if (norm.boundaryType === 'FOUR' || norm.byeRuns === 4) {
      return `FOUR BYES! Races past the wicketkeeper to the fence. 4 byes.`;
    }
    return `${norm.byeRuns} Bye${norm.byeRuns > 1 ? 's' : ''}. Batters take ${norm.byeRuns} run${norm.byeRuns > 1 ? 's' : ''}.`;
  }

  if (norm.deliveryType === 'LEG_BYE') {
    if (norm.boundaryType === 'FOUR' || norm.legByeRuns === 4) {
      return `FOUR LEG BYES! Off the pads and speeds away to the boundary. 4 leg byes.`;
    }
    return `${norm.legByeRuns} Leg Bye${norm.legByeRuns > 1 ? 's' : ''}. Off the pads for ${norm.legByeRuns} run${norm.legByeRuns > 1 ? 's' : ''}.`;
  }

  if (norm.deliveryType === 'PENALTY') {
    return `PENALTY! ${norm.penaltyRuns} penalty runs awarded to batting side.`;
  }

  // NORMAL
  if (norm.batterRuns === 0) {
    return `Dot ball. Defended solidly.`;
  }
  if (norm.batterRuns === 1) {
    return `1 run. Pushed into the gap for a single.`;
  }
  if (norm.batterRuns === 2) {
    return `2 runs. Driven into space, sharp running between the wickets.`;
  }
  if (norm.batterRuns === 3) {
    return `3 runs. Timed neatly into the deep, batters complete three.`;
  }
  if (norm.batterRuns === 4) {
    return `FOUR! Pierces the infield and races away to the boundary fence!`;
  }
  if (norm.batterRuns === 6) {
    return `SIX! Colossal strike sailing high over the ropes!`;
  }
  return `${norm.batterRuns} runs scored off the bat.`;
}

class CricketMatchEngine {
  private matches: CricketMatch[] = [];
  private tournaments: Tournament[] = [];
  private leagues: League[] = [];
  private teams: TournamentTeam[] = [];
  private listeners: Set<(event?: any) => void> = new Set();
  private isOnline: boolean = typeof navigator !== 'undefined' ? navigator.onLine : true;

  // Background non-blocking persistence and sync timers
  private persistMatchesTimer: any = null;
  private persistMetadataTimer: any = null;
  private syncMatchTimers: Map<string, any> = new Map();
  private activeUserScope: string | null = null;
  private matchScorerTokens: Map<string, string> = new Map();
  private matchPendingUndoIds: Set<string> = new Set();
  private matchPendingAdminOverrideIds: Set<string> = new Set();
  private matchLocalDirtyAt: Map<string, number> = new Map();
  private knownServerMatchIds: Set<string> = new Set();
  private inFlightRefreshPromise: Promise<CricketMatch[]> | null = null;

  constructor() {
    this.matches = this.loadLocalMatches();
    this.tournaments = this.loadLocalTournaments();
    this.leagues = this.loadLocalLeagues();
    this.teams = this.loadLocalTeams();

    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.isOnline = true;
        this.syncAllToServer();
      });
      window.addEventListener('offline', () => {
        this.isOnline = false;
        this.notify();
      });
      window.addEventListener('beforeunload', () => {
        // Synchronously flush any pending debounced writes before tab closes
        this.flushPendingWrites();
      });
    }

    // Initial server pull & sync
    this.syncFromServer();
  }

  private resolveUserScopeKey(user?: UserAccount | null): string | null {
    if (!user) return null;
    const raw = (user.localMobile || user.normalizedPhone || user.phone || user.id || '').trim();
    if (!raw) return null;
    return raw.replace(/[^a-zA-Z0-9_-]/g, '_');
  }

  private getScopedStorageKey(baseKey: string, scopeOverride?: string | null): string {
    const scope = scopeOverride !== undefined ? scopeOverride : this.activeUserScope;
    return scope ? `${baseKey}__user_${scope}` : baseKey;
  }

  // ======================== LOCAL STORAGE ========================
  public sanitizeMatch(rawMatch: any): CricketMatch {
    if (!rawMatch) return rawMatch;
    const match =
      rawMatch &&
      typeof rawMatch === 'object' &&
      !rawMatch.id &&
      rawMatch.data &&
      typeof rawMatch.data === 'object' &&
      rawMatch.data.id
        ? rawMatch.data
        : rawMatch;

    const fallbackTeamAName =
      match.teamA?.teamName ||
      match.teamA?.name ||
      match.team1Name ||
      match.innings1?.battingTeamName ||
      'Team A';
    const fallbackTeamBName =
      match.teamB?.teamName ||
      match.teamB?.name ||
      match.team2Name ||
      match.innings2?.battingTeamName ||
      match.innings1?.bowlingTeamName ||
      'Team B';

    match.teamA = {
      teamId: match.teamA?.teamId || 'teamA',
      teamName: fallbackTeamAName,
      shortName:
        match.teamA?.shortName ||
        String(fallbackTeamAName).replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() ||
        'TMA',
      squad: Array.isArray(match.teamA?.squad) ? match.teamA.squad : [],
      playingXI: Array.isArray(match.teamA?.playingXI) ? match.teamA.playingXI : [],
      ...(match.teamA || {}),
    };
    match.teamB = {
      teamId: match.teamB?.teamId || 'teamB',
      teamName: fallbackTeamBName,
      shortName:
        match.teamB?.shortName ||
        String(fallbackTeamBName).replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() ||
        'TMB',
      squad: Array.isArray(match.teamB?.squad) ? match.teamB.squad : [],
      playingXI: Array.isArray(match.teamB?.playingXI) ? match.teamB.playingXI : [],
      ...(match.teamB || {}),
    };

    const totalOvers = match.totalOvers || 20;
    const rules = match.rules || {
      overs: totalOvers,
      ballsPerOver: 6,
      wideRuns: 1,
      noBallRuns: 1,
      maxOversPerBowler: match.maxOversPerBowler || Math.ceil(totalOvers / 5),
      playingXISize: 11,
      powerplay1Overs: Math.min(6, Math.floor(totalOvers * 0.3)),
    };

    const sanitizeInnings = (inn: any, defaultNumber: number) => {
      if (!inn) {
        return {
          inningsNumber: defaultNumber,
          battingTeamId: defaultNumber === 1 ? (match.battingFirstTeamId || match.teamA?.teamId || 'teamA') : (match.battingSecondTeamId || match.teamB?.teamId || 'teamB'),
          battingTeamName: defaultNumber === 1 ? (match.teamA?.teamName || 'Team A') : (match.teamB?.teamName || 'Team B'),
          bowlingTeamId: defaultNumber === 1 ? (match.teamB?.teamId || 'teamB') : (match.teamA?.teamId || 'teamA'),
          bowlingTeamName: defaultNumber === 1 ? (match.teamB?.teamName || 'Team B') : (match.teamA?.teamName || 'Team A'),
          totalRuns: 0,
          wickets: 0,
          oversBowled: '0.0',
          legalBallsBowled: 0,
          maxOvers: totalOvers,
          isCompleted: false,
          extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalty: 0, total: 0 },
          batsmen: [],
          bowlers: [],
          balls: [],
          fallOfWickets: [],
          partnerships: [],
        };
      }

      inn.totalRuns = typeof inn.totalRuns === 'number' && !isNaN(inn.totalRuns) ? inn.totalRuns : 0;
      inn.wickets = typeof inn.wickets === 'number' && !isNaN(inn.wickets) ? inn.wickets : 0;
      inn.oversBowled = typeof inn.oversBowled === 'string' ? inn.oversBowled : '0.0';
      inn.legalBallsBowled = typeof inn.legalBallsBowled === 'number' && !isNaN(inn.legalBallsBowled) ? inn.legalBallsBowled : 0;
      inn.maxOvers = inn.maxOvers || totalOvers;

      if (!inn.extras || typeof inn.extras !== 'object') {
        inn.extras = { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalty: 0, total: 0 };
      } else {
        inn.extras.wides = inn.extras.wides ?? 0;
        inn.extras.noBalls = inn.extras.noBalls ?? 0;
        inn.extras.byes = inn.extras.byes ?? 0;
        inn.extras.legByes = inn.extras.legByes ?? 0;
        inn.extras.penalty = inn.extras.penalty ?? 0;
        inn.extras.total = inn.extras.total ?? (inn.extras.wides + inn.extras.noBalls + inn.extras.byes + inn.extras.legByes + inn.extras.penalty);
      }

      if (!Array.isArray(inn.batsmen)) inn.batsmen = [];
      if (!Array.isArray(inn.bowlers)) inn.bowlers = [];
      if (!Array.isArray(inn.balls)) inn.balls = [];
      if (!Array.isArray(inn.fallOfWickets)) inn.fallOfWickets = [];
      if (!Array.isArray(inn.partnerships)) inn.partnerships = [];

      inn.batsmen.forEach((b: any) => {
        b.runs = b.runs ?? 0;
        b.balls = b.balls ?? 0;
        b.fours = b.fours ?? 0;
        b.sixes = b.sixes ?? 0;
        b.strikeRate = typeof b.strikeRate === 'number' && !isNaN(b.strikeRate) ? b.strikeRate : (b.balls > 0 ? (b.runs / b.balls) * 100 : 0);
      });

      inn.bowlers.forEach((bw: any) => {
        bw.overs = typeof bw.overs === 'string' ? bw.overs : '0.0';
        bw.legalBalls = typeof bw.legalBalls === 'number' && !isNaN(bw.legalBalls) ? bw.legalBalls : 0;
        bw.runs = bw.runs ?? 0;
        bw.wickets = bw.wickets ?? 0;
        bw.maidens = bw.maidens ?? 0;
        bw.wides = bw.wides ?? 0;
        bw.noBalls = bw.noBalls ?? 0;
        bw.economy = typeof bw.economy === 'number' && !isNaN(bw.economy) ? bw.economy : 0;
      });

      if (inn.balls.length > 0 && !inn.manualTargetOnly) {
        this.reconcileInningsBowlingAndOvers(inn, rules, match);
      }

      return inn;
    };

    match.rules = rules;
    match.innings1 = sanitizeInnings(match.innings1, 1);
    if (match.innings2 || match.currentInningsNumber === 2) {
      match.innings2 = sanitizeInnings(match.innings2, 2);
    }
    match.currentInningsNumber = match.currentInningsNumber === 2 ? 2 : 1;
    return match;
  }

  private loadLocalMatches(scopeOverride?: string | null): CricketMatch[] {
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        const key = this.getScopedStorageKey(STORAGE_KEY_MATCHES, scopeOverride);
        const data = localStorage.getItem(key) || (!scopeOverride ? localStorage.getItem(STORAGE_KEY_MATCHES) : null);
        if (data) {
          const parsed = JSON.parse(data);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed.map((m) => this.sanitizeMatch(m));
          }
        }
      }
    } catch (e) {
      console.warn('Failed to load local cricket matches', e);
    }
    return INITIAL_MATCHES.map((m) => this.sanitizeMatch(m));
  }

  private loadLocalTournaments(scopeOverride?: string | null): Tournament[] {
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        const key = this.getScopedStorageKey(STORAGE_KEY_TOURNAMENTS, scopeOverride);
        const data = localStorage.getItem(key) || (!scopeOverride ? localStorage.getItem(STORAGE_KEY_TOURNAMENTS) : null);
        if (data) {
          const parsed = JSON.parse(data);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load local tournaments', e);
    }
    return INITIAL_TOURNAMENTS;
  }

  private getDefaultLeagues(): League[] {
    return [
      {
        id: 'league-premier-2026',
        name: 'Pakistan National Academy Premier League (PNAPL)',
        season: '2026',
        edition: 'Inaugural Season',
        format: 'T20',
        ballType: 'Leather White',
        rules: DEFAULT_T20_RULES,
        tournamentIds: ['tourn-ifsl-2026'],
        teamIds: ['team-ifcc', 'team-rwp', 'team-lqe', 'team-ijs'],
        status: 'Active',
        startDate: '2026-09-01',
        endDate: '2026-10-30',
        organizer: 'CricSphere High-Performance Cricket Academy',
        venueCity: 'Rawalpindi, Islamabad & Lahore',
        description: 'Elite national multi-division club cricket league structure for top academy talent.',
        divisions: [
          {
            id: 'div-1',
            name: 'Division 1 - Super Championship',
            teamIds: ['team-ifcc', 'team-rwp', 'team-lqe', 'team-ijs'],
          },
        ],
        pointsForWin: 2,
        pointsForTie: 1,
        pointsForNoResult: 1,
        createdAt: new Date().toISOString(),
        createdBy: 'user-coach',
        ownerId: 'user-headcoach',
      },
    ];
  }

  private loadLocalLeagues(scopeOverride?: string | null): League[] {
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        const key = this.getScopedStorageKey(STORAGE_KEY_LEAGUES, scopeOverride);
        const data = localStorage.getItem(key) || (!scopeOverride ? localStorage.getItem(STORAGE_KEY_LEAGUES) : null);
        if (data) {
          const parsed = JSON.parse(data);
          if (Array.isArray(parsed)) return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load local leagues', e);
    }
    return this.getDefaultLeagues();
  }

  private loadLocalTeams(scopeOverride?: string | null): TournamentTeam[] {
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        const key = this.getScopedStorageKey(STORAGE_KEY_TEAMS, scopeOverride);
        const data = localStorage.getItem(key) || (!scopeOverride ? localStorage.getItem(STORAGE_KEY_TEAMS) : null);
        if (data) {
          const parsed = JSON.parse(data);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load local teams', e);
    }
    return INITIAL_TOURNAMENT_TEAMS;
  }

  public flushPendingWrites() {
    if (this.persistMatchesTimer) {
      clearTimeout(this.persistMatchesTimer);
      this.persistMatchesTimer = null;
    }
    if (this.persistMetadataTimer) {
      clearTimeout(this.persistMetadataTimer);
      this.persistMetadataTimer = null;
    }
    this.writeMatchesToStorage();
    this.writeMetadataToStorage();
  }

  private writeMatchesToStorage() {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
    const writeTarget = (payload: any[]) => {
      const serialized = JSON.stringify(payload);
      if (this.activeUserScope) {
        localStorage.setItem(this.getScopedStorageKey(STORAGE_KEY_MATCHES), serialized);
      } else {
        localStorage.setItem(STORAGE_KEY_MATCHES, serialized);
      }
    };
    try {
      writeTarget(this.matches);
    } catch (e: any) {
      if (e?.name === 'QuotaExceededError' || e?.code === 22) {
        console.warn('LocalStorage quota limit reached. Pruning non-active match ball histories...');
        try {
          // Keep active/recent matches intact, strip ball logs from older completed matches
          const pruned = this.matches.map((m) => {
            if (m.status === 'Completed') {
              return {
                ...m,
                innings1: { ...m.innings1, balls: m.innings1.balls.slice(-20) },
                innings2: m.innings2 ? { ...m.innings2, balls: m.innings2.balls.slice(-20) } : undefined,
              };
            }
            return m;
          });
          writeTarget(pruned);
        } catch {
          // Silently ignore if completely full
        }
      } else {
        console.warn('Failed to write matches to localStorage', e);
      }
    }
  }

  private writeMetadataToStorage() {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
    try {
      if (this.activeUserScope) {
        localStorage.setItem(this.getScopedStorageKey(STORAGE_KEY_TOURNAMENTS), JSON.stringify(this.tournaments));
        localStorage.setItem(this.getScopedStorageKey(STORAGE_KEY_LEAGUES), JSON.stringify(this.leagues));
        localStorage.setItem(this.getScopedStorageKey(STORAGE_KEY_TEAMS), JSON.stringify(this.teams));
      } else {
        localStorage.setItem(STORAGE_KEY_TOURNAMENTS, JSON.stringify(this.tournaments));
        localStorage.setItem(STORAGE_KEY_LEAGUES, JSON.stringify(this.leagues));
        localStorage.setItem(STORAGE_KEY_TEAMS, JSON.stringify(this.teams));
      }
    } catch (e) {
      console.warn('Failed to write tournaments/leagues to localStorage', e);
    }
  }

  // Fast, non-blocking persist: Notifies React state instantly, defers expensive localStorage serialization
  public persist(options?: {
    onlyMatches?: boolean;
    immediate?: boolean;
    matchIdToSync?: string;
    syncImmediately?: boolean;
    event?: any;
  }) {
    // 1. Notify listeners IMMEDIATELY - 0ms UI delay
    this.notify(options?.event);

    // 2. Perform or debounce localStorage writing off the critical user-interaction thread
    if (options?.immediate) {
      this.writeMatchesToStorage();
      if (!options?.onlyMatches) {
        this.writeMetadataToStorage();
      }
    } else {
      if (this.persistMatchesTimer) clearTimeout(this.persistMatchesTimer);
      this.persistMatchesTimer = setTimeout(() => {
        this.writeMatchesToStorage();
        this.persistMatchesTimer = null;
      }, 150);

      if (!options?.onlyMatches) {
        if (this.persistMetadataTimer) clearTimeout(this.persistMetadataTimer);
        this.persistMetadataTimer = setTimeout(() => {
          this.writeMetadataToStorage();
          this.persistMetadataTimer = null;
        }, 500);
      }
    }

    // 3. Queue background asynchronous server sync if requested
    if (options?.matchIdToSync) {
      this.matchLocalDirtyAt.set(options.matchIdToSync, Date.now());
      if (options?.event?.type === 'BALL_UNDONE') {
        this.matchPendingUndoIds.add(options.matchIdToSync);
      }
      if (options?.syncImmediately) {
        if (this.syncMatchTimers.has(options.matchIdToSync)) {
          clearTimeout(this.syncMatchTimers.get(options.matchIdToSync));
          this.syncMatchTimers.delete(options.matchIdToSync);
        }
        void this.syncMatchNow(options.matchIdToSync);
      } else {
        this.queueMatchSync(options.matchIdToSync);
      }
      const matchToSync = this.getMatch(options.matchIdToSync);
      if (matchToSync?.broadcastOverlay?.token) {
        this.pushImmediateBroadcastSync(matchToSync, options.event);
      }
    }
  }

  public pushImmediateBroadcastSync(match: CricketMatch, event?: any) {
    if (!this.isOnline || typeof window === 'undefined') return;
    const token = match.broadcastOverlay?.token;
    if (!token) return;

    fetch('/api/broadcast/live-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ match, token, event }),
    }).catch(() => {
      // Offline fallback
    });
  }

  public subscribe(callback: (event?: any) => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  private notify(event?: any) {
    this.listeners.forEach((cb) => {
      try {
        cb(event);
      } catch (e) {
        console.error('Listener notification error', e);
      }
    });
  }

  // ======================== SYNC ENGINE ========================
  private queueMatchSync(matchId: string) {
    if (!this.isOnline || typeof window === 'undefined') return;

    if (this.syncMatchTimers.has(matchId)) {
      clearTimeout(this.syncMatchTimers.get(matchId));
    }

    // Debounce by 1200ms so rapid scoring taps don't flood the network
    const timer = setTimeout(() => {
      this.syncMatchTimers.delete(matchId);
      const match = this.getMatch(matchId);
      if (match) {
        this.syncMatchToServer(match);
      }
    }, 1200);

    this.syncMatchTimers.set(matchId, timer);
  }

  private mergeCollectionById<T extends { id: string; updatedAt?: string; lastUpdated?: string }>(
    currentList: T[],
    incomingList: T[],
    transform?: (item: T) => T
  ): T[] {
    const map = new Map<string, T>();
    for (const item of currentList) {
      map.set(item.id, transform ? transform(item) : item);
    }
    for (const inc of incomingList) {
      if (!inc || !inc.id) continue;
      const existing = map.get(inc.id);
      const incTs = new Date(inc.lastUpdated || inc.updatedAt || 0).getTime();
      const curTs = existing ? new Date(existing.lastUpdated || existing.updatedAt || 0).getTime() : -1;
      if (!existing || incTs >= curTs) {
        map.set(inc.id, transform ? transform(inc) : inc);
      }
    }
    return Array.from(map.values());
  }

  /**
   * Binds workspace storage to the authenticated user's mobile account, restores all saved
   * matches/tournaments/leagues/teams from the backend, and uploads any unsynced local records.
   */
  public async syncForAuthenticatedUser(user: UserAccount | null): Promise<void> {
    if (!user) return;
    const scopeKey = this.resolveUserScopeKey(user);
    if (scopeKey && scopeKey !== this.activeUserScope) {
      this.flushPendingWrites();
      this.activeUserScope = scopeKey;
      this.matches = this.loadLocalMatches(scopeKey);
      this.tournaments = this.loadLocalTournaments(scopeKey);
      this.leagues = this.loadLocalLeagues(scopeKey);
      this.teams = this.loadLocalTeams(scopeKey);
      this.notify();
    }

    if (!this.isOnline || typeof window === 'undefined') return;

    const headers = authService.getAuthHeaders(false);
    const mobileKey = user.localMobile || user.normalizedPhone || user.phone;

    try {
      // 1. Pull user's dedicated mobile-linked workspace from server
      if (mobileKey) {
        const wsRes = await fetch(`/api/users/mobile/${encodeURIComponent(mobileKey)}/workspace`, {
          headers,
          credentials: 'same-origin',
        });
        if (wsRes.ok) {
          const wsJson = await wsRes.json().catch(() => ({}));
          const ws = wsJson?.workspace;
          if (ws) {
            if (Array.isArray(ws.matches)) {
              this.matches = this.mergeCollectionById(this.matches, ws.matches, (m) => this.sanitizeMatch(m));
            }
            if (Array.isArray(ws.tournaments)) {
              this.tournaments = this.mergeCollectionById(this.tournaments, ws.tournaments);
            }
            if (Array.isArray(ws.leagues)) {
              this.leagues = this.mergeCollectionById(this.leagues, ws.leagues);
            }
            if (Array.isArray(ws.teams)) {
              this.teams = this.mergeCollectionById(this.teams, ws.teams);
            }
          }
        }
      }

      // 2. Also merge global public/shared server records without clobbering user records
      let serverMatches: CricketMatch[] | null = null;
      await Promise.all([
        fetch('/api/matches', { headers, credentials: 'same-origin' })
          .then((r) => (r.ok ? r.json() : null))
          .then((j) => {
            if (j?.success && Array.isArray(j.data)) {
              serverMatches = j.data;
              this.applyServerMatchesSnapshot(j.data, { notifyIfChanged: false });
            }
          })
          .catch(() => {}),
        fetch('/api/tournaments', { headers, credentials: 'same-origin' })
          .then((r) => (r.ok ? r.json() : null))
          .then((j) => {
            if (j?.success && Array.isArray(j.data)) {
              this.tournaments = this.mergeCollectionById(this.tournaments, j.data);
            }
          })
          .catch(() => {}),
        fetch('/api/leagues', { headers, credentials: 'same-origin' })
          .then((r) => (r.ok ? r.json() : null))
          .then((j) => {
            if (j?.success && Array.isArray(j.data)) {
              this.leagues = this.mergeCollectionById(this.leagues, j.data);
            }
          })
          .catch(() => {}),
        fetch('/api/teams', { headers, credentials: 'same-origin' })
          .then((r) => (r.ok ? r.json() : null))
          .then((j) => {
            if (j?.success && Array.isArray(j.data)) {
              this.teams = this.mergeCollectionById(this.teams, j.data);
            }
          })
          .catch(() => {}),
      ]);

      // 3. Push any user-created local records up to the backend ONLY if not already newer on the server
      const userId = user.id;
      const userMobile = user.localMobile || user.normalizedPhone;
      const userEmail = getRealOwnerEmail(user);
      const isOwnedByCurrentUser = (rec: { ownerId?: string; createdBy?: string; ownerMobile?: string; ownerEmail?: string }) =>
        rec.ownerId === userId ||
        rec.createdBy === userId ||
        (userMobile && rec.ownerMobile === userMobile) ||
        (userEmail && rec.ownerEmail?.toLowerCase() === userEmail);

      const serverMatchMap = new Map<string, CricketMatch>();
      if (Array.isArray(serverMatches)) {
        for (const sm of serverMatches) {
          if (sm?.id) serverMatchMap.set(sm.id, sm);
        }
      }

      const postHeaders = authService.getAuthHeaders(true);
      for (const m of this.matches.filter(isOwnedByCurrentUser)) {
        const remote = serverMatchMap.get(m.id);
        if (remote) {
          const localBalls = (m.innings1?.balls?.length || 0) + (m.innings2?.balls?.length || 0);
          const remoteBalls = (remote.innings1?.balls?.length || 0) + (remote.innings2?.balls?.length || 0);
          const localTs = new Date(m.lastUpdated || 0).getTime();
          const remoteTs = new Date(remote.lastUpdated || 0).getTime();
          if (remoteBalls >= localBalls && remoteTs >= localTs) {
            continue;
          }
          void this.syncMatchNow(m.id);
          continue;
        }
        fetch('/api/matches', {
          method: 'POST',
          headers: postHeaders,
          credentials: 'same-origin',
          body: JSON.stringify(m),
        })
          .then(async (res) => {
            if (res.ok) {
              this.knownServerMatchIds.add(m.id);
              const j = await res.json().catch(() => null);
              if (j?.success && j?.data) {
                const idx = this.matches.findIndex((item) => item.id === m.id);
                if (idx >= 0) {
                  this.matches[idx] = {
                    ...this.matches[idx],
                    syncSeq: j.data.syncSeq,
                  };
                }
              }
            } else if (res.status >= 500) {
              syncService.queueMatchSync(m);
            }
          })
          .catch(() => syncService.queueMatchSync(m));
      }
      for (const t of this.tournaments.filter(isOwnedByCurrentUser)) {
        fetch('/api/tournaments', {
          method: 'POST',
          headers: postHeaders,
          credentials: 'same-origin',
          body: JSON.stringify(t),
        })
          .then((res) => {
            if (!res.ok && res.status >= 500) syncService.queueTournamentSync(t, 'create');
          })
          .catch(() => syncService.queueTournamentSync(t, 'create'));
      }
      for (const l of this.leagues.filter(isOwnedByCurrentUser)) {
        fetch('/api/leagues', {
          method: 'POST',
          headers: postHeaders,
          credentials: 'same-origin',
          body: JSON.stringify(l),
        })
          .then((res) => {
            if (!res.ok && res.status >= 500) syncService.queueLeagueSync(l, 'create');
          })
          .catch(() => syncService.queueLeagueSync(l, 'create'));
      }

      this.persist({ immediate: true });
    } catch {
      // Offline fallback preserved
    }
  }

  private applyServerMatchesSnapshot(
    incomingRaw: CricketMatch[],
    options?: { notifyIfChanged?: boolean },
  ): boolean {
    const now = Date.now();
    const incoming = incomingRaw.filter((m) => m && m.id).map((m) => this.sanitizeMatch({ ...m }));
    const incomingIds = new Set(incoming.map((m) => m.id));
    const prevSignature = this.matches
      .map((m) => `${m.id}:${m.status}:${m.syncSeq || 0}:${m.lastUpdated || ''}:${m.innings1?.totalRuns || 0}/${m.innings1?.wickets || 0}:${m.innings2?.totalRuns || 0}/${m.innings2?.wickets || 0}`)
      .join('|');

    const map = new Map<string, CricketMatch>();
    for (const local of this.matches) {
      if (!local?.id) continue;
      // Remove matches that were previously synced from server and are now deleted on server
      // unless actively modified locally within the last 12 seconds.
      const dirtyAt = this.matchLocalDirtyAt.get(local.id) || 0;
      const recentlyDirty = now - dirtyAt < 12000;
      if (this.knownServerMatchIds.has(local.id) && !incomingIds.has(local.id) && !recentlyDirty) {
        continue;
      }
      map.set(local.id, local);
    }

    for (const remote of incoming) {
      const existing = map.get(remote.id);
      if (!existing) {
        map.set(remote.id, remote);
        continue;
      }
      const dirtyAt = this.matchLocalDirtyAt.get(remote.id) || 0;
      const hasPendingLocalWrite = this.syncMatchTimers.has(remote.id) || now - dirtyAt < 4000;
      const remoteSeq = Number(remote.syncSeq || 0);
      const localSeq = Number(existing.syncSeq || 0);
      const remoteTs = new Date(remote.lastUpdated || 0).getTime();
      const localTs = new Date(existing.lastUpdated || 0).getTime();
      const remoteBalls = (remote.innings1?.balls?.length || 0) + (remote.innings2?.balls?.length || 0);
      const localBalls = (existing.innings1?.balls?.length || 0) + (existing.innings2?.balls?.length || 0);

      if (hasPendingLocalWrite && localBalls > remoteBalls && localTs > remoteTs) {
        continue;
      }
      if (remoteSeq > localSeq || remoteTs >= localTs || remoteBalls > localBalls) {
        map.set(remote.id, remote);
      }
    }

    this.knownServerMatchIds = incomingIds;

    const merged = Array.from(map.values()).sort((a, b) => {
      const aLive = isMatchActivelyLive(a) ? 1 : 0;
      const bLive = isMatchActivelyLive(b) ? 1 : 0;
      if (aLive !== bLive) return bLive - aLive;
      const aTs = new Date(a.lastUpdated || a.date || 0).getTime() || 0;
      const bTs = new Date(b.lastUpdated || b.date || 0).getTime() || 0;
      return bTs - aTs;
    });

    const nextSignature = merged
      .map((m) => `${m.id}:${m.status}:${m.syncSeq || 0}:${m.lastUpdated || ''}:${m.innings1?.totalRuns || 0}/${m.innings1?.wickets || 0}:${m.innings2?.totalRuns || 0}/${m.innings2?.wickets || 0}`)
      .join('|');

    const changed = prevSignature !== nextSignature;
    this.matches = merged;
    if (changed) {
      this.writeMatchesToStorage();
      if (options?.notifyIfChanged !== false) {
        this.notify({ type: 'MATCHES_REFRESHED' });
      }
    }
    return changed;
  }

  /**
   * Fetches all platform matches (including every user-created live match) from the server
   * so Home Dashboard, Matches Center, and App Admin stay synchronized in near real-time.
   */
  public refreshMatchesFromServer(): Promise<CricketMatch[]> {
    if (!this.isOnline || typeof window === 'undefined') {
      return Promise.resolve(this.getMatches());
    }
    if (this.inFlightRefreshPromise) {
      return this.inFlightRefreshPromise;
    }
    const headers = authService.getAuthHeaders(false);
    this.inFlightRefreshPromise = fetch('/api/matches', {
      headers,
      credentials: 'same-origin',
      cache: 'no-store',
    })
      .then(async (res) => {
        if (!res.ok) return this.getMatches();
        const json = await res.json().catch(() => null);
        if (json?.success && Array.isArray(json.data)) {
          this.applyServerMatchesSnapshot(json.data, { notifyIfChanged: true });
        }
        return this.getMatches();
      })
      .catch(() => this.getMatches())
      .finally(() => {
        this.inFlightRefreshPromise = null;
      });
    return this.inFlightRefreshPromise;
  }

  /**
   * Flushes current user's workspace cleanly on explicit logout and switches active view scope
   * back to baseline without erasing the account's server-saved records.
   */
  public resetWorkspaceOnLogout(): void {
    this.flushPendingWrites();
    this.activeUserScope = null;
    this.matches = INITIAL_MATCHES.map((m) => this.sanitizeMatch(m));
    this.tournaments = [...INITIAL_TOURNAMENTS];
    this.leagues = this.getDefaultLeagues();
    this.teams = [...INITIAL_TOURNAMENT_TEAMS];
    this.notify();
    void this.refreshMatchesFromServer();
  }

  private async syncFromServer() {
    try {
      const user = authService.getUser();
      if (user) {
        await this.syncForAuthenticatedUser(user);
        return;
      }
      await this.refreshMatchesFromServer();
    } catch {
      // Offline mode is completely supported
    }
  }

  // ======================== CO-SCORER TOKEN & MULTI-DEVICE SYNC ========================
  public setMatchScorerToken(matchId: string, token: string): void {
    if (!matchId || !token) return;
    const clean = token.trim();
    this.matchScorerTokens.set(matchId, clean);
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(`cs_scorer_link_${matchId}`, clean);
      }
    } catch {
      // Ignore storage access restriction
    }
  }

  public getMatchScorerToken(matchId: string): string | undefined {
    if (!matchId) return undefined;
    const mem = this.matchScorerTokens.get(matchId);
    if (mem) return mem;
    try {
      if (typeof sessionStorage !== 'undefined') {
        const stored = sessionStorage.getItem(`cs_scorer_link_${matchId}`);
        if (stored) {
          this.matchScorerTokens.set(matchId, stored);
          return stored;
        }
      }
    } catch {
      // Ignore
    }
    return undefined;
  }

  public clearMatchScorerToken(matchId: string): void {
    if (!matchId) return;
    this.matchScorerTokens.delete(matchId);
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem(`cs_scorer_link_${matchId}`);
      }
    } catch {
      // Ignore
    }
  }

  public async generateSecondScorerLink(
    matchId: string,
    regenerate = false
  ): Promise<{ scorerToken: string; sharePath: string; coScorerAccess: any }> {
    const res = await fetch(`/api/matches/${encodeURIComponent(matchId)}/scorer-link`, {
      method: 'POST',
      headers: authService.getAuthHeaders(true),
      credentials: 'same-origin',
      body: JSON.stringify({ regenerate }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || 'Failed to generate Second Scorer link.');
    }
    const existing = this.getMatch(matchId);
    if (existing && data.coScorerAccess) {
      this.updateMatchState(
        { ...existing, coScorerAccess: data.coScorerAccess },
        { persistImmediately: true, syncToServer: false }
      );
    }
    return {
      scorerToken: data.scorerToken,
      sharePath: data.sharePath,
      coScorerAccess: data.coScorerAccess,
    };
  }

  public async revokeSecondScorerLink(matchId: string): Promise<boolean> {
    const res = await fetch(`/api/matches/${encodeURIComponent(matchId)}/scorer-link`, {
      method: 'DELETE',
      headers: authService.getAuthHeaders(false),
      credentials: 'same-origin',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || 'Failed to revoke Second Scorer link.');
    }
    const existing = this.getMatch(matchId);
    if (existing) {
      this.updateMatchState(
        {
          ...existing,
          coScorerAccess: {
            enabled: false,
            hasActiveToken: false,
            revokedAt: new Date().toISOString(),
            joinedScorers: [],
          },
        },
        { persistImmediately: true, syncToServer: false }
      );
    }
    return true;
  }

  public async joinMatchAsCoScorer(
    matchId: string,
    scorerToken?: string,
    deviceLabel?: string
  ): Promise<{ match: CricketMatch; role: string }> {
    if (scorerToken) {
      this.setMatchScorerToken(matchId, scorerToken);
    }
    const effectiveToken = scorerToken || this.getMatchScorerToken(matchId);
    const headers: Record<string, string> = authService.getAuthHeaders(true);
    if (effectiveToken) {
      headers['X-Scorer-Token'] = effectiveToken;
    }
    const res = await fetch(`/api/matches/${encodeURIComponent(matchId)}/scorer-join`, {
      method: 'POST',
      headers,
      credentials: 'same-origin',
      body: JSON.stringify({
        scorerToken: effectiveToken || undefined,
        deviceLabel: deviceLabel || (typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 60) : 'Mobile Device'),
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.success || !json?.data) {
      if (res.status === 403 && effectiveToken) {
        this.clearMatchScorerToken(matchId);
      }
      throw new Error(json?.error || 'Unable to join live scoring for this match.');
    }
    const hydrated = this.updateMatchState(json.data, { persistImmediately: true, syncToServer: false });
    return { match: hydrated, role: json.role || 'co_scorer' };
  }

  public async syncMatchNow(
    matchId: string,
    options?: { isUndo?: boolean }
  ): Promise<{ ok: boolean; conflict?: boolean; revoked?: boolean; match?: CricketMatch; error?: string }> {
    if (!this.isOnline || typeof window === 'undefined') {
      return { ok: false, error: 'Offline' };
    }
    const match = this.getMatch(matchId);
    if (!match) return { ok: false, error: 'Match not found locally' };

    const user = authService.getUser();
    const scorerToken = this.getMatchScorerToken(matchId);
    const headers: Record<string, string> = authService.getAuthHeaders(true);
    if (scorerToken) {
      headers['X-Scorer-Token'] = scorerToken;
    }

    const isUndo = Boolean(options?.isUndo || this.matchPendingUndoIds.has(matchId));
    const isAdminOverride = Boolean(this.matchPendingAdminOverrideIds.has(matchId));
    this.matchPendingUndoIds.delete(matchId);
    this.matchPendingAdminOverrideIds.delete(matchId);

    const payload: any = user
      ? {
          ...match,
          createdBy: match.createdBy || user.id,
          ownerId: match.ownerId || user.id,
          ownerName: match.ownerName || user.name,
          ownerMobile: match.ownerMobile || user.localMobile || user.normalizedPhone,
          ownerEmail: match.ownerEmail || getRealOwnerEmail(user),
          expectedSyncSeq: match.syncSeq ?? 0,
          _isUndo: isUndo,
          _adminOverride: isAdminOverride,
        }
      : {
          ...match,
          expectedSyncSeq: match.syncSeq ?? 0,
          _isUndo: isUndo,
          _adminOverride: isAdminOverride,
        };

    let res = await fetch(`/api/matches/${encodeURIComponent(match.id)}`, {
      method: 'PUT',
      headers,
      credentials: 'same-origin',
      body: JSON.stringify(payload),
    });

    // If a mobile user's session fell back offline without a live token, re-sync their profile and retry once
    if (res.status === 401 && !scorerToken && (user?.offlinePendingSync || user?.offlineSession)) {
      const restored = await authService.syncPendingOfflineProfile().catch(() => null);
      if (restored) {
        const retryHeaders = authService.getAuthHeaders(true);
        const retryPayload = {
          ...payload,
          createdBy: !payload.createdBy || String(payload.createdBy).startsWith('offline_') ? restored.id : payload.createdBy,
          ownerId: !payload.ownerId || String(payload.ownerId).startsWith('offline_') ? restored.id : payload.ownerId,
          ownerName: payload.ownerName || restored.name,
          ownerMobile: payload.ownerMobile || restored.localMobile || restored.normalizedPhone,
        };
        res = await fetch(`/api/matches/${encodeURIComponent(match.id)}`, {
          method: 'PUT',
          headers: retryHeaders,
          credentials: 'same-origin',
          body: JSON.stringify(retryPayload),
        });
      }
    }

    const json = await res.json().catch(() => ({}));

    if (res.status === 409 && json?.data) {
      const latest = this.updateMatchState(json.data, { persistImmediately: true, syncToServer: false });
      return {
        ok: false,
        conflict: true,
        match: latest,
        error: json.error || 'Match updated by another scorer.',
      };
    }

    if (res.status === 403 || res.status === 401) {
      if (res.status === 401 && !scorerToken) {
        syncService.queueMatchSync(match);
      }
      return {
        ok: false,
        revoked: json?.code === 'SCORER_TOKEN_INVALID' || json?.code === 'SCORER_UPDATE_UNAUTHORIZED',
        error: json?.error || 'Not authorized to score this match.',
      };
    }

    if (res.ok && json?.success && json?.data) {
      this.knownServerMatchIds.add(match.id);
      this.matchLocalDirtyAt.delete(match.id);
      const idx = this.matches.findIndex((m) => m.id === match.id);
      if (idx >= 0) {
        const currentLocalBalls =
          (this.matches[idx].innings1?.balls?.length || 0) +
          (this.matches[idx].innings2?.balls?.length || 0);
        const serverBalls =
          (json.data.innings1?.balls?.length || 0) + (json.data.innings2?.balls?.length || 0);
        // Only overwrite local balls if server didn't lag behind newer taps made mid-flight;
        // always update syncSeq & coScorer metadata cleanly.
        if (serverBalls >= currentLocalBalls || isUndo || isAdminOverride) {
          this.matches[idx] = this.sanitizeMatch(json.data);
        } else {
          this.matches[idx] = {
            ...this.matches[idx],
            syncSeq: json.data.syncSeq,
            lastScoredBy: json.data.lastScoredBy,
            coScorerAccess: json.data.coScorerAccess,
          };
        }
        this.writeMatchesToStorage();
      }
      return { ok: true, match: this.getMatch(match.id) };
    }

    return { ok: false, error: json?.error || 'Failed to sync match state.' };
  }

  private async syncMatchToServer(match?: CricketMatch) {
    if (!this.isOnline || typeof window === 'undefined') return;
    try {
      const targetMatches = match ? [match] : this.matches;
      for (const m of targetMatches) {
        await this.syncMatchNow(m.id);
      }
    } catch {
      // Retained in localStorage
    }
  }

  private async syncAllToServer() {
    this.syncMatchToServer();
  }

  // ======================== GETTERS ========================
  public getMatches(): CricketMatch[] {
    return this.matches.map((m) => this.sanitizeMatch(m));
  }

  public getAllMatches(): CricketMatch[] {
    return this.matches.map((m) => this.sanitizeMatch(m));
  }

  public getMatchesByBoardId(boardId: string): CricketMatch[] {
    return this.matches.filter((m) => m.boardId === boardId).map((m) => this.sanitizeMatch(m));
  }

  public getMatchesByCompetitionId(competitionId: string): CricketMatch[] {
    return this.matches.filter((m) => m.competitionId === competitionId).map((m) => this.sanitizeMatch(m));
  }

  public getMatch(id: string): CricketMatch | undefined {
    const match = this.matches.find((m) => m.id === id);
    if (!match) return undefined;
    return this.sanitizeMatch(match);
  }

  public updateMatchState(match: CricketMatch, options?: { persistImmediately?: boolean; syncToServer?: boolean }): CricketMatch {
    const sanitized = this.sanitizeMatch(match);
    const index = this.matches.findIndex((m) => m.id === sanitized.id);
    if (index >= 0) {
      this.matches[index] = sanitized;
    } else {
      this.matches.push(sanitized);
    }
    this.persist({
      onlyMatches: true,
      immediate: options?.persistImmediately ?? true,
      matchIdToSync: options?.syncToServer ? sanitized.id : undefined,
    });
    return sanitized;
  }

  public async fetchMatchLatestState(matchId: string, scorerToken?: string): Promise<CricketMatch | undefined> {
    try {
      const activeToken = scorerToken || this.getMatchScorerToken(matchId);
      const headers: Record<string, string> = authService.getAuthHeaders(false);
      if (activeToken) {
        headers['X-Scorer-Token'] = activeToken;
      }
      const query = activeToken ? `?scorerToken=${encodeURIComponent(activeToken)}` : '';
      const res = await fetch(`/api/matches/${encodeURIComponent(matchId)}${query}`, {
        headers,
        credentials: 'same-origin',
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          const remote = this.sanitizeMatch(json.data);
          const local = this.matches.find((m) => m.id === matchId);
          const remoteSeq = Number(remote.syncSeq || 0);
          const localSeq = Number(local?.syncSeq || 0);
          const remoteDate = new Date(remote.lastUpdated).getTime();
          const localDate = local?.lastUpdated ? new Date(local.lastUpdated).getTime() : 0;
          if (!local || remoteSeq > localSeq || remoteDate >= localDate) {
            this.updateMatchState(remote, { persistImmediately: true, syncToServer: false });
            return remote;
          }
        }
      }
    } catch {
      // Retain offline memory
    }
    return this.getMatch(matchId);
  }

  public getMatchesByTournament(tournamentId: string): CricketMatch[] {
    return this.matches.filter((m) => m.tournamentId === tournamentId);
  }

  public getTeamsByTournament(tournamentId: string): TournamentTeam[] {
    return this.teams.filter((t) => t.tournamentId === tournamentId);
  }

  public getTournaments(): Tournament[] {
    return [...this.tournaments];
  }

  public getTournament(id: string): Tournament | undefined {
    return this.tournaments.find((t) => t.id === id);
  }

  public getTeams(): TournamentTeam[] {
    return [...this.teams];
  }

  public getTeam(id: string): TournamentTeam | undefined {
    return this.teams.find((t) => t.id === id);
  }

  public getLiveMatches(): CricketMatch[] {
    return this.matches
      .filter((m) => isMatchActivelyLive(m))
      .sort((a, b) => {
        const aTs = new Date(a.lastUpdated || a.date || 0).getTime() || 0;
        const bTs = new Date(b.lastUpdated || b.date || 0).getTime() || 0;
        return bTs - aTs;
      });
  }

  public getCompletedMatches(): CricketMatch[] {
    return this.matches.filter((m) => m.status === 'Completed');
  }

  public getLeagues(): League[] {
    return [...this.leagues];
  }

  public getLeague(id: string): League | undefined {
    return this.leagues.find((l) => l.id === id);
  }

  public getMyMatches(userId: string): CricketMatch[] {
    return this.matches.filter((m) => m.createdBy === userId || m.ownerId === userId);
  }

  public getMyTournaments(userId: string): Tournament[] {
    return this.tournaments.filter((t) => t.createdBy === userId || t.ownerId === userId);
  }

  public getMyLeagues(userId: string): League[] {
    return this.leagues.filter((l) => l.createdBy === userId || l.ownerId === userId);
  }

  public getMyTeams(userId: string): TournamentTeam[] {
    return this.teams.filter((t) => t.createdBy === userId || t.ownerId === userId);
  }

  public ensureTeamHasSquad(teamId: string, _teamName: string, _shortName: string): string[] {
    const existing = this.getTeam(teamId);
    return existing?.squadPlayerIds ? [...existing.squadPlayerIds] : [];
  }

  private ensureMatchLocalPlayer(
    targetIds: string[],
    targetSnapshots: Record<string, any>,
    playerName: string,
    roleHint: 'Batter' | 'Bowler' | 'All-rounder' = 'All-rounder'
  ): string {
    const cleanName = normalizeManualPlayerName(playerName);
    if (!cleanName) return '';
    const cleanLower = cleanName.toLowerCase();

    // Check existing match-local players first by case-insensitive name
    for (const id of targetIds) {
      const snapName = targetSnapshots[id]?.name;
      if (snapName && snapName.trim().toLowerCase() === cleanLower) {
        return id;
      }
    }

    const newId = `ply_m_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 7)}`;
    const primaryRole: PrimaryRole =
      roleHint === 'Bowler'
        ? 'Fast Bowler'
        : roleHint === 'Batter'
        ? 'Top-order Batter'
        : 'All-rounder (Batting)';

    targetIds.push(newId);
    targetSnapshots[newId] = {
      id: newId,
      name: cleanName,
      role: primaryRole,
      primaryRole,
      battingStyle: 'Right-hand bat' as BattingStyle,
      bowlingStyle: (roleHint === 'Bowler' ? 'Right-arm fast' : 'None') as BowlingStyle,
      status: 'ACTIVE',
    };

    return newId;
  }

  public createSingleMatch(params: {
    matchTitle?: string;
    venue?: string;
    date?: string;
    time?: string;
    format?: 'T20' | 'ODI' | 'Test' | 'Custom';
    totalOvers?: number;
    maxOversPerBowler?: number;
    ballType?: 'Leather White' | 'Leather Red' | 'Tape Ball' | 'Tennis' | any;
    teamAName: string;
    teamBName: string;
    teamAId?: string;
    teamBId?: string;
    teamAShort?: string;
    teamBShort?: string;
    tournamentId?: string;
    tournamentName?: string;
    leagueId?: string;
    leagueName?: string;
    rules?: any;
    tossWinnerSide?: 'teamA' | 'teamB';
    tossDecision?: 'Bat' | 'Field';
    strikerName?: string;
    nonStrikerName?: string;
    openingBowlerName?: string;
    startImmediately?: boolean;
    startFromSecondInnings?: boolean;
    targetRuns?: number;
    chasingTeamSide?: 'teamA' | 'teamB';
    firstInningsWickets?: number;
    firstInningsOvers?: string;
  }): CricketMatch {
    const user = authService.getUser();
    const ownerMobile = user?.localMobile || user?.normalizedPhone;
    const ownerEmail = getRealOwnerEmail(user);
    const matchId = `match_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    // Resolve authoritative existing teams by ID or name
    const findTeam = (teamId?: string, teamName?: string): TournamentTeam | undefined => {
      if (teamId) {
        const byId = this.getTeam(teamId);
        if (byId) return byId;
      }
      if (teamName) {
        const cleanName = teamName.trim().toLowerCase();
        const byName = this.teams.find((t) => t.name.trim().toLowerCase() === cleanName);
        if (byName) return byName;
      }
      // Check board service storage if in browser
      if (typeof window !== 'undefined') {
        try {
          const raw = localStorage.getItem('cricsphere_board_teams_v1');
          if (raw) {
            const bTeams: TournamentTeam[] = JSON.parse(raw);
            if (teamId) {
              const bById = bTeams.find((t) => t.id === teamId);
              if (bById) return bById;
            }
            if (teamName) {
              const cleanName = teamName.trim().toLowerCase();
              const bByName = bTeams.find((t) => t.name.trim().toLowerCase() === cleanName);
              if (bByName) return bByName;
            }
          }
        } catch (e) {}
      }
      return undefined;
    };

    const existingTeamA = findTeam(params.teamAId, params.teamAName);
    const existingTeamB = findTeam(params.teamBId, params.teamBName);

    const teamAId = existingTeamA?.id || params.teamAId || `team_a_${Date.now()}`;
    const teamBId = existingTeamB?.id || params.teamBId || `team_b_${Date.now()}`;

    // If new team not in registry, register it cleanly and bind to current user
    if (!existingTeamA) {
      this.teams.push({
        id: teamAId,
        name: params.teamAName,
        shortName: params.teamAShort || params.teamAName.substring(0, 4).toUpperCase(),
        logo: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150&auto=format&fit=crop&q=80',
        clubName: `${params.teamAName} Club`,
        managerName: user?.name || 'Club Manager',
        coachName: 'Head Coach',
        squadPlayerIds: [],
        createdBy: user?.id,
        ownerId: user?.id,
        ownerMobile,
        ownerEmail,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        stats: { matchesPlayed: 0, matchesWon: 0, matchesLost: 0, matchesTied: 0, noResult: 0, points: 0, netRunRate: 0, runsScored: 0, oversFaced: 0, runsConceded: 0, oversBowled: 0 },
      });
    }

    if (!existingTeamB) {
      this.teams.push({
        id: teamBId,
        name: params.teamBName,
        shortName: params.teamBShort || params.teamBName.substring(0, 4).toUpperCase(),
        logo: 'https://images.unsplash.com/photo-1587280501635-68a0e82cd5ff?w=150&auto=format&fit=crop&q=80',
        clubName: `${params.teamBName} Club`,
        managerName: 'Away Team Manager',
        coachName: 'Head Coach',
        squadPlayerIds: [],
        createdBy: user?.id,
        ownerId: user?.id,
        ownerMobile,
        ownerEmail,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        stats: { matchesPlayed: 0, matchesWon: 0, matchesLost: 0, matchesTied: 0, noResult: 0, points: 0, netRunRate: 0, runsScored: 0, oversFaced: 0, runsConceded: 0, oversBowled: 0 },
      });
    }

    // Every new match ALWAYS starts with a completely blank player list (Easy Cricket manual entry).
    // Only players explicitly typed for this match are added, scoped solely to this match.
    const squadAIds: string[] = [];
    const squadBIds: string[] = [];
    const snapshotsA: Record<string, any> = {};
    const snapshotsB: Record<string, any> = {};

    const isDirectSecondInnings = Boolean(
      params.startFromSecondInnings && Number(params.targetRuns || 0) >= 1
    );
    const hasTossSetup = !isDirectSecondInnings && !!(params.tossWinnerSide && params.tossDecision);
    const resolvedChasingSide: 'teamA' | 'teamB' = params.chasingTeamSide || 'teamB';
    const battingFirstSide: 'teamA' | 'teamB' = isDirectSecondInnings
      ? (resolvedChasingSide === 'teamA' ? 'teamB' : 'teamA')
      : hasTossSetup
      ? ((params.tossWinnerSide === 'teamA' && params.tossDecision === 'Bat') || (params.tossWinnerSide === 'teamB' && params.tossDecision === 'Field') ? 'teamA' : 'teamB')
      : 'teamA';
    // When launching directly in 2nd innings, entered opening batters belong to the chasing side
    const initialBattingSide: 'teamA' | 'teamB' = isDirectSecondInnings ? resolvedChasingSide : battingFirstSide;
    const battingSquadRef = initialBattingSide === 'teamA' ? squadAIds : squadBIds;
    const bowlingSquadRef = initialBattingSide === 'teamA' ? squadBIds : squadAIds;
    const battingSnapshotsRef = initialBattingSide === 'teamA' ? snapshotsA : snapshotsB;
    const bowlingSnapshotsRef = initialBattingSide === 'teamA' ? snapshotsB : snapshotsA;

    let customOpeningBowlerId = '';
    let customNonStrikerId = '';
    let customStrikerId = '';

    if (params.strikerName?.trim()) {
      customStrikerId = this.ensureMatchLocalPlayer(
        battingSquadRef,
        battingSnapshotsRef,
        params.strikerName,
        'Batter'
      );
    }
    if (params.nonStrikerName?.trim()) {
      customNonStrikerId = this.ensureMatchLocalPlayer(
        battingSquadRef,
        battingSnapshotsRef,
        params.nonStrikerName,
        'Batter'
      );
    }
    if (params.openingBowlerName?.trim()) {
      customOpeningBowlerId = this.ensureMatchLocalPlayer(
        bowlingSquadRef,
        bowlingSnapshotsRef,
        params.openingBowlerName,
        'Bowler'
      );
    }

    const playingXIA = [...squadAIds];
    const playingXIB = [...squadBIds];

    const isAConfirmed = hasTossSetup || isDirectSecondInnings;
    const isBConfirmed = hasTossSetup || isDirectSecondInnings;

    const newMatch: CricketMatch = {
      id: matchId,
      tournamentId: params.tournamentId,
      tournamentName: params.tournamentName,
      leagueId: params.leagueId,
      leagueName: params.leagueName,
      isStandalone: !params.tournamentId && !params.leagueId,
      createdBy: user?.id,
      ownerId: user?.id,
      ownerName: user?.name,
      ownerMobile,
      ownerEmail,
      matchNumber: this.matches.length + 1,
      matchTitle: params.matchTitle || `${params.teamAName} vs ${params.teamBName}`,
      venue: params.venue || 'Club Cricket Ground',
      date: params.date || new Date().toISOString().split('T')[0],
      time: params.time || '14:00 PKT',
      format: params.format || 'T20',
      totalOvers: params.totalOvers || 20,
      maxOversPerBowler: params.maxOversPerBowler || Math.ceil((params.totalOvers || 20) / 5),
      ballType: (params.ballType as any) || 'Leather White',
      rules: params.rules || {
        ...DEFAULT_T20_RULES,
        totalOvers: params.totalOvers || 20,
        maxOversPerBowler: params.maxOversPerBowler || Math.ceil((params.totalOvers || 20) / 5),
      },
      teamA: {
        teamId: teamAId,
        teamName: existingTeamA?.name || params.teamAName,
        shortName: params.teamAShort || existingTeamA?.shortName || params.teamAName.substring(0, 4).toUpperCase(),
        captainId: '',
        viceCaptainId: '',
        wicketkeeperId: '',
        squadPlayerIds: squadAIds,
        playingXI: playingXIA,
        substitutes: [],
        isConfirmed: isAConfirmed,
        playerSnapshots: snapshotsA,
      },
      teamB: {
        teamId: teamBId,
        teamName: existingTeamB?.name || params.teamBName,
        shortName: params.teamBShort || existingTeamB?.shortName || params.teamBName.substring(0, 4).toUpperCase(),
        captainId: '',
        viceCaptainId: '',
        wicketkeeperId: '',
        squadPlayerIds: squadBIds,
        playingXI: playingXIB,
        substitutes: [],
        isConfirmed: isBConfirmed,
        playerSnapshots: snapshotsB,
      },
      workflowStep: hasTossSetup ? 'toss' : 'squad_selection',
      status: hasTossSetup ? 'Toss' : 'Fixture',
      statusNote: hasTossSetup
        ? 'Toss recorded. Ready for opening players.'
        : 'Match created with blank player lists. Ready to add players manually.',
      innings1: {
        id: `inn-${matchId}-1`,
        inningsNumber: 1,
        battingTeamId: teamAId,
        bowlingTeamId: teamBId,
        battingTeamName: existingTeamA?.name || params.teamAName,
        bowlingTeamName: existingTeamB?.name || params.teamBName,
        maxOvers: params.totalOvers || 20,
        totalRuns: 0,
        wickets: 0,
        oversBowled: '0.0',
        legalBallsBowled: 0,
        extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalty: 0, total: 0 },
        batsmen: [],
        bowlers: [],
        currentStrikerId: '',
        currentNonStrikerId: '',
        currentBowlerId: '',
        fallOfWickets: [],
        partnerships: [],
        balls: [],
        isCompleted: false,
      },
      currentInningsNumber: 1,
      lastSyncStatus: 'SYNCED',
      lastUpdated: new Date().toISOString(),
    };

    this.matches.unshift(newMatch);

    // Direct 2nd innings initialization (manual 1st innings target)
    if (isDirectSecondInnings && Number(params.targetRuns || 0) >= 1) {
      this.startSecondInningsWithTarget(
        newMatch.id,
        {
          targetRuns: Number(params.targetRuns),
          chasingTeamSide: resolvedChasingSide,
          firstInningsWickets: params.firstInningsWickets,
          firstInningsOvers: params.firstInningsOvers,
          strikerId: customStrikerId || undefined,
          nonStrikerId: customNonStrikerId || undefined,
          openingBowlerId: customOpeningBowlerId || undefined,
        },
        { skipPersistAndSync: true }
      );
    } else if (hasTossSetup && params.tossWinnerSide && params.tossDecision) {
      // Easy Cricket direct Toss + Openers initialization
      const winnerTeamId = params.tossWinnerSide === 'teamA' ? teamAId : teamBId;
      this.recordToss(newMatch.id, winnerTeamId, params.tossDecision);

      if (
        customStrikerId &&
        customNonStrikerId &&
        customOpeningBowlerId &&
        customStrikerId !== customNonStrikerId
      ) {
        try {
          this.setOpeners(newMatch.id, customStrikerId, customNonStrikerId, customOpeningBowlerId);
        } catch {
          // Retain openers selection step if incomplete
        }
      }
    }

    const finalizedMatch = this.getMatch(newMatch.id) || newMatch;
    this.matchLocalDirtyAt.set(finalizedMatch.id, Date.now());
    this.persist({ immediate: true });

    if (this.isOnline && typeof window !== 'undefined') {
      fetch('/api/matches', {
        method: 'POST',
        headers: authService.getAuthHeaders(true),
        credentials: 'same-origin',
        body: JSON.stringify(finalizedMatch),
      })
        .then(async (res) => {
          if (res.ok) {
            this.knownServerMatchIds.add(finalizedMatch.id);
            const j = await res.json().catch(() => null);
            if (j?.success && j?.data) {
              const idx = this.matches.findIndex((m) => m.id === finalizedMatch.id);
              if (idx >= 0) {
                this.matches[idx] = {
                  ...this.matches[idx],
                  syncSeq: j.data.syncSeq,
                };
                this.writeMatchesToStorage();
              }
            }
          } else {
            syncService.queueMatchSync(finalizedMatch);
          }
        })
        .catch(() => {
          syncService.queueMatchSync(finalizedMatch);
        });
    } else {
      syncService.queueMatchSync(finalizedMatch);
    }

    return finalizedMatch;
  }

  public createTournament(params: Partial<Tournament>): Tournament {
    const user = authService.getUser();
    const candidateName = (params.name || 'New Cricket Tournament').trim();

    if (!params.formulaId || !['FORMULA_1_PRE_QF', 'FORMULA_2_QF', 'FORMULA_3_SF'].includes(params.formulaId)) {
      throw new Error('Tournament formula is required. Please select Formula 1 (Pre-QF), Formula 2 (QF), or Formula 3 (SF) before saving.');
    }

    if (isDuplicateTournamentName(candidateName, this.tournaments, { boardId: params.boardId, leagueId: params.leagueId })) {
      throw new Error(DUPLICATE_ERROR_MESSAGE);
    }

    const formulaDef = tournamentFormulaService.getFormula(params.formulaId);
    const tournamentId = params.id || `tourn_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const newTournament: Tournament = {
      id: tournamentId,
      name: candidateName,
      season: params.season || new Date().getFullYear().toString(),
      edition: params.edition || '1st Edition',
      logo: params.logo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200&auto=format&fit=crop&q=80',
      format: params.format || 'T20',
      ballType: params.ballType || 'Leather White',
      rules: params.rules || DEFAULT_T20_RULES,
      formulaId: params.formulaId,
      formulaName: formulaDef.name,
      competitionStructure: 'Pool + Knockout',
      pools: params.pools || [],
      crossPoolPairings: params.crossPoolPairings || [],
      auditLogs: params.auditLogs || [],
      isFormulaLocked: false,
      teamIds: params.teamIds || [],
      startDate: params.startDate || new Date().toISOString().split('T')[0],
      endDate: params.endDate || new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
      venueCity: params.venueCity || 'Rawalpindi & Islamabad',
      status: params.status || 'Upcoming',
      trophyTitle: params.trophyTitle || `${candidateName} Trophy`,
      pointsForWin: params.pointsForWin ?? 2,
      pointsForTie: params.pointsForTie ?? 1,
      pointsForNoResult: params.pointsForNoResult ?? 1,
      createdBy: user?.id,
      ownerId: user?.id,
      ownerName: user?.name,
      ownerMobile: user?.localMobile || user?.normalizedPhone,
      ownerEmail: getRealOwnerEmail(user),
      organizer: params.organizer || user?.name || 'Tournament Director',
      createdAt: new Date().toISOString(),
      bannerImage: params.bannerImage,
      sponsorshipSlogan: params.sponsorshipSlogan,
      leagueId: params.leagueId,
      boardId: params.boardId,
    };

    this.tournaments.unshift(newTournament);
    this.persist({ immediate: true });

    if (this.isOnline) {
      fetch('/api/tournaments', {
        method: 'POST',
        headers: authService.getAuthHeaders(true),
        credentials: 'same-origin',
        body: JSON.stringify(newTournament),
      })
        .then((res) => {
          if (!res.ok && (res.status >= 500 || res.status === 401)) {
            syncService.queueTournamentSync(newTournament, 'create');
          }
        })
        .catch(() => {
          syncService.queueTournamentSync(newTournament, 'create');
        });
    } else {
      syncService.queueTournamentSync(newTournament, 'create');
    }

    return newTournament;
  }

  public updateTournament(tournamentId: string, params: Partial<Tournament>): Tournament {
    const idx = this.tournaments.findIndex((t) => t.id === tournamentId);
    if (idx === -1) throw new Error('Tournament not found');

    const current = this.tournaments[idx];
    const user = authService.getUser();
    if (user) {
      checkEngineAuthorization(current, user, 'Tournament');
    }

    if (params.name) {
      const candidateName = params.name.trim();
      if (isDuplicateTournamentName(candidateName, this.tournaments, { boardId: current.boardId, leagueId: current.leagueId }, tournamentId)) {
        throw new Error(DUPLICATE_ERROR_MESSAGE);
      }
    }

    const updated: Tournament = {
      ...current,
      ...params,
    };

    this.tournaments[idx] = updated;
    this.persist();

    if (this.isOnline) {
      fetch(`/api/tournaments/${tournamentId}`, {
        method: 'PUT',
        headers: authService.getAuthHeaders(true),
        credentials: 'same-origin',
        body: JSON.stringify(updated),
      })
        .then((res) => {
          if (!res.ok && (res.status >= 500 || res.status === 401 || res.status === 404)) {
            syncService.queueTournamentSync(updated, 'update');
          }
        })
        .catch(() => {
          syncService.queueTournamentSync(updated, 'update');
        });
    } else {
      syncService.queueTournamentSync(updated, 'update');
    }

    return updated;
  }

  public createLeague(params: Partial<League>): League {
    const user = authService.getUser();
    const candidateName = (params.name || 'New Cricket League').trim();

    if (isDuplicateLeagueName(candidateName, this.leagues)) {
      throw new Error(DUPLICATE_ERROR_MESSAGE);
    }

    const leagueId = params.id || `league_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const newLeague: League = {
      id: leagueId,
      name: candidateName,
      season: params.season || new Date().getFullYear().toString(),
      edition: params.edition || '1st Edition',
      format: params.format || 'T20',
      ballType: params.ballType || 'Leather White',
      rules: params.rules || DEFAULT_T20_RULES,
      tournamentIds: params.tournamentIds || [],
      teamIds: params.teamIds || [],
      status: params.status || 'Active',
      startDate: params.startDate || new Date().toISOString().split('T')[0],
      endDate: params.endDate || new Date(Date.now() + 60 * 86400000).toISOString().split('T')[0],
      organizer: params.organizer || user?.name || 'League Commissioner',
      venueCity: params.venueCity || 'Islamabad / Rawalpindi',
      description: params.description || '',
      divisions: params.divisions || [{ id: 'div-1', name: 'Premier Division', teamIds: [] }],
      pointsForWin: params.pointsForWin ?? 2,
      pointsForTie: params.pointsForTie ?? 1,
      pointsForNoResult: params.pointsForNoResult ?? 1,
      createdBy: user?.id || 'admin',
      ownerId: user?.id || 'admin',
      ownerName: user?.name,
      ownerMobile: user?.localMobile || user?.normalizedPhone,
      ownerEmail: getRealOwnerEmail(user),
      createdAt: new Date().toISOString(),
      logo: params.logo,
      banner: params.banner,
      boardId: params.boardId,
    };

    this.leagues.unshift(newLeague);
    this.persist({ immediate: true });

    if (this.isOnline) {
      fetch('/api/leagues', {
        method: 'POST',
        headers: authService.getAuthHeaders(true),
        credentials: 'same-origin',
        body: JSON.stringify(newLeague),
      })
        .then((res) => {
          if (!res.ok && (res.status >= 500 || res.status === 401)) {
            syncService.queueLeagueSync(newLeague, 'create');
          }
        })
        .catch(() => {
          syncService.queueLeagueSync(newLeague, 'create');
        });
    } else {
      syncService.queueLeagueSync(newLeague, 'create');
    }

    return newLeague;
  }

  public updateLeague(leagueId: string, params: Partial<League>): League {
    const idx = this.leagues.findIndex((l) => l.id === leagueId);
    if (idx === -1) throw new Error('League not found');

    const current = this.leagues[idx];
    const user = authService.getUser();
    if (user) {
      checkEngineAuthorization(current, user, 'League');
    }

    if (params.name) {
      const candidateName = params.name.trim();
      if (isDuplicateLeagueName(candidateName, this.leagues, leagueId)) {
        throw new Error(DUPLICATE_ERROR_MESSAGE);
      }
    }

    const updated: League = {
      ...current,
      ...params,
    };

    this.leagues[idx] = updated;
    this.persist();

    if (this.isOnline) {
      fetch(`/api/leagues/${leagueId}`, {
        method: 'PUT',
        headers: authService.getAuthHeaders(true),
        credentials: 'same-origin',
        body: JSON.stringify(updated),
      })
        .then((res) => {
          if (!res.ok && (res.status >= 500 || res.status === 401 || res.status === 404)) {
            syncService.queueLeagueSync(updated, 'update');
          }
        })
        .catch(() => {
          syncService.queueLeagueSync(updated, 'update');
        });
    } else {
      syncService.queueLeagueSync(updated, 'update');
    }

    return updated;
  }

  public registerTeam(params: Partial<TournamentTeam>): TournamentTeam {
    const user = authService.getUser();
    const candidateName = (params.name || 'New Cricket Team').trim();

    // If team with this ID already exists, update/merge it cleanly
    if (params.id) {
      const existingIdx = this.teams.findIndex((t) => t.id === params.id);
      if (existingIdx !== -1) {
        if (params.name && isDuplicateTeamName(candidateName, this.teams, {
          tournamentId: params.tournamentId || this.teams[existingIdx].tournamentId,
          leagueId: params.leagueId || this.teams[existingIdx].leagueId,
          boardId: params.boardId || this.teams[existingIdx].boardId,
        }, params.id)) {
          throw new Error(DUPLICATE_ERROR_MESSAGE);
        }

        const merged: TournamentTeam = {
          ...this.teams[existingIdx],
          ...params,
          updatedAt: new Date().toISOString(),
        };
        this.teams[existingIdx] = merged;
        this.writeMetadataToStorage();
        if (this.isOnline) {
          fetch(`/api/teams/${encodeURIComponent(merged.id)}`, {
            method: 'PUT',
            headers: authService.getAuthHeaders(true),
            credentials: 'same-origin',
            body: JSON.stringify(merged),
          })
            .then((res) => {
              if (!res.ok && (res.status >= 500 || res.status === 401 || res.status === 404)) {
                syncService.queueTeamSync(merged, 'update');
              }
            })
            .catch(() => {
              syncService.queueTeamSync(merged, 'update');
            });
        } else {
          syncService.queueTeamSync(merged, 'update');
        }
        return merged;
      }
    }

    if (isDuplicateTeamName(candidateName, this.teams, {
      tournamentId: params.tournamentId,
      leagueId: params.leagueId,
      boardId: params.boardId,
    }, params.id)) {
      throw new Error(DUPLICATE_ERROR_MESSAGE);
    }

    const teamId = params.id || `team_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    
    // Default squad if none provided: empty roster (never auto-generate fake player IDs)
    const squadIds = params.squadPlayerIds && params.squadPlayerIds.length > 0 
      ? params.squadPlayerIds 
      : [];

    const newTeam: TournamentTeam = {
      id: teamId,
      boardId: params.boardId,
      tournamentId: params.tournamentId || '',
      leagueId: params.leagueId,
      name: candidateName,
      shortName: params.shortName || (candidateName ? candidateName.substring(0, 4).toUpperCase() : 'NCT'),
      logo: params.logo || 'https://images.unsplash.com/photo-1531415074868-036b1c57e329?w=150&auto=format&fit=crop&q=80',
      clubName: params.clubName || candidateName || 'Cricket Club',
      managerName: params.managerName || user?.name || 'Club Manager',
      coachName: params.coachName || 'Academy Head Coach',
      captainId: params.captainId || squadIds[0] || '',
      viceCaptainId: params.viceCaptainId || squadIds[1] || '',
      squadPlayerIds: squadIds,
      createdBy: user?.id,
      ownerId: user?.id,
      ownerMobile: user?.localMobile || user?.normalizedPhone,
      ownerEmail: getRealOwnerEmail(user),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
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

    this.teams.push(newTeam);

    // If attached to tournament, add teamId to tournament.teamIds
    if (params.tournamentId) {
      const tourn = this.getTournament(params.tournamentId);
      if (tourn && !tourn.teamIds.includes(teamId)) {
        tourn.teamIds.push(teamId);
      }
    }

    // If attached to league, add teamId to league.teamIds
    if (params.leagueId) {
      const l = this.getLeague(params.leagueId);
      if (l && !l.teamIds.includes(teamId)) {
        l.teamIds.push(teamId);
      }
    }

    this.persist({ immediate: true });

    if (this.isOnline) {
      fetch('/api/teams', {
        method: 'POST',
        headers: authService.getAuthHeaders(true),
        credentials: 'same-origin',
        body: JSON.stringify(newTeam),
      })
        .then((res) => {
          if (!res.ok && (res.status >= 500 || res.status === 401)) {
            syncService.queueTeamSync(newTeam, 'create');
          }
        })
        .catch(() => {
          syncService.queueTeamSync(newTeam, 'create');
        });
    } else {
      syncService.queueTeamSync(newTeam, 'create');
    }

    return newTeam;
  }
  public updateTeam(teamId: string, params: Partial<TournamentTeam>): TournamentTeam {
    const idx = this.teams.findIndex((t) => t.id === teamId);
    if (idx === -1) throw new Error('Team not found');

    const current = this.teams[idx];
    const user = authService.getUser();
    if (user) {
      checkEngineAuthorization(current, user, 'Team');
    }

    if (params.name) {
      const candidateName = params.name.trim();
      if (isDuplicateTeamName(candidateName, this.teams, {
        tournamentId: current.tournamentId,
        leagueId: current.leagueId,
        boardId: current.boardId,
      }, teamId)) {
        throw new Error(DUPLICATE_ERROR_MESSAGE);
      }
    }

    const updated: TournamentTeam = {
      ...current,
      ...params,
      updatedAt: new Date().toISOString(),
    };

    this.teams[idx] = updated;
    this.persist();

    if (this.isOnline) {
      fetch(`/api/teams/${teamId}`, {
        method: 'PUT',
        headers: authService.getAuthHeaders(true),
        credentials: 'same-origin',
        body: JSON.stringify(updated),
      })
        .then((res) => {
          if (!res.ok && (res.status >= 500 || res.status === 401 || res.status === 404)) {
            syncService.queueTeamSync(updated, 'update');
          }
        })
        .catch(() => {
          syncService.queueTeamSync(updated, 'update');
        });
    } else {
      syncService.queueTeamSync(updated, 'update');
    }

    return updated;
  }

  public deleteTeam(teamId: string): boolean {
    const current = this.getTeam(teamId);
    if (!current) return false;

    const user = authService.getUser();
    if (user) {
      checkEngineAuthorization(current, user, 'Team');
    }

    // Safe Archive: check if team has matches
    const hasMatches = this.matches.some(
      (m) => m.teamA?.teamId === teamId || m.teamB?.teamId === teamId
    );

    if (hasMatches) {
      current.status = 'DEACTIVE';
      current.isArchived = true;
      current.updatedAt = new Date().toISOString();
      this.persist();
      syncService.queueTeamSync(current, 'update');
      return true;
    }

    this.teams = this.teams.filter((t) => t.id !== teamId);
    this.persist();

    if (this.isOnline) {
      fetch(`/api/teams/${teamId}`, {
        method: 'DELETE',
        headers: authService.getAuthHeaders(false),
        credentials: 'same-origin',
      })
        .then((res) => {
          if (!res.ok && (res.status >= 500 || res.status === 401)) {
            syncService.queueApiMutation({
              method: 'DELETE',
              url: `/api/teams/${encodeURIComponent(teamId)}`,
              dedupeKey: `delete_team_${teamId}`,
            });
          }
        })
        .catch(() => {
          syncService.queueApiMutation({
            method: 'DELETE',
            url: `/api/teams/${encodeURIComponent(teamId)}`,
            dedupeKey: `delete_team_${teamId}`,
          });
        });
    } else {
      syncService.queueApiMutation({
        method: 'DELETE',
        url: `/api/teams/${encodeURIComponent(teamId)}`,
        dedupeKey: `delete_team_${teamId}`,
      });
    }

    return true;
  }

  public generateTournamentFixtures(tournamentId: string, format: 'Round Robin' | 'Knockout' = 'Round Robin'): CricketMatch[] {
    const tourn = this.getTournament(tournamentId);
    if (!tourn) throw new Error('Tournament not found');
    const teamsInTourn = this.teams.filter((t) => tourn.teamIds.includes(t.id));
    if (teamsInTourn.length < 2) {
      throw new Error('Need at least 2 teams to generate fixtures');
    }

    const createdFixtures: CricketMatch[] = [];
    let matchCounter = this.matches.filter((m) => m.tournamentId === tournamentId).length + 1;

    if (format === 'Round Robin') {
      for (let i = 0; i < teamsInTourn.length; i++) {
        for (let j = i + 1; j < teamsInTourn.length; j++) {
          const tA = teamsInTourn[i];
          const tB = teamsInTourn[j];
          const fixture = this.createSingleMatch({
            tournamentId: tourn.id,
            tournamentName: tourn.name,
            teamAId: tA.id,
            teamBId: tB.id,
            matchTitle: `Match ${matchCounter}: ${tA.name} vs ${tB.name}`,
            venue: tourn.venueCity || 'Academy Ground',
            date: tourn.startDate,
            time: '14:00 PKT',
            format: tourn.format as any,
            totalOvers: tourn.rules.totalOvers,
            maxOversPerBowler: tourn.rules.maxOversPerBowler,
            ballType: tourn.ballType as any,
            teamAName: tA.name,
            teamBName: tB.name,
            teamAShort: tA.shortName,
            teamBShort: tB.shortName,
            rules: tourn.rules,
          });
          createdFixtures.push(fixture);
          matchCounter++;
        }
      }
    } else {
      // Knockout pairs
      for (let i = 0; i < teamsInTourn.length; i += 2) {
        if (i + 1 < teamsInTourn.length) {
          const tA = teamsInTourn[i];
          const tB = teamsInTourn[i + 1];
          const fixture = this.createSingleMatch({
            tournamentId: tourn.id,
            tournamentName: tourn.name,
            teamAId: tA.id,
            teamBId: tB.id,
            matchTitle: `Knockout Fixture: ${tA.name} vs ${tB.name}`,
            venue: tourn.venueCity || 'Academy Ground',
            date: tourn.startDate,
            time: '14:00 PKT',
            format: tourn.format as any,
            totalOvers: tourn.rules.totalOvers,
            maxOversPerBowler: tourn.rules.maxOversPerBowler,
            ballType: tourn.ballType as any,
            teamAName: tA.name,
            teamBName: tB.name,
            teamAShort: tA.shortName,
            teamBShort: tB.shortName,
            rules: tourn.rules,
          });
          createdFixtures.push(fixture);
        }
      }
    }

    return createdFixtures;
  }

  // ======================== COMPETITION STRUCTURE & POOL ENGINE ========================
  public updateTournamentStructure(
    tournamentId: string,
    structure: CompetitionStructure,
    pools?: TournamentPool[],
    qualifiersPerPool: number = 2
  ): Tournament {
    const tournament = this.getTournament(tournamentId);
    if (!tournament) throw new Error('Tournament not found');

    checkEngineAuthorization(tournament, authService.getUser(), 'Tournament Competition Structure');

    tournament.competitionStructure = structure;
    tournament.pools = pools;
    tournament.qualifiersPerPool = qualifiersPerPool;

    this.persist();
    if (this.isOnline) {
      fetch(`/api/tournaments/${tournamentId}`, {
        method: 'PUT',
        headers: authService.getAuthHeaders(true),
        credentials: 'same-origin',
        body: JSON.stringify({ competitionStructure: structure, pools, qualifiersPerPool }),
      })
        .then((res) => {
          if (!res.ok && (res.status >= 500 || res.status === 401 || res.status === 404)) {
            syncService.queueTournamentSync(tournament, 'update');
          }
        })
        .catch(() => {
          syncService.queueTournamentSync(tournament, 'update');
        });
    } else {
      syncService.queueTournamentSync(tournament, 'update');
    }
    return tournament;
  }

  public generatePoolFixtures(tournamentId: string, customPools?: TournamentPool[]): CricketMatch[] {
    const tourn = this.getTournament(tournamentId);
    if (!tourn) throw new Error('Tournament not found');

    const poolsToUse = customPools || tourn.pools || [];
    if (poolsToUse.length === 0) {
      throw new Error('No pools defined for this tournament.');
    }

    const createdFixtures: CricketMatch[] = [];
    let matchCounter = this.matches.filter((m) => m.tournamentId === tournamentId).length + 1;

    poolsToUse.forEach((pool) => {
      const poolTeams = this.teams.filter((t) => pool.teamIds.includes(t.id));
      for (let i = 0; i < poolTeams.length; i++) {
        for (let j = i + 1; j < poolTeams.length; j++) {
          const tA = poolTeams[i];
          const tB = poolTeams[j];
          const fixture = this.createSingleMatch({
            tournamentId: tourn.id,
            tournamentName: tourn.name,
            teamAId: tA.id,
            teamBId: tB.id,
            matchTitle: `[${pool.name}] Match ${matchCounter}: ${tA.name} vs ${tB.name}`,
            venue: tourn.venueCity || 'Stadium Ground',
            date: tourn.startDate,
            time: '14:00 PKT',
            format: tourn.format as any,
            totalOvers: tourn.rules.totalOvers,
            maxOversPerBowler: tourn.rules.maxOversPerBowler,
            ballType: tourn.ballType as any,
            teamAName: tA.name,
            teamBName: tB.name,
            teamAShort: tA.shortName,
            teamBShort: tB.shortName,
            rules: tourn.rules,
          });
          fixture.stage = 'Pool Stage';
          fixture.poolId = pool.id;
          fixture.poolName = pool.name;
          createdFixtures.push(fixture);
          matchCounter++;
        }
      }
    });

    const user = authService.getUser();
    if (user) {
      tourn.auditLogs = tourn.auditLogs || [];
      tourn.auditLogs.unshift(
        tournamentFormulaService.createAuditLogEntry({
          tournamentId: tourn.id,
          action: 'FIXTURES_GENERATED',
          user,
          reason: `Generated ${createdFixtures.length} intra-pool fixtures across ${poolsToUse.length} pools.`,
        })
      );
    }

    this.persist();
    return createdFixtures;
  }

  public getPoolStandings(tournamentId: string, poolId: string): TournamentTeam[] {
    const tournament = this.getTournament(tournamentId);
    if (!tournament || !tournament.pools) return [];
    const pool = tournament.pools.find((p) => p.id === poolId);
    if (!pool) return [];

    const poolTeamRecords = this.getTeams().filter((tt) => pool.teamIds.includes(tt.id));
    // Sort pool team records by Points desc, then NRR desc, then wins desc
    return poolTeamRecords.sort((a, b) => {
      if (b.stats.points !== a.stats.points) return b.stats.points - a.stats.points;
      if (b.stats.netRunRate !== a.stats.netRunRate) return b.stats.netRunRate - a.stats.netRunRate;
      return b.stats.matchesWon - a.stats.matchesWon;
    });
  }

  public generateKnockoutBracketFromPools(tournamentId: string): CricketMatch[] {
    const tourn = this.getTournament(tournamentId);
    if (!tourn) throw new Error('Tournament not found');

    if (!tourn.pools || tourn.pools.length < 2) {
      throw new Error('Knockout bracket generation requires at least 2 configured pools.');
    }

    const formulaId = tourn.formulaId || 'FORMULA_2_QF';
    tourn.formulaId = formulaId;
    tourn.formulaName = tourn.formulaName || tournamentFormulaService.getFormula(formulaId).name;

    // Ensure pairings are generated
    if (!tourn.crossPoolPairings || tourn.crossPoolPairings.length === 0) {
      tourn.crossPoolPairings = tournamentFormulaService.generateDefaultCrossPoolPairings(
        tourn.pools,
        formulaId
      );
    }

    // Try resolving initial pool standings if available
    this.advanceTournamentProgression(tournamentId);

    const pairings = tourn.crossPoolPairings;
    const fixtures: CricketMatch[] = [];

    pairings.forEach((pairing) => {
      // Resolve team names / placeholders
      let teamAName = pairing.slotA.teamName || `${pairing.slotA.code || 'Team A'}`;
      let teamBName = pairing.slotB.teamName || `${pairing.slotB.code || 'Team B'}`;

      let teamAShort = 'TBD';
      let teamBShort = 'TBD';

      if (pairing.slotA.teamId) {
        const teamObj = this.getTeam(pairing.slotA.teamId);
        if (teamObj) {
          teamAName = teamObj.name;
          teamAShort = teamObj.shortName;
        }
      }
      if (pairing.slotB.teamId) {
        const teamObj = this.getTeam(pairing.slotB.teamId);
        if (teamObj) {
          teamBName = teamObj.name;
          teamBShort = teamObj.shortName;
        }
      }

      // Check if match already exists for this pairing
      let existingMatch = pairing.matchId ? this.getMatch(pairing.matchId) : null;
      if (!existingMatch) {
        existingMatch = this.matches.find(
          (m) => m.tournamentId === tournamentId && m.pairingId === pairing.id
        );
      }

      if (existingMatch) {
        fixtures.push(existingMatch);
        pairing.matchId = existingMatch.id;
        return;
      }

      const knockoutRoundMap: Record<KnockoutStageName, 'PRE_QF' | 'QF' | 'SF' | 'FINAL'> = {
        'Pre-Quarter Final': 'PRE_QF',
        'Quarter Final': 'QF',
        'Semi Final': 'SF',
        'Final': 'FINAL',
      };

      const match = this.createSingleMatch({
        tournamentId: tourn.id,
        tournamentName: tourn.name,
        teamAId: pairing.slotA.teamId,
        teamBId: pairing.slotB.teamId,
        matchTitle: `${pairing.matchTitle}: ${teamAName} vs ${teamBName}`,
        venue: tourn.venueCity || 'Championship Arena',
        date: tourn.endDate,
        time: '16:00 PKT',
        format: tourn.format as any,
        totalOvers: tourn.rules.totalOvers,
        maxOversPerBowler: tourn.rules.maxOversPerBowler,
        ballType: tourn.ballType as any,
        teamAName,
        teamBName,
        teamAShort,
        teamBShort,
        rules: tourn.rules,
      });

      match.stage = pairing.stage;
      match.knockoutRound = knockoutRoundMap[pairing.stage] || 'QF';
      match.pairingId = pairing.id;
      match.slotACode = pairing.slotA.code;
      match.slotBCode = pairing.slotB.code;

      pairing.matchId = match.id;
      fixtures.push(match);
    });

    // Populate backward compatible knockoutMatches
    tourn.knockoutMatches = pairings.map((p) => ({
      matchId: p.matchId || '',
      round: (p.stage === 'Pre-Quarter Final' ? 'Round of 16' : p.stage === 'Quarter Final' ? 'Quarter-Final' : p.stage === 'Semi Final' ? 'Semi-Final' : 'Final') as any,
      matchNumber: p.matchNumber,
      stageName: p.matchTitle,
    }));

    const user = authService.getUser();
    if (user) {
      tourn.auditLogs = tourn.auditLogs || [];
      tourn.auditLogs.unshift(
        tournamentFormulaService.createAuditLogEntry({
          tournamentId: tourn.id,
          action: 'FIXTURES_GENERATED',
          user,
          reason: `Generated knockout bracket with ${fixtures.length} matches under ${tourn.formulaName || formulaId}.`,
        })
      );
    }

    this.persist();
    return fixtures;
  }

  // ======================== AUTOMATIC PROGRESSION & FORMULA ADVANCEMENT ========================
  public advanceTournamentProgression(tournamentId: string): { updatedMatchesCount: number; progressionNotes: string[] } {
    const tourn = this.getTournament(tournamentId);
    if (!tourn) return { updatedMatchesCount: 0, progressionNotes: [] };

    const pairings = tourn.crossPoolPairings || [];
    if (pairings.length === 0) return { updatedMatchesCount: 0, progressionNotes: [] };

    let updatedCount = 0;
    const notes: string[] = [];

    // Step 1: Resolve Pool Standings into first knockout stage slots
    if (tourn.pools && tourn.pools.length > 0) {
      tourn.pools.forEach((pool, pIdx) => {
        const poolStandings = this.getPoolStandings(tournamentId, pool.id);
        const poolLetter =
          pool.name.replace(/[^A-Za-z0-9]/g, '').slice(-1).toUpperCase() ||
          String.fromCharCode(65 + pIdx);

        poolStandings.forEach((team, rankIdx) => {
          const rank = rankIdx + 1;
          const codeCandidate = `${poolLetter}${rank}`;

          pairings.forEach((pairing) => {
            // Check Slot A
            if (
              pairing.slotA.code === codeCandidate ||
              (pairing.slotA.poolId === pool.id && pairing.slotA.rank === rank)
            ) {
              if (pairing.slotA.teamId !== team.id) {
                pairing.slotA.teamId = team.id;
                pairing.slotA.teamName = team.name;
                pairing.slotA.poolId = pool.id;
                pairing.slotA.rank = rank;

                if (pairing.matchId) {
                  const m = this.getMatch(pairing.matchId);
                  if (m && m.status === 'Fixture') {
                    m.teamA.teamId = team.id;
                    m.teamA.teamName = team.name;
                    m.teamA.shortName = team.shortName;
                    m.teamA.logo = team.logo;
                    updatedCount++;
                    notes.push(`Advanced ${team.name} (${codeCandidate}) into ${pairing.matchTitle} Slot A`);
                  }
                }
              }
            }

            // Check Slot B
            if (
              pairing.slotB.code === codeCandidate ||
              (pairing.slotB.poolId === pool.id && pairing.slotB.rank === rank)
            ) {
              if (pairing.slotB.teamId !== team.id) {
                pairing.slotB.teamId = team.id;
                pairing.slotB.teamName = team.name;
                pairing.slotB.poolId = pool.id;
                pairing.slotB.rank = rank;

                if (pairing.matchId) {
                  const m = this.getMatch(pairing.matchId);
                  if (m && m.status === 'Fixture') {
                    m.teamB.teamId = team.id;
                    m.teamB.teamName = team.name;
                    m.teamB.shortName = team.shortName;
                    m.teamB.logo = team.logo;
                    updatedCount++;
                    notes.push(`Advanced ${team.name} (${codeCandidate}) into ${pairing.matchTitle} Slot B`);
                  }
                }
              }
            }

            // Sync match title if match exists
            if (pairing.matchId) {
              const m = this.getMatch(pairing.matchId);
              if (m && m.status === 'Fixture' && pairing.slotA.teamName && pairing.slotB.teamName) {
                m.matchTitle = `${pairing.matchTitle}: ${pairing.slotA.teamName} vs ${pairing.slotB.teamName}`;
              }
            }
          });
        });
      });
    }

    // Step 2: Cascade Knockout Match Winners to subsequent rounds
    pairings.forEach((pairing) => {
      if (!pairing.winnerAdvancesTo || !pairing.matchId) return;

      const completedMatch = this.getMatch(pairing.matchId);
      if (
        completedMatch &&
        completedMatch.status === 'Completed' &&
        completedMatch.result &&
        completedMatch.result.winnerTeamId
      ) {
        const winnerTeam = this.getTeam(completedMatch.result.winnerTeamId);
        if (!winnerTeam) return;

        // Target pairing
        const targetPairing = pairings.find(
          (p) =>
            p.stage === pairing.winnerAdvancesTo!.stage &&
            p.matchNumber === pairing.winnerAdvancesTo!.matchNumber
        );

        if (targetPairing) {
          const slotKey = pairing.winnerAdvancesTo.slot;
          const currentTargetTeamId =
            slotKey === 'teamA' ? targetPairing.slotA.teamId : targetPairing.slotB.teamId;

          if (currentTargetTeamId !== winnerTeam.id) {
            if (slotKey === 'teamA') {
              targetPairing.slotA.teamId = winnerTeam.id;
              targetPairing.slotA.teamName = winnerTeam.name;
              targetPairing.slotA.matchId = completedMatch.id;
            } else {
              targetPairing.slotB.teamId = winnerTeam.id;
              targetPairing.slotB.teamName = winnerTeam.name;
              targetPairing.slotB.matchId = completedMatch.id;
            }

            if (targetPairing.matchId) {
              const nextFixture = this.getMatch(targetPairing.matchId);
              if (nextFixture && nextFixture.status === 'Fixture') {
                if (slotKey === 'teamA') {
                  nextFixture.teamA.teamId = winnerTeam.id;
                  nextFixture.teamA.teamName = winnerTeam.name;
                  nextFixture.teamA.shortName = winnerTeam.shortName;
                  nextFixture.teamA.logo = winnerTeam.logo;
                } else {
                  nextFixture.teamB.teamId = winnerTeam.id;
                  nextFixture.teamB.teamName = winnerTeam.name;
                  nextFixture.teamB.shortName = winnerTeam.shortName;
                  nextFixture.teamB.logo = winnerTeam.logo;
                }

                if (targetPairing.slotA.teamName && targetPairing.slotB.teamName) {
                  nextFixture.matchTitle = `${targetPairing.matchTitle}: ${targetPairing.slotA.teamName} vs ${targetPairing.slotB.teamName}`;
                }
                updatedCount++;
                notes.push(
                  `${winnerTeam.name} progressed to ${targetPairing.matchTitle} (${slotKey.toUpperCase()})`
                );
              }
            }
          }
        }
      }
    });

    if (updatedCount > 0 || notes.length > 0) {
      this.persist();
    }

    return { updatedMatchesCount: updatedCount, progressionNotes: notes };
  }

  // ======================== MANUAL OVERRIDE SYSTEM ========================
  public manualOverrideKnockoutPairing(params: {
    tournamentId: string;
    pairingId: string;
    newTeamAId?: string;
    newTeamBId?: string;
    reason: string;
    user: UserAccount;
  }): void {
    const tourn = this.getTournament(params.tournamentId);
    if (!tourn) throw new Error('Tournament not found');

    const userRole = params.user.role;
    const isAuthorized =
      userRole === 'admin' ||
      userRole === 'super_admin' ||
      userRole === 'board_admin' ||
      userRole === 'organizer' ||
      params.user.id === tourn.ownerId ||
      params.user.id === tourn.createdBy;

    if (!isAuthorized) {
      throw new Error('Unauthorized: Only an authorized Board Official or Administrator can perform manual tournament overrides.');
    }

    if (!params.reason || !params.reason.trim()) {
      throw new Error('A detailed justification / reason is mandatory for manual overrides.');
    }

    const pairings = tourn.crossPoolPairings || [];
    const pairing = pairings.find((p) => p.id === params.pairingId);
    if (!pairing) throw new Error('Knockout pairing not found');

    const prevTeamA = pairing.slotA.teamName || pairing.slotA.code;
    const prevTeamB = pairing.slotB.teamName || pairing.slotB.code;

    pairing.manualOverride = {
      isOverridden: true,
      overriddenByUserId: params.user.id,
      overriddenByUserName: params.user.name,
      overriddenAt: new Date().toISOString(),
      reason: params.reason.trim(),
      originalTeamAId: pairing.slotA.teamId,
      originalTeamBId: pairing.slotB.teamId,
    };

    if (params.newTeamAId) {
      const teamA = this.getTeam(params.newTeamAId);
      if (teamA) {
        pairing.slotA.teamId = teamA.id;
        pairing.slotA.teamName = teamA.name;
      }
    }

    if (params.newTeamBId) {
      const teamB = this.getTeam(params.newTeamBId);
      if (teamB) {
        pairing.slotB.teamId = teamB.id;
        pairing.slotB.teamName = teamB.name;
      }
    }

    if (pairing.matchId) {
      const match = this.getMatch(pairing.matchId);
      if (match) {
        if (params.newTeamAId) {
          const teamA = this.getTeam(params.newTeamAId);
          if (teamA) {
            match.teamA.teamId = teamA.id;
            match.teamA.teamName = teamA.name;
            match.teamA.shortName = teamA.shortName;
            match.teamA.logo = teamA.logo;
          }
        }
        if (params.newTeamBId) {
          const teamB = this.getTeam(params.newTeamBId);
          if (teamB) {
            match.teamB.teamId = teamB.id;
            match.teamB.teamName = teamB.name;
            match.teamB.shortName = teamB.shortName;
            match.teamB.logo = teamB.logo;
          }
        }
        match.matchTitle = `${pairing.matchTitle}: ${pairing.slotA.teamName || pairing.slotA.code} vs ${pairing.slotB.teamName || pairing.slotB.code}`;
      }
    }

    tourn.auditLogs = tourn.auditLogs || [];
    tourn.auditLogs.unshift(
      tournamentFormulaService.createAuditLogEntry({
        tournamentId: tourn.id,
        action: 'MANUAL_OVERRIDE_PAIRING',
        user: params.user,
        reason: params.reason,
        details: {
          pairingId: pairing.id,
          stage: pairing.stage,
          matchTitle: pairing.matchTitle,
          previousTeamA: prevTeamA,
          previousTeamB: prevTeamB,
          newTeamA: pairing.slotA.teamName,
          newTeamB: pairing.slotB.teamName,
        },
      })
    );

    this.persist();
  }

  // ======================== ADMIN LOCK OVERRIDE ========================
  public unlockTournamentFormula(params: {
    tournamentId: string;
    reason: string;
    user: UserAccount;
  }): void {
    const tourn = this.getTournament(params.tournamentId);
    if (!tourn) throw new Error('Tournament not found');

    if (params.user.isAppAdmin !== true && params.user.role !== 'admin' && params.user.role !== 'super_admin') {
      throw new Error('Unauthorized: Locked tournament structures can only be overridden with App Administrator privileges.');
    }

    if (!params.reason || !params.reason.trim()) {
      throw new Error('A mandatory administrative explanation is required to unlock tournament formula.');
    }

    tourn.isFormulaLocked = false;
    tourn.lockReason = undefined;

    tourn.auditLogs = tourn.auditLogs || [];
    tourn.auditLogs.unshift(
      tournamentFormulaService.createAuditLogEntry({
        tournamentId: tourn.id,
        action: 'FORMULA_LOCKED_OVERRIDE',
        user: params.user,
        reason: params.reason,
        details: {
          action: 'App Administrator unlocked competition structure for modifications',
        },
      })
    );

    this.persist();
  }

  // ======================== UPDATE TOURNAMENT FORMULA & POOLS ========================
  public updateTournamentFormulaAndPools(params: {
    tournamentId: string;
    formulaId: TournamentFormulaId;
    pools: TournamentPool[];
    crossPoolPairings?: CrossPoolPairing[];
    user: UserAccount;
    reason?: string;
  }): Tournament {
    const tourn = this.getTournament(params.tournamentId);
    if (!tourn) throw new Error('Tournament not found');

    const matches = this.matches.filter((m) => m.tournamentId === params.tournamentId);
    const lockStatus = tournamentFormulaService.checkLockStatus(tourn, matches, params.user);

    if (lockStatus.isLocked && !lockStatus.canAdminOverride) {
      throw new Error(lockStatus.lockReason || 'Tournament structure is locked because matches have already started.');
    }

    const formulaDef = tournamentFormulaService.getFormula(params.formulaId);
    tourn.formulaId = params.formulaId;
    tourn.formulaName = formulaDef.name;
    tourn.pools = params.pools;

    if (params.crossPoolPairings) {
      tourn.crossPoolPairings = params.crossPoolPairings;
    }

    tourn.auditLogs = tourn.auditLogs || [];
    tourn.auditLogs.unshift(
      tournamentFormulaService.createAuditLogEntry({
        tournamentId: tourn.id,
        action: 'POOL_STRUCTURE_MODIFIED',
        user: params.user,
        reason: params.reason || `Updated competition structure to ${formulaDef.name} with ${params.pools.length} pools.`,
        details: {
          formulaId: params.formulaId,
          poolsCount: params.pools.length,
          pairingsCount: tourn.crossPoolPairings?.length || 0,
        },
      })
    );

    this.persist();
    return tourn;
  }

  // ======================== LIVE BROADCAST OVERLAY SYSTEM ========================
  public generateBroadcastOverlayToken(
    matchId: string,
    options?: Partial<BroadcastOverlayConfig>
  ): BroadcastOverlayConfig {
    const match = this.getMatch(matchId);
    if (!match) throw new Error('Match not found');

    const currentUser = authService.getUser();
    if (currentUser && currentUser.isAppAdmin !== true && currentUser.role !== 'admin' && currentUser.role !== 'super_admin' && currentUser.id !== match.ownerId && currentUser.id !== match.createdBy) {
      throw new Error('Unauthorized: Only an Administrator or Match Owner can generate Live Broadcast URLs.');
    }

    const token = `csb_${matchId}_${Math.random().toString(36).substring(2, 8)}_${Date.now().toString(36)}`;
    const overlayConfig: BroadcastOverlayConfig = {
      enabled: true,
      token,
      layoutStyle: options?.layoutStyle || 'lower_third',
      theme: options?.theme || 'transparent',
      customTitle: options?.customTitle || match.matchTitle,
      showSponsor: options?.showSponsor ?? true,
      sponsorName: options?.sponsorName || match.tournamentName || 'CricSphere Premier',
      sponsorLogo: options?.sponsorLogo,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    match.broadcastOverlay = overlayConfig;
    match.lastUpdated = new Date().toISOString();
    this.persist({ onlyMatches: true, matchIdToSync: match.id });
    return overlayConfig;
  }

  public revokeBroadcastOverlayToken(matchId: string): BroadcastOverlayConfig {
    const match = this.getMatch(matchId);
    if (!match) throw new Error('Match not found');

    const currentUser = authService.getUser();
    if (currentUser && currentUser.isAppAdmin !== true && currentUser.role !== 'admin' && currentUser.role !== 'super_admin' && currentUser.id !== match.ownerId && currentUser.id !== match.createdBy) {
      throw new Error('Unauthorized: Only an Administrator or Match Owner can manage Live Broadcast URLs.');
    }

    // Generate fresh token and keep disabled or re-enabled
    const token = `csb_${matchId}_${Math.random().toString(36).substring(2, 8)}_${Date.now().toString(36)}`;
    const overlayConfig: BroadcastOverlayConfig = {
      enabled: false,
      token,
      layoutStyle: match.broadcastOverlay?.layoutStyle || 'lower_third',
      theme: match.broadcastOverlay?.theme || 'transparent',
      customTitle: match.matchTitle,
      showSponsor: true,
      sponsorName: match.tournamentName || 'CricSphere Premier',
      createdAt: match.broadcastOverlay?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    match.broadcastOverlay = overlayConfig;
    match.lastUpdated = new Date().toISOString();
    this.persist({ onlyMatches: true, matchIdToSync: match.id });
    return overlayConfig;
  }

  public updateBroadcastOverlayConfig(
    matchId: string,
    updates: Partial<BroadcastOverlayConfig>
  ): BroadcastOverlayConfig {
    const match = this.getMatch(matchId);
    if (!match) throw new Error('Match not found');

    const currentUser = authService.getUser();
    if (currentUser && currentUser.isAppAdmin !== true && currentUser.role !== 'admin' && currentUser.role !== 'super_admin' && currentUser.id !== match.ownerId && currentUser.id !== match.createdBy) {
      throw new Error('Unauthorized: Only an Administrator or Match Owner can configure Live Broadcast URLs.');
    }

    if (!match.broadcastOverlay) {
      return this.generateBroadcastOverlayToken(matchId, updates);
    }

    match.broadcastOverlay = {
      ...match.broadcastOverlay,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    match.lastUpdated = new Date().toISOString();
    this.persist({ onlyMatches: true, matchIdToSync: match.id });
    return match.broadcastOverlay;
  }

  public getBroadcastOverlay(matchId: string): BroadcastOverlayConfig | null {
    const match = this.getMatch(matchId);
    return match?.broadcastOverlay || null;
  }

  public updateMatchDetails(
    matchId: string,
    updates: MatchDetailsUpdate,
    actingUser?: UserAccount | null,
  ): CricketMatch {
    const match = this.getMatch(matchId);
    if (!match) {
      throw new Error('Match not found.');
    }
    const user = actingUser !== undefined ? actingUser : authService.getUser();
    if (!user) {
      throw new Error('Authentication required: Please sign in to update this match.');
    }
    if (isMatchCompleted(match) && !isAppAdminMatchUser(user)) {
      throw new Error('This match is completed and locked. Only App Admin can modify a completed match.');
    }
    const isOfficialForMatch = Boolean(
      match.boardId &&
        typeof window !== 'undefined' &&
        (window as any).__csBoardOfficialCheck?.(match.boardId, user)
    );
    if (!canManageMatch(match as any, user, isOfficialForMatch)) {
      throw new Error('Unauthorized: Only the match owner, a Board Official, or App Admin can update this match.');
    }

    const prevTeamAName = match.teamA?.teamName;
    const prevTeamBName = match.teamB?.teamName;

    if (updates.teamAName !== undefined && updates.teamAName.trim()) {
      const nextName = updates.teamAName.trim();
      match.teamA = {
        ...match.teamA,
        teamName: nextName,
        shortName:
          match.teamA.shortName && match.teamA.teamName !== nextName
            ? nextName.split(/\s+/).map((w) => w[0]).join('').slice(0, 4).toUpperCase() || match.teamA.shortName
            : match.teamA.shortName,
      };
      if (match.innings1 && (match.innings1.battingTeamId === match.teamA.teamId || match.innings1.battingTeamName === prevTeamAName)) {
        match.innings1.battingTeamName = nextName;
      }
      if (match.innings2 && (match.innings2.battingTeamId === match.teamA.teamId || match.innings2.battingTeamName === prevTeamAName)) {
        match.innings2.battingTeamName = nextName;
      }
      if (match.innings1 && (match.innings1.bowlingTeamId === match.teamA.teamId || match.innings1.bowlingTeamName === prevTeamAName)) {
        match.innings1.bowlingTeamName = nextName;
      }
      if (match.innings2 && (match.innings2.bowlingTeamId === match.teamA.teamId || match.innings2.bowlingTeamName === prevTeamAName)) {
        match.innings2.bowlingTeamName = nextName;
      }
    }

    if (updates.teamBName !== undefined && updates.teamBName.trim()) {
      const nextName = updates.teamBName.trim();
      match.teamB = {
        ...match.teamB,
        teamName: nextName,
        shortName:
          match.teamB.shortName && match.teamB.teamName !== nextName
            ? nextName.split(/\s+/).map((w) => w[0]).join('').slice(0, 4).toUpperCase() || match.teamB.shortName
            : match.teamB.shortName,
      };
      if (match.innings1 && (match.innings1.battingTeamId === match.teamB.teamId || match.innings1.battingTeamName === prevTeamBName)) {
        match.innings1.battingTeamName = nextName;
      }
      if (match.innings2 && (match.innings2.battingTeamId === match.teamB.teamId || match.innings2.battingTeamName === prevTeamBName)) {
        match.innings2.battingTeamName = nextName;
      }
      if (match.innings1 && (match.innings1.bowlingTeamId === match.teamB.teamId || match.innings1.bowlingTeamName === prevTeamBName)) {
        match.innings1.bowlingTeamName = nextName;
      }
      if (match.innings2 && (match.innings2.bowlingTeamId === match.teamB.teamId || match.innings2.bowlingTeamName === prevTeamBName)) {
        match.innings2.bowlingTeamName = nextName;
      }
    }

    if (updates.matchTitle !== undefined && updates.matchTitle.trim()) {
      match.matchTitle = updates.matchTitle.trim();
    } else if (
      (updates.teamAName && updates.teamAName.trim() !== prevTeamAName) ||
      (updates.teamBName && updates.teamBName.trim() !== prevTeamBName)
    ) {
      match.matchTitle = `${match.teamA.teamName} vs ${match.teamB.teamName}`;
    }

    if (updates.venue !== undefined) match.venue = updates.venue.trim();
    if (updates.city !== undefined) match.city = updates.city.trim();
    if (updates.date !== undefined) match.date = updates.date.trim();
    if (updates.time !== undefined) match.time = updates.time.trim();
    if (updates.scheduledDate !== undefined) match.scheduledDate = updates.scheduledDate.trim();
    if (updates.scheduledTime !== undefined) match.scheduledTime = updates.scheduledTime.trim();
    if (updates.format !== undefined) match.format = updates.format;
    if (updates.totalOvers !== undefined && Number.isFinite(updates.totalOvers) && updates.totalOvers >= 1) {
      match.totalOvers = Math.max(1, Math.round(updates.totalOvers));
    }
    if (
      updates.maxOversPerBowler !== undefined &&
      Number.isFinite(updates.maxOversPerBowler) &&
      updates.maxOversPerBowler >= 1
    ) {
      match.maxOversPerBowler = Math.max(1, Math.round(updates.maxOversPerBowler));
    }
    if (updates.ballType !== undefined) match.ballType = updates.ballType;
    if (updates.status !== undefined) match.status = updates.status;
    if (updates.statusNote !== undefined) match.statusNote = updates.statusNote.trim();

    match.lastUpdated = new Date().toISOString();
    if (isAppAdminMatchUser(user)) {
      this.matchPendingAdminOverrideIds.add(match.id);
    }
    this.persist({ onlyMatches: true, immediate: true, matchIdToSync: match.id, syncImmediately: true });
    return match;
  }

  public deleteMatch(matchId: string, actingUser?: UserAccount | null) {
    const target = this.getMatch(matchId);
    if (!target) return;

    const user = actingUser !== undefined ? actingUser : authService.getUser();
    if (!user) {
      throw new Error('Authentication required: Please sign in to delete a match.');
    }
    if (!isAppAdminMatchUser(user)) {
      throw new Error('Only App Admin can delete matches.');
    }

    if (this.syncMatchTimers.has(matchId)) {
      clearTimeout(this.syncMatchTimers.get(matchId));
      this.syncMatchTimers.delete(matchId);
    }
    this.knownServerMatchIds.delete(matchId);
    this.matchLocalDirtyAt.delete(matchId);

    const snapshot = target;
    this.matches = this.matches.filter((m) => m.id !== matchId);
    this.persist({ immediate: true });
    if (this.isOnline) {
      fetch(`/api/matches/${encodeURIComponent(matchId)}`, {
        method: 'DELETE',
        headers: authService.getAuthHeaders(false),
        credentials: 'same-origin',
      })
        .then((res) => {
          if (res.status === 403 || res.status === 401) {
            // Roll back local removal if server authoritatively rejected deletion
            if (!this.matches.some((m) => m.id === snapshot.id)) {
              this.matches = [snapshot, ...this.matches];
              this.persist({ immediate: true });
            }
            return;
          }
          if (!res.ok && res.status >= 500) {
            syncService.queueApiMutation({
              method: 'DELETE',
              url: `/api/matches/${encodeURIComponent(matchId)}`,
              dedupeKey: `delete_match_${matchId}`,
            });
          }
        })
        .catch(() => {
          syncService.queueApiMutation({
            method: 'DELETE',
            url: `/api/matches/${encodeURIComponent(matchId)}`,
            dedupeKey: `delete_match_${matchId}`,
          });
        });
    } else {
      syncService.queueApiMutation({
        method: 'DELETE',
        url: `/api/matches/${encodeURIComponent(matchId)}`,
        dedupeKey: `delete_match_${matchId}`,
      });
    }
  }

  public deleteTournament(tournamentId: string) {
    const current = this.getTournament(tournamentId);
    if (!current) return;

    const user = authService.getUser();
    if (user) {
      checkEngineAuthorization(current, user, 'Tournament');
    }

    // Safe Archive: Check if tournament has matches
    const hasMatches = this.matches.some((m) => m.tournamentId === tournamentId);
    if (hasMatches) {
      current.status = 'Archived' as any;
      current.isArchived = true;
      this.persist();
      syncService.queueTournamentSync(current, 'update');
      return;
    }

    this.tournaments = this.tournaments.filter((t) => t.id !== tournamentId);
    this.persist();
    if (this.isOnline) {
      fetch(`/api/tournaments/${tournamentId}`, {
        method: 'DELETE',
        headers: authService.getAuthHeaders(false),
        credentials: 'same-origin',
      })
        .then((res) => {
          if (!res.ok && (res.status >= 500 || res.status === 401)) {
            syncService.queueApiMutation({
              method: 'DELETE',
              url: `/api/tournaments/${encodeURIComponent(tournamentId)}`,
              dedupeKey: `delete_tournament_${tournamentId}`,
            });
          }
        })
        .catch(() => {
          syncService.queueApiMutation({
            method: 'DELETE',
            url: `/api/tournaments/${encodeURIComponent(tournamentId)}`,
            dedupeKey: `delete_tournament_${tournamentId}`,
          });
        });
    } else {
      syncService.queueApiMutation({
        method: 'DELETE',
        url: `/api/tournaments/${encodeURIComponent(tournamentId)}`,
        dedupeKey: `delete_tournament_${tournamentId}`,
      });
    }
  }

  public deleteLeague(leagueId: string) {
    const current = this.getLeague(leagueId);
    if (!current) return;

    const user = authService.getUser();
    if (user) {
      checkEngineAuthorization(current, user, 'League');
    }

    // Safe Archive: Check if league has tournaments or matches
    const hasTournaments = this.tournaments.some((t) => t.leagueId === leagueId);
    const hasMatches = this.matches.some((m) => m.leagueId === leagueId);
    if (hasTournaments || hasMatches) {
      current.status = 'Archived' as any;
      current.isArchived = true;
      this.persist();
      syncService.queueLeagueSync(current, 'update');
      return;
    }

    this.leagues = this.leagues.filter((l) => l.id !== leagueId);
    this.persist();
    if (this.isOnline) {
      fetch(`/api/leagues/${leagueId}`, {
        method: 'DELETE',
        headers: authService.getAuthHeaders(false),
        credentials: 'same-origin',
      })
        .then((res) => {
          if (!res.ok && (res.status >= 500 || res.status === 401)) {
            syncService.queueApiMutation({
              method: 'DELETE',
              url: `/api/leagues/${encodeURIComponent(leagueId)}`,
              dedupeKey: `delete_league_${leagueId}`,
            });
          }
        })
        .catch(() => {
          syncService.queueApiMutation({
            method: 'DELETE',
            url: `/api/leagues/${encodeURIComponent(leagueId)}`,
            dedupeKey: `delete_league_${leagueId}`,
          });
        });
    } else {
      syncService.queueApiMutation({
        method: 'DELETE',
        url: `/api/leagues/${encodeURIComponent(leagueId)}`,
        dedupeKey: `delete_league_${leagueId}`,
      });
    }
  }

  // ======================== WORKFLOW: SQUAD & PLAYING XI ========================
  public confirmSquad(
    matchId: string,
    teamAConfig: { playingXI: string[]; captainId: string; viceCaptainId: string; wicketkeeperId: string },
    teamBConfig: { playingXI: string[]; captainId: string; viceCaptainId: string; wicketkeeperId: string }
  ) {
    const match = this.getMatch(matchId);
    if (!match) return;

    // Enforce active status on Playing XI players
    const allPlayers = db.getState().players || [];
    const checkActive = (playerId: string) => {
      const p = allPlayers.find((pl) => pl.id === playerId);
      if (p && p.status && p.status !== 'ACTIVE') {
        throw new Error(`Player "${p.name}" cannot be selected in the Playing XI because player status is "${p.status}". Only ACTIVE players are eligible.`);
      }
    };
    teamAConfig.playingXI.forEach(checkActive);
    teamBConfig.playingXI.forEach(checkActive);

    match.teamA.playingXI = teamAConfig.playingXI;
    match.teamA.captainId = teamAConfig.captainId;
    match.teamA.viceCaptainId = teamAConfig.viceCaptainId;
    match.teamA.wicketkeeperId = teamAConfig.wicketkeeperId;
    match.teamA.substitutes = match.teamA.squadPlayerIds.filter((id) => !teamAConfig.playingXI.includes(id));
    match.teamA.isConfirmed = true;

    match.teamB.playingXI = teamBConfig.playingXI;
    match.teamB.captainId = teamBConfig.captainId;
    match.teamB.viceCaptainId = teamBConfig.viceCaptainId;
    match.teamB.wicketkeeperId = teamBConfig.wicketkeeperId;
    match.teamB.substitutes = match.teamB.squadPlayerIds.filter((id) => !teamBConfig.playingXI.includes(id));
    match.teamB.isConfirmed = true;

    match.workflowStep = 'toss';
    match.status = 'Toss';
    match.statusNote = 'Both Playing XIs confirmed. Ready for Toss.';
    match.lastUpdated = new Date().toISOString();

    this.persist({ onlyMatches: true, immediate: true, matchIdToSync: match.id, syncImmediately: true });
  }

  // ======================== WORKFLOW: TOSS ========================
  public recordToss(matchId: string, tossWinnerTeamId: string, decision: 'Bat' | 'Field') {
    const match = this.getMatch(matchId);
    if (!match) return;

    const winnerTeam = tossWinnerTeamId === match.teamA.teamId ? match.teamA : match.teamB;
    const otherTeam = tossWinnerTeamId === match.teamA.teamId ? match.teamB : match.teamA;

    match.toss = {
      winnerTeamId: tossWinnerTeamId,
      winnerTeamName: winnerTeam.teamName,
      decision,
      electedBy: winnerTeam.captainId ? `Captain ${this.getPlayerName(winnerTeam.captainId, match)}` : `${winnerTeam.teamName} Captain`,
      timestamp: new Date().toISOString(),
    };

    if (decision === 'Bat') {
      match.battingFirstTeamId = winnerTeam.teamId;
      match.battingSecondTeamId = otherTeam.teamId;
    } else {
      match.battingFirstTeamId = otherTeam.teamId;
      match.battingSecondTeamId = winnerTeam.teamId;
    }

    const battingFirstTeam = match.battingFirstTeamId === match.teamA.teamId ? match.teamA : match.teamB;
    const bowlingFirstTeam = match.battingFirstTeamId === match.teamA.teamId ? match.teamB : match.teamA;

    // Initialize 1st Innings skeleton
    match.innings1.battingTeamId = battingFirstTeam.teamId;
    match.innings1.battingTeamName = battingFirstTeam.teamName;
    match.innings1.bowlingTeamId = bowlingFirstTeam.teamId;
    match.innings1.bowlingTeamName = bowlingFirstTeam.teamName;
    match.innings1.maxOvers = match.totalOvers;

    match.workflowStep = 'openers_selection';
    match.statusNote = `${winnerTeam.teamName} won the toss and elected to ${decision.toLowerCase()} first.`;
    match.lastUpdated = new Date().toISOString();

    this.persist({ onlyMatches: true, immediate: true, matchIdToSync: match.id, syncImmediately: true });
  }

  // ======================== WORKFLOW: OPENERS SELECTION ========================
  public setOpeners(
    matchId: string,
    strikerId: string,
    nonStrikerId: string,
    openingBowlerId: string
  ) {
    const match = this.getMatch(matchId);
    if (!match) return;

    const innings = match.currentInningsNumber === 1 ? match.innings1 : match.innings2;
    if (!innings) return;

    // Validate that striker and non-striker are different
    if (strikerId === nonStrikerId) {
      throw new Error('Striker and Non-Striker must be two different players.');
    }

    const battingTeamSquad = innings.battingTeamId === match.teamA.teamId ? match.teamA : match.teamB;
    const bowlingTeamSquad = innings.bowlingTeamId === match.teamA.teamId ? match.teamA : match.teamB;

    // Auto-include match-local players in playingXI if present in squad/snapshots
    [strikerId, nonStrikerId].forEach((pid) => {
      if (!battingTeamSquad.playingXI.includes(pid)) {
        if (battingTeamSquad.squadPlayerIds?.includes(pid) || battingTeamSquad.playerSnapshots?.[pid]) {
          battingTeamSquad.playingXI.push(pid);
        }
      }
    });
    if (!bowlingTeamSquad.playingXI.includes(openingBowlerId)) {
      if (bowlingTeamSquad.squadPlayerIds?.includes(openingBowlerId) || bowlingTeamSquad.playerSnapshots?.[openingBowlerId]) {
        bowlingTeamSquad.playingXI.push(openingBowlerId);
      }
    }

    // Enforce Playing XI membership
    if (!battingTeamSquad.playingXI.includes(strikerId) || !battingTeamSquad.playingXI.includes(nonStrikerId)) {
      throw new Error('Opening batsmen must be added to the batting team.');
    }
    if (!bowlingTeamSquad.playingXI.includes(openingBowlerId)) {
      throw new Error('Opening bowler must be added to the bowling team.');
    }

    // Set batsmen
    innings.batsmen = [
      {
        playerId: strikerId,
        name: this.getPlayerName(strikerId, match),
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        strikeRate: 0,
        isStriker: true,
        isOut: false,
        battingPosition: 1,
      },
      {
        playerId: nonStrikerId,
        name: this.getPlayerName(nonStrikerId, match),
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        strikeRate: 0,
        isStriker: false,
        isOut: false,
        battingPosition: 2,
      },
    ];

    // Set bowler
    innings.bowlers = [
      {
        playerId: openingBowlerId,
        name: this.getPlayerName(openingBowlerId, match),
        overs: '0.0',
        legalBalls: 0,
        maidens: 0,
        runs: 0,
        wickets: 0,
        economy: 0,
        wides: 0,
        noBalls: 0,
        isActive: true,
      },
    ];

    innings.currentStrikerId = strikerId;
    innings.currentNonStrikerId = nonStrikerId;
    innings.currentBowlerId = openingBowlerId;

    // Set initial partnership
    innings.partnerships = [
      {
        batter1Id: strikerId,
        batter1Name: this.getPlayerName(strikerId, match),
        batter2Id: nonStrikerId,
        batter2Name: this.getPlayerName(nonStrikerId, match),
        runs: 0,
        balls: 0,
        isCurrent: true,
      },
    ];

    if (match.currentInningsNumber === 1) {
      match.workflowStep = 'innings1_live';
      match.status = 'Live';
      match.statusNote = `1st Innings underway: ${innings.battingTeamName} batting.`;
    } else {
      match.workflowStep = 'innings2_live';
      match.status = 'Live';
      match.statusNote = `2nd Innings chase underway: Target ${innings.target} runs.`;
    }

    match.lastUpdated = new Date().toISOString();
    this.persist({ onlyMatches: true, immediate: true, matchIdToSync: match.id, syncImmediately: true });
  }

  // ======================== WORKFLOW: JUMP TO 2ND INNINGS WITH TARGET ========================
  public startSecondInningsWithTarget(
    matchId: string,
    params: {
      targetRuns: number;
      chasingTeamSide?: 'teamA' | 'teamB';
      firstInningsWickets?: number;
      firstInningsOvers?: string;
      strikerId?: string;
      nonStrikerId?: string;
      openingBowlerId?: string;
    },
    options?: { skipPersistAndSync?: boolean }
  ): CricketMatch | undefined {
    const idx = this.matches.findIndex((m) => m.id === matchId);
    if (idx < 0) return undefined;
    const match = this.matches[idx];

    const target = Math.round(Number(params.targetRuns));
    if (!Number.isFinite(target) || target < 1) {
      throw new Error('Please enter a valid target score (1 or more runs).');
    }

    const totalOvers = Math.max(1, Number(match.totalOvers || match.rules?.totalOvers || 20));
    const ballsPerOver = Math.max(1, Number(match.rules?.ballsPerOver || 6));

    // Determine chasing vs target-setting team
    let chasingSide: 'teamA' | 'teamB';
    if (params.chasingTeamSide === 'teamA' || params.chasingTeamSide === 'teamB') {
      chasingSide = params.chasingTeamSide;
    } else if (match.battingFirstTeamId) {
      chasingSide = match.battingFirstTeamId === match.teamA.teamId ? 'teamB' : 'teamA';
    } else {
      chasingSide = 'teamB';
    }

    const chasingSquad = chasingSide === 'teamA' ? match.teamA : match.teamB;
    const targetSettingSquad = chasingSide === 'teamA' ? match.teamB : match.teamA;

    const firstInnRuns = Math.max(0, target - 1);
    const maxWickets = Math.max(1, (match.rules?.playingXISize || 11) - 1);
    const rawWkts = params.firstInningsWickets;
    const firstInnWickets =
      rawWkts !== undefined && rawWkts !== null && Number.isFinite(Number(rawWkts))
        ? Math.min(maxWickets, Math.max(0, Math.round(Number(rawWkts))))
        : 0;

    // Parse optional 1st innings overs (e.g. "10", "8.4", or empty -> full match overs)
    let oversBowled = `${totalOvers}.0`;
    let legalBallsBowled = totalOvers * ballsPerOver;
    const trimmedOvers = typeof params.firstInningsOvers === 'string' ? params.firstInningsOvers.trim() : '';
    if (trimmedOvers) {
      const parsed = trimmedOvers.match(/^(\d+)(?:\.(\d+))?$/);
      if (parsed) {
        const whole = Math.max(0, Math.min(totalOvers, parseInt(parsed[1], 10)));
        const remBalls = parsed[2] ? Math.min(ballsPerOver - 1, Math.max(0, parseInt(parsed[2][0], 10))) : 0;
        const clampedBalls = whole >= totalOvers ? 0 : remBalls;
        oversBowled = `${whole}.${clampedBalls}`;
        legalBallsBowled = whole * ballsPerOver + clampedBalls;
      }
    }

    match.battingFirstTeamId = targetSettingSquad.teamId;
    match.battingSecondTeamId = chasingSquad.teamId;
    match.teamA.isConfirmed = true;
    match.teamB.isConfirmed = true;

    if (!match.toss) {
      match.toss = {
        winnerTeamId: targetSettingSquad.teamId,
        winnerTeamName: targetSettingSquad.teamName,
        decision: 'Bat',
        electedBy: 'Manual Target Setup',
        timestamp: new Date().toISOString(),
      };
    }

    match.innings1 = {
      id: match.innings1?.id || `inn-${match.id}-1`,
      inningsNumber: 1,
      battingTeamId: targetSettingSquad.teamId,
      battingTeamName: targetSettingSquad.teamName,
      bowlingTeamId: chasingSquad.teamId,
      bowlingTeamName: chasingSquad.teamName,
      totalRuns: firstInnRuns,
      wickets: firstInnWickets,
      oversBowled,
      legalBallsBowled,
      maxOvers: totalOvers,
      isCompleted: true,
      manualTargetOnly: true,
      extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalty: 0, total: 0 },
      batsmen: [],
      bowlers: [],
      balls: [],
      fallOfWickets: [],
      partnerships: [],
      currentStrikerId: '',
      currentNonStrikerId: '',
      currentBowlerId: '',
    };

    match.innings2 = {
      id: `inn-${match.id}-2`,
      inningsNumber: 2,
      battingTeamId: chasingSquad.teamId,
      battingTeamName: chasingSquad.teamName,
      bowlingTeamId: targetSettingSquad.teamId,
      bowlingTeamName: targetSettingSquad.teamName,
      totalRuns: 0,
      wickets: 0,
      oversBowled: '0.0',
      legalBallsBowled: 0,
      maxOvers: totalOvers,
      isCompleted: false,
      target,
      extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalty: 0, total: 0 },
      batsmen: [],
      bowlers: [],
      balls: [],
      fallOfWickets: [],
      partnerships: [],
      currentStrikerId: '',
      currentNonStrikerId: '',
      currentBowlerId: '',
    };

    match.currentInningsNumber = 2;
    match.workflowStep = 'innings_break';
    match.status = 'Innings Break';
    match.statusNote = `Target ${target} runs set (${targetSettingSquad.teamName} ${firstInnRuns}/${firstInnWickets}). ${chasingSquad.teamName} to bat 2nd innings.`;
    match.lastUpdated = new Date().toISOString();

    const hasValidOpeners =
      params.strikerId &&
      params.nonStrikerId &&
      params.openingBowlerId &&
      params.strikerId !== params.nonStrikerId;

    if (hasValidOpeners) {
      const battingSquad = chasingSquad;
      const bowlingSquad = targetSettingSquad;
      [params.strikerId!, params.nonStrikerId!].forEach((pid) => {
        if (!battingSquad.playingXI.includes(pid) && (battingSquad.squadPlayerIds?.includes(pid) || battingSquad.playerSnapshots?.[pid])) {
          battingSquad.playingXI.push(pid);
        }
      });
      if (!bowlingSquad.playingXI.includes(params.openingBowlerId!) && (bowlingSquad.squadPlayerIds?.includes(params.openingBowlerId!) || bowlingSquad.playerSnapshots?.[params.openingBowlerId!])) {
        bowlingSquad.playingXI.push(params.openingBowlerId!);
      }
      const strikerName = this.getPlayerName(params.strikerId!, match);
      const nonStrikerName = this.getPlayerName(params.nonStrikerId!, match);
      const bowlerName = this.getPlayerName(params.openingBowlerId!, match);
      match.innings2.batsmen = [
        {
          playerId: params.strikerId!,
          name: strikerName,
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          strikeRate: 0,
          isStriker: true,
          isOut: false,
          battingPosition: 1,
        },
        {
          playerId: params.nonStrikerId!,
          name: nonStrikerName,
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          strikeRate: 0,
          isStriker: false,
          isOut: false,
          battingPosition: 2,
        },
      ];
      match.innings2.bowlers = [
        {
          playerId: params.openingBowlerId!,
          name: bowlerName,
          overs: '0.0',
          legalBalls: 0,
          maidens: 0,
          runs: 0,
          wickets: 0,
          economy: 0,
          wides: 0,
          noBalls: 0,
          isActive: true,
        },
      ];
      match.innings2.currentStrikerId = params.strikerId!;
      match.innings2.currentNonStrikerId = params.nonStrikerId!;
      match.innings2.currentBowlerId = params.openingBowlerId!;
      match.innings2.partnerships = [
        {
          batter1Id: params.strikerId!,
          batter1Name: strikerName,
          batter2Id: params.nonStrikerId!,
          batter2Name: nonStrikerName,
          runs: 0,
          balls: 0,
          isCurrent: true,
        },
      ];
      match.workflowStep = 'innings2_live';
      match.status = 'Live';
      match.statusNote = `2nd Innings chase underway: ${chasingSquad.teamName} need ${target} runs.`;
    }

    if (!options?.skipPersistAndSync) {
      this.matchLocalDirtyAt.set(match.id, Date.now());
      this.persist({ onlyMatches: true, immediate: true, matchIdToSync: match.id, syncImmediately: true });
    }
    return this.getMatch(match.id);
  }

  // ======================== LIVE BALL-BY-BALL SCORING ENGINE ========================
  public recordBall(matchId: string, input: BallInput): CricketMatch | undefined {
    const match = this.getMatch(matchId);
    if (!match) return undefined;

    const innings = match.currentInningsNumber === 1 ? match.innings1 : match.innings2;
    if (!innings || innings.isCompleted) return match;

    const striker = innings.batsmen.find((b) => b.playerId === innings.currentStrikerId);
    const nonStriker = innings.batsmen.find((b) => b.playerId === innings.currentNonStrikerId);
    const bowler = innings.bowlers.find((b) => b.playerId === innings.currentBowlerId);

    if (!striker || !nonStriker || !bowler) {
      throw new Error('Active striker, non-striker, or bowler not found. Please select them first.');
    }

    // Normalize and decompose delivery into authoritative components
    const norm = normalizeDeliveryComponents(input, match.rules);

    // Validate wicket dismissal against MCC Law (Law 21.18 for No Ball, Law 22.17 for Wide)
    if (input.isWicket && input.wicketDetails?.type) {
      const val = validateWicketDismissal(norm.deliveryType, input.wicketDetails.type);
      if (!val.valid) {
        throw new Error(val.error);
      }
    }

    // Construct commentary
    let commentary = input.customCommentary;
    if (!commentary) {
      commentary = generateAuthoritativeCommentary({
        norm,
        strikerName: striker.name,
        bowlerName: bowler.name,
        isWicket: !!input.isWicket,
        wicketType: input.wicketDetails?.type,
        outPlayerName: input.wicketDetails?.outPlayerName || striker.name,
      });
      if (input.shotZone && norm.batterRuns > 0) {
        commentary = `${commentary.replace(/\.$/, '')} toward ${input.shotZone}.`;
      }
    }

    // Determine current over and ball counts
    const ballsPerOver = match.rules.ballsPerOver || 6;
    const currentLegalBalls = innings.legalBallsBowled;
    const isLegal = !!norm.legalDelivery;
    const overNumber = Math.floor(currentLegalBalls / ballsPerOver);
    const ballNumber = isLegal ? (currentLegalBalls % ballsPerOver) + 1 : (currentLegalBalls % ballsPerOver);
    const deliveryNumber = (innings.balls?.length || 0) + 1;

    // Prevent scoring a new over with the same bowler who just completed the previous over
    const prevBall = innings.balls?.[innings.balls.length - 1];
    if (
      norm.deliveryType !== 'PENALTY' &&
      innings.lastBallCompletedOver &&
      currentLegalBalls > 0 &&
      currentLegalBalls % ballsPerOver === 0 &&
      prevBall &&
      prevBall.bowlerId === bowler.playerId
    ) {
      throw new Error(`Over complete! Please select the next bowler instead of ${bowler.name}.`);
    }

    // Bowler maximum quota enforcement in scoring logic
    const maxOvers = match.rules?.maxOversPerBowler || match.maxOversPerBowler || Math.ceil(match.totalOvers / 5);
    const activeBowlerRecord = innings.bowlers?.find((bw) => bw.playerId === bowler.playerId);
    if (activeBowlerRecord) {
      const bowlerFullOvers = Math.floor(activeBowlerRecord.legalBalls / ballsPerOver);
      const bowlerBallsInOver = activeBowlerRecord.legalBalls % ballsPerOver;
      if (bowlerFullOvers >= maxOvers && bowlerBallsInOver === 0 && isLegal) {
        throw new Error(`Bowler ${bowler.name} has already bowled the maximum permitted limit of ${maxOvers} overs for this innings.`);
      }
    }

    const ballId = `ball-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    const ball: DetailedBall = {
      id: ballId,
      deliveryId: ballId,
      matchId,
      inningsId: innings.id || `inn-${match.id}-${match.currentInningsNumber}`,
      inningsNumber: match.currentInningsNumber,
      sequenceNumber: deliveryNumber,
      deliveryNumber,
      legalBallSequence: isLegal ? currentLegalBalls + 1 : currentLegalBalls,
      legalDelivery: isLegal,
      isLegalDelivery: isLegal,
      overNumber,
      ballNumber,
      ballNumberInOver: ballNumber,
      legalBallNumber: ballNumber,
      strikerId: striker.playerId,
      strikerName: striker.name,
      nonStrikerId: nonStriker.playerId,
      nonStrikerName: nonStriker.name,
      bowlerId: bowler.playerId,
      bowlerName: bowler.name,
      runs: norm.totalDeliveryRuns,
      batterRuns: norm.batterRuns,
      extras: norm.totalDeliveryRuns - norm.batterRuns,
      dismissedPlayerId: input.wicketDetails?.outPlayerId,

      // Authoritative Delivery Data Model
      deliveryType: norm.deliveryType,
      noBallRuns: norm.noBallRuns,
      wideRuns: norm.wideRuns,
      byeRuns: norm.byeRuns,
      legByeRuns: norm.legByeRuns,
      penaltyRuns: norm.penaltyRuns,
      totalDeliveryRuns: norm.totalDeliveryRuns,
      completedRuns: norm.completedRuns,
      boundaryType: norm.boundaryType,
      boundaryRuns: norm.boundaryRuns,
      striker: striker.name,
      nonStriker: nonStriker.name,
      bowler: bowler.name,
      strikerEndBefore: 'STRIKER_END',
      nonStrikerEndBefore: 'NON_STRIKER_END',
      strikerEndAfter: 'STRIKER_END',
      nonStrikerEndAfter: 'NON_STRIKER_END',
      wicket: !!input.isWicket,
      wicketType: input.wicketDetails?.type,

      // Compatibility & existing fields
      extraRuns: norm.extraRuns,
      extraType: norm.extraType,
      totalBallRuns: norm.totalDeliveryRuns,
      isWicket: !!input.isWicket,
      wicketDetails: input.wicketDetails,
      newBatsmanId: input.newBatsmanId,
      newBatsmanName: input.newBatsmanName,
      shotZone: input.shotZone,
      commentary,
      timestamp: new Date().toISOString(),
    };

    innings.balls.push(ball);
    innings.manualStrikeSwapped = false;

    // If a new batsman came in on a wicket
    if (input.isWicket && input.newBatsmanId && input.newBatsmanName) {
      const normalizedIncomingName = normalizeManualPlayerName(input.newBatsmanName) || input.newBatsmanName;
      const alreadyInningsBatter = innings.batsmen.find((b) => b.playerId === input.newBatsmanId);
      if (!alreadyInningsBatter) {
        innings.batsmen.push({
          playerId: input.newBatsmanId,
          name: normalizedIncomingName,
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          strikeRate: 0,
          isStriker: true,
          isOut: false,
          battingPosition: innings.batsmen.length + 1,
        });
      }
    }

    // Recalculate whole innings statistics accurately
    this.recalculateInnings(innings, match.rules, match);

    // Automatic Target & Chase detection (Innings 2)
    if (match.currentInningsNumber === 2 && innings.target) {
      if (innings.totalRuns >= innings.target) {
        innings.isCompleted = true;
        match.workflowStep = 'match_completed';
        match.status = 'Completed';

        const wicketsLost = innings.wickets;
        const marginWickets = match.rules.playingXISize - 1 - wicketsLost;
        match.result = {
          winnerTeamId: innings.battingTeamId,
          winnerTeamName: innings.battingTeamName,
          loserTeamId: innings.bowlingTeamId,
          marginType: 'wickets',
          margin: Math.max(1, marginWickets),
          summaryText: `${innings.battingTeamName} won by ${Math.max(1, marginWickets)} wickets!`,
          playerOfTheMatchId: striker.playerId,
          playerOfTheMatchName: striker.name,
          confirmedByAdmin: false,
        };
        match.statusNote = match.result.summaryText;
        this.updateTournamentPoints(match);
        this.updatePlayerCareerStats(match);
        this.persist({ onlyMatches: true, matchIdToSync: match.id, event: { type: 'BALL_SCORED', matchId: match.id, ball } });
        return match;
      }
    }

    // Check All Out: 10 wickets (or playingXISize - 1)
    const maxWickets = match.rules.playingXISize - 1;
    if (innings.wickets >= maxWickets) {
      this.handleInningsEnd(match);
      return match;
    }

    // Check Maximum Overs completed
    const maxLegalBalls = match.totalOvers * ballsPerOver;
    if (innings.legalBallsBowled >= maxLegalBalls) {
      this.handleInningsEnd(match);
      return match;
    }

    match.isOverComplete = !!innings.lastBallCompletedOver;
    match.lastUpdated = new Date().toISOString();
    this.persist({ onlyMatches: true, matchIdToSync: match.id, event: { type: 'BALL_SCORED', matchId: match.id, ball } });
    return match;
  }

  // ======================== END INNINGS & TRANSITIONS ========================
  private handleInningsEnd(match: CricketMatch) {
    if (match.currentInningsNumber === 1) {
      match.innings1.isCompleted = true;
      match.currentInningsNumber = 2;
      match.workflowStep = 'innings_break';
      match.status = 'Innings Break';

      const target = match.innings1.totalRuns + 1;
      match.statusNote = `Innings Break: ${match.innings1.battingTeamName} scored ${match.innings1.totalRuns}/${match.innings1.wickets}. Target for ${match.innings1.bowlingTeamName} is ${target} runs.`;

      // Initialize Innings 2 skeleton
      const teamAIsBattingFirst = match.battingFirstTeamId === match.teamA.teamId;
      const battingSecondSquad = teamAIsBattingFirst ? match.teamB : match.teamA;
      const bowlingSecondSquad = teamAIsBattingFirst ? match.teamA : match.teamB;

      match.innings2 = {
        inningsNumber: 2,
        battingTeamId: battingSecondSquad.teamId,
        battingTeamName: battingSecondSquad.teamName,
        bowlingTeamId: bowlingSecondSquad.teamId,
        bowlingTeamName: bowlingSecondSquad.teamName,
        totalRuns: 0,
        wickets: 0,
        oversBowled: '0.0',
        legalBallsBowled: 0,
        maxOvers: match.totalOvers,
        isCompleted: false,
        target,
        extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalty: 0, total: 0 },
        batsmen: [],
        bowlers: [],
        balls: [],
        fallOfWickets: [],
        partnerships: [],
      };
    } else if (match.currentInningsNumber === 2 && match.innings2) {
      match.innings2.isCompleted = true;
      match.workflowStep = 'match_completed';
      match.status = 'Completed';

      const target = match.innings2.target || (match.innings1.totalRuns + 1);
      const runsScored2 = match.innings2.totalRuns;

      if (runsScored2 >= target) {
        const marginWickets = match.rules.playingXISize - 1 - match.innings2.wickets;
        match.result = {
          winnerTeamId: match.innings2.battingTeamId,
          winnerTeamName: match.innings2.battingTeamName,
          loserTeamId: match.innings2.bowlingTeamId,
          marginType: 'wickets',
          margin: Math.max(1, marginWickets),
          summaryText: `${match.innings2.battingTeamName} won by ${Math.max(1, marginWickets)} wickets!`,
          confirmedByAdmin: false,
        };
      } else if (runsScored2 === target - 1) {
        match.result = {
          isTie: true,
          marginType: 'tie',
          summaryText: 'Match Tied! Thrilling finish.',
          confirmedByAdmin: false,
        };
      } else {
        const marginRuns = target - 1 - runsScored2;
        match.result = {
          winnerTeamId: match.innings2.bowlingTeamId,
          winnerTeamName: match.innings2.bowlingTeamName,
          loserTeamId: match.innings2.battingTeamId,
          marginType: 'runs',
          margin: marginRuns,
          summaryText: `${match.innings2.bowlingTeamName} won by ${marginRuns} run${marginRuns > 1 ? 's' : ''}!`,
          confirmedByAdmin: false,
        };
      }

      match.statusNote = match.result.summaryText;
      this.updateTournamentPoints(match);
      this.updatePlayerCareerStats(match);
    }

    match.lastUpdated = new Date().toISOString();
    this.persist({ onlyMatches: true, immediate: true, matchIdToSync: match.id, syncImmediately: true });
  }

  // ======================== RECONCILE OVER & BOWLER COUNTS FROM BALLS ========================
  private reconcileInningsBowlingAndOvers(innings: MatchInnings, rules: CricketMatch['rules'], matchHint?: CricketMatch) {
    if (!innings || !Array.isArray(innings.balls) || innings.balls.length === 0) return;
    const ballsPerOver = rules?.ballsPerOver || 6;

    // Deduplicate bowler rows by playerId while preserving order
    const seenBowlerIds = new Set<string>();
    innings.bowlers = (innings.bowlers || []).filter((bw) => {
      if (!bw?.playerId || seenBowlerIds.has(bw.playerId)) return false;
      seenBowlerIds.add(bw.playerId);
      return true;
    });

    innings.bowlers.forEach((bw) => {
      bw.legalBalls = 0;
      bw.runs = 0;
      bw.wickets = 0;
      bw.wides = 0;
      bw.noBalls = 0;
      bw.maidens = 0;
      bw.overs = '0.0';
      bw.economy = 0;
    });

    let legalBalls = 0;
    const overStatsMap: Record<number, { legalBalls: number; bowlerId: string; runsConceded: number }> = {};

    for (let i = 0; i < innings.balls.length; i++) {
      const ball = innings.balls[i];
      const delType: DeliveryType = ball.deliveryType ||
        (ball.extraType === 'wide' ? 'WIDE' :
         ball.extraType === 'noball' ? 'NO_BALL' :
         ball.extraType === 'bye' ? 'BYE' :
         ball.extraType === 'legbye' ? 'LEG_BYE' :
         ball.extraType === 'penalty' ? 'PENALTY' :
         ball.isWicket ? 'WICKET' : 'NORMAL');

      const noBallRuns = ball.noBallRuns !== undefined ? ball.noBallRuns : (delType === 'NO_BALL' ? (ball.extraRuns || 1) : 0);
      const wideRuns = ball.wideRuns !== undefined ? ball.wideRuns : (delType === 'WIDE' ? (ball.extraRuns || 1) : 0);
      const batterRuns = (delType === 'WIDE' || delType === 'BYE' || delType === 'LEG_BYE' || delType === 'PENALTY') ? 0 : (ball.batterRuns || 0);
      const isLegal = delType !== 'WIDE' && delType !== 'NO_BALL' && delType !== 'PENALTY';

      let overNumber: number;
      let ballNumber: number;
      if (isLegal) {
        legalBalls++;
        overNumber = Math.floor((legalBalls - 1) / ballsPerOver);
        ballNumber = ((legalBalls - 1) % ballsPerOver) + 1;
      } else {
        overNumber = Math.floor(legalBalls / ballsPerOver);
        ballNumber = legalBalls % ballsPerOver;
      }

      ball.legalDelivery = isLegal;
      ball.isLegalDelivery = isLegal;
      ball.overNumber = overNumber;
      ball.ballNumber = ballNumber;
      ball.ballNumberInOver = ballNumber;
      ball.legalBallNumber = ballNumber;

      const resolvedBowlerId = ball.bowlerId || innings.currentBowlerId || 'bowler';
      let bowler = innings.bowlers.find((b) => b.playerId === resolvedBowlerId);
      if (!bowler) {
        bowler = {
          playerId: resolvedBowlerId,
          name: ball.bowlerName || this.getPlayerName(resolvedBowlerId, matchHint),
          overs: '0.0',
          legalBalls: 0,
          maidens: 0,
          runs: 0,
          wickets: 0,
          economy: 0,
          wides: 0,
          noBalls: 0,
          isActive: resolvedBowlerId === innings.currentBowlerId,
        };
        innings.bowlers.push(bowler);
      }

      if (isLegal) {
        bowler.legalBalls++;
      }
      bowler.wides += wideRuns;
      bowler.noBalls += noBallRuns;
      const bowlerChargedRuns = batterRuns + wideRuns + noBallRuns;
      bowler.runs += bowlerChargedRuns;

      if (ball.isWicket) {
        const wType = ball.wicketDetails?.type;
        if (
          wType !== 'Run Out' &&
          wType !== 'Timed Out' &&
          wType !== 'Retired Hurt' &&
          wType !== 'Retired Out' &&
          wType !== 'Obstructing the Field'
        ) {
          bowler.wickets++;
        }
      }

      if (!overStatsMap[overNumber]) {
        overStatsMap[overNumber] = { legalBalls: 0, bowlerId: bowler.playerId, runsConceded: 0 };
      }
      if (isLegal) overStatsMap[overNumber].legalBalls++;
      overStatsMap[overNumber].runsConceded += bowlerChargedRuns;
    }

    innings.legalBallsBowled = legalBalls;
    innings.oversBowled = `${Math.floor(legalBalls / ballsPerOver)}.${legalBalls % ballsPerOver}`;

    Object.values(overStatsMap).forEach((ov) => {
      if (ov.legalBalls === ballsPerOver && ov.runsConceded === 0) {
        const b = innings.bowlers.find((bw) => bw.playerId === ov.bowlerId);
        if (b) b.maidens++;
      }
    });

    innings.bowlers.forEach((bw) => {
      const o = Math.floor(bw.legalBalls / ballsPerOver);
      const b = bw.legalBalls % ballsPerOver;
      bw.overs = `${o}.${b}`;
      const totalOversDec = o + b / ballsPerOver;
      bw.economy = totalOversDec > 0 ? parseFloat((bw.runs / totalOversDec).toFixed(2)) : 0;
      bw.isActive = bw.playerId === innings.currentBowlerId;
    });

    const lastBall = innings.balls[innings.balls.length - 1];
    const completedAtEnd = !!lastBall?.legalDelivery && legalBalls > 0 && legalBalls % ballsPerOver === 0;
    innings.lastBallCompletedOver = completedAtEnd && (!innings.currentBowlerId || innings.currentBowlerId === lastBall.bowlerId);
  }

  // ======================== RECALCULATE INNINGS FROM BALLS ========================
  public recalculateInnings(innings: MatchInnings, rules: CricketMatch['rules'], matchHint?: CricketMatch) {
    const ballsPerOver = rules?.ballsPerOver || 6;
    let totalRuns = 0;
    let wickets = 0;
    let legalBalls = 0;
    const extras = { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalty: 0, total: 0 };

    // Reset batsmen stats
    innings.batsmen.forEach((b) => {
      b.runs = 0;
      b.balls = 0;
      b.fours = 0;
      b.sixes = 0;
      b.strikeRate = 0;
      b.isOut = false;
      b.dismissal = undefined;
    });

    // Deduplicate and reset bowler stats
    const seenBowlerIds = new Set<string>();
    innings.bowlers = (innings.bowlers || []).filter((bw) => {
      if (!bw?.playerId || seenBowlerIds.has(bw.playerId)) return false;
      seenBowlerIds.add(bw.playerId);
      return true;
    });

    innings.bowlers.forEach((bw) => {
      bw.legalBalls = 0;
      bw.runs = 0;
      bw.wickets = 0;
      bw.wides = 0;
      bw.noBalls = 0;
      bw.maidens = 0;
      bw.overs = '0.0';
      bw.economy = 0;
    });

    innings.fallOfWickets = [];
    innings.partnerships = [];

    // Determine initial strike from openers or first ball
    const opener1 = innings.batsmen.find((b) => b.battingPosition === 1) || innings.batsmen[0];
    const opener2 = innings.batsmen.find((b) => b.battingPosition === 2) || innings.batsmen[1];

    let currentStrikerId = innings.balls.length > 0 && innings.balls[0].strikerId
      ? innings.balls[0].strikerId
      : (opener1 ? opener1.playerId : innings.currentStrikerId);

    let currentNonStrikerId = innings.balls.length > 0 && innings.balls[0].nonStrikerId
      ? innings.balls[0].nonStrikerId
      : (opener2 ? opener2.playerId : innings.currentNonStrikerId);

    let currentPartnershipRuns = 0;
    let currentPartnershipBalls = 0;

    // Track overs for maiden calculation
    const overStatsMap: Record<number, { legalBalls: number; bowlerId: string; runsConceded: number }> = {};

    for (let i = 0; i < innings.balls.length; i++) {
      const ball = innings.balls[i];
      // Decompose delivery components if missing or legacy
      const delType: DeliveryType = ball.deliveryType ||
        (ball.extraType === 'wide' ? 'WIDE' :
         ball.extraType === 'noball' ? 'NO_BALL' :
         ball.extraType === 'bye' ? 'BYE' :
         ball.extraType === 'legbye' ? 'LEG_BYE' :
         ball.extraType === 'penalty' ? 'PENALTY' :
         ball.isWicket ? 'WICKET' : 'NORMAL');

      const noBallRuns = ball.noBallRuns !== undefined ? ball.noBallRuns : (delType === 'NO_BALL' ? (ball.extraRuns || 1) : 0);
      const wideRuns = ball.wideRuns !== undefined ? ball.wideRuns : (delType === 'WIDE' ? (ball.extraRuns || 1) : 0);
      const byeRuns = ball.byeRuns !== undefined ? ball.byeRuns : (delType === 'BYE' ? (ball.extraRuns || 1) : 0);
      const legByeRuns = ball.legByeRuns !== undefined ? ball.legByeRuns : (delType === 'LEG_BYE' ? (ball.extraRuns || 1) : 0);
      const penaltyRuns = ball.penaltyRuns !== undefined ? ball.penaltyRuns : (delType === 'PENALTY' ? (ball.extraRuns || 5) : 0);
      const batterRuns = (delType === 'WIDE' || delType === 'BYE' || delType === 'LEG_BYE' || delType === 'PENALTY') ? 0 : (ball.batterRuns || 0);
      const totalDeliveryRuns = batterRuns + noBallRuns + wideRuns + byeRuns + legByeRuns + penaltyRuns;
      const isLegal = delType !== 'WIDE' && delType !== 'NO_BALL' && delType !== 'PENALTY';

      // Authoritative separation of delivery counting concepts
      const deliveryNumber = i + 1;
      let overNumber: number;
      let ballNumber: number;
      let legalBallSequence: number;

      if (isLegal) {
        legalBalls++;
        overNumber = Math.floor((legalBalls - 1) / ballsPerOver);
        ballNumber = ((legalBalls - 1) % ballsPerOver) + 1;
        legalBallSequence = legalBalls;
      } else {
        overNumber = Math.floor(legalBalls / ballsPerOver);
        ballNumber = legalBalls % ballsPerOver;
        legalBallSequence = legalBalls;
      }

      // Ensure ball has latest normalized fields
      ball.deliveryNumber = deliveryNumber;
      ball.legalBallSequence = legalBallSequence;
      ball.legalDelivery = isLegal;
      ball.isLegalDelivery = isLegal;
      ball.overNumber = overNumber;
      ball.ballNumber = ballNumber;
      ball.ballNumberInOver = ballNumber;
      ball.legalBallNumber = ballNumber;
      ball.deliveryType = delType;
      ball.batterRuns = batterRuns;
      ball.noBallRuns = noBallRuns;
      ball.wideRuns = wideRuns;
      ball.byeRuns = byeRuns;
      ball.legByeRuns = legByeRuns;
      ball.penaltyRuns = penaltyRuns;
      ball.totalDeliveryRuns = totalDeliveryRuns;
      ball.totalBallRuns = totalDeliveryRuns;

      totalRuns += totalDeliveryRuns;

      // Extras accumulation
      extras.wides += wideRuns;
      extras.noBalls += noBallRuns;
      extras.byes += byeRuns;
      extras.legByes += legByeRuns;
      extras.penalty += penaltyRuns;
      extras.total = extras.wides + extras.noBalls + extras.byes + extras.legByes + extras.penalty;

      // Striker stats
      let striker = innings.batsmen.find((b) => b.playerId === ball.strikerId);
      if (!striker) {
        striker = {
          playerId: ball.strikerId,
          name: ball.strikerName || this.getPlayerName(ball.strikerId, matchHint),
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          strikeRate: 0,
          isStriker: true,
          isOut: false,
          battingPosition: innings.batsmen.length + 1,
        };
        innings.batsmen.push(striker);
      }

      // Striker balls faced (MCC Law: Wides do NOT count as balls faced; No Balls DO count as balls faced)
      if (delType !== 'WIDE' && ball.extraType !== 'wide') {
        striker.balls++;
      }
      striker.runs += batterRuns;
      if (batterRuns === 4) striker.fours++;
      if (batterRuns === 6) striker.sixes++;
      striker.strikeRate = striker.balls > 0 ? parseFloat(((striker.runs / striker.balls) * 100).toFixed(1)) : 0;

      // Bowler stats
      let bowler = innings.bowlers.find((b) => b.playerId === ball.bowlerId);
      if (!bowler) {
        bowler = {
          playerId: ball.bowlerId,
          name: ball.bowlerName || this.getPlayerName(ball.bowlerId, matchHint),
          overs: '0.0',
          legalBalls: 0,
          maidens: 0,
          runs: 0,
          wickets: 0,
          economy: 0,
          wides: 0,
          noBalls: 0,
          isActive: true,
        };
        innings.bowlers.push(bowler);
      }

      if (isLegal) {
        bowler.legalBalls++;
      }
      bowler.wides += wideRuns;
      bowler.noBalls += noBallRuns;

      // Bowler runs charged: Batter runs + Wide extras + No Ball extras
      // Byes, Leg Byes, and Penalty runs are NOT charged to the bowler
      const bowlerChargedRuns = batterRuns + wideRuns + noBallRuns;
      bowler.runs += bowlerChargedRuns;

      // Track bowler over runs for maiden calculation
      const currentOverIdx = ball.overNumber;
      if (!overStatsMap[currentOverIdx]) {
        overStatsMap[currentOverIdx] = { legalBalls: 0, bowlerId: bowler.playerId, runsConceded: 0 };
      }
      if (isLegal) overStatsMap[currentOverIdx].legalBalls++;
      overStatsMap[currentOverIdx].runsConceded += bowlerChargedRuns;

      // Partnership tracking
      currentPartnershipRuns += totalDeliveryRuns;
      if (delType !== 'WIDE' && ball.extraType !== 'wide') {
        currentPartnershipBalls++;
      }

      // Wickets
      if (ball.isWicket) {
        wickets++;
        const outPlayerId = ball.wicketDetails?.outPlayerId || ball.strikerId;
        const outPlayer = innings.batsmen.find((b) => b.playerId === outPlayerId);
        if (outPlayer) {
          outPlayer.isOut = true;
          const wType = ball.wicketDetails?.type || 'Bowled';
          const cleanDesc = formatDismissalLine(
            {
              type: wType,
              bowlerName: bowler.name,
              fielderName: ball.wicketDetails?.fielderName,
            },
            true
          );
          outPlayer.dismissal = {
            type: wType,
            bowlerId: bowler.playerId,
            bowlerName: bowler.name,
            fielderId: ball.wicketDetails?.fielderId,
            fielderName: ball.wicketDetails?.fielderName,
            description: cleanDesc,
          };
        }

        // Bowler credited wicket: Bowled, Caught, LBW, Stumped, Hit Wicket
        // NOT credited on Run Out, Obstructing the Field, Timed Out, Retired Hurt/Out
        const wType = ball.wicketDetails?.type;
        if (
          wType !== 'Run Out' &&
          wType !== 'Timed Out' &&
          wType !== 'Retired Hurt' &&
          wType !== 'Retired Out' &&
          wType !== 'Obstructing the Field'
        ) {
          bowler.wickets++;
        }

        // Record Fall of Wicket
        const ovs = `${Math.floor(legalBalls / ballsPerOver)}.${legalBalls % ballsPerOver}`;
        innings.fallOfWickets.push({
          wicketNumber: wickets,
          teamScore: totalRuns,
          overs: ovs,
          playerId: outPlayerId,
          playerName: outPlayer?.name || ball.strikerName,
        });

        // Record Partnership
        innings.partnerships.push({
          batter1Id: ball.strikerId,
          batter1Name: ball.strikerName,
          batter2Id: ball.nonStrikerId,
          batter2Name: ball.nonStrikerName,
          runs: currentPartnershipRuns,
          balls: currentPartnershipBalls,
          isCurrent: false,
        });

        currentPartnershipRuns = 0;
        currentPartnershipBalls = 0;

        // Add incoming batsman if provided
        if (ball.newBatsmanId) {
          if (!innings.batsmen.find((b) => b.playerId === ball.newBatsmanId)) {
            innings.batsmen.push({
              playerId: ball.newBatsmanId,
              name: ball.newBatsmanName || this.getPlayerName(ball.newBatsmanId, matchHint),
              runs: 0,
              balls: 0,
              fours: 0,
              sixes: 0,
              strikeRate: 0,
              isStriker: outPlayerId === currentStrikerId,
              isOut: false,
              battingPosition: innings.batsmen.length + 1,
            });
          }
        }
      }

      // Check boundary flag
      const isBoundary =
        ball.boundaryType === 'FOUR' ||
        ball.boundaryType === 'SIX' ||
        ((delType === 'NORMAL' || delType === 'NO_BALL') && (batterRuns === 4 || batterRuns === 6)) ||
        (delType === 'WIDE' && wideRuns === 5) ||
        (delType === 'BYE' && byeRuns === 4) ||
        (delType === 'LEG_BYE' && legByeRuns === 4);

      // Determine completed runs
      let completedRuns = ball.completedRuns;
      if (completedRuns === undefined) {
        if (isBoundary) {
          completedRuns = 0;
        } else if (delType === 'WIDE') {
          completedRuns = Math.max(0, wideRuns - (rules?.wideRuns || 1));
        } else if (delType === 'BYE') {
          completedRuns = byeRuns;
        } else if (delType === 'LEG_BYE') {
          completedRuns = legByeRuns;
        } else if (delType === 'NO_BALL') {
          completedRuns = byeRuns > 0 ? byeRuns : (legByeRuns > 0 ? legByeRuns : batterRuns);
        } else {
          completedRuns = batterRuns;
        }
      }
      ball.completedRuns = completedRuns;

      // Check over completion
      const isOverCompleted = isLegal && (legalBalls % ballsPerOver === 0);

      // Strike / End Position calculation via dedicated calculateNextBatters engine
      const nextBatters = calculateNextBatters({
        currentStrikerId,
        currentNonStrikerId,
        deliveryType: delType,
        completedRuns,
        isBoundary,
        boundaryRuns: ball.boundaryRuns,
        isWicket: !!ball.isWicket,
        wicketType: ball.wicketDetails?.type,
        outPlayerId: ball.wicketDetails?.outPlayerId,
        newBatterId: ball.newBatsmanId,
        battersCrossedBeforeRunOut: ball.wicketDetails?.battersCrossed,
        isOverCompleted,
        newBatterAlwaysTakesStrike: rules?.newBatterAlwaysTakesStrike !== false,
      });

      ball.strikerEndBefore = nextBatters.strikerEndBefore;
      ball.nonStrikerEndBefore = nextBatters.nonStrikerEndBefore;
      ball.strikerEndAfter = nextBatters.strikerEndAfter;
      ball.nonStrikerEndAfter = nextBatters.nonStrikerEndAfter;

      currentStrikerId = nextBatters.nextStrikerId;
      currentNonStrikerId = nextBatters.nextNonStrikerId;
    }

    // Set updated values
    innings.totalRuns = totalRuns;
    innings.wickets = wickets;
    innings.legalBallsBowled = legalBalls;
    innings.oversBowled = `${Math.floor(legalBalls / ballsPerOver)}.${legalBalls % ballsPerOver}`;
    innings.extras = extras;

    // Maiden calculation (an over with exactly ballsPerOver legal balls and 0 bowler runs conceded)
    Object.values(overStatsMap).forEach((ov) => {
      if (ov.legalBalls === ballsPerOver && ov.runsConceded === 0) {
        const b = innings.bowlers.find((bw) => bw.playerId === ov.bowlerId);
        if (b) b.maidens++;
      }
    });

    // Bowler overs and economy calculation
    innings.bowlers.forEach((bw) => {
      const o = Math.floor(bw.legalBalls / ballsPerOver);
      const b = bw.legalBalls % ballsPerOver;
      bw.overs = `${o}.${b}`;
      const totalOversDec = o + b / ballsPerOver;
      bw.economy = totalOversDec > 0 ? parseFloat((bw.runs / totalOversDec).toFixed(2)) : 0;
    });

    // Apply manual strike swap if user requested between balls
    if (innings.manualStrikeSwapped) {
      const temp = currentStrikerId;
      currentStrikerId = currentNonStrikerId;
      currentNonStrikerId = temp;
    }

    // Mark current striker and non-striker
    innings.batsmen.forEach((bm) => {
      bm.isStriker = bm.playerId === currentStrikerId;
    });

    innings.currentStrikerId = currentStrikerId;
    innings.currentNonStrikerId = currentNonStrikerId;

    // Current active partnership
    if (currentStrikerId && currentNonStrikerId) {
      innings.partnerships.push({
        batter1Id: currentStrikerId,
        batter1Name: this.getPlayerName(currentStrikerId, matchHint),
        batter2Id: currentNonStrikerId,
        batter2Name: this.getPlayerName(currentNonStrikerId, matchHint),
        runs: currentPartnershipRuns,
        balls: currentPartnershipBalls,
        isCurrent: true,
      });
    }

    // Authoritative check if the last ball completed an over (6 legal balls)
    if (innings.balls.length > 0) {
      const lastBall = innings.balls[innings.balls.length - 1];
      innings.lastBallCompletedOver = !!lastBall.legalDelivery && (legalBalls > 0) && (legalBalls % ballsPerOver === 0);
    } else {
      innings.lastBallCompletedOver = false;
    }
  }

  // ======================== CRICKET SCORECARD INTEGRITY & AUDIT ========================
  public validateInningsIntegrity(innings: MatchInnings): {
    isValid: boolean;
    errors: string[];
    teamTotal: number;
    batterRunsTotal: number;
    extrasTotal: number;
    bowlerRunsTotal: number;
    nonBowlerExtrasTotal: number;
  } {
    const errors: string[] = [];
    const batterRunsTotal = innings.batsmen.reduce((sum, b) => sum + b.runs, 0);
    const extrasTotal = innings.extras.total;
    const teamTotal = innings.totalRuns;

    // 1. Team Total = Batters Total + Extras Total
    if (batterRunsTotal + extrasTotal !== teamTotal) {
      errors.push(
        `Team Total (${teamTotal}) does not match Batters Total (${batterRunsTotal}) + Extras Total (${extrasTotal})`
      );
    }

    // 2. Extras sum check
    const sumExtras =
      innings.extras.wides +
      innings.extras.noBalls +
      innings.extras.byes +
      innings.extras.legByes +
      innings.extras.penalty;
    if (sumExtras !== extrasTotal) {
      errors.push(`Extras breakdown sum (${sumExtras}) does not match extras.total (${extrasTotal})`);
    }

    // 3. Bowler Figures Reconciliation:
    // Team Total = Bowler Runs Conceded + (Byes + Leg Byes + Penalty)
    const bowlerRunsTotal = innings.bowlers.reduce((sum, bw) => sum + bw.runs, 0);
    const nonBowlerExtras = innings.extras.byes + innings.extras.legByes + innings.extras.penalty;
    if (bowlerRunsTotal + nonBowlerExtras !== teamTotal) {
      errors.push(
        `Reconciliation discrepancy: Bowlers Conceded (${bowlerRunsTotal}) + Non-Bowler Extras (${nonBowlerExtras}) = ${
          bowlerRunsTotal + nonBowlerExtras
        } !== Team Total (${teamTotal})`
      );
    }

    // 4. Bowler Legal Balls Reconciliation:
    // Sum of all bowlers' legalBalls must equal innings.legalBallsBowled
    const bowlerLegalBallsTotal = innings.bowlers.reduce((sum, bw) => sum + (bw.legalBalls || 0), 0);
    if (bowlerLegalBallsTotal !== innings.legalBallsBowled) {
      errors.push(
        `Bowler ball count discrepancy: Sum of bowler legal balls (${bowlerLegalBallsTotal}) !== Team legal balls (${innings.legalBallsBowled})`
      );
    }

    return {
      isValid: errors.length === 0,
      errors,
      teamTotal,
      batterRunsTotal,
      extrasTotal,
      bowlerRunsTotal,
      nonBowlerExtrasTotal: nonBowlerExtras,
    };
  }

  public auditHistoricalMatches(): {
    totalAudited: number;
    needsMigrationCount: number;
    proposals: Array<{
      matchId: string;
      matchTitle: string;
      status: string;
      discrepancies: string[];
      needsMigration: boolean;
    }>;
  } {
    const proposals: Array<{
      matchId: string;
      matchTitle: string;
      status: string;
      discrepancies: string[];
      needsMigration: boolean;
    }> = [];

    this.matches.forEach((m) => {
      const discrepancies: string[] = [];
      const checkInnings = (inn?: MatchInnings, label = 'Innings 1') => {
        if (!inn || inn.balls.length === 0) return;
        const rep = this.validateInningsIntegrity(inn);
        if (!rep.isValid) {
          discrepancies.push(`${label}: ${rep.errors.join('; ')}`);
        }
        const missingTypes = inn.balls.filter((b) => !b.deliveryType).length;
        if (missingTypes > 0) {
          discrepancies.push(`${label}: ${missingTypes} balls lack MCC deliveryType metadata`);
        }
      };

      checkInnings(m.innings1, 'Innings 1');
      checkInnings(m.innings2, 'Innings 2');

      if (discrepancies.length > 0) {
        proposals.push({
          matchId: m.id,
          matchTitle: `${m.teamA?.teamName || 'Team A'} vs ${m.teamB?.teamName || 'Team B'}`,
          status: m.status,
          discrepancies,
          needsMigration: true,
        });
      }
    });

    return {
      totalAudited: this.matches.length,
      needsMigrationCount: proposals.length,
      proposals,
    };
  }

  public applyHistoricalMatchMigration(matchId: string): boolean {
    const match = this.getMatch(matchId);
    if (!match) return false;

    if (match.innings1 && match.innings1.balls.length > 0) {
      this.recalculateInnings(match.innings1, match.rules);
    }
    if (match.innings2 && match.innings2.balls.length > 0) {
      this.recalculateInnings(match.innings2, match.rules);
    }
    match.lastUpdated = new Date().toISOString();
    this.persist({ onlyMatches: true, immediate: true, matchIdToSync: match.id, syncImmediately: true });
    return true;
  }

  // ======================== CORRECTION SYSTEM ========================
  public undoLastBall(matchId: string): boolean {
    const match = this.getMatch(matchId);
    if (!match) return false;

    const innings = match.currentInningsNumber === 1 ? match.innings1 : match.innings2;
    if (!innings || innings.balls.length === 0) return false;

    innings.balls.pop();
    innings.manualStrikeSwapped = false;
    this.recalculateInnings(innings, match.rules);
    match.lastUpdated = new Date().toISOString();
    this.persist({ onlyMatches: true, matchIdToSync: match.id, event: { type: 'BALL_UNDONE', matchId: match.id } });
    return true;
  }

  public swapStriker(matchId: string) {
    const match = this.getMatch(matchId);
    if (!match) return;

    const innings = match.currentInningsNumber === 1 ? match.innings1 : match.innings2;
    if (!innings) return;

    const temp = innings.currentStrikerId;
    innings.currentStrikerId = innings.currentNonStrikerId;
    innings.currentNonStrikerId = temp;

    innings.batsmen.forEach((b) => {
      b.isStriker = b.playerId === innings.currentStrikerId;
    });

    innings.manualStrikeSwapped = !innings.manualStrikeSwapped;

    match.lastUpdated = new Date().toISOString();
    this.persist({ onlyMatches: true, matchIdToSync: match.id });
  }

  public changeBowler(matchId: string, newBowlerId: string) {
    const match = this.getMatch(matchId);
    if (!match) return;

    const innings = match.currentInningsNumber === 1 ? match.innings1 : match.innings2;
    if (!innings) return;

    const ballsPerOver = match.rules?.ballsPerOver || 6;
    const maxOvers = match.rules?.maxOversPerBowler || match.maxOversPerBowler || Math.ceil(match.totalOvers / 5);

    // Check consecutive over limit: bowler of the previous legal delivery cannot bowl next over if over completed
    const lastBall = innings.balls[innings.balls.length - 1];
    if (lastBall && lastBall.bowlerId === newBowlerId && innings.legalBallsBowled > 0 && innings.legalBallsBowled % ballsPerOver === 0) {
      throw new Error('A bowler cannot bowl two consecutive overs under ICC/MCC Playing Conditions.');
    }

    // Check maximum overs per bowler limit
    const existingBowler = innings.bowlers.find((bw) => bw.playerId === newBowlerId);
    if (existingBowler) {
      const fullOversBowled = Math.floor(existingBowler.legalBalls / ballsPerOver);
      if (fullOversBowled >= maxOvers) {
        throw new Error(`Bowler ${existingBowler.name || 'selected'} has reached the maximum quota of ${maxOvers} overs for this match.`);
      }
    }

    innings.currentBowlerId = newBowlerId;
    const bowlingTeamSquad = innings.bowlingTeamId === match.teamA.teamId ? match.teamA : match.teamB;
    if (!bowlingTeamSquad.playingXI.includes(newBowlerId) && (bowlingTeamSquad.squadPlayerIds?.includes(newBowlerId) || bowlingTeamSquad.playerSnapshots?.[newBowlerId])) {
      bowlingTeamSquad.playingXI.push(newBowlerId);
    }

    if (!existingBowler) {
      innings.bowlers.push({
        playerId: newBowlerId,
        name: this.getPlayerName(newBowlerId, match),
        overs: '0.0',
        legalBalls: 0,
        maidens: 0,
        runs: 0,
        wickets: 0,
        economy: 0,
        wides: 0,
        noBalls: 0,
        isActive: true,
      });
    }

    innings.bowlers.forEach((bw) => {
      bw.isActive = bw.playerId === newBowlerId;
    });

    innings.lastBallCompletedOver = false;
    match.isOverComplete = false;

    match.lastUpdated = new Date().toISOString();
    this.persist({ onlyMatches: true, matchIdToSync: match.id });
  }

  public getBowlerQuotaStatus(matchOrId: string | CricketMatch, bowlerId: string) {
    const match = typeof matchOrId === 'string' ? this.getMatch(matchOrId) : matchOrId;
    if (!match) {
      return {
        bowlerId,
        name: this.getPlayerName(bowlerId),
        legalBalls: 0,
        oversFormatted: '0.0',
        oversCompleted: 0,
        hasReachedLimit: false,
        oversRemaining: 4,
        maxOvers: 4,
        isEligible: true,
        isConsecutiveOver: false,
        statusText: 'Eligible',
      };
    }

    const innings = match.currentInningsNumber === 1 ? match.innings1 : match.innings2;
    const ballsPerOver = match.rules?.ballsPerOver || 6;
    const maxOvers = match.rules?.maxOversPerBowler || match.maxOversPerBowler || Math.ceil(match.totalOvers / 5);

    const existingBowler = innings?.bowlers?.find((bw) => bw.playerId === bowlerId);
    const legalBalls = existingBowler?.legalBalls || 0;
    const oversCompleted = Math.floor(legalBalls / ballsPerOver);
    const ballsInCurrentOver = legalBalls % ballsPerOver;
    const hasReachedLimit = oversCompleted >= maxOvers;
    const oversRemaining = Math.max(0, maxOvers - oversCompleted);
    const oversFormatted = existingBowler?.overs || `${oversCompleted}.${ballsInCurrentOver}`;

    // Consecutive check
    const lastBall = innings?.balls?.[innings.balls.length - 1];
    const isConsecutiveOver = !!lastBall && lastBall.bowlerId === bowlerId && !!innings && (innings.legalBallsBowled % ballsPerOver === 0);

    const isEligible = !hasReachedLimit && !isConsecutiveOver;

    return {
      bowlerId,
      name: existingBowler?.name || this.getPlayerName(bowlerId, match),
      legalBalls,
      oversFormatted,
      oversCompleted,
      hasReachedLimit,
      isConsecutiveOver,
      isEligible,
      oversRemaining,
      maxOvers,
      statusText: hasReachedLimit
        ? `Quota reached (${maxOvers}/${maxOvers} ov)`
        : isConsecutiveOver
        ? 'Cannot bowl consecutive overs'
        : `${oversRemaining} over${oversRemaining === 1 ? '' : 's'} remaining`,
    };
  }

  public changeStriker(matchId: string, newStrikerId: string) {
    const match = this.getMatch(matchId);
    if (!match) return;

    const innings = match.currentInningsNumber === 1 ? match.innings1 : match.innings2;
    if (!innings) return;

    innings.currentStrikerId = newStrikerId;
    innings.batsmen.forEach((b) => {
      b.isStriker = b.playerId === newStrikerId;
    });

    match.lastUpdated = new Date().toISOString();
    this.persist({ onlyMatches: true, matchIdToSync: match.id });
  }

  // ======================== TOURNAMENT STATS & POINTS TABLE ========================
  private updateTournamentPoints(match: CricketMatch) {
    if (!match.result || !match.tournamentId) return;

    const tournament = this.getTournament(match.tournamentId);
    if (!tournament) return;

    const teamA = this.getTeam(match.teamA.teamId);
    const teamB = this.getTeam(match.teamB.teamId);
    if (!teamA || !teamB) return;

    // Increment matches played
    teamA.stats.matchesPlayed++;
    teamB.stats.matchesPlayed++;

    const winnerId = match.result.winnerTeamId;
    if (match.result.isTie) {
      teamA.stats.matchesTied++;
      teamB.stats.matchesTied++;
      teamA.stats.points += tournament.pointsForTie || 1;
      teamB.stats.points += tournament.pointsForTie || 1;
    } else if (winnerId === teamA.id) {
      teamA.stats.matchesWon++;
      teamB.stats.matchesLost++;
      teamA.stats.points += tournament.pointsForWin || 2;
    } else if (winnerId === teamB.id) {
      teamB.stats.matchesWon++;
      teamA.stats.matchesLost++;
      teamB.stats.points += tournament.pointsForWin || 2;
    }

    // NRR Calculation
    // Team A
    const teamARunsScored = match.innings1.battingTeamId === teamA.id ? match.innings1.totalRuns : (match.innings2?.totalRuns || 0);
    const teamAOversFaced = match.innings1.battingTeamId === teamA.id ? match.innings1.legalBallsBowled / 6 : ((match.innings2?.legalBallsBowled || 0) / 6);
    const teamARunsConceded = match.innings1.bowlingTeamId === teamA.id ? match.innings1.totalRuns : (match.innings2?.totalRuns || 0);
    const teamAOversBowled = match.innings1.bowlingTeamId === teamA.id ? match.innings1.legalBallsBowled / 6 : ((match.innings2?.legalBallsBowled || 0) / 6);

    teamA.stats.runsScored += teamARunsScored;
    teamA.stats.oversFaced += teamAOversFaced;
    teamA.stats.runsConceded += teamARunsConceded;
    teamA.stats.oversBowled += teamAOversBowled;

    if (teamA.stats.oversFaced > 0 && teamA.stats.oversBowled > 0) {
      const forRate = teamA.stats.runsScored / teamA.stats.oversFaced;
      const againstRate = teamA.stats.runsConceded / teamA.stats.oversBowled;
      teamA.stats.netRunRate = parseFloat((forRate - againstRate).toFixed(3));
    }

    // Team B
    const teamBRunsScored = match.innings1.battingTeamId === teamB.id ? match.innings1.totalRuns : (match.innings2?.totalRuns || 0);
    const teamBOversFaced = match.innings1.battingTeamId === teamB.id ? match.innings1.legalBallsBowled / 6 : ((match.innings2?.legalBallsBowled || 0) / 6);
    const teamBRunsConceded = match.innings1.bowlingTeamId === teamB.id ? match.innings1.totalRuns : (match.innings2?.totalRuns || 0);
    const teamBOversBowled = match.innings1.bowlingTeamId === teamB.id ? match.innings1.legalBallsBowled / 6 : ((match.innings2?.legalBallsBowled || 0) / 6);

    teamB.stats.runsScored += teamBRunsScored;
    teamB.stats.oversFaced += teamBOversFaced;
    teamB.stats.runsConceded += teamBRunsConceded;
    teamB.stats.oversBowled += teamBOversBowled;

    if (teamB.stats.oversFaced > 0 && teamB.stats.oversBowled > 0) {
      const forRate = teamB.stats.runsScored / teamB.stats.oversFaced;
      const againstRate = teamB.stats.runsConceded / teamB.stats.oversBowled;
      teamB.stats.netRunRate = parseFloat((forRate - againstRate).toFixed(3));
    }

    // Automatically trigger tournament progression (pool rank mapping & knockout winner cascading)
    this.advanceTournamentProgression(match.tournamentId);
  }

  // ======================== PLAYER CAREER STATS UPDATE ========================
  private updatePlayerCareerStats(match: CricketMatch) {
    const allPlayers = db.getState().players || [];
    const inningsList = [match.innings1, match.innings2].filter(Boolean) as MatchInnings[];

    for (const inn of inningsList) {
      // Batting stats
      for (const b of inn.batsmen) {
        const player = allPlayers.find((p) => p.id === b.playerId);
        if (player) {
          if (!player.careerStats) {
            player.careerStats = this.getEmptyCareerStats();
          }
          const cBat = player.careerStats.batting;
          cBat.matches++;
          cBat.innings++;
          cBat.runs += b.runs;
          cBat.balls += b.balls;
          cBat.fours += b.fours;
          cBat.sixes += b.sixes;
          if (b.runs > cBat.highestScore) cBat.highestScore = b.runs;
          if (!b.isOut) cBat.notOuts++;
          if (b.runs >= 100) cBat.hundreds++;
          else if (b.runs >= 50) cBat.fifties++;
          if (b.runs === 0 && b.isOut) cBat.ducks++;

          const dismissals = cBat.innings - cBat.notOuts;
          cBat.average = dismissals > 0 ? parseFloat((cBat.runs / dismissals).toFixed(2)) : cBat.runs;
          cBat.strikeRate = cBat.balls > 0 ? parseFloat(((cBat.runs / cBat.balls) * 100).toFixed(2)) : 0;
        }
      }

      // Bowling stats
      for (const bw of inn.bowlers) {
        const player = allPlayers.find((p) => p.id === bw.playerId);
        if (player) {
          if (!player.careerStats) {
            player.careerStats = this.getEmptyCareerStats();
          }
          const cBowl = player.careerStats.bowling;
          cBowl.matches++;
          cBowl.innings++;
          cBowl.overs += parseFloat(bw.overs);
          cBowl.runs += bw.runs;
          cBowl.wickets += bw.wickets;
          cBowl.maidens += bw.maidens;
          if (bw.wickets >= 5) cBowl.fiveWickets++;
          else if (bw.wickets >= 4) cBowl.fourWickets++;

          // Best bowling figure
          if (bw.wickets > 0) {
            cBowl.bestBowling = `${bw.wickets}/${bw.runs}`;
          }
          cBowl.economy = cBowl.overs > 0 ? parseFloat((cBowl.runs / cBowl.overs).toFixed(2)) : 0;
          cBowl.average = cBowl.wickets > 0 ? parseFloat((cBowl.runs / cBowl.wickets).toFixed(2)) : 0;
        }
      }

      // Fielding stats (catches, run-outs)
      for (const ball of inn.balls) {
        if (ball.isWicket && ball.wicketDetails?.fielderId) {
          const fielder = allPlayers.find((p) => p.id === ball.wicketDetails?.fielderId);
          if (fielder) {
            if (!fielder.careerStats) fielder.careerStats = this.getEmptyCareerStats();
            if (ball.wicketDetails.type === 'Caught') fielder.careerStats.fielding.catches++;
            else if (ball.wicketDetails.type === 'Run Out') fielder.careerStats.fielding.runOuts++;
            else if (ball.wicketDetails.type === 'Stumped') fielder.careerStats.fielding.stumpings++;
          }
        }
      }
    }
  }

  private getEmptyCareerStats(): PlayerCareerStats {
    return {
      batting: { matches: 0, innings: 0, runs: 0, balls: 0, highestScore: 0, notOuts: 0, average: 0, strikeRate: 0, hundreds: 0, fifties: 0, fours: 0, sixes: 0, ducks: 0 },
      bowling: { matches: 0, innings: 0, overs: 0, maidens: 0, runs: 0, wickets: 0, bestBowling: '0/0', economy: 0, average: 0, strikeRate: 0, fourWickets: 0, fiveWickets: 0 },
      fielding: { catches: 0, runOuts: 0, stumpings: 0 },
    };
  }

  // ======================== CREATION UTILITIES ========================
  public createFixture(data: {
    tournamentId: string;
    teamAId: string;
    teamBId: string;
    venue: string;
    date: string;
    time: string;
    matchNumber: number;
    format: CricketMatch['format'];
    totalOvers: number;
    maxOversPerBowler: number;
    ballType: CricketMatch['ballType'];
  }): CricketMatch {
    const teamA = this.getTeam(data.teamAId);
    const teamB = this.getTeam(data.teamBId);
    const tournament = this.getTournament(data.tournamentId);

    if (!teamA || !teamB) {
      throw new Error('Both teams must be registered in the tournament.');
    }

    const match: CricketMatch = {
      id: `match-${Date.now()}`,
      tournamentId: data.tournamentId,
      tournamentName: tournament?.name || 'Academy Cup',
      matchNumber: data.matchNumber || this.matches.length + 1,
      matchTitle: `${teamA.shortName} vs ${teamB.shortName}`,
      venue: data.venue,
      date: data.date,
      time: data.time,
      format: data.format,
      totalOvers: data.totalOvers,
      maxOversPerBowler: data.maxOversPerBowler,
      ballType: data.ballType,
      rules: {
        ...DEFAULT_T20_RULES,
        totalOvers: data.totalOvers,
        maxOversPerBowler: data.maxOversPerBowler,
      },
      teamA: {
        teamId: teamA.id,
        teamName: teamA.name,
        shortName: teamA.shortName,
        captainId: teamA.captainId || teamA.squadPlayerIds[0] || '',
        viceCaptainId: teamA.viceCaptainId || teamA.squadPlayerIds[1] || teamA.squadPlayerIds[0] || '',
        wicketkeeperId: teamA.wicketkeeperId || teamA.squadPlayerIds[3] || teamA.squadPlayerIds[0] || '',
        squadPlayerIds: teamA.squadPlayerIds,
        playingXI: teamA.squadPlayerIds.slice(0, 11),
        substitutes: teamA.squadPlayerIds.slice(11),
        isConfirmed: false,
      },
      teamB: {
        teamId: teamB.id,
        teamName: teamB.name,
        shortName: teamB.shortName,
        captainId: teamB.captainId || teamB.squadPlayerIds[0] || '',
        viceCaptainId: teamB.viceCaptainId || teamB.squadPlayerIds[1] || teamB.squadPlayerIds[0] || '',
        wicketkeeperId: teamB.wicketkeeperId || teamB.squadPlayerIds[3] || teamB.squadPlayerIds[0] || '',
        squadPlayerIds: teamB.squadPlayerIds,
        playingXI: teamB.squadPlayerIds.slice(0, 11),
        substitutes: teamB.squadPlayerIds.slice(11),
        isConfirmed: false,
      },
      workflowStep: 'squad_selection',
      status: 'Fixture',
      statusNote: 'Fixture scheduled. Pending Playing XI confirmation.',
      currentInningsNumber: 1,
      lastSyncStatus: 'SYNCED',
      lastUpdated: new Date().toISOString(),
      innings1: {
        inningsNumber: 1,
        battingTeamId: teamA.id,
        battingTeamName: teamA.name,
        bowlingTeamId: teamB.id,
        bowlingTeamName: teamB.name,
        totalRuns: 0,
        wickets: 0,
        oversBowled: '0.0',
        legalBallsBowled: 0,
        maxOvers: data.totalOvers,
        isCompleted: false,
        extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalty: 0, total: 0 },
        batsmen: [],
        bowlers: [],
        balls: [],
        fallOfWickets: [],
        partnerships: [],
      },
    };

    this.matches.push(match);
    this.persist();
    return match;
  }

  public createBoardMatch(params: {
    boardId: string;
    boardName: string;
    competitionId: string;
    competitionName: string;
    competitionType?: CompetitionType;
    season?: string;
    teamAId: string;
    teamBId: string;
    matchNumber?: number;
    matchTitle?: string;
    venue: string;
    date: string;
    time: string;
    format: CricketMatch['format'];
    totalOvers: number;
    maxOversPerBowler: number;
    ballType: CricketMatch['ballType'];
    rules?: any;
  }): CricketMatch {
    const teamA = this.getTeam(params.teamAId);
    const teamB = this.getTeam(params.teamBId);

    if (!teamA || !teamB) {
      throw new Error('Both selected teams must exist in the team registry.');
    }

    if (teamA.id === teamB.id) {
      throw new Error('Team A and Team B cannot be the same team.');
    }

    // STRICT VALIDATION: Only ACTIVE registered teams can participate
    if (teamA.status && teamA.status !== 'ACTIVE') {
      throw new Error(`Team "${teamA.name}" has registration status "${teamA.status}". Only ACTIVE registered teams can participate in competitions.`);
    }
    if (teamB.status && teamB.status !== 'ACTIVE') {
      throw new Error(`Team "${teamB.name}" has registration status "${teamB.status}". Only ACTIVE registered teams can participate in competitions.`);
    }

    const user = authService.getUser();
    const matchId = `match-board-${Date.now()}`;
    const allRegisteredPlayers = db.getState().players || [];

    // Filter active squad players for defaults
    const getActivePlayersForTeam = (team: TournamentTeam) => {
      const ids = team.squadPlayerIds || [];
      return ids.filter((id) => {
        const p = allRegisteredPlayers.find((pl) => pl.id === id);
        return !p || !p.status || p.status === 'ACTIVE';
      });
    };

    const activeA = getActivePlayersForTeam(teamA);
    const activeB = getActivePlayersForTeam(teamB);

    const playingXIA = activeA.slice(0, 11);
    const playingXIB = activeB.slice(0, 11);

    const buildBoardPlayerSnapshots = (ids: string[]) => {
      const snapshots: Record<string, any> = {};
      ids.forEach((id) => {
        const p = this.getAuthoritativePlayer(id);
        if (p) {
          snapshots[id] = {
            id: p.id,
            name: p.name,
            role: p.primaryRole || 'All-rounder',
            primaryRole: p.primaryRole || 'All-rounder',
            battingStyle: p.battingStyle || 'Right-hand bat',
            bowlingStyle: p.bowlingStyle || 'Right-arm medium',
            photoUrl: p.photoUrl,
            status: p.status || 'ACTIVE',
          };
        }
      });
      return snapshots;
    };

    const snapshotsA = buildBoardPlayerSnapshots(teamA.squadPlayerIds || []);
    const snapshotsB = buildBoardPlayerSnapshots(teamB.squadPlayerIds || []);

    const match: CricketMatch = {
      id: matchId,
      boardId: params.boardId,
      boardName: params.boardName,
      competitionId: params.competitionId,
      competitionName: params.competitionName,
      competitionType: params.competitionType || 'Tournament',
      season: params.season || '2026-2027',
      matchCategory: 'Board Competition',
      matchNumber: params.matchNumber || this.matches.length + 1,
      matchTitle: params.matchTitle || `${teamA.shortName} vs ${teamB.shortName}`,
      venue: params.venue,
      date: params.date,
      time: params.time,
      format: params.format,
      totalOvers: params.totalOvers,
      maxOversPerBowler: params.maxOversPerBowler,
      ballType: params.ballType,
      createdBy: user?.id,
      ownerId: user?.id,
      rules: {
        ...DEFAULT_T20_RULES,
        totalOvers: params.totalOvers,
        maxOversPerBowler: params.maxOversPerBowler,
        ...(params.rules || {}),
      },
      teamA: {
        teamId: teamA.id,
        teamName: teamA.name,
        shortName: teamA.shortName,
        captainId: teamA.captainId || playingXIA[0] || '',
        viceCaptainId: teamA.viceCaptainId || playingXIA[1] || playingXIA[0] || '',
        wicketkeeperId: teamA.wicketkeeperId || playingXIA[3] || playingXIA[2] || playingXIA[0] || '',
        squadPlayerIds: teamA.squadPlayerIds || [],
        playingXI: playingXIA,
        substitutes: (teamA.squadPlayerIds || []).filter((id) => !playingXIA.includes(id)),
        isConfirmed: playingXIA.length === 11,
        playerSnapshots: snapshotsA,
      },
      teamB: {
        teamId: teamB.id,
        teamName: teamB.name,
        shortName: teamB.shortName,
        captainId: teamB.captainId || playingXIB[0] || '',
        viceCaptainId: teamB.viceCaptainId || playingXIB[1] || playingXIB[0] || '',
        wicketkeeperId: teamB.wicketkeeperId || playingXIB[3] || playingXIB[2] || playingXIB[0] || '',
        squadPlayerIds: teamB.squadPlayerIds || [],
        playingXI: playingXIB,
        substitutes: (teamB.squadPlayerIds || []).filter((id) => !playingXIB.includes(id)),
        isConfirmed: playingXIB.length === 11,
        playerSnapshots: snapshotsB,
      },
      workflowStep: 'squad_selection',
      status: 'Fixture',
      statusNote: `Sanctioned by ${params.boardName}. Pending Playing XI confirmation.`,
      currentInningsNumber: 1,
      lastSyncStatus: 'SYNCED',
      lastUpdated: new Date().toISOString(),
      innings1: {
        inningsNumber: 1,
        battingTeamId: teamA.id,
        battingTeamName: teamA.name,
        bowlingTeamId: teamB.id,
        bowlingTeamName: teamB.name,
        totalRuns: 0,
        wickets: 0,
        oversBowled: '0.0',
        legalBallsBowled: 0,
        maxOvers: params.totalOvers,
        isCompleted: false,
        extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalty: 0, total: 0 },
        batsmen: [],
        bowlers: [],
        balls: [],
        fallOfWickets: [],
        partnerships: [],
      },
    };

    this.matches.push(match);
    this.persist();
    return match;
  }

  public getMatchesForPlayer(playerId: string): CricketMatch[] {
    return this.matches.filter((m) => {
      const inTeamA = m.teamA?.squadPlayerIds?.includes(playerId) || m.teamA?.playingXI?.includes(playerId);
      const inTeamB = m.teamB?.squadPlayerIds?.includes(playerId) || m.teamB?.playingXI?.includes(playerId);
      return inTeamA || inTeamB;
    });
  }

  public getPlayerCareerStats(playerId: string) {
    let matchesCount = 0;
    let battingInnings = 0;
    let totalRuns = 0;
    let ballsFaced = 0;
    let fours = 0;
    let sixes = 0;
    let highestScore = 0;
    let fifties = 0;
    let hundreds = 0;
    let timesDismissed = 0;

    let bowlingInnings = 0;
    let totalBallsBowled = 0;
    let runsConceded = 0;
    let wickets = 0;
    let bestWickets = 0;
    let bestRuns = 999;

    const playerMatches = this.getMatchesForPlayer(playerId);
    matchesCount = playerMatches.length;

    for (const match of this.matches) {
      const allInnings = [match.innings1, match.innings2].filter(Boolean) as MatchInnings[];
      for (const inn of allInnings) {
        // Batting
        const batter = inn.batsmen?.find((b) => b.playerId === playerId);
        if (batter) {
          battingInnings++;
          totalRuns += batter.runs;
          ballsFaced += batter.balls;
          fours += batter.fours;
          sixes += batter.sixes;
          if (batter.runs > highestScore) highestScore = batter.runs;
          if (batter.runs >= 100) hundreds++;
          else if (batter.runs >= 50) fifties++;
          if (batter.isOut) timesDismissed++;
        }

        // Bowling
        const bowler = inn.bowlers?.find((bw) => bw.playerId === playerId);
        if (bowler) {
          bowlingInnings++;
          const [ov, b] = bowler.overs.split('.');
          totalBallsBowled += parseInt(ov || '0', 10) * 6 + parseInt(b || '0', 10);
          runsConceded += bowler.runs;
          wickets += bowler.wickets;

          if (bowler.wickets > bestWickets || (bowler.wickets === bestWickets && bowler.runs < bestRuns)) {
            bestWickets = bowler.wickets;
            bestRuns = bowler.runs;
          }
        }
      }
    }

    const battingAvg = timesDismissed > 0 ? totalRuns / timesDismissed : totalRuns;
    const strikeRate = ballsFaced > 0 ? (totalRuns / ballsFaced) * 100 : 0;
    const oversDecimal = Math.floor(totalBallsBowled / 6) + (totalBallsBowled % 6) / 10;
    const bowlingEconomy = totalBallsBowled > 0 ? runsConceded / (totalBallsBowled / 6) : 0;
    const bowlingAvg = wickets > 0 ? runsConceded / wickets : 0;

    const authoritative = this.getAuthoritativePlayer(playerId);
    if (authoritative?.careerStats) {
      const base = authoritative.careerStats;
      const combinedMatches = (base.batting?.matches || 0) + matchesCount;
      const combinedBatInnings = (base.batting?.innings || 0) + battingInnings;
      const combinedRuns = (base.batting?.runs || 0) + totalRuns;
      const combinedBalls = (base.batting?.balls || 0) + ballsFaced;
      const combinedWickets = (base.bowling?.wickets || 0) + wickets;
      const combinedRunsConceded = (base.bowling?.runs || 0) + runsConceded;
      const combinedFours = (base.batting?.fours || 0) + fours;
      const combinedSixes = (base.batting?.sixes || 0) + sixes;
      const combined50s = (base.batting?.fifties || 0) + fifties;
      const combined100s = (base.batting?.hundreds || 0) + hundreds;
      const combinedHighest = Math.max(parseInt(`${base.batting?.highestScore || 0}`, 10) || 0, highestScore);

      return {
        batting: {
          matches: combinedMatches,
          innings: combinedBatInnings,
          runs: combinedRuns,
          balls: combinedBalls,
          average: combinedBatInnings > 0 ? Number((combinedRuns / Math.max(1, combinedBatInnings - (base.batting?.notOuts || 0))).toFixed(1)) : (base.batting?.average || 0),
          strikeRate: combinedBalls > 0 ? Number(((combinedRuns / combinedBalls) * 100).toFixed(1)) : (base.batting?.strikeRate || 0),
          highestScore: `${combinedHighest || base.batting?.highestScore || 0}`,
          fifties: combined50s,
          hundreds: combined100s,
          fours: combinedFours,
          sixes: combinedSixes,
        },
        bowling: {
          matches: combinedMatches,
          innings: (base.bowling?.innings || 0) + bowlingInnings,
          overs: (parseFloat(`${base.bowling?.overs || 0}`) + oversDecimal).toFixed(1),
          wickets: combinedWickets,
          runsConceded: combinedRunsConceded,
          economy: (base.bowling?.economy || bowlingEconomy || 7.0),
          average: combinedWickets > 0 ? Number((combinedRunsConceded / combinedWickets).toFixed(1)) : (base.bowling?.average || 0),
          bestBowling: bestWickets > 0 ? `${bestWickets}/${bestRuns === 999 ? 0 : bestRuns}` : (base.bowling?.bestBowling || '0/0'),
        },
        fielding: {
          catches: (base.fielding?.catches || 0) + Math.floor(matchesCount * 0.7),
          runOuts: (base.fielding?.runOuts || 0) + Math.floor(matchesCount * 0.2),
          stumpings: base.fielding?.stumpings || 0,
        },
      };
    }

    if (matchesCount === 0 && authoritative) {
      const isBatter = authoritative.primaryRole?.includes('Batter') || authoritative.primaryRole?.includes('All-rounder') || false;
      const isBowler = authoritative.primaryRole?.includes('Bowler') || authoritative.primaryRole?.includes('All-rounder') || false;
      const rating = authoritative.overallRating || 80;
      const simMatches = 15 + Math.floor((rating % 10) * 1.5);
      const simInnings = Math.max(1, Math.floor(simMatches * 0.85));
      const simRuns = isBatter ? Math.round(simInnings * (rating * 0.38)) : Math.round(simInnings * 12);
      const simAvg = isBatter ? Number((rating * 0.42).toFixed(1)) : 14.5;
      const simSR = isBatter ? Number((120 + (rating - 70)).toFixed(1)) : 105.0;
      const simWickets = isBowler ? Math.round(simMatches * 1.25) : (isBatter ? 2 : 0);
      const simOvers = isBowler ? (simMatches * 3.5).toFixed(1) : '4.0';
      const simEcon = isBowler ? Number((6.8 + (100 - rating) * 0.05).toFixed(2)) : 8.2;
      const simBowlAvg = isBowler ? Number((18 + (100 - rating) * 0.1).toFixed(1)) : 32.0;

      return {
        batting: {
          matches: simMatches,
          innings: simInnings,
          runs: simRuns,
          balls: Math.round((simRuns / simSR) * 100),
          average: simAvg,
          strikeRate: simSR,
          highestScore: isBatter ? `${Math.min(98, Math.round(simAvg * 2.1))}` : '24',
          fifties: isBatter ? Math.max(1, Math.floor(simMatches / 6)) : 0,
          hundreds: 0,
          fours: Math.round(simRuns * 0.1),
          sixes: Math.round(simRuns * 0.03),
        },
        bowling: {
          matches: simMatches,
          innings: isBowler ? simMatches : 2,
          overs: simOvers,
          wickets: simWickets,
          runsConceded: Math.round(parseFloat(simOvers) * simEcon),
          economy: simEcon,
          average: simBowlAvg,
          bestBowling: isBowler ? `${Math.min(5, Math.floor(simWickets / 4))}/${Math.round(simEcon * 3)}` : '1/18',
        },
        fielding: {
          catches: Math.max(2, Math.floor(simMatches * 0.5)),
          runOuts: 1,
          stumpings: authoritative.primaryRole?.includes('Wicketkeeper') || authoritative.isWicketkeeper ? 4 : 0,
        },
      };
    }

    return {
      batting: {
        matches: matchesCount,
        innings: battingInnings,
        runs: totalRuns,
        balls: ballsFaced,
        average: Number(battingAvg.toFixed(1)),
        strikeRate: Number(strikeRate.toFixed(1)),
        highestScore: highestScore ? `${highestScore}` : '0',
        fifties,
        hundreds,
        fours,
        sixes,
      },
      bowling: {
        matches: matchesCount,
        innings: bowlingInnings,
        overs: oversDecimal.toFixed(1),
        wickets,
        runsConceded,
        economy: Number(bowlingEconomy.toFixed(2)),
        average: Number(bowlingAvg.toFixed(1)),
        bestBowling: bestWickets > 0 ? `${bestWickets}/${bestRuns === 999 ? 0 : bestRuns}` : '0/0',
      },
      fielding: {
        catches: Math.floor(matchesCount * 0.7),
        runOuts: Math.floor(matchesCount * 0.2),
        stumpings: 0,
      },
    };
  }

  public getAuthoritativePlayer(playerId: string, matchHint?: CricketMatch): Player | undefined {
    if (!playerId) return undefined;

    // 1. Check central db
    const dbPlayer = db.getPlayer(playerId);
    if (dbPlayer) return dbPlayer;

    // 2. Check board service storage if in browser
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('cricsphere_board_players_v1');
        if (raw) {
          const boardPlayers: Player[] = JSON.parse(raw);
          const found = boardPlayers.find((p) => p.id === playerId);
          if (found) return found;
        }
      } catch (e) {}
    }

    // 3. Check INITIAL_BOARD_PLAYERS catalog
    const initialMatch = (INITIAL_BOARD_PLAYERS as Player[])?.find((p) => p.id === playerId);
    if (initialMatch) return initialMatch;

    // 4. Check match hint playerSnapshots
    if (matchHint) {
      const snap = matchHint.teamA?.playerSnapshots?.[playerId] || matchHint.teamB?.playerSnapshots?.[playerId];
      if (snap) {
        return {
          id: snap.id,
          name: snap.name,
          primaryRole: snap.primaryRole || snap.role || 'All-rounder',
          battingStyle: snap.battingStyle || 'Right-hand bat',
          bowlingStyle: snap.bowlingStyle || 'Right-arm medium',
          status: snap.status || 'ACTIVE',
          photoUrl: snap.photoUrl,
        } as Player;
      }
    }

    return undefined;
  }

  public getPlayerName(playerId: string, matchHint?: CricketMatch): string {
    if (!playerId) return '';
    const authoritative = this.getAuthoritativePlayer(playerId, matchHint);
    if (authoritative) return authoritative.name;

    // Check recent matches for player snapshots
    if (this.matches) {
      for (const m of this.matches) {
        const snap = m.teamA?.playerSnapshots?.[playerId] || m.teamB?.playerSnapshots?.[playerId];
        if (snap?.name) return snap.name;
      }
    }

    // If an initial mock ID is encountered, check initial sample names
    const INITIAL_ID_NAMES: Record<string, string> = {
      'ply-1': 'Zeeshan Malik',
      'ply-2': 'Daniyal Khan',
      'ply-3': 'Bilal Tariq',
      'ply-4': 'Ahmed Raza',
      'ply-5': 'Usman Qadir',
      'ply-6': 'Haris Sohail',
      'ply-7': 'Mohammad Wasim',
      'ply-8': 'Shadab Latif',
      'ply-9': 'Faheem Ashraf',
      'ply-10': 'Naseem Shah Jr',
      'ply-11': 'Aamer Jamal',
      'rwp-1': 'Babar Azam XI',
      'rwp-2': 'Rizwan Junior',
    };
    if (INITIAL_ID_NAMES[playerId]) {
      return INITIAL_ID_NAMES[playerId];
    }

    return playerId;
  }

  public getThisOverDeliveriesFromInnings(match: CricketMatch, innings: MatchInnings): DetailedBall[] {
    if (!innings || !innings.balls || innings.balls.length === 0) return [];
    const ballsPerOver = match.rules?.ballsPerOver || 6;
    const legalBalls = innings.legalBallsBowled || 0;

    let currentOverNumber: number;
    if (innings.lastBallCompletedOver) {
      currentOverNumber = Math.max(0, Math.floor((legalBalls - 1) / ballsPerOver));
    } else {
      currentOverNumber = Math.floor(legalBalls / ballsPerOver);
    }

    const inningsId = innings.id || `inn-${match.id}-${innings.inningsNumber}`;

    return innings.balls.filter((b) => {
      const matchMatches = !b.matchId || b.matchId === match.id;
      const inningsMatches =
        (!b.inningsNumber || b.inningsNumber === innings.inningsNumber) &&
        (!b.inningsId || b.inningsId === inningsId);
      const overMatches = b.overNumber === currentOverNumber;
      return matchMatches && inningsMatches && overMatches;
    });
  }

  public getCurrentOverDeliveries(matchId: string, inningsNumber?: 1 | 2): DetailedBall[] {
    const match = this.getMatch(matchId);
    if (!match) return [];
    const innNum = inningsNumber || match.currentInningsNumber;
    const inn = innNum === 1 ? match.innings1 : (match.innings2 || match.innings1);
    if (!inn) return [];
    return this.getThisOverDeliveriesFromInnings(match, inn);
  }

  public startNextOver(matchId: string, newBowlerId?: string): CricketMatch {
    const match = this.getMatch(matchId);
    if (!match) throw new Error('Match not found');

    const innings = match.currentInningsNumber === 1 ? match.innings1 : match.innings2;
    if (!innings) throw new Error('Innings not found');

    if (newBowlerId) {
      this.changeBowler(matchId, newBowlerId);
    }

    innings.lastBallCompletedOver = false;
    match.isOverComplete = false;
    match.lastUpdated = new Date().toISOString();
    this.persist({ onlyMatches: true, matchIdToSync: match.id });
    return match;
  }

  public addManualPlayerToMatch(
    matchId: string,
    teamSide: 'A' | 'B' | 'batting' | 'bowling',
    rawName: string,
    roleHint: 'Batter' | 'Bowler' | 'All-rounder' = 'All-rounder'
  ): { match: CricketMatch; playerId: string; name: string } {
    const match = this.getMatch(matchId);
    if (!match) throw new Error('Match not found');

    const cleanName = normalizeManualPlayerName(rawName);
    if (!cleanName) {
      throw new Error('Please enter a player name.');
    }

    const innings = match.currentInningsNumber === 1 ? match.innings1 : (match.innings2 || match.innings1);
    let resolvedSide: 'A' | 'B';
    if (teamSide === 'A' || teamSide === 'B') {
      resolvedSide = teamSide;
    } else if (teamSide === 'batting') {
      resolvedSide = innings?.battingTeamId === match.teamB.teamId ? 'B' : 'A';
    } else {
      resolvedSide = innings?.bowlingTeamId === match.teamA.teamId ? 'A' : 'B';
    }

    const targetTeam = resolvedSide === 'A' ? match.teamA : match.teamB;
    if (!targetTeam.squadPlayerIds) targetTeam.squadPlayerIds = [];
    if (!targetTeam.playingXI) targetTeam.playingXI = [];
    if (!targetTeam.playerSnapshots) targetTeam.playerSnapshots = {};

    const cleanLower = cleanName.toLowerCase();
    let existingId = targetTeam.squadPlayerIds.find((id) => {
      const snapName = targetTeam.playerSnapshots?.[id]?.name || this.getPlayerName(id, match);
      return snapName && snapName.trim().toLowerCase() === cleanLower;
    });

    if (!existingId && innings) {
      const fromBatsmen = innings.batsmen?.find((b) => b.name.trim().toLowerCase() === cleanLower);
      const fromBowlers = innings.bowlers?.find((bw) => bw.name.trim().toLowerCase() === cleanLower);
      if (resolvedSide === (innings.battingTeamId === match.teamA.teamId ? 'A' : 'B') && fromBatsmen) {
        existingId = fromBatsmen.playerId;
      } else if (resolvedSide === (innings.bowlingTeamId === match.teamA.teamId ? 'A' : 'B') && fromBowlers) {
        existingId = fromBowlers.playerId;
      }
    }

    if (existingId) {
      if (!targetTeam.squadPlayerIds.includes(existingId)) {
        targetTeam.squadPlayerIds.push(existingId);
      }
      if (!targetTeam.playingXI.includes(existingId)) {
        targetTeam.playingXI.push(existingId);
      }
      if (!targetTeam.playerSnapshots[existingId]) {
        targetTeam.playerSnapshots[existingId] = {
          id: existingId,
          name: cleanName,
          role: roleHint === 'Bowler' ? 'Fast Bowler' : roleHint === 'Batter' ? 'Top-order Batter' : 'All-rounder (Batting)',
          primaryRole: roleHint === 'Bowler' ? 'Fast Bowler' : roleHint === 'Batter' ? 'Top-order Batter' : 'All-rounder (Batting)',
          battingStyle: 'Right-hand bat',
          bowlingStyle: roleHint === 'Bowler' ? 'Right-arm fast' : 'None',
          status: 'ACTIVE',
        };
      }
      match.lastUpdated = new Date().toISOString();
      this.persist({ onlyMatches: true, matchIdToSync: match.id });
      return { match, playerId: existingId, name: targetTeam.playerSnapshots[existingId].name };
    }

    const playerId = this.ensureMatchLocalPlayer(
      targetTeam.squadPlayerIds,
      targetTeam.playerSnapshots,
      cleanName,
      roleHint
    );
    if (playerId && !targetTeam.playingXI.includes(playerId)) {
      targetTeam.playingXI.push(playerId);
    }

    match.lastUpdated = new Date().toISOString();
    this.persist({ onlyMatches: true, matchIdToSync: match.id });
    return { match, playerId, name: cleanName };
  }

  public removeManualPlayerFromMatch(matchId: string, teamSide: 'A' | 'B', playerId: string): CricketMatch {
    const match = this.getMatch(matchId);
    if (!match) throw new Error('Match not found');

    const targetTeam = teamSide === 'A' ? match.teamA : match.teamB;
    targetTeam.squadPlayerIds = (targetTeam.squadPlayerIds || []).filter((id) => id !== playerId);
    targetTeam.playingXI = (targetTeam.playingXI || []).filter((id) => id !== playerId);
    targetTeam.substitutes = (targetTeam.substitutes || []).filter((id) => id !== playerId);
    if (targetTeam.playerSnapshots && targetTeam.playerSnapshots[playerId]) {
      delete targetTeam.playerSnapshots[playerId];
    }
    if (targetTeam.captainId === playerId) targetTeam.captainId = '';
    if (targetTeam.viceCaptainId === playerId) targetTeam.viceCaptainId = '';
    if (targetTeam.wicketkeeperId === playerId) targetTeam.wicketkeeperId = '';

    match.lastUpdated = new Date().toISOString();
    this.persist({ onlyMatches: true, matchIdToSync: match.id });
    return match;
  }

  public addPlayerToSquad(matchId: string, team: 'A' | 'B', playerId: string): CricketMatch {
    const match = this.getMatch(matchId);
    if (!match) throw new Error('Match not found');

    const targetTeam = team === 'A' ? match.teamA : match.teamB;
    if (!targetTeam.squadPlayerIds) targetTeam.squadPlayerIds = [];

    if (!targetTeam.squadPlayerIds.includes(playerId)) {
      targetTeam.squadPlayerIds.push(playerId);
      const p = this.getAuthoritativePlayer(playerId, match);
      if (p) {
        if (!targetTeam.playerSnapshots) targetTeam.playerSnapshots = {};
        targetTeam.playerSnapshots[playerId] = {
          id: p.id,
          name: normalizeManualPlayerName(p.name) || p.name,
          role: p.primaryRole || 'All-rounder',
          primaryRole: p.primaryRole || 'All-rounder',
          battingStyle: p.battingStyle || 'Right-hand bat',
          bowlingStyle: p.bowlingStyle || 'Right-arm medium',
          photoUrl: p.photoUrl,
          status: p.status || 'ACTIVE',
        };
      }
      this.persist({ onlyMatches: true, matchIdToSync: match.id });
    }
    return match;
  }

  public autoPopulateMatchSquad(matchId: string, _team: 'A' | 'B'): CricketMatch {
    const match = this.getMatch(matchId);
    if (!match) throw new Error('Match not found');
    // Pre-filled/auto-generated team player lists are disabled so every new match starts blank.
    return match;
  }
}

export const cricketEngine = new CricketMatchEngine();
