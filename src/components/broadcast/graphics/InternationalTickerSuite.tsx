import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BroadcastMatchState,
  BroadcastOverlayConfig,
  BroadcastActiveGraphic,
  BroadcastSponsor,
} from '../../../types';
import {
  getTickerDesign,
  getPlayStyleSpec,
  getScoreNumberStyle,
  InternationalTickerDesign,
  ScoreNumberStyleId,
} from '../../../services/internationalTickerRegistry';
import { cricketEngine } from '../../../services/cricketEngine';
import { boardService } from '../../../services/boardService';
import { resolvePlayerImage } from '../../../services/broadcastPlayerResolver';
import { formatDeliveryBadge } from '../../../utils/deliveryNotation';
import { useTeamLogoPalette } from '../../../utils/teamLogoColorExtractor';
import { useSmartCutoutPhoto } from '../../../utils/playerCutout';
import { BatterMilestoneHeroCard } from './BatterMilestoneHeroCard';
import {
  TargetChaseCard,
  OverSummaryCard,
  MatchupVersusCard,
  PlayingXISquadCard,
} from './BroadcastShowcaseCards';
import { AppBrandShowcaseCard } from './AppBrandShowcaseCard';
import {
  BroadcastScorecardGraphic,
  BroadcastScorecardMode,
} from './BroadcastScorecardGraphic';
import {
  BroadcastPackageCopy,
  resolveBroadcastPackage,
} from '../../../services/broadcastPackageRegistry';

interface InternationalTickerSuiteProps {
  matchState: BroadcastMatchState;
  overlayConfig?: BroadcastOverlayConfig;
  activeGraphic?: BroadcastActiveGraphic | null;
  sponsor?: BroadcastSponsor;
}

interface TickerFeedItem {
  id: string;
  label: string;
  detail: string;
  logo?: string;
  monogram?: string;
  accent?: string;
  kind: 'board' | 'tournament' | 'match' | 'stat' | 'sponsor';
}

// Routine events + FOUR / SIX now run strictly INSIDE the persistent live strip
const INLINE_TICKER_EVENTS = new Set([
  '',
  'SCOREBUG',
  'SCOREBUG_DEFAULT',
  'SCOREBUG_WIDE',
  'SCOREBUG_COMPACT',
  'BALL_SCORED',
  'DOT_BALL',
  'SINGLE',
  'DOUBLE',
  'TRIPLE',
  'RUN_SCORED',
  'ROTATE_STRIKE',
  'WIDE',
  'NO_BALL',
  'FREE_HIT',
  'FOUR',
  'BOUNDARY_FOUR',
  'SIX',
  'BOUNDARY_SIX',
]);

function getLayoutPositionClasses(layoutStyle?: string): string {
  const s = (layoutStyle || 'lower_third').toLowerCase();
  if (s === 'top_bar' || s === 'scorebar') {
    return 'top-3 left-1/2 -translate-x-1/2 w-[96%] max-w-[1160px]';
  }
  if (s === 'compact_bug' || s === 'compact') {
    return 'bottom-4 left-4 w-auto max-w-[460px]';
  }
  if (s === 'vertical_safe') {
    return 'bottom-12 left-1/2 -translate-x-1/2 w-[95%] max-w-[560px]';
  }
  return 'bottom-4 left-1/2 -translate-x-1/2 w-[97%] max-w-[1200px]';
}

function getInitials(name?: string): string {
  if (!name) return 'CS';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 3).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function trimShort(text?: string, maxLen = 78): string {
  if (!text) return '';
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trim()}…`;
}

// Smart player name formatting so the full recognizable name fits clearly beside a compact portrait
function formatSmartPlayerName(name?: string): string {
  const clean = (name || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  if (clean.length <= 13) return clean;
  const parts = clean.split(' ').filter(Boolean);
  if (parts.length === 1) return clean.slice(0, 13);
  const firstInitial = parts[0][0].toUpperCase();
  const last = parts[parts.length - 1];
  return `${firstInitial}. ${last}`;
}

function pickPhotoUrl(obj: any): string | null {
  if (!obj || typeof obj !== 'object') return null;
  for (const k of ['photoUrl', 'profileImage', 'avatar', 'imageUrl', 'photo', 'image']) {
    const val = obj[k];
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed.length > 5 && !trimmed.includes('undefined') && !trimmed.includes('null')) {
        return trimmed;
      }
    }
  }
  return null;
}

// Resolve ONLY genuine uploaded/profile photos — skip silhouette fallbacks so empty slots stay clean
function getUploadedPlayerPhoto(
  playerId: string | undefined,
  playerName: string | undefined,
  matchId: string,
  statePhotoUrl?: string
): string | null {
  if (typeof statePhotoUrl === 'string') {
    const direct = statePhotoUrl.trim();
    if (direct.length > 5 && !direct.includes('undefined') && !direct.includes('null')) {
      return direct;
    }
  }

  const normalizedName = (playerName || '').trim().toLowerCase();
  let hintUrl: string | undefined;

  try {
    const match = cricketEngine.getMatch(matchId);
    const snapA = playerId ? match?.teamA?.playerSnapshots?.[playerId] : undefined;
    const snapB = playerId ? match?.teamB?.playerSnapshots?.[playerId] : undefined;
    hintUrl = pickPhotoUrl(snapA) || pickPhotoUrl(snapB) || undefined;

    if (!hintUrl && normalizedName && match) {
      const allSnaps = [
        ...Object.values(match.teamA?.playerSnapshots || {}),
        ...Object.values(match.teamB?.playerSnapshots || {}),
      ];
      const byName = allSnaps.find(
        (s: any) => s?.name?.trim().toLowerCase() === normalizedName && pickPhotoUrl(s)
      );
      if (byName) hintUrl = pickPhotoUrl(byName) || undefined;
    }

    if (!hintUrl) {
      const teams = cricketEngine.getTeams ? cricketEngine.getTeams() : [];
      for (const tm of teams) {
        const roster = (tm as any)?.players || [];
        for (const p of roster) {
          if (
            (playerId && p?.id === playerId) ||
            (normalizedName && p?.name?.trim().toLowerCase() === normalizedName)
          ) {
            const url = pickPhotoUrl(p);
            if (url) {
              hintUrl = url;
              break;
            }
          }
        }
        if (hintUrl) break;
      }
    }

    const resolved = resolvePlayerImage(playerId, {
      photoUrl: hintUrl,
      name: playerName,
    });
    if (resolved && resolved.imageSource !== 'fallback_silhouette' && resolved.imageUrl) {
      return resolved.imageUrl;
    }
  } catch {
    if (hintUrl) return hintUrl;
  }
  return hintUrl || null;
}

// =========================================================================
// FLIP DIGITS — Advanced per-digit transition tailored to Score Number Style
// =========================================================================
const VARIED_SCORE_ANIMS = [
  'ticker-digit-orbit-flip',
  'ticker-digit-odometer',
  'ticker-digit-prism',
  'ticker-digit-shutter',
  'ticker-digit-split-flap',
  'ticker-digit-neon',
  'ticker-digit-chrome',
] as const;

const FlipDigits: React.FC<{
  value: string | number;
  className?: string;
  style?: React.CSSProperties;
  numberStyle?: ScoreNumberStyleId;
  splitFlapCards?: boolean;
  variedAnimations?: boolean;
}> = ({
  value,
  className = '',
  style,
  numberStyle = 'editorial_mono',
  splitFlapCards = false,
  variedAnimations = false,
}) => {
  const str = String(value);
  const prevRef = useRef<string>(str);
  const versionRef = useRef<number[]>(str.split('').map(() => 0));
  const changeCycleRef = useRef<number>(0);

  if (prevRef.current !== str) {
    const prev = prevRef.current;
    const nextVersions: number[] = [];
    for (let i = 0; i < str.length; i++) {
      const idxFromRight = str.length - 1 - i;
      const prevIdx = prev.length - 1 - idxFromRight;
      const prevChar = prevIdx >= 0 ? prev[prevIdx] : '';
      const oldVer = prevIdx >= 0 ? versionRef.current[prevIdx] || 0 : 0;
      nextVersions[i] = prevChar !== str[i] ? oldVer + 1 : oldVer;
    }
    versionRef.current = nextVersions;
    changeCycleRef.current += 1;
    prevRef.current = str;
  }

  const baseAnimClass =
    numberStyle === 'frosted_glass'
      ? 'ticker-digit-prism'
      : numberStyle === 'split_flap'
      ? 'ticker-digit-split-flap'
      : numberStyle === 'neon_kinetic'
      ? 'ticker-digit-neon'
      : numberStyle === 'metallic_chrome'
      ? 'ticker-digit-chrome'
      : 'ticker-digit-flip';

  const animClass =
    variedAnimations && changeCycleRef.current > 0
      ? VARIED_SCORE_ANIMS[changeCycleRef.current % VARIED_SCORE_ANIMS.length]
      : baseAnimClass;

  return (
    <span className={`inline-flex items-baseline whitespace-nowrap gap-[1px] ${className}`} style={style}>
      {str.split('').map((ch, idx) => {
        const ver = versionRef.current[idx] || 0;
        const fromRight = str.length - 1 - idx;
        const isDigit = /[0-9]/.test(ch);

        if (splitFlapCards && isDigit) {
          return (
            <span
              key={`${fromRight}_${ver}`}
              className={`relative inline-flex items-center justify-center min-w-[0.68em] px-[3px] py-[2px] rounded-[4px] bg-black/55 border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_10px_rgba(0,0,0,0.4)] overflow-hidden ${
                ver > 0 ? animClass : ''
              }`}
              style={ver > 0 ? { animationDelay: `${Math.min(idx, 3) * 32}ms` } : undefined}
            >
              <span className="relative z-10 text-white">{ch}</span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-1/2 h-[1px] bg-black/60"
              />
            </span>
          );
        }

        return (
          <span
            key={`${fromRight}_${ver}`}
            className={ver > 0 ? animClass : 'inline-block'}
            style={ver > 0 ? { animationDelay: `${Math.min(idx, 3) * 28}ms` } : undefined}
          >
            {ch === ' ' ? '\u00A0' : ch}
          </span>
        );
      })}
    </span>
  );
};

// =========================================================================
// SMOOTH SWAP TEXT — Gentle cross-slide on changing player names / labels
// =========================================================================
const SmoothSwapText: React.FC<{
  value: string;
  className?: string;
  style?: React.CSSProperties;
}> = ({ value, className = '', style }) => {
  return (
    <span key={value} className={`ticker-value-swap ${className}`} style={style}>
      {value}
    </span>
  );
};

// =========================================================================
// TRANSPARENT SUBJECT-ONLY PORTRAIT (Smart Broadcast Cutout)
// Compact footprint so batter/bowler names ALWAYS stay crisp and fully readable!
// =========================================================================
const PopOutPortrait: React.FC<{
  photoUrl: string | null;
  alt: string;
  accentColor: string;
  size?: 'bat' | 'bowl';
}> = ({ photoUrl, alt, accentColor, size = 'bat' }) => {
  const [failed, setFailed] = useState(false);
  const cutout = useSmartCutoutPhoto(photoUrl, 360);
  const src = cutout?.url || photoUrl;
  const isAlphaCutout = Boolean(cutout?.isCutout);

  useEffect(() => {
    setFailed(false);
  }, [photoUrl]);

  if (!src || failed) return null;

  // Broadcast-grade balanced portrait size: tall pop-out presence above the strip while keeping names legible!
  const dims =
    size === 'bat'
      ? 'w-[50px] h-[64px] sm:w-[60px] sm:h-[76px] lg:w-[66px] lg:h-[82px] -mt-5 sm:-mt-6 lg:-mt-7 -mr-0.5'
      : 'w-[52px] h-[66px] sm:w-[62px] sm:h-[78px] lg:w-[68px] lg:h-[84px] -mt-5 sm:-mt-6 lg:-mt-7 -mr-0.5';

  // Soft edge-fade mask only when remote CORS blocks canvas alpha extraction
  const maskStyle: React.CSSProperties | undefined = isAlphaCutout
    ? undefined
    : {
        WebkitMaskImage:
          'radial-gradient(ellipse 46% 52% at 50% 42%, #000 58%, rgba(0,0,0,0.8) 76%, transparent 98%)',
        maskImage:
          'radial-gradient(ellipse 46% 52% at 50% 42%, #000 58%, rgba(0,0,0,0.8) 76%, transparent 98%)',
      };

  return (
    <div
      className={`relative shrink-0 ${dims} self-end z-20 pointer-events-none bg-transparent overflow-visible flex items-end justify-center`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-contain object-bottom bg-transparent select-none"
        style={{
          ...maskStyle,
          filter: `drop-shadow(0 2px 6px rgba(0,0,0,0.48)) drop-shadow(0 0 6px ${accentColor}44)`,
        }}
      />
    </div>
  );
};

// =========================================================================
// HD CRICKET BALL SVG (Moving object inside inline FOUR / SIX strip animation)
// =========================================================================
const HdCricketBallSvg: React.FC<{ variant: 'four' | 'six'; size?: number }> = ({
  variant,
  size = 38,
}) => {
  const gradId = variant === 'six' ? 'cs_ball_six' : 'cs_ball_four';
  const glowColor = variant === 'six' ? '#FBBF24' : '#22D3EE';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      style={{ filter: `drop-shadow(0 0 12px ${glowColor})` }}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradId} cx="35%" cy="30%" r="68%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="28%" stopColor={variant === 'six' ? '#FFDF6B' : '#67E8F9'} />
          <stop offset="68%" stopColor={variant === 'six' ? '#E11D48' : '#0284C7'} />
          <stop offset="100%" stopColor={variant === 'six' ? '#4C0519' : '#082F49'} />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="26" fill={`url(#${gradId})`} stroke="rgba(255,255,255,0.75)" strokeWidth="2" />
      {/* Seam stitching */}
      <path d="M12 20 C 26 28, 38 36, 52 44" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="3.5 3.5" />
      <path d="M16 15 C 30 23, 42 31, 56 39" stroke="rgba(255,255,255,0.65)" strokeWidth="1.4" strokeLinecap="round" strokeDasharray="2.5 3.5" />
      {/* Glossy specular dot */}
      <ellipse cx="23" cy="20" rx="7" ry="4" transform="rotate(-24 23 20)" fill="rgba(255,255,255,0.65)" />
    </svg>
  );
};

function getCompetitionIdentity(
  matchState: BroadcastMatchState,
  overlayConfig?: BroadcastOverlayConfig
) {
  let boardName = '';
  let boardLogo = overlayConfig?.boardLogo;
  let boardDesc = '';
  let tournamentName = '';
  let tournamentLogo = overlayConfig?.tournamentLogo;
  let tournamentDetail = '';

  try {
    const match = cricketEngine.getMatch(matchState.matchId);
    const resolvedBoardId = matchState.boardId || match?.boardId;
    if (resolvedBoardId) {
      const board = boardService.getBoardById(resolvedBoardId);
      if (board) {
        boardName = board.name;
        boardLogo = board.logo || boardLogo;
        const loc = [board.city, board.country].filter(Boolean).join(', ');
        boardDesc = trimShort(
          board.description || (loc ? `Official Cricket Board · ${loc}` : 'Official Cricket Board Match'),
          74
        );
      }
    }

    if (match?.tournamentId) {
      const t = cricketEngine.getTournament(match.tournamentId);
      if (t) {
        tournamentName = t.name;
        tournamentLogo = t.logo || tournamentLogo;
        const parts = [
          t.season ? `Season ${t.season}` : '',
          t.edition || '',
          t.venueCity || matchState.venue || '',
        ].filter(Boolean);
        tournamentDetail = trimShort(parts.join(' · ') || `${t.format} Tournament`, 74);
      }
    }

    if (!tournamentName && matchState.competitionName) {
      tournamentName = matchState.competitionName;
      const parts = [
        matchState.format ? String(matchState.format) : '',
        matchState.venue || '',
      ].filter(Boolean);
      tournamentDetail = trimShort(parts.join(' · ') || 'Live Match Coverage', 74);
    }
  } catch {
    if (matchState.competitionName) {
      tournamentName = matchState.competitionName;
      tournamentDetail = trimShort(matchState.venue || 'Live Match Coverage', 74);
    }
  }

  return {
    boardName,
    boardLogo,
    boardDesc,
    tournamentName,
    tournamentLogo,
    tournamentDetail,
  };
}

function buildFeedItems(
  matchState: BroadcastMatchState,
  overlayConfig: BroadcastOverlayConfig | undefined,
  sponsor: BroadcastSponsor | undefined,
  design: InternationalTickerDesign,
  pkgCopy?: BroadcastPackageCopy
): TickerFeedItem[] {
  const id = getCompetitionIdentity(matchState, overlayConfig);
  const items: TickerFeedItem[] = [];

  if (id.boardName) {
    items.push({
      id: `board_${id.boardName}`,
      label: id.boardName,
      detail: id.boardDesc,
      logo: id.boardLogo,
      monogram: getInitials(id.boardName),
      accent: design.palette.accentAlt,
      kind: 'board',
    });
  }

  if (id.tournamentName) {
    items.push({
      id: `tourn_${id.tournamentName}`,
      label: id.tournamentName,
      detail: id.tournamentDetail,
      logo: id.tournamentLogo,
      monogram: getInitials(id.tournamentName),
      accent: design.palette.accent,
      kind: 'tournament',
    });
  }

  if (matchState.target) {
    const req = matchState.runsRequired ?? Math.max(0, matchState.target - matchState.runs);
    const balls = matchState.ballsRemaining ?? 0;
    const rrr = matchState.requiredRunRate
      ? ` · ${pkgCopy?.rrrLabel || 'RRR'} ${matchState.requiredRunRate.toFixed(2)}`
      : '';
    items.push({
      id: 'chase_eq',
      label: `${pkgCopy?.targetLabel || 'TARGET'} ${matchState.target}`,
      detail: `${matchState.battingTeamShort} ${pkgCopy?.needWord || 'need'} ${req} off ${balls} balls${rrr}`,
      monogram: 'TRG',
      accent: design.palette.accentAlt,
      kind: 'match',
    });
  } else if (matchState.statusNote) {
    items.push({
      id: 'status_note',
      label: pkgCopy?.matchUpdateLabel || 'MATCH UPDATE',
      detail: trimShort(matchState.statusNote, 76),
      monogram: 'INF',
      accent: design.palette.accent,
      kind: 'match',
    });
  }

  items.push({
    id: 'partnership',
    label: pkgCopy?.partnershipLabel || 'PARTNERSHIP',
    detail: `${matchState.partnershipRuns} runs (${matchState.partnershipBalls} balls) · ${pkgCopy?.crrLabel || 'CRR'} ${matchState.currentRunRate.toFixed(2)}`,
    monogram: 'PTR',
    accent: design.palette.accent,
    kind: 'stat',
  });

  if (matchState.striker?.name) {
    items.push({
      id: 'striker_stat',
      label: matchState.striker.name.toUpperCase(),
      detail: `${matchState.striker.runs}(${matchState.striker.balls}) · ${matchState.striker.fours} fours, ${matchState.striker.sixes} sixes · SR ${matchState.striker.strikeRate.toFixed(1)}`,
      monogram: 'BAT',
      accent: design.palette.accent,
      kind: 'stat',
    });
  }

  if (matchState.bowler?.name) {
    items.push({
      id: 'bowler_stat',
      label: matchState.bowler.name.toUpperCase(),
      detail: `${matchState.bowler.wickets}-${matchState.bowler.runsConceded ?? matchState.bowler.runs} in ${matchState.bowler.overs} ov · Econ ${matchState.bowler.economy.toFixed(2)}`,
      monogram: 'BWL',
      accent: design.palette.accentAlt,
      kind: 'stat',
    });
  }

  const sponsorLabel =
    sponsor?.name || (overlayConfig?.showSponsor ? overlayConfig?.sponsorName : '') || '';
  if (sponsorLabel) {
    items.push({
      id: `sponsor_${sponsorLabel}`,
      label: 'PARTNER',
      detail: `Presented by ${sponsorLabel}`,
      logo: sponsor?.logo || overlayConfig?.sponsorLogo,
      monogram: getInitials(sponsorLabel),
      accent: design.palette.accentAlt,
      kind: 'sponsor',
    });
  }

  items.push({
    id: 'powered_by_cricsphere',
    label: 'CRICSPHERE',
    detail: 'Live Scoring · 4K Broadcast & Pro Analytics Platform',
    monogram: 'CS',
    accent: '#22D3EE',
    kind: 'sponsor',
  });

  return items;
}

function renderBallPip(
  b: any,
  idx: number,
  total: number,
  design: InternationalTickerDesign,
  isNew: boolean
) {
  const { label, kind } = formatDeliveryBadge(b, { widePenalty: 1, noBallPenalty: 1 });
  let bg = 'rgba(255, 255, 255, 0.16)';
  let color = '#FFFFFF';
  let border = 'rgba(255, 255, 255, 0.25)';

  if (kind === 'wicket') {
    bg = design.palette.wicketPrimary;
    color = '#FFFFFF';
    border = 'rgba(255,255,255,0.6)';
  } else if (kind === 'six') {
    bg = `linear-gradient(135deg, ${design.palette.sixPrimary}, ${design.palette.sixSecondary})`;
    color = '#FFFFFF';
    border = 'rgba(255,255,255,0.6)';
  } else if (kind === 'four') {
    bg = `linear-gradient(135deg, ${design.palette.fourPrimary}, ${design.palette.fourSecondary})`;
    color = '#FFFFFF';
    border = 'rgba(255,255,255,0.5)';
  } else if (kind === 'wide' || kind === 'noball') {
    bg = 'rgba(245, 158, 11, 0.35)';
    color = '#FEF08A';
    border = 'rgba(253, 224, 71, 0.6)';
  }

  const ballKey = b?.id || `${idx}_${total}_${label}`;
  return (
    <span
      key={ballKey}
      className={`min-w-[18px] h-[18px] px-[3px] rounded-[4px] flex items-center justify-center text-[9px] font-black font-mono leading-none shrink-0 ${
        isNew ? 'ticker-ball-pop' : ''
      }`}
      style={{ background: bg, color, border: `1px solid ${border}` }}
    >
      {label}
    </span>
  );
}

export const InternationalTickerSuite: React.FC<InternationalTickerSuiteProps> = ({
  matchState,
  overlayConfig,
  activeGraphic,
  sponsor,
}) => {
  const activePackage = resolveBroadcastPackage(overlayConfig);
  const pkgCopy = activePackage.copy;
  const gt = activePackage.graphicsTheme;
  const design = getTickerDesign(overlayConfig?.tickerDesignId || activePackage.tickerDesignId);
  const playStyle = getPlayStyleSpec(overlayConfig?.tickerPlayStyle || activePackage.tickerPlayStyle || design.defaultPlayStyle);
  const numStyle = getScoreNumberStyle(overlayConfig?.scoreNumberStyle || activePackage.scoreNumberStyle || 'frosted_glass');
  const autoLogoColors = overlayConfig?.autoLogoColors !== false;
  const { palette } = design;

  // Automatic team-logo dominant color contrast extraction for Batting & Bowling wings
  const batLogoPal = useTeamLogoPalette(
    matchState.battingTeamLogo,
    matchState.battingTeamShort,
    matchState.battingTeamName
  );
  const bowlLogoPal = useTeamLogoPalette(
    matchState.bowlingTeamLogo,
    matchState.bowlingTeamShort,
    matchState.bowlingTeamName
  );

  // Live refresh key when any player's uploaded photo changes
  const [photoVersion, setPhotoVersion] = useState(0);
  useEffect(() => {
    const onPhotoUpdate = () => setPhotoVersion((v) => v + 1);
    window.addEventListener('cs-player-photo-updated', onPhotoUpdate);
    return () => window.removeEventListener('cs-player-photo-updated', onPhotoUpdate);
  }, []);

  // Player uploaded portraits (only shown if genuine uploaded/profile photo exists!)
  const strikerPhoto = useMemo(
    () =>
      getUploadedPlayerPhoto(
        matchState.striker?.id,
        matchState.striker?.name,
        matchState.matchId,
        matchState.striker?.photoUrl
      ),
    [
      matchState.striker?.id,
      matchState.striker?.name,
      matchState.striker?.photoUrl,
      matchState.matchId,
      photoVersion,
    ]
  );
  const nonStrikerPhoto = useMemo(
    () =>
      getUploadedPlayerPhoto(
        matchState.nonStriker?.id,
        matchState.nonStriker?.name,
        matchState.matchId,
        matchState.nonStriker?.photoUrl
      ),
    [
      matchState.nonStriker?.id,
      matchState.nonStriker?.name,
      matchState.nonStriker?.photoUrl,
      matchState.matchId,
      photoVersion,
    ]
  );
  const bowlerPhoto = useMemo(
    () =>
      getUploadedPlayerPhoto(
        matchState.bowler?.id,
        matchState.bowler?.name,
        matchState.matchId,
        matchState.bowler?.photoUrl
      ),
    [
      matchState.bowler?.id,
      matchState.bowler?.name,
      matchState.bowler?.photoUrl,
      matchState.matchId,
      photoVersion,
    ]
  );

  const scale = overlayConfig?.scale ?? 1;
  const opacity = overlayConfig?.opacity ?? 1;
  const posClass = getLayoutPositionClasses(overlayConfig?.layoutStyle);
  const isCompact =
    overlayConfig?.layoutStyle === 'compact_bug' || overlayConfig?.layoutStyle === 'compact';

  const gType = (activeGraphic?.type || '').toUpperCase();
  const isInlineEvent = !activeGraphic || INLINE_TICKER_EVENTS.has(gType);

  // Track subtle delta pulses AND inline HD moving-object 4 / 6 celebration INSIDE the strip
  const prevScoreRef = useRef<{ runs: number; wickets: number; matchId: string }>({
    runs: matchState.runs,
    wickets: matchState.wickets,
    matchId: matchState.matchId,
  });
  const [pulseInfo, setPulseInfo] = useState<{ key: number; label: string; color: string } | null>(null);
  const [podPulseKey, setPodPulseKey] = useState(0);
  const [inlineBoundary, setInlineBoundary] = useState<{ kind: 'four' | 'six'; key: number } | null>(null);
  const [autoMilestone, setAutoMilestone] = useState<{ kind: '50' | '100'; key: number } | null>(null);
  const prevStrikerRef = useRef<{ id: string; runs: number; matchId: string }>({
    id: matchState.striker?.id || '',
    runs: matchState.striker?.runs || 0,
    matchId: matchState.matchId,
  });
  const celebratedMilestonesRef = useRef<Set<string>>(new Set());

  // Automatically trigger grand standalone 50 / 100 celebration graphic the moment a live batter crosses 50 or 100!
  useEffect(() => {
    const currId = matchState.striker?.id || matchState.striker?.name || '';
    const currRuns = matchState.striker?.runs || 0;
    const prev = prevStrikerRef.current;

    if (prev.matchId !== matchState.matchId) {
      celebratedMilestonesRef.current.clear();
      prevStrikerRef.current = { id: currId, runs: currRuns, matchId: matchState.matchId };
      setAutoMilestone(null);
      return;
    }

    if (prev.id === currId && currId) {
      const key50 = `${matchState.matchId}_${currId}_50`;
      const key100 = `${matchState.matchId}_${currId}_100`;
      if (prev.runs < 100 && currRuns >= 100 && !celebratedMilestonesRef.current.has(key100)) {
        celebratedMilestonesRef.current.add(key100);
        setAutoMilestone({ kind: '100', key: Date.now() });
      } else if (
        prev.runs < 50 &&
        currRuns >= 50 &&
        currRuns < 100 &&
        !celebratedMilestonesRef.current.has(key50)
      ) {
        celebratedMilestonesRef.current.add(key50);
        setAutoMilestone({ kind: '50', key: Date.now() });
      }
    }

    prevStrikerRef.current = { id: currId, runs: currRuns, matchId: matchState.matchId };
  }, [matchState.matchId, matchState.striker?.id, matchState.striker?.name, matchState.striker?.runs]);

  useEffect(() => {
    if (!autoMilestone) return;
    const ms = autoMilestone.kind === '100' ? 8600 : 6800;
    const t = setTimeout(() => setAutoMilestone(null), ms);
    return () => clearTimeout(t);
  }, [autoMilestone]);

  // Trigger inline 4/6 whenever operator/studio selects FOUR/SIX OR when live score increases by 4 or 6!
  useEffect(() => {
    if (gType === 'BOUNDARY_FOUR' || gType === 'FOUR') {
      setInlineBoundary({ kind: 'four', key: Date.now() });
    } else if (gType === 'BOUNDARY_SIX' || gType === 'SIX') {
      setInlineBoundary({ kind: 'six', key: Date.now() });
    }
  }, [gType, activeGraphic?.id]);

  useEffect(() => {
    const prev = prevScoreRef.current;
    if (prev.matchId !== matchState.matchId) {
      prevScoreRef.current = {
        runs: matchState.runs,
        wickets: matchState.wickets,
        matchId: matchState.matchId,
      };
      return;
    }

    const runDelta = matchState.runs - prev.runs;
    const wktDelta = matchState.wickets - prev.wickets;

    if (wktDelta > 0) {
      setPodPulseKey((k) => k + 1);
      setPulseInfo({ key: Date.now(), label: 'W', color: palette.wicketPrimary });
    } else if (runDelta === 4) {
      setPodPulseKey((k) => k + 1);
      setInlineBoundary({ kind: 'four', key: Date.now() });
    } else if (runDelta === 6) {
      setPodPulseKey((k) => k + 1);
      setInlineBoundary({ kind: 'six', key: Date.now() });
    } else if (runDelta > 0 && runDelta <= 3) {
      setPodPulseKey((k) => k + 1);
      setPulseInfo({ key: Date.now(), label: `+${runDelta}`, color: batLogoPal.accent });
    } else if (gType === 'FREE_HIT' || gType === 'NO_BALL' || gType === 'WIDE') {
      setPulseInfo({
        key: Date.now(),
        label: gType === 'FREE_HIT' ? 'FREE HIT' : gType === 'NO_BALL' ? 'NB' : 'WD',
        color: palette.accentAlt,
      });
    }

    prevScoreRef.current = {
      runs: matchState.runs,
      wickets: matchState.wickets,
      matchId: matchState.matchId,
    };
  }, [
    matchState.runs,
    matchState.wickets,
    matchState.matchId,
    gType,
    batLogoPal.accent,
    palette.accentAlt,
    palette.wicketPrimary,
  ]);

  useEffect(() => {
    if (!pulseInfo) return;
    const t = setTimeout(() => setPulseInfo(null), 1500);
    return () => clearTimeout(t);
  }, [pulseInfo]);

  useEffect(() => {
    if (!inlineBoundary) return;
    const t = setTimeout(() => setInlineBoundary(null), 3850);
    return () => clearTimeout(t);
  }, [inlineBoundary]);

  // Auto-rotating Board / Tournament / Live Updates rail
  const feedItems = useMemo(
    () => buildFeedItems(matchState, overlayConfig, sponsor, design, pkgCopy),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      matchState.matchId,
      matchState.boardId,
      matchState.competitionName,
      matchState.venue,
      matchState.statusNote,
      matchState.target,
      matchState.runsRequired,
      matchState.ballsRemaining,
      matchState.partnershipRuns,
      matchState.partnershipBalls,
      matchState.currentRunRate,
      matchState.striker?.name,
      matchState.striker?.runs,
      matchState.striker?.balls,
      matchState.bowler?.name,
      matchState.bowler?.wickets,
      matchState.bowler?.runs,
      matchState.bowler?.runsConceded,
      matchState.bowler?.overs,
      overlayConfig?.boardLogo,
      overlayConfig?.tournamentLogo,
      overlayConfig?.sponsorName,
      overlayConfig?.showSponsor,
      sponsor?.name,
      design.id,
      activePackage.id,
    ]
  );

  const [feedIdx, setFeedIdx] = useState(0);
  useEffect(() => {
    if (feedItems.length <= 1) return;
    const timer = setInterval(() => {
      setFeedIdx((prev) => (prev + 1) % feedItems.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [feedItems.length]);

  const activeFeed = feedItems[feedIdx % Math.max(1, feedItems.length)];
  const compIdentity = useMemo(
    () => getCompetitionIdentity(matchState, overlayConfig),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      matchState.matchId,
      matchState.boardId,
      matchState.competitionName,
      overlayConfig?.boardLogo,
      overlayConfig?.tournamentLogo,
    ]
  );

  const overlayKey = `${design.id}_${playStyle.id}_${activeGraphic?.id || 'card'}_${gType}`;
  const tickerShellKey = `${design.id}_${playStyle.id}_live_strip`;

  const subtleSheen = (
    <div
      className="pointer-events-none absolute inset-y-0 left-0 w-1/4 ticker-sheen-sweep"
      style={{
        background:
          'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.14) 50%, transparent 100%)',
      }}
    />
  );

  const surfaceRadius = design.borderRadius;
  const shellStyle: React.CSSProperties = {
    background: palette.stripBg,
    clipPath: design.clipPath !== 'none' ? design.clipPath : undefined,
    borderRadius: surfaceRadius,
    border: `1px solid ${palette.border}`,
    boxShadow: `0 12px 38px rgba(0, 0, 0, 0.48), ${palette.glow}`,
    backdropFilter: 'blur(12px)',
  };

  // =========================================================================
  // COMPANION GRAPHIC 1: WICKET / HAT-TRICK / DRS REVIEW
  // (Distinct colorful contrast, geometry & wording per active Broadcast Package)
  // =========================================================================
  if (!isInlineEvent && (gType === 'WICKET' || gType === 'HAT_TRICK' || gType === 'DRS_REVIEW')) {
    const isDRS = gType === 'DRS_REVIEW';
    const isHat = gType === 'HAT_TRICK';
    const headline = isDRS ? pkgCopy.drsHeadline : isHat ? pkgCopy.hatTrickHeadline : pkgCopy.wicketHeadline;
    const sublabel = isDRS
      ? pkgCopy.drsSubtitle
      : `${matchState.striker.name} · ${matchState.striker.runs}(${matchState.striker.balls})`;
    const cardBg = isDRS ? gt.drsGradient : isHat ? gt.hatTrickGradient : gt.wicketGradient;
    const cardBorder = isDRS ? gt.drsBorder : gt.wicketBorder;
    const accent = isDRS ? gt.drsAccent : isHat ? gt.hatTrickAccent : gt.wicketAccent;
    const emblemBg = isDRS ? `${gt.drsAccent}33` : isHat ? 'rgba(250,204,21,0.2)' : 'rgba(0,0,0,0.36)';

    return (
      <div
        key={overlayKey}
        className={`absolute ${posClass} z-30 pointer-events-none ${playStyle.cssClass}`}
        style={{
          transform: scale !== 1 ? `translateX(-50%) scale(${scale})` : undefined,
          opacity,
        }}
      >
        <div
          className={`relative overflow-hidden backdrop-blur-md ${gt.borderRadiusClass}`}
          style={{
            background: cardBg,
            clipPath: gt.clipPath || (design.clipPath !== 'none' ? design.clipPath : undefined),
            border: `1.5px solid ${cardBorder}`,
            boxShadow: gt.wicketGlow,
          }}
        >
          {subtleSheen}
          <div className="relative flex items-center justify-between px-5 sm:px-7 py-3 sm:py-3.5 gap-3">
            <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
              <div
                className={`w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center font-black text-xl sm:text-2xl shrink-0 text-white ${gt.borderRadiusClass}`}
                style={{
                  background: emblemBg,
                  border: `1.5px solid ${accent}`,
                  boxShadow: `0 0 18px ${accent}55`,
                }}
              >
                {isDRS ? 'TV' : isHat ? 'H3' : 'W'}
              </div>
              <div className="min-w-0">
                <div
                  className={`text-[10px] font-black uppercase ${gt.kickerTracking}`}
                  style={{ color: accent }}
                >
                  {isDRS ? pkgCopy.drsKicker : isHat ? pkgCopy.hatTrickKicker : pkgCopy.wicketKicker}
                </div>
                <div className={`text-xl sm:text-3xl text-white leading-none truncate mt-0.5 ${gt.headingFontClass}`}>
                  {headline}
                </div>
                <div className="text-[11px] sm:text-xs font-semibold text-white/90 mt-1 truncate">
                  {sublabel}
                </div>
              </div>
            </div>

            <div className="text-right shrink-0 pl-4 border-l border-white/25">
              <div className="text-[10px] font-bold uppercase tracking-wider text-white/85">
                {matchState.bowler.name}
              </div>
              <div className="text-lg sm:text-2xl font-black font-mono text-white tabular-nums leading-tight">
                <FlipDigits
                  value={`${matchState.bowler.wickets}-${matchState.bowler.runsConceded ?? matchState.bowler.runs}`}
                  numberStyle={numStyle.id}
                />
              </div>
              <div className="text-[10px] font-mono text-white/85">
                {matchState.runs}-{matchState.wickets} ({matchState.overs})
              </div>
            </div>
          </div>
          <div className="h-[3px] w-full" style={{ background: isDRS ? gt.drsAccent : isHat ? gt.hatTrickAccent : gt.beamGradient }} />
        </div>
      </div>
    );
  }

  // =========================================================================
  // COMPANION GRAPHIC 2: NEW TRANSPARENT PLAYING XI / SQUAD SHOWCASE
  // =========================================================================
  if (
    !isInlineEvent &&
    (gType === 'SQUAD' ||
      gType === 'TEAM_SQUAD' ||
      gType === 'SQUAD_LINEUP' ||
      gType === 'PLAYING_XI' ||
      gType === 'BATTING_XI' ||
      gType === 'BOWLING_XI' ||
      gType === 'TEAM_LINEUP' ||
      gType === 'TEAM_SHEET')
  ) {
    const focusMode =
      gType === 'BATTING_XI' ? 'batting' : gType === 'BOWLING_XI' ? 'bowling' : 'both';
    return (
      <div
        key={overlayKey}
        className="absolute bottom-4 left-1/2 -translate-x-1/2 z-40 pointer-events-none"
      >
        <PlayingXISquadCard
          matchState={matchState}
          batPalette={{
            primary: autoLogoColors ? batLogoPal.primary : gt.accentA,
            accent: autoLogoColors ? batLogoPal.accent : gt.accentA,
          }}
          bowlPalette={{
            primary: autoLogoColors ? bowlLogoPal.primary : gt.accentB,
            accent: autoLogoColors ? bowlLogoPal.accent : gt.accentB,
          }}
          competitionLabel={compIdentity.tournamentName || compIdentity.boardName}
          competitionLogo={compIdentity.tournamentLogo || compIdentity.boardLogo}
          opacity={opacity}
          focusMode={focusMode}
          broadcastPackage={activePackage}
        />
      </div>
    );
  }

  // =========================================================================
  // COMPANION GRAPHIC 2A: NEW TRANSPARENT TARGET & RRR CHASE SHOWCASE
  // =========================================================================
  if (
    !isInlineEvent &&
    (gType === 'SCOREBUG_CHASE' ||
      gType === 'SCOREBUG_RRR' ||
      gType === 'REQUIRED_RUN_RATE' ||
      gType === 'TARGET_ANNOUNCEMENT' ||
      gType === 'TARGET_RRR' ||
      gType === 'TARGET_CHASE' ||
      gType === 'TARGET' ||
      gType === 'CHASE_SUMMARY' ||
      gType === 'NEED_RUNS')
  ) {
    return (
      <div
        key={overlayKey}
        className="absolute bottom-5 left-1/2 -translate-x-1/2 z-40 pointer-events-none"
      >
        <TargetChaseCard
          matchState={matchState}
          batPalette={{
            primary: autoLogoColors ? batLogoPal.primary : gt.accentA,
            accent: autoLogoColors ? batLogoPal.accent : gt.accentA,
          }}
          bowlPalette={{
            primary: autoLogoColors ? bowlLogoPal.primary : gt.accentB,
            accent: autoLogoColors ? bowlLogoPal.accent : gt.accentB,
          }}
          competitionLabel={compIdentity.tournamentName || compIdentity.boardName}
          competitionLogo={compIdentity.tournamentLogo || compIdentity.boardLogo}
          opacity={opacity}
          broadcastPackage={activePackage}
        />
      </div>
    );
  }

  // =========================================================================
  // COMPANION GRAPHIC 2A-2: NEW TRANSPARENT OVER SUMMARY SHOWCASE
  // =========================================================================
  if (
    !isInlineEvent &&
    (gType === 'OVER_SUMMARY' ||
      gType === 'OVER_BY_OVER_SUMMARY' ||
      gType === 'LAST_OVER' ||
      gType === 'THIS_OVER_SUMMARY' ||
      gType === 'OVER_RECAP')
  ) {
    return (
      <div
        key={overlayKey}
        className="absolute bottom-5 left-1/2 -translate-x-1/2 z-40 pointer-events-none"
      >
        <OverSummaryCard
          matchState={matchState}
          batPalette={{
            primary: autoLogoColors ? batLogoPal.primary : gt.accentA,
            accent: autoLogoColors ? batLogoPal.accent : gt.accentA,
          }}
          bowlPalette={{
            primary: autoLogoColors ? bowlLogoPal.primary : gt.accentB,
            accent: autoLogoColors ? bowlLogoPal.accent : gt.accentB,
          }}
          bowlerPhotoUrl={bowlerPhoto}
          competitionLabel={compIdentity.tournamentName || compIdentity.boardName}
          competitionLogo={compIdentity.tournamentLogo || compIdentity.boardLogo}
          opacity={opacity}
          broadcastPackage={activePackage}
        />
      </div>
    );
  }

  // =========================================================================
  // COMPANION GRAPHIC 2A-3: NEW TRANSPARENT MATCHUP VERSUS SHOWCASE
  // =========================================================================
  if (
    !isInlineEvent &&
    (gType === 'MATCHUP_VERSUS_LEAGUE' ||
      gType === 'TEAM_A_VS_TEAM_B' ||
      gType === 'MATCH_INTRO' ||
      gType === 'VERSUS' ||
      gType === 'MATCHUP')
  ) {
    return (
      <div
        key={overlayKey}
        className="absolute bottom-6 left-1/2 -translate-x-1/2 z-40 pointer-events-none"
      >
        <MatchupVersusCard
          matchState={matchState}
          batPalette={{
            primary: autoLogoColors ? batLogoPal.primary : gt.accentA,
            accent: autoLogoColors ? batLogoPal.accent : gt.accentA,
          }}
          bowlPalette={{
            primary: autoLogoColors ? bowlLogoPal.primary : gt.accentB,
            accent: autoLogoColors ? bowlLogoPal.accent : gt.accentB,
          }}
          competitionLabel={compIdentity.tournamentName || compIdentity.boardName}
          competitionLogo={compIdentity.tournamentLogo || compIdentity.boardLogo}
          opacity={opacity}
          broadcastPackage={activePackage}
        />
      </div>
    );
  }

  // =========================================================================
  // COMPANION GRAPHIC 2A-4: CRICSPHERE APP BRAND SHOWCASE BUMPER
  // =========================================================================
  if (
    !isInlineEvent &&
    (gType === 'APP_BRAND_SHOWCASE' ||
      gType === 'APP_BRANDING' ||
      gType === 'PLATFORM_SHOWCASE' ||
      gType === 'POWERED_BY_APP' ||
      gType === 'POWERED_BY_CRICSPHERE')
  ) {
    return (
      <div
        key={overlayKey}
        className="absolute bottom-6 left-1/2 -translate-x-1/2 z-40 pointer-events-none"
      >
        <AppBrandShowcaseCard
          matchState={matchState}
          opacity={opacity}
          broadcastPackage={activePackage}
        />
      </div>
    );
  }

  // =========================================================================
  // COMPANION GRAPHIC 2B: GRAND STANDALONE 50 (HALF-CENTURY) & 100 (CENTURY)
  // Separate hero celebration card with XL portrait & full match stats
  // =========================================================================
  if (
    !isInlineEvent &&
    (gType === 'BATTER_50' || gType === 'BATTER_100' || gType === 'BATTER_MILESTONE')
  ) {
    const milestoneKind: '50' | '100' =
      gType === 'BATTER_100' || (gType === 'BATTER_MILESTONE' && (matchState.striker?.runs || 0) >= 100)
        ? '100'
        : '50';
    return (
      <div
        key={overlayKey}
        className="absolute bottom-5 left-1/2 -translate-x-1/2 z-40 pointer-events-none"
      >
        <BatterMilestoneHeroCard
          kind={milestoneKind}
          matchState={matchState}
          photoUrl={strikerPhoto}
          teamColorPrimary={autoLogoColors ? batLogoPal.primary : undefined}
          competitionLabel={compIdentity.tournamentName || compIdentity.boardName}
          competitionLogo={compIdentity.tournamentLogo || compIdentity.boardLogo}
          opacity={opacity}
          broadcastPackage={activePackage}
        />
      </div>
    );
  }

  // =========================================================================
  // COMPANION GRAPHIC 2C: MODERN ANIMATED BROADCAST SCORECARD
  // Full innings scorecard (batting + bowling), Batting-only, or Bowling-only
  // =========================================================================
  if (
    !isInlineEvent &&
    (gType === 'FULL_SCORECARD' ||
      gType === 'BATTING_SCORECARD' ||
      gType === 'BOWLING_SCORECARD' ||
      gType === 'INNINGS_BREAK' ||
      gType === 'INNINGS_SUMMARY' ||
      gType === 'SCORECARD')
  ) {
    const scorecardMode: BroadcastScorecardMode =
      gType === 'BATTING_SCORECARD'
        ? 'BATTING'
        : gType === 'BOWLING_SCORECARD'
        ? 'BOWLING'
        : 'FULL';
    return (
      <div
        key={overlayKey}
        className="absolute inset-x-0 bottom-4 z-40 mx-auto w-[97%] max-w-[1220px] pointer-events-none"
      >
        <BroadcastScorecardGraphic
          mode={scorecardMode}
          matchState={matchState}
          activeGraphic={activeGraphic}
          batPalette={{
            primary: autoLogoColors ? batLogoPal.primary : palette.accent,
            accent: autoLogoColors ? batLogoPal.accent : palette.accent,
          }}
          bowlPalette={{
            primary: autoLogoColors ? bowlLogoPal.primary : palette.accentAlt,
            accent: autoLogoColors ? bowlLogoPal.accent : palette.accentAlt,
          }}
          competitionLabel={compIdentity.tournamentName || compIdentity.boardName}
          competitionLogo={compIdentity.tournamentLogo || compIdentity.boardLogo}
          opacity={opacity}
          broadcastPackage={activePackage}
        />
      </div>
    );
  }

  // =========================================================================
  // COMPANION GRAPHIC 3: PLAYER RECORDS / STATS SPOTLIGHT
  // =========================================================================
  if (
    !isInlineEvent &&
    (gType === 'PLAYER_RECORDS' ||
      gType === 'PLAYER_STATISTICS' ||
      gType === 'PLAYER_STATS' ||
      gType === 'BOWLER_3_WICKETS' ||
      gType === 'BOWLER_5_WICKETS' ||
      gType === 'PLAYER_OF_MATCH' ||
      gType === 'TOURNAMENT_TOP_SCORER' ||
      gType === 'TOURNAMENT_TOP_WICKET_TAKER')
  ) {
    const isBowlerCard = gType.includes('BOWLER') || gType.includes('WICKET_TAKER');
    const milestoneLabel =
      gType === 'BOWLER_5_WICKETS'
        ? '5-WICKET HAUL'
        : gType === 'BOWLER_3_WICKETS'
        ? '3-WICKET HAUL'
        : gType === 'PLAYER_OF_MATCH'
        ? 'PLAYER OF THE MATCH'
        : activeGraphic?.title || pkgCopy.playerRecordDefault;

    const name = isBowlerCard ? matchState.bowler.name : matchState.striker.name;
    const cardPhoto = isBowlerCard ? bowlerPhoto : strikerPhoto;
    const stats = isBowlerCard
      ? [
          { label: 'WKTS', value: String(matchState.bowler.wickets) },
          { label: 'RUNS', value: String(matchState.bowler.runsConceded ?? matchState.bowler.runs) },
          { label: 'OV', value: matchState.bowler.overs },
          { label: 'ECON', value: matchState.bowler.economy.toFixed(2) },
        ]
      : [
          { label: 'RUNS', value: String(matchState.striker.runs) },
          { label: 'BALLS', value: String(matchState.striker.balls) },
          { label: '4s/6s', value: `${matchState.striker.fours}/${matchState.striker.sixes}` },
          { label: 'SR', value: matchState.striker.strikeRate.toFixed(1) },
        ];

    return (
      <div
        key={overlayKey}
        className={`absolute ${posClass} z-30 pointer-events-none ${playStyle.cssClass}`}
        style={{ opacity }}
      >
        <div
          className={`relative overflow-hidden backdrop-blur-md ${gt.borderRadiusClass}`}
          style={{
            background: gt.glassBg,
            clipPath: gt.clipPath,
            border: `1.5px solid ${gt.borderColor}`,
            boxShadow: gt.shadow,
          }}
        >
          {subtleSheen}
          <div className="relative flex flex-wrap sm:flex-nowrap items-center justify-between px-5 sm:px-7 py-3.5 gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              {cardPhoto ? (
                <img
                  src={cardPhoto}
                  alt={name}
                  className={`w-12 h-12 sm:w-14 sm:h-14 object-cover object-top border-2 shrink-0 ${gt.borderRadiusClass}`}
                  style={{ borderColor: gt.accentA }}
                />
              ) : (
                <div
                  className={`w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center font-black text-base sm:text-lg shrink-0 ${gt.borderRadiusClass}`}
                  style={{
                    background: `linear-gradient(135deg, ${gt.accentA} 0%, ${gt.accentB} 100%)`,
                    color: gt.isLight ? '#FFFFFF' : '#060A14',
                  }}
                >
                  {getInitials(name)}
                </div>
              )}
              <div className="min-w-0">
                <div
                  className={`text-[10px] font-black uppercase ${gt.kickerTracking} truncate`}
                  style={{ color: gt.accentA, textShadow: gt.textShadow }}
                >
                  {milestoneLabel}
                </div>
                <div
                  className={`text-lg sm:text-2xl leading-tight truncate ${gt.headingFontClass}`}
                  style={{ color: gt.textPrimary, textShadow: gt.textShadow }}
                >
                  {name}
                </div>
                <div className="text-[10px] font-semibold truncate" style={{ color: gt.textMuted }}>
                  {isBowlerCard ? matchState.bowlingTeamName : matchState.battingTeamName} ·{' '}
                  {compIdentity.tournamentName || compIdentity.boardName || 'Live Feed'}
                </div>
              </div>
            </div>

            <div className="flex items-center divide-x shrink-0" style={{ borderColor: gt.dividerColor }}>
              {stats.map((st) => (
                <div key={st.label} className="px-3 sm:px-4 text-center min-w-[54px]">
                  <div
                    className="text-base sm:text-xl font-black font-mono tabular-nums leading-none"
                    style={{ color: gt.textPrimary, textShadow: gt.textShadow }}
                  >
                    <FlipDigits value={st.value} numberStyle={numStyle.id} />
                  </div>
                  <div
                    className="text-[8px] sm:text-[9px] font-black uppercase tracking-wider mt-1"
                    style={{ color: gt.accentB }}
                  >
                    {st.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="h-[3px] w-full" style={{ background: gt.beamGradient }} />
        </div>
      </div>
    );
  }

  // =========================================================================
  // COMPANION GRAPHIC 4: GENERIC MODERN BROADCAST CALLOUT
  // =========================================================================
  if (!isInlineEvent && activeGraphic) {
    const overBalls = matchState.currentOverBalls.slice(-6);
    return (
      <div
        key={overlayKey}
        className={`absolute ${posClass} z-30 pointer-events-none ${playStyle.cssClass}`}
        style={{ opacity }}
      >
        <div className="relative overflow-hidden" style={shellStyle}>
          {subtleSheen}
          <div className="relative flex items-center justify-between px-5 sm:px-7 py-3 gap-4">
            <div className="flex items-center gap-3 min-w-0">
              {(compIdentity.boardLogo || compIdentity.tournamentLogo) && (
                <img
                  src={compIdentity.boardLogo || compIdentity.tournamentLogo}
                  alt={compIdentity.boardName || compIdentity.tournamentName}
                  className="w-8 h-8 rounded-md object-cover border border-white/15 shrink-0"
                />
              )}
              <div className="min-w-0">
                <div
                  className="text-[10px] font-black uppercase tracking-[0.22em] truncate"
                  style={{ color: palette.accent }}
                >
                  {compIdentity.boardName || compIdentity.tournamentName || 'Live Feed'}
                </div>
                <div
                  className="text-base sm:text-xl font-black uppercase tracking-tight leading-tight truncate mt-0.5"
                  style={{ color: palette.textPrimary }}
                >
                  {activeGraphic.title || gType.replace(/_/g, ' ')}
                </div>
                <div className="text-[11px] truncate" style={{ color: palette.textMuted }}>
                  {activeGraphic.subtitle || matchState.statusNote || matchState.venue}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {overBalls.map((b, i) => renderBallPip(b, i, overBalls.length, design, false))}
            </div>
          </div>
          <div
            className="h-[2px] w-full"
            style={{ background: `linear-gradient(90deg, ${palette.accent}, ${palette.accentAlt})` }}
          />
        </div>
      </div>
    );
  }

  // =========================================================================
  // MAIN SMART INTERNATIONAL LIVE TICKER STRIP
  //  - Left Wing: Auto-matched to BATTING team logo color + modern GLASS Total Score
  //  - Center Stage: Crisp contrast Batters deck with pop-out real player headshots
  //  - Right Wing: Auto-matched to BOWLING team logo color + pop-out bowler headshot
  //  - Inline HD Moving-Object FOUR (4) & SIX (6) sweep directly inside the strip!
  // =========================================================================
  // Double-guard: if an over just completed (`legalBalls % 6 === 0` and > 0), show fresh empty new-over slots!
  const activeOverDisplayBalls = (() => {
    const raw = matchState.currentOverBalls || [];
    const legalBalls = matchState.legalBalls || 0;
    const isExactOverBreak = legalBalls > 0 && legalBalls % 6 === 0;
    if (isExactOverBreak && raw.length > 0) {
      const legalCountInRaw = raw.filter(
        (b) => !b.isExtra || (b.extraType !== 'WD' && b.extraType !== 'NB')
      ).length;
      if (legalCountInRaw >= 6) return [];
    }
    return raw;
  })();
  const currentOverNumberLabel = Math.floor((matchState.legalBalls || 0) / 6) + 1;
  const overBalls = activeOverDisplayBalls.slice(isCompact ? -4 : -6);

  // Wing styling: automatically matches team logo contrast when autoLogoColors !== false
  const batWingBg = autoLogoColors ? batLogoPal.gradient : palette.scorePodBg;
  const batWingText = autoLogoColors ? batLogoPal.text : palette.scorePodText;
  const batWingMuted = autoLogoColors ? batLogoPal.textMuted : 'rgba(255,255,255,0.78)';
  const batWingBorder = autoLogoColors ? batLogoPal.border : design.zones.scorePodBorder;

  const bowlWingBg = autoLogoColors ? bowlLogoPal.gradient : design.zones.bowlerBg;
  const bowlWingText = autoLogoColors ? bowlLogoPal.text : design.zones.bowlerText;
  const bowlWingMuted = autoLogoColors ? bowlLogoPal.textMuted : design.zones.bowlerMuted;
  const bowlWingAccent = autoLogoColors ? bowlLogoPal.accent : design.zones.bowlerAccent;
  const bowlWingBorder = autoLogoColors ? bowlLogoPal.border : design.zones.bowlerBorder;

  // High-contrast neutral center stage so player headshots pop dramatically (just like Willow/Star)
  const centerIsLight = autoLogoColors ? true : design.isLightSurface;
  const centerBg = autoLogoColors
    ? 'linear-gradient(180deg, rgba(248, 250, 252, 0.96) 0%, rgba(226, 232, 240, 0.95) 100%)'
    : design.zones.batterBg;
  const centerText = centerIsLight ? '#0B1324' : design.zones.batterText;
  const centerMuted = centerIsLight ? '#475569' : design.zones.batterMuted;
  const centerDivider = centerIsLight ? 'rgba(15, 23, 42, 0.14)' : design.zones.batterBorder;
  const centerAccent = autoLogoColors ? batLogoPal.primary : design.zones.batterAccent;

  // Glass Score Pod surface styling per chosen ScoreNumberStyleId
  const scorePodBoxClass =
    numStyle.id === 'frosted_glass'
      ? 'backdrop-blur-md bg-white/18 border border-white/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_4px_14px_rgba(0,0,0,0.28)] rounded-lg px-2.5 sm:px-3 py-1'
      : numStyle.id === 'neon_kinetic'
      ? 'bg-black/35 border border-cyan-300/70 shadow-[0_0_16px_rgba(34,211,238,0.48),inset_0_0_10px_rgba(34,211,238,0.2)] rounded-lg px-2.5 sm:px-3 py-1'
      : numStyle.id === 'metallic_chrome'
      ? 'bg-gradient-to-b from-slate-900/90 to-black/90 border border-white/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] rounded-lg px-2.5 sm:px-3 py-1'
      : numStyle.id === 'split_flap'
      ? 'px-1 py-0.5'
      : 'px-1 py-0.5';

  const scoreTextClass =
    numStyle.id === 'metallic_chrome'
      ? 'bg-gradient-to-b from-white via-slate-200 to-slate-400 bg-clip-text text-transparent drop-shadow'
      : numStyle.id === 'neon_kinetic'
      ? 'text-white drop-shadow-[0_0_10px_rgba(103,232,249,0.85)]'
      : 'drop-shadow-sm';

  return (
    <div
      key={tickerShellKey}
      className={`absolute ${posClass} z-20 pointer-events-none overflow-visible ${playStyle.cssClass}`}
      style={{ opacity }}
    >
      {/* OUTER SHELL: overflow-visible so pop-out player portraits rise gracefully above the strip */}
      <div
        className="relative overflow-visible"
        style={{
          borderRadius: surfaceRadius,
          boxShadow: `0 14px 40px rgba(0, 0, 0, 0.52), ${autoLogoColors ? batLogoPal.glow : palette.glow}`,
        }}
      >
        {/* PRIMARY 3-WING SMART BROADCAST BAR */}
        <div className="relative flex items-stretch overflow-visible min-h-[54px] sm:min-h-[60px]">
          {/* WING 1: BATTING TEAM LOGO-COLORED HERO + MODERN GLASS TOTAL SCORE */}
          <div
            className={`relative flex items-center gap-2 sm:gap-3 px-2.5 sm:px-4 py-1.5 shrink-0 ${
              isCompact ? 'rounded-l-xl rounded-r-xl' : 'rounded-tl-md sm:rounded-tl-lg'
            }`}
            style={{
              background: batWingBg,
              color: batWingText,
              borderTop: `1px solid ${batWingBorder}`,
              borderLeft: `1px solid ${batWingBorder}`,
              borderBottom: `1px solid ${batWingBorder}`,
              clipPath:
                !isCompact && design.geometry === 'skew'
                  ? 'polygon(0 0, 100% 0, calc(100% - 10px) 100%, 0 100%)'
                  : undefined,
              paddingRight: !isCompact && design.geometry === 'skew' ? '22px' : undefined,
            }}
          >
            {/* Show logo + single team short name; if no logo exists, show team short name ONLY ONCE (never duplicate!) */}
            {matchState.battingTeamLogo ? (
              <>
                <img
                  src={matchState.battingTeamLogo}
                  alt={matchState.battingTeamShort}
                  className={`${isCompact ? 'w-8 h-8' : 'w-9 h-9 sm:w-10 sm:h-10'} object-contain rounded-md shrink-0 bg-transparent`}
                  style={{ filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.4))' }}
                />
                <div className="leading-none hidden sm:block min-w-[34px]">
                  <div className="text-xs sm:text-[14px] font-black uppercase tracking-wider whitespace-nowrap">
                    <SmoothSwapText value={matchState.battingTeamShort} />
                  </div>
                  <div className="text-[8px] font-black uppercase tracking-[0.18em] mt-1" style={{ color: batWingMuted }}>
                    {matchState.powerplayActive ? 'PP' : 'BAT'}
                  </div>
                </div>
              </>
            ) : (
              <div className="leading-none px-1.5 py-1 rounded-md bg-black/25 border border-white/25 min-w-[40px] text-center shrink-0">
                <div className="text-xs sm:text-[14px] font-black uppercase tracking-wider whitespace-nowrap text-white">
                  <SmoothSwapText value={matchState.battingTeamShort} />
                </div>
                <div className="text-[7px] font-black uppercase tracking-[0.18em] mt-0.5" style={{ color: batWingMuted }}>
                  {matchState.powerplayActive ? 'PP' : 'BAT'}
                </div>
              </div>
            )}

            {/* GLASS TOTAL SCORE POD — Varied Modern Number-Change Animations */}
            <div className="relative flex items-center">
              <div
                key={podPulseKey > 0 ? `pod_${podPulseKey}` : 'pod_base'}
                className={`flex items-center gap-2 ${scorePodBoxClass} ${
                  podPulseKey > 0 ? 'ticker-digit-pod-pulse' : ''
                }`}
              >
                <span
                  className={`text-[24px] sm:text-[32px] font-black font-mono tabular-nums tracking-tight leading-none inline-flex items-baseline ${scoreTextClass}`}
                >
                  <FlipDigits
                    value={matchState.runs}
                    numberStyle={numStyle.id}
                    splitFlapCards={numStyle.id === 'split_flap'}
                    variedAnimations
                  />
                  <span className="opacity-70 mx-[2px] text-[18px] sm:text-[24px] text-white">-</span>
                  <FlipDigits
                    value={matchState.wickets}
                    numberStyle={numStyle.id}
                    splitFlapCards={numStyle.id === 'split_flap'}
                    variedAnimations
                  />
                </span>

                <span
                  className="flex flex-col items-start leading-none pl-1.5 border-l"
                  style={{ borderColor: 'rgba(255,255,255,0.28)' }}
                >
                  <span className="text-[8px] font-black uppercase tracking-[0.14em]" style={{ color: batWingMuted }}>
                    OV
                  </span>
                  <span className="text-[11px] sm:text-[13px] font-black font-mono tabular-nums mt-0.5">
                    <FlipDigits value={matchState.overs} numberStyle={numStyle.id} />
                  </span>
                </span>
              </div>

              {/* Subtle floating +1 / +2 / +3 / W / WD / NB pulse whisper */}
              {pulseInfo && (
                <span
                  key={pulseInfo.key}
                  className="ticker-run-whisper absolute -top-3 right-1 px-1.5 py-[2px] rounded text-[9px] font-black font-mono leading-none shadow-lg z-30"
                  style={{ background: pulseInfo.color, color: '#060A14' }}
                >
                  {pulseInfo.label}
                </span>
              )}
            </div>
          </div>

          {/* WING 2: SMART CENTER BATTERS STAGE — Compact transparent cutout + crisp full readable name */}
          {!isCompact && (
            <div
              className="hidden md:flex relative flex-1 min-w-0 items-stretch justify-around px-2 sm:px-2.5 gap-1.5 sm:gap-2 overflow-visible"
              style={{
                background: centerBg,
                color: centerText,
                borderTop: `1px solid ${centerDivider}`,
                borderBottom: `1px solid ${centerDivider}`,
              }}
            >
              {[
                { b: matchState.striker, photo: strikerPhoto, idx: 0 },
                { b: matchState.nonStriker, photo: nonStrikerPhoto, idx: 1 },
              ].map(({ b, photo, idx }) => {
                const onStrike = b.isOnStrike || idx === 0;
                const displayName = formatSmartPlayerName(b.name);
                return (
                  <div
                    key={b.id || idx}
                    className={`flex items-center gap-1 min-w-0 flex-1 overflow-visible ${
                      idx === 1 ? 'pl-2.5 border-l' : ''
                    }`}
                    style={idx === 1 ? { borderColor: centerDivider } : undefined}
                  >
                    <PopOutPortrait
                      photoUrl={photo}
                      alt={b.name}
                      accentColor={centerAccent}
                      size="bat"
                    />

                    <div className="min-w-0 flex-1 py-1 leading-tight">
                      <div className="flex items-center gap-0.5 min-w-0">
                        {onStrike && (
                          <span
                            className="text-[10px] font-black shrink-0"
                            style={{ color: centerAccent }}
                            aria-hidden="true"
                          >
                            ▸
                          </span>
                        )}
                        <span
                          className={`text-[11px] sm:text-[12px] lg:text-[13px] tracking-tight uppercase truncate ${
                            onStrike ? 'font-black' : 'font-bold opacity-85'
                          }`}
                          title={b.name}
                        >
                          <SmoothSwapText value={displayName} />
                        </span>
                      </div>

                      <div className="flex items-baseline gap-1 mt-0.5 font-mono tabular-nums pl-0.5">
                        <span className="text-[15px] sm:text-[17px] font-black leading-none">
                          <FlipDigits value={b.runs} numberStyle={numStyle.id} />
                        </span>
                        <span className="text-[10px] font-bold" style={{ color: centerMuted }}>
                          (<FlipDigits value={b.balls} numberStyle="editorial_mono" />)
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* WING 3: BOWLING TEAM LOGO-COLORED ZONE WITH POP-OUT BOWLER HEADSHOT */}
          {!isCompact ? (
            <div
              className="hidden sm:flex relative items-center gap-2.5 px-3 sm:px-4 py-1 shrink-0 rounded-tr-md sm:rounded-tr-lg overflow-visible"
              style={{
                background: bowlWingBg,
                color: bowlWingText,
                borderTop: `1px solid ${bowlWingBorder}`,
                borderRight: `1px solid ${bowlWingBorder}`,
                borderBottom: `1px solid ${bowlWingBorder}`,
              }}
            >
              <PopOutPortrait
                photoUrl={bowlerPhoto}
                alt={matchState.bowler.name}
                accentColor={bowlWingAccent}
                size="bowl"
              />

              <div className="flex flex-col justify-center leading-tight min-w-[146px] lg:min-w-[186px]">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] sm:text-[12px] font-black uppercase truncate max-w-[96px]">
                    <SmoothSwapText value={matchState.bowler.name.split(' ').slice(-1)[0]} />
                  </span>
                  <span className="text-[11px] font-black font-mono tabular-nums inline-flex items-baseline gap-1">
                    <FlipDigits
                      value={`${matchState.bowler.wickets}-${matchState.bowler.runsConceded ?? matchState.bowler.runs}`}
                      numberStyle={numStyle.id}
                    />
                    <span className="text-[9px] font-bold" style={{ color: bowlWingMuted }}>
                      {matchState.bowler.overs}
                    </span>
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 mt-1">
                  <span
                    className="text-[9px] font-black font-mono uppercase tracking-wider shrink-0"
                    style={{ color: bowlWingAccent }}
                  >
                    {matchState.target ? (
                      <>{pkgCopy.targetLabel} {matchState.target}</>
                    ) : (
                      <>{pkgCopy.crrLabel} {matchState.currentRunRate.toFixed(1)}</>
                    )}
                  </span>

                  <div className="flex items-center gap-[3px]">
                    {overBalls.length > 0 ? (
                      overBalls.map((b, i) =>
                        renderBallPip(b, i, overBalls.length, design, i === overBalls.length - 1)
                      )
                    ) : (
                      <div className="flex items-center gap-[3px]" aria-label={`Over ${currentOverNumberLabel} ready`}>
                        <span
                          className="text-[8px] font-black font-mono uppercase tracking-wider mr-1 opacity-75"
                          style={{ color: bowlWingMuted }}
                        >
                          OV {currentOverNumberLabel}
                        </span>
                        {[0, 1, 2, 3, 4, 5].map((slot) => (
                          <span
                            key={slot}
                            className="w-[14px] h-[14px] rounded-[3px] border border-dashed border-white/30 bg-white/5 shrink-0"
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="hidden lg:flex flex-col items-center justify-center gap-0.5 pl-2 border-l border-white/20 shrink-0">
                {matchState.bowlingTeamLogo ? (
                  <>
                    <img
                      src={matchState.bowlingTeamLogo}
                      alt={matchState.bowlingTeamShort}
                      className="w-8 h-8 object-contain rounded-md bg-transparent shrink-0"
                      style={{ filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.4))' }}
                    />
                    <span className="text-[8px] font-black uppercase tracking-wider leading-none" style={{ color: bowlWingMuted }}>
                      {matchState.bowlingTeamShort}
                    </span>
                  </>
                ) : (
                  <div className="px-1.5 py-1 rounded-md bg-black/25 border border-white/25 text-center">
                    <span className="text-[10px] font-black uppercase tracking-wider leading-none text-white">
                      {matchState.bowlingTeamShort}
                    </span>
                    <div className="text-[7px] font-black uppercase tracking-[0.14em] mt-0.5" style={{ color: bowlWingMuted }}>
                      BWL
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div
              className="flex items-center gap-1 px-2 rounded-r-xl"
              style={{ background: bowlWingBg }}
            >
              {overBalls.length > 0 ? (
                overBalls.map((b, i) =>
                  renderBallPip(b, i, overBalls.length, design, i === overBalls.length - 1)
                )
              ) : (
                <span
                  className="text-[9px] font-black font-mono uppercase tracking-wider px-1 opacity-80"
                  style={{ color: bowlWingMuted }}
                >
                  OV {currentOverNumberLabel}
                </span>
              )}
            </div>
          )}

          {/* Mobile-only bowling wing pills */}
          {!isCompact && (
            <div
              className="flex sm:hidden flex-1 items-center justify-end gap-1 px-2 rounded-tr-md"
              style={{ background: bowlWingBg }}
            >
              {overBalls.length > 0 ? (
                overBalls.slice(-4).map((b, i, arr) =>
                  renderBallPip(b, i, arr.length, design, i === arr.length - 1)
                )
              ) : (
                <span
                  className="text-[9px] font-black font-mono uppercase tracking-wider px-1 opacity-80"
                  style={{ color: bowlWingMuted }}
                >
                  OV {currentOverNumberLabel}
                </span>
              )}
            </div>
          )}

          {/* INLINE HD MOVING-OBJECT FOUR (4) & SIX (6) ANIMATION — THEMED PER PACKAGE */}
          {inlineBoundary && (
            <div
              key={`bnd_${inlineBoundary.kind}_${inlineBoundary.key}`}
              className="ticker-boundary-sweep pointer-events-none absolute inset-0 z-30 overflow-hidden flex items-center justify-between px-4 sm:px-8"
              style={{
                background:
                  inlineBoundary.kind === 'six' ? gt.sixGradient : gt.fourGradient,
                borderRadius: 'inherit',
                border: `1.5px solid ${
                  inlineBoundary.kind === 'six' ? gt.sixBorder : gt.fourBorder
                }`,
                boxShadow:
                  inlineBoundary.kind === 'six' ? gt.sixGlow : gt.fourGlow,
              }}
            >
              {/* Luminous comet trail sweeping across the strip */}
              <div
                className="ticker-comet-trail pointer-events-none absolute inset-y-0 left-0 w-2/3"
                style={{
                  background: `linear-gradient(90deg, transparent 0%, ${
                    inlineBoundary.kind === 'six' ? gt.sixAccent : gt.fourAccent
                  }66 45%, rgba(255,255,255,0.85) 85%, transparent 100%)`,
                }}
              />

              {/* Moving HD Cricket Ball SVG object */}
              <div
                className={`pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 z-10 ${
                  inlineBoundary.kind === 'six' ? 'ticker-ball-six-arc' : 'ticker-ball-four-race'
                }`}
              >
                <HdCricketBallSvg variant={inlineBoundary.kind} size={inlineBoundary.kind === 'six' ? 44 : 38} />
              </div>

              {/* Left: Bold Kinetic 4 / 6 Emblem */}
              <div className="ticker-boundary-num-pop relative z-20 flex items-center gap-3 sm:gap-4">
                <div
                  className="text-4xl sm:text-5xl font-black italic leading-none tabular-nums"
                  style={{
                    color: '#FFFFFF',
                    textShadow: `0 0 24px ${
                      inlineBoundary.kind === 'six' ? gt.sixAccent : gt.fourAccent
                    }, 0 4px 10px rgba(0,0,0,0.45)`,
                  }}
                >
                  {inlineBoundary.kind === 'six' ? '6' : '4'}
                </div>

                <div className="leading-none">
                  <div
                    className={`text-[10px] font-black uppercase ${gt.kickerTracking}`}
                    style={{
                      color: inlineBoundary.kind === 'six' ? gt.sixAccent : gt.fourAccent,
                    }}
                  >
                    {inlineBoundary.kind === 'six' ? pkgCopy.sixKicker : pkgCopy.fourKicker}
                  </div>
                  <div className={`text-lg sm:text-2xl text-white ${gt.headingFontClass}`}>
                    {inlineBoundary.kind === 'six' ? pkgCopy.sixHeadline : pkgCopy.fourHeadline}
                  </div>
                </div>
              </div>

              {/* Right: Starlight burst + Updated Striker Context */}
              <div className="relative z-20 flex items-center gap-3">
                {inlineBoundary.kind === 'six' && (
                  <svg
                    width="30"
                    height="30"
                    viewBox="0 0 24 24"
                    fill="#FEF08A"
                    className="ticker-star-burst hidden sm:block"
                    aria-hidden="true"
                  >
                    <path d="M12 1l2.8 7.6L22 12l-7.2 3.4L12 23l-2.8-7.6L2 12l7.2-3.4L12 1z" />
                  </svg>
                )}
                <div className="text-right leading-tight hidden sm:block">
                  <div className="text-[11px] font-black uppercase text-white">
                    {matchState.striker.name}
                  </div>
                  <div className="text-[10px] font-mono font-bold text-white/90">
                    {matchState.striker.runs}({matchState.striker.balls}) · {matchState.runs}-{matchState.wickets}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* INTEGRATED AUTO-ROTATING BOARD / TOURNAMENT / MATCH UPDATE RAIL */}
        {activeFeed && !isCompact && (
          <div
            className="relative flex items-center justify-between gap-3 px-3 sm:px-4 h-[23px] overflow-hidden rounded-b-md sm:rounded-b-lg"
            style={{
              background: palette.stripBgAlt,
              borderTop: `1px solid ${palette.border}`,
              borderLeft: `1px solid ${palette.border}`,
              borderRight: `1px solid ${palette.border}`,
              borderBottom: `1px solid ${palette.border}`,
            }}
          >
            <div
              key={`${activeFeed.id}_${feedIdx}`}
              className="ticker-rail-slide flex items-center gap-2 min-w-0 flex-1"
            >
              {activeFeed.logo ? (
                <img
                  src={activeFeed.logo}
                  alt={activeFeed.label}
                  className="w-4 h-4 rounded-sm object-cover shrink-0 border border-white/15"
                />
              ) : (
                <span
                  className="text-[8px] font-black font-mono uppercase tracking-wider shrink-0"
                  style={{ color: activeFeed.accent || palette.accent }}
                >
                  {activeFeed.monogram}
                </span>
              )}

              <span
                className="text-[9px] font-black uppercase tracking-[0.16em] shrink-0"
                style={{ color: activeFeed.accent || palette.accent }}
              >
                {activeFeed.label}
              </span>
              <span
                className="text-[9px] opacity-40 shrink-0"
                style={{ color: palette.textMuted }}
                aria-hidden="true"
              >
                ·
              </span>
              <span
                className="text-[10px] font-medium truncate"
                style={{ color: palette.textSecondary }}
              >
                {activeFeed.detail}
              </span>
            </div>

            {feedItems.length > 1 && (
              <div className="hidden sm:flex items-center gap-1 shrink-0" aria-hidden="true">
                {feedItems.map((it, i) => (
                  <span
                    key={it.id}
                    className="h-[3px] rounded-full transition-all duration-300"
                    style={{
                      width: i === feedIdx % feedItems.length ? '14px' : '4px',
                      background:
                        i === feedIdx % feedItems.length
                          ? autoLogoColors
                            ? batLogoPal.primary
                            : palette.accent
                          : design.isLightSurface
                          ? 'rgba(15, 23, 42, 0.2)'
                          : 'rgba(255, 255, 255, 0.22)',
                    }}
                  />
                ))}
              </div>
            )}

            {/* Razor-thin animated progress accent line matched to team colors */}
            <div
              key={`prog_${feedIdx}`}
              className="ticker-rail-progress pointer-events-none absolute bottom-0 left-0 right-0 h-[2px]"
              style={{
                background: autoLogoColors
                  ? `linear-gradient(90deg, ${batLogoPal.primary} 0%, ${bowlLogoPal.primary} 100%)`
                  : `linear-gradient(90deg, ${palette.accent} 0%, ${palette.accentAlt} 100%)`,
              }}
            />
          </div>
        )}
      </div>

      {/* Auto-Triggered Standalone 50 / 100 Hero Celebration — floats SEPARATELY directly above the live ticker strip */}
      {autoMilestone && (
        <div
          key={`auto_ms_${autoMilestone.kind}_${autoMilestone.key}`}
          className="absolute bottom-[calc(100%+14px)] left-1/2 -translate-x-1/2 z-40 pointer-events-none"
        >
          <BatterMilestoneHeroCard
            kind={autoMilestone.kind}
            matchState={matchState}
            photoUrl={strikerPhoto}
            teamColorPrimary={autoLogoColors ? batLogoPal.primary : undefined}
            competitionLabel={compIdentity.tournamentName || compIdentity.boardName}
            competitionLogo={compIdentity.tournamentLogo || compIdentity.boardLogo}
            opacity={opacity}
            broadcastPackage={activePackage}
          />
        </div>
      )}
    </div>
  );
};
