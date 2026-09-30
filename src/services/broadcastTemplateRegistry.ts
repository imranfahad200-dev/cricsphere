export type {
  BroadcastTemplateDefinition,
  BroadcastTemplateFamily,
  BroadcastColorVariation,
  BroadcastOverlayConfig,
  TournamentBroadcastSettings,
  BoardBroadcastSettings,
  BroadcastGraphicType,
} from '../types';

import {
  BroadcastTemplateDefinition,
  BroadcastTemplateFamily,
  BroadcastColorVariation,
  BroadcastOverlayConfig,
  TournamentBroadcastSettings,
  BoardBroadcastSettings,
  BroadcastGraphicType,
} from '../types';
import { CRICSPHERE_INTERNATIONAL_TEMPLATES } from './internationalBroadcastThemes';
import { CRICSPHERE_PROFESSIONAL_FAMILIES } from './professionalBroadcastFamilies';

export interface GraphicDefinitionItem {
  id: BroadcastGraphicType;
  category:
    | 'LIVE_SCORE'
    | 'BATTER'
    | 'BOWLER'
    | 'BOUNDARIES'
    | 'WICKETS'
    | 'MATCH_EVENTS'
    | 'OVER_BALL'
    | 'MATCH_SITUATION'
    | 'INNINGS_RESULT'
    | 'SPONSORS';
  number: number;
  name: string;
  shortDescription: string;
  defaultDurationSec: number;
  supportsPlayerPhoto: boolean;
  priority: number;
}

// ---------------------------------------------------------------------------
// WCAG 2.1 CONTRAST VALIDATION UTILITY
// ---------------------------------------------------------------------------

function hexToRgb(hex: string): [number, number, number] {
  let cleaned = hex.replace('#', '').trim();
  if (cleaned.length === 3) {
    cleaned = cleaned
      .split('')
      .map((c) => c + c)
      .join('');
  }
  if (cleaned.length < 6) return [0, 0, 0];
  const num = parseInt(cleaned.substring(0, 6), 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function getLuminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

export function validateWcagContrast(
  fgHex: string,
  bgHex: string
): { ratio: number; passesAA: boolean; passesAAA: boolean; label: string } {
  try {
    const [r1, g1, b1] = hexToRgb(fgHex);
    const [r2, g2, b2] = hexToRgb(bgHex);
    const l1 = getLuminance(r1, g1, b1);
    const l2 = getLuminance(r2, g2, b2);
    const brightest = Math.max(l1, l2);
    const darkest = Math.min(l1, l2);
    const ratio = Number(((brightest + 0.05) / (darkest + 0.05)).toFixed(2));
    const passesAA = ratio >= 4.5;
    const passesAAA = ratio >= 7.0;
    const label = passesAAA
      ? 'WCAG AAA (Outstanding)'
      : passesAA
      ? 'WCAG AA (Compliant)'
      : 'Insufficient Contrast (<4.5:1)';
    return { ratio, passesAA, passesAAA, label };
  } catch {
    return { ratio: 4.5, passesAA: true, passesAAA: false, label: 'Standard Contrast' };
  }
}

// ---------------------------------------------------------------------------
// 100+ GRAPHIC LIBRARY SPECIFICATION
// ---------------------------------------------------------------------------

export const CRICSPHERE_GRAPHIC_LIBRARY: GraphicDefinitionItem[] = [
  // --- 1. LIVE SCORE (1 - 10) ---
  {
    id: 'SCOREBUG',
    category: 'LIVE_SCORE',
    number: 1,
    name: 'Main Live Scorebug',
    shortDescription: 'Primary bottom television overlay with teams, score, overs, striker and bowler figures.',
    defaultDurationSec: 0,
    supportsPlayerPhoto: false,
    priority: 10,
  },
  {
    id: 'SCOREBUG_COMPACT',
    category: 'LIVE_SCORE',
    number: 2,
    name: 'Compact Scorebug',
    shortDescription: 'Streamlined corner score bug for mobile, multi-cam, and casual broadcasts.',
    defaultDurationSec: 0,
    supportsPlayerPhoto: false,
    priority: 10,
  },
  {
    id: 'SCOREBUG_WIDE',
    category: 'LIVE_SCORE',
    number: 3,
    name: 'Wide Scorebug',
    shortDescription: 'Full-width cinematic lower band featuring ball-by-ball dots and target breakdown.',
    defaultDurationSec: 0,
    supportsPlayerPhoto: false,
    priority: 10,
  },
  {
    id: 'SCOREBUG_PREMIUM',
    category: 'LIVE_SCORE',
    number: 4,
    name: 'Premium Scorebug',
    shortDescription: 'Glassmorphism luxury styling with metallic accents and integrated tournament insignia.',
    defaultDurationSec: 0,
    supportsPlayerPhoto: false,
    priority: 10,
  },
  {
    id: 'SCOREBUG_MINIMAL',
    category: 'LIVE_SCORE',
    number: 5,
    name: 'Minimal Scorebug',
    shortDescription: 'Ultra-lightweight typographic scorebug designed for low-distraction cricket viewing.',
    defaultDurationSec: 0,
    supportsPlayerPhoto: false,
    priority: 10,
  },
  {
    id: 'SCOREBUG_TEAM_VS_TEAM',
    category: 'LIVE_SCORE',
    number: 6,
    name: 'Team-vs-Team Scorebug',
    shortDescription: 'Dual-team emblem comparison score display with head-to-head match context.',
    defaultDurationSec: 0,
    supportsPlayerPhoto: false,
    priority: 10,
  },
  {
    id: 'SCOREBUG_CHASE',
    category: 'LIVE_SCORE',
    number: 7,
    name: 'Chase Scorebug',
    shortDescription: '2nd innings chase tracker showing runs needed, balls left, and required run rate.',
    defaultDurationSec: 0,
    supportsPlayerPhoto: false,
    priority: 12,
  },
  {
    id: 'SCOREBUG_TARGET',
    category: 'LIVE_SCORE',
    number: 8,
    name: 'Target Scorebug',
    shortDescription: 'Focuses on the target equation with highlighted countdown indicators.',
    defaultDurationSec: 0,
    supportsPlayerPhoto: false,
    priority: 12,
  },
  {
    id: 'SCOREBUG_RRR',
    category: 'LIVE_SCORE',
    number: 9,
    name: 'Required Run Rate Bug',
    shortDescription: 'Accentuated run rate differential showing current vs required run rate.',
    defaultDurationSec: 0,
    supportsPlayerPhoto: false,
    priority: 11,
  },
  {
    id: 'SCOREBUG_MATCH_STATUS',
    category: 'LIVE_SCORE',
    number: 10,
    name: 'Match Status Banner',
    shortDescription: 'High-contrast banner detailing toss outcome, delay notices, or milestone status.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: false,
    priority: 20,
  },
  {
    id: 'SCOREBUG_INTERNATIONAL_MODERN',
    category: 'LIVE_SCORE',
    number: 10.5,
    name: 'Modern International Scorebug (Tamasha Style)',
    shortDescription:
      'Dual-medallion broadcast lower third with royal indigo gradient, toss box, Powerplay tag, striker with bat icon, venue sub-bar, and over ball dots.',
    defaultDurationSec: 0,
    supportsPlayerPhoto: false,
    priority: 15,
  },

  // --- 2. BATTER (11 - 25) ---
  {
    id: 'BATTER_INTRO',
    category: 'BATTER',
    number: 11,
    name: 'Batter Introduction',
    shortDescription: 'Full lower-third card displaying incoming batter, role, photo, and batting style.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: true,
    priority: 50,
  },
  {
    id: 'BATTER_STRIKER_CARD',
    category: 'BATTER',
    number: 12,
    name: 'Striker Card',
    shortDescription: 'In-depth batsman card with runs, balls, strike rate, boundaries, and pitch map link.',
    defaultDurationSec: 5,
    supportsPlayerPhoto: true,
    priority: 45,
  },
  {
    id: 'BATTER_NON_STRIKER_CARD',
    category: 'BATTER',
    number: 13,
    name: 'Non-Striker Card',
    shortDescription: 'Partner batsman card highlighting support runs and contribution percentage.',
    defaultDurationSec: 5,
    supportsPlayerPhoto: true,
    priority: 40,
  },
  {
    id: 'BATTER_RUNS',
    category: 'BATTER',
    number: 14,
    name: 'Batter Runs Flash',
    shortDescription: 'Quick flash emphasizing batter individual score progression.',
    defaultDurationSec: 4,
    supportsPlayerPhoto: true,
    priority: 40,
  },
  {
    id: 'BATTER_STRIKE_RATE',
    category: 'BATTER',
    number: 15,
    name: 'Batter Strike Rate',
    shortDescription: 'Focuses on rapid scoring rate and scoring acceleration phases.',
    defaultDurationSec: 4,
    supportsPlayerPhoto: true,
    priority: 40,
  },
  {
    id: 'BATTER_BOUNDARY_STATS',
    category: 'BATTER',
    number: 16,
    name: 'Batter Boundary Stats',
    shortDescription: 'Breakdown of runs scored via 4s and 6s vs singles and dots.',
    defaultDurationSec: 5,
    supportsPlayerPhoto: true,
    priority: 45,
  },
  {
    id: 'BATTER_25',
    category: 'BATTER',
    number: 17,
    name: 'Batter 25 Quickfire',
    shortDescription: 'Quickfire celebration badge for rapid T20 starts.',
    defaultDurationSec: 5,
    supportsPlayerPhoto: true,
    priority: 55,
  },
  {
    id: 'BATTER_50',
    category: 'BATTER',
    number: 18,
    name: 'Batter Half-Century (50)',
    shortDescription: 'Prestigious 50 celebration lower third with golden laurel badge and strike rate.',
    defaultDurationSec: 7,
    supportsPlayerPhoto: true,
    priority: 75,
  },
  {
    id: 'BATTER_75',
    category: 'BATTER',
    number: 19,
    name: 'Batter 75 Milestone',
    shortDescription: 'High impact card highlighting dominant innings progression.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: true,
    priority: 70,
  },
  {
    id: 'BATTER_100',
    category: 'BATTER',
    number: 20,
    name: 'Batter Century (100)',
    shortDescription: 'Majestic century celebration graphic with animated banners and celebration motif.',
    defaultDurationSec: 8,
    supportsPlayerPhoto: true,
    priority: 95,
  },
  {
    id: 'BATTER_150',
    category: 'BATTER',
    number: 21,
    name: 'Batter 150 Landmark',
    shortDescription: 'Heroic milestone banner for elite individual scoring feats.',
    defaultDurationSec: 8,
    supportsPlayerPhoto: true,
    priority: 96,
  },
  {
    id: 'BATTER_200',
    category: 'BATTER',
    number: 22,
    name: 'Batter Double Century (200)',
    shortDescription: 'Legendary double century broadcast tribute card.',
    defaultDurationSec: 9,
    supportsPlayerPhoto: true,
    priority: 99,
  },
  {
    id: 'BATTER_CAREER_RECORD',
    category: 'BATTER',
    number: 23,
    name: 'Batter Career Record',
    shortDescription: 'Historic career match, run, average, and high score record card.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: true,
    priority: 45,
  },
  {
    id: 'BATTER_TOURNAMENT_STATS',
    category: 'BATTER',
    number: 24,
    name: 'Batter Tournament Stats',
    shortDescription: 'Tournament runs, fifties, hundreds, and boundary count in current league.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: true,
    priority: 45,
  },
  {
    id: 'BATTER_PARTNERSHIP',
    category: 'BATTER',
    number: 25,
    name: 'Batter In Partnership',
    shortDescription: 'Individual batter share within the current partnership tally.',
    defaultDurationSec: 5,
    supportsPlayerPhoto: true,
    priority: 45,
  },

  // --- 3. BOWLER (26 - 35) ---
  {
    id: 'BOWLER_INTRO',
    category: 'BOWLER',
    number: 26,
    name: 'Bowler Introduction',
    shortDescription: 'Incoming bowler card with bowling action, arm, style, and spell figures.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: true,
    priority: 50,
  },
  {
    id: 'BOWLER_CURRENT',
    category: 'BOWLER',
    number: 27,
    name: 'Current Bowler Card',
    shortDescription: 'Current over progress, balls bowled, runs conceded, and dot ball count.',
    defaultDurationSec: 4,
    supportsPlayerPhoto: true,
    priority: 35,
  },
  {
    id: 'BOWLER_FIGURES',
    category: 'BOWLER',
    number: 28,
    name: 'Bowler Figures Spell',
    shortDescription: 'Overs-Maidens-Runs-Wickets breakdown with economy rate.',
    defaultDurationSec: 5,
    supportsPlayerPhoto: true,
    priority: 45,
  },
  {
    id: 'BOWLER_ECONOMY',
    category: 'BOWLER',
    number: 29,
    name: 'Bowler Economy Spotlight',
    shortDescription: 'Focuses on stingy economy rate and defensive bowling pressure.',
    defaultDurationSec: 4,
    supportsPlayerPhoto: true,
    priority: 40,
  },
  {
    id: 'BOWLER_2_WICKETS',
    category: 'BOWLER',
    number: 30,
    name: 'Bowler 2-Wicket Spell',
    shortDescription: 'Bowler brace celebration banner with victim list.',
    defaultDurationSec: 5,
    supportsPlayerPhoto: true,
    priority: 55,
  },
  {
    id: 'BOWLER_3_WICKETS',
    category: 'BOWLER',
    number: 31,
    name: 'Bowler 3-Wicket Haul',
    shortDescription: 'Triple-strike card highlighting game-turning bowling spell.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: true,
    priority: 65,
  },
  {
    id: 'BOWLER_4_WICKETS',
    category: 'BOWLER',
    number: 32,
    name: 'Bowler 4-Wicket Haul',
    shortDescription: 'Dominant 4-wicket bowling masterclass graphic.',
    defaultDurationSec: 7,
    supportsPlayerPhoto: true,
    priority: 75,
  },
  {
    id: 'BOWLER_5_WICKETS',
    category: 'BOWLER',
    number: 33,
    name: 'Bowler Fifer (5-Wicket Haul)',
    shortDescription: 'Prestigious 5-wicket haul tribute with match-winning bowling figures.',
    defaultDurationSec: 8,
    supportsPlayerPhoto: true,
    priority: 95,
  },
  {
    id: 'BOWLER_HAT_TRICK',
    category: 'BOWLER',
    number: 34,
    name: 'Bowler Hat-Trick Graphic',
    shortDescription: 'Spectacular 3 consecutive wickets celebration banner with explosive graphics.',
    defaultDurationSec: 8,
    supportsPlayerPhoto: true,
    priority: 100,
  },
  {
    id: 'BOWLER_TOURNAMENT_STATS',
    category: 'BOWLER',
    number: 35,
    name: 'Bowler Tournament Stats',
    shortDescription: 'Leading wicket-taker contender card with purple cap / tournament figures.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: true,
    priority: 45,
  },

  // --- 4. BOUNDARIES (36 - 45) ---
  {
    id: 'BOUNDARY_FOUR',
    category: 'BOUNDARIES',
    number: 36,
    name: 'FOUR Graphic',
    shortDescription: 'Dynamic high-energy 4 boundary banner with speedlines and sound cue.',
    defaultDurationSec: 4.5,
    supportsPlayerPhoto: false,
    priority: 60,
  },
  {
    id: 'BOUNDARY_SIX',
    category: 'BOUNDARIES',
    number: 37,
    name: 'SIX Graphic',
    shortDescription: 'Explosive maximum six lower third with celebration flare.',
    defaultDurationSec: 5,
    supportsPlayerPhoto: false,
    priority: 70,
  },
  {
    id: 'BOUNDARY_FOUR_PLAYER',
    category: 'BOUNDARIES',
    number: 38,
    name: 'FOUR with Player Photo',
    shortDescription: 'Boundary four accompanied by batsman portrait and updated individual score.',
    defaultDurationSec: 5,
    supportsPlayerPhoto: true,
    priority: 65,
  },
  {
    id: 'BOUNDARY_SIX_PLAYER',
    category: 'BOUNDARIES',
    number: 39,
    name: 'SIX with Player Photo',
    shortDescription: 'Maximum six spotlight accompanied by striker portrait, balls, and runs.',
    defaultDurationSec: 5.5,
    supportsPlayerPhoto: true,
    priority: 75,
  },
  {
    id: 'BOUNDARY_CONSECUTIVE_FOUR',
    category: 'BOUNDARIES',
    number: 40,
    name: 'Back-to-Back FOURs',
    shortDescription: 'Streak graphic triggered on two consecutive boundaries.',
    defaultDurationSec: 5,
    supportsPlayerPhoto: true,
    priority: 72,
  },
  {
    id: 'BOUNDARY_CONSECUTIVE_SIX',
    category: 'BOUNDARIES',
    number: 41,
    name: 'Back-to-Back SIXes',
    shortDescription: 'Consecutive maximums graphic with fiery blast backdrop.',
    defaultDurationSec: 5.5,
    supportsPlayerPhoto: true,
    priority: 80,
  },
  {
    id: 'THREE_SIXES_STREAK',
    category: 'BOUNDARIES',
    number: 42,
    name: 'Three Consecutive Sixes',
    shortDescription: 'Hat-trick of sixes electric celebration graphic.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: true,
    priority: 88,
  },
  {
    id: 'FIVE_SIXES_STREAK',
    category: 'BOUNDARIES',
    number: 43,
    name: 'Five Sixes in an Over',
    shortDescription: 'Extraordinary power-hitting onslaught banner.',
    defaultDurationSec: 7,
    supportsPlayerPhoto: true,
    priority: 94,
  },
  {
    id: 'SIX_SIXES_STREAK',
    category: 'BOUNDARIES',
    number: 44,
    name: 'Six Sixes in an Over (36 Runs)',
    shortDescription: 'Historic 6 sixes perfect over triumph card with full-screen prestige.',
    defaultDurationSec: 8,
    supportsPlayerPhoto: true,
    priority: 98,
  },
  {
    id: 'BOUNDARY_MILESTONE',
    category: 'BOUNDARIES',
    number: 45,
    name: 'Boundary Milestone',
    shortDescription: 'Team or player boundary milestone (e.g. 50th boundary of tournament).',
    defaultDurationSec: 5,
    supportsPlayerPhoto: true,
    priority: 65,
  },

  // --- 5. WICKETS (46 - 57) ---
  {
    id: 'WICKET',
    category: 'WICKETS',
    number: 46,
    name: 'WICKET Alert Banner',
    shortDescription: 'Core wicket graphic with high-impact crash animation and dismissal sound.',
    defaultDurationSec: 5.5,
    supportsPlayerPhoto: false,
    priority: 80,
  },
  {
    id: 'WICKET_DISMISSED_PLAYER',
    category: 'WICKETS',
    number: 47,
    name: 'Wicket with Dismissed Player',
    shortDescription: 'Shows dismissed batsman photo, runs scored, balls faced, and dismissal detail.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: true,
    priority: 82,
  },
  {
    id: 'WICKET_BOWLER',
    category: 'WICKETS',
    number: 48,
    name: 'Wicket with Bowler Spotlight',
    shortDescription: 'Celebrates successful bowler with updated spell and wicket count.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: true,
    priority: 82,
  },
  {
    id: 'WICKET_BOWLED',
    category: 'WICKETS',
    number: 49,
    name: 'BOWLED Graphic',
    shortDescription: 'Specific "Bowled" timber destruction visual banner.',
    defaultDurationSec: 5.5,
    supportsPlayerPhoto: true,
    priority: 85,
  },
  {
    id: 'WICKET_CAUGHT',
    category: 'WICKETS',
    number: 50,
    name: 'CAUGHT Graphic',
    shortDescription: 'Specific "Caught" dismissal featuring fielder and bowler credits.',
    defaultDurationSec: 5.5,
    supportsPlayerPhoto: true,
    priority: 85,
  },
  {
    id: 'WICKET_LBW',
    category: 'WICKETS',
    number: 51,
    name: 'LBW Graphic',
    shortDescription: 'Leg Before Wicket umpire decision graphic.',
    defaultDurationSec: 5.5,
    supportsPlayerPhoto: true,
    priority: 85,
  },
  {
    id: 'WICKET_RUN_OUT',
    category: 'WICKETS',
    number: 52,
    name: 'RUN OUT Graphic',
    shortDescription: 'Tight run out dismissal with fielder throw credit.',
    defaultDurationSec: 5.5,
    supportsPlayerPhoto: true,
    priority: 85,
  },
  {
    id: 'WICKET_STUMPED',
    category: 'WICKETS',
    number: 53,
    name: 'STUMPED Graphic',
    shortDescription: 'Wicketkeeper stumping flash with lighting fast glovework credit.',
    defaultDurationSec: 5.5,
    supportsPlayerPhoto: true,
    priority: 85,
  },
  {
    id: 'WICKET_HIT_WICKET',
    category: 'WICKETS',
    number: 54,
    name: 'HIT WICKET Graphic',
    shortDescription: 'Rare hit wicket dismissal notice banner.',
    defaultDurationSec: 5,
    supportsPlayerPhoto: true,
    priority: 85,
  },
  {
    id: 'WICKET_RETIRED',
    category: 'WICKETS',
    number: 55,
    name: 'Retired Hurt / Out',
    shortDescription: 'Batter retired notification card with official innings state.',
    defaultDurationSec: 5,
    supportsPlayerPhoto: true,
    priority: 80,
  },
  {
    id: 'HAT_TRICK',
    category: 'WICKETS',
    number: 56,
    name: 'HAT-TRICK Celebration',
    shortDescription: 'Full broadcast hat-trick takeover banner with golden laurel and triple wickets.',
    defaultDurationSec: 8,
    supportsPlayerPhoto: true,
    priority: 100,
  },
  {
    id: 'WICKET_MULTIPLE',
    category: 'WICKETS',
    number: 57,
    name: 'Double Strike in Over',
    shortDescription: 'Two wickets in same over turning point graphic.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: true,
    priority: 88,
  },

  // --- 6. MATCH EVENTS (58 - 74) ---
  {
    id: 'TOSS',
    category: 'MATCH_EVENTS',
    number: 58,
    name: 'Toss Result Graphic',
    shortDescription: 'Displays toss winner, decision (Bat/Bowl), and pitch conditions.',
    defaultDurationSec: 7,
    supportsPlayerPhoto: false,
    priority: 60,
  },
  {
    id: 'PLAYING_XI',
    category: 'MATCH_EVENTS',
    number: 59,
    name: 'Playing XI Team Sheet',
    shortDescription: 'Full squad playing XI lower third / full board with roles and captaincy badges.',
    defaultDurationSec: 10,
    supportsPlayerPhoto: false,
    priority: 65,
  },
  {
    id: 'TEAM_LINEUP',
    category: 'MATCH_EVENTS',
    number: 60,
    name: 'Team Lineup Comparison',
    shortDescription: 'Side-by-side batting order and bowling attack comparison.',
    defaultDurationSec: 9,
    supportsPlayerPhoto: false,
    priority: 65,
  },
  {
    id: 'MATCHUP_VERSUS_LEAGUE',
    category: 'MATCH_EVENTS',
    number: 60.5,
    name: 'PSL Franchise Matchup Versus Card',
    shortDescription:
      'Full-screen versus match card with geometric emerald diagonal slashes, dual team crests, Match # pill, split dual-color banner with 3D chrome Vs medallion, and venue bar.',
    defaultDurationSec: 8,
    supportsPlayerPhoto: false,
    priority: 70,
  },
  {
    id: 'CAPTAIN_CARD',
    category: 'MATCH_EVENTS',
    number: 61,
    name: 'Team Captain Spotlight',
    shortDescription: 'Captain portrait, leadership record, and tactical bio.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: true,
    priority: 50,
  },
  {
    id: 'VICE_CAPTAIN_CARD',
    category: 'MATCH_EVENTS',
    number: 62,
    name: 'Vice Captain Spotlight',
    shortDescription: 'Vice Captain portrait and key tactical responsibilities.',
    defaultDurationSec: 5,
    supportsPlayerPhoto: true,
    priority: 45,
  },
  {
    id: 'WICKETKEEPER_CARD',
    category: 'MATCH_EVENTS',
    number: 63,
    name: 'Wicketkeeper Spotlight',
    shortDescription: 'Keeper bio with career catches, stumpings, and batting stats.',
    defaultDurationSec: 5,
    supportsPlayerPhoto: true,
    priority: 45,
  },
  {
    id: 'PLAYER_DEBUT',
    category: 'MATCH_EVENTS',
    number: 64,
    name: 'Player Debut Card',
    shortDescription: 'Cap presentation and tournament debut congratulatory card.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: true,
    priority: 55,
  },
  {
    id: 'PLAYER_MILESTONE',
    category: 'MATCH_EVENTS',
    number: 65,
    name: 'Player Milestone Card',
    shortDescription: 'Custom milestone (e.g. 50th match, 1000th tournament run).',
    defaultDurationSec: 6,
    supportsPlayerPhoto: true,
    priority: 65,
  },
  {
    id: 'TEAM_MILESTONE',
    category: 'MATCH_EVENTS',
    number: 66,
    name: 'Team Total Milestone (50, 100, 150, 200)',
    shortDescription: 'Team total landmark reached with run rate in that phase.',
    defaultDurationSec: 5.5,
    supportsPlayerPhoto: false,
    priority: 65,
  },
  {
    id: 'MATCH_RECORD',
    category: 'MATCH_EVENTS',
    number: 67,
    name: 'Match / Ground Record',
    shortDescription: 'Noteworthy ground or tournament record broken during live play.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: false,
    priority: 70,
  },
  {
    id: 'DRS_REVIEW',
    category: 'MATCH_EVENTS',
    number: 68,
    name: 'DRS Player Review',
    shortDescription: 'Umpire review initiated graphic with timer and on-field decision.',
    defaultDurationSec: 7,
    supportsPlayerPhoto: false,
    priority: 75,
  },
  {
    id: 'REVIEW_RESULT',
    category: 'MATCH_EVENTS',
    number: 69,
    name: 'DRS Review Verdict',
    shortDescription: 'Verdict display: OUT / NOT OUT / UMPIRE CALL with review retained status.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: false,
    priority: 80,
  },
  {
    id: 'DRINKS_BREAK',
    category: 'MATCH_EVENTS',
    number: 70,
    name: 'Drinks Break Lower-Third',
    shortDescription: 'Official drinks break card showing match context and scheduled resumption.',
    defaultDurationSec: 8,
    supportsPlayerPhoto: false,
    priority: 60,
  },
  {
    id: 'STRATEGIC_TIMEOUT',
    category: 'MATCH_EVENTS',
    number: 71,
    name: 'Strategic Timeout',
    shortDescription: '2.5 minute strategic timeout clock with sponsor presentation.',
    defaultDurationSec: 8,
    supportsPlayerPhoto: false,
    priority: 65,
  },
  {
    id: 'INJURY_BREAK',
    category: 'MATCH_EVENTS',
    number: 72,
    name: 'Physio Attention Break',
    shortDescription: 'Medical attention delay notice keeping viewers informed.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: false,
    priority: 60,
  },
  {
    id: 'RAIN_DELAY',
    category: 'MATCH_EVENTS',
    number: 73,
    name: 'Rain Delay / Covers On',
    shortDescription: 'Weather delay card with revised DLS target calculations.',
    defaultDurationSec: 10,
    supportsPlayerPhoto: false,
    priority: 70,
  },
  {
    id: 'MATCH_RESUMED',
    category: 'MATCH_EVENTS',
    number: 74,
    name: 'Play Resumes Notice',
    shortDescription: 'Play resumption card showing revised overs and adjusted targets.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: false,
    priority: 65,
  },

  // --- 7. OVER / BALL (75 - 82) ---
  {
    id: 'OVER_CURRENT',
    category: 'OVER_BALL',
    number: 75,
    name: 'Current Over Ball Strip',
    shortDescription: 'Shows sequence of balls (e.g. 1 0 4 6 W .) in active over.',
    defaultDurationSec: 4,
    supportsPlayerPhoto: false,
    priority: 30,
  },
  {
    id: 'OVER_LAST',
    category: 'OVER_BALL',
    number: 76,
    name: 'Previous Over Recap',
    shortDescription: 'Recap of runs and wickets taken in preceding over.',
    defaultDurationSec: 4.5,
    supportsPlayerPhoto: false,
    priority: 35,
  },
  {
    id: 'OVER_SUMMARY',
    category: 'OVER_BALL',
    number: 77,
    name: 'End of Over Summary Card',
    shortDescription: 'Total score, runs conceded in over, bowler spell, and run rate.',
    defaultDurationSec: 5,
    supportsPlayerPhoto: false,
    priority: 50,
  },
  {
    id: 'OVER_MAIDEN',
    category: 'OVER_BALL',
    number: 78,
    name: 'Maiden Over Spotlight',
    shortDescription: 'Spotlight celebration for 6 consecutive dot balls in an over.',
    defaultDurationSec: 5,
    supportsPlayerPhoto: true,
    priority: 60,
  },
  {
    id: 'POWERPLAY',
    category: 'OVER_BALL',
    number: 79,
    name: 'Powerplay Phase Indicator',
    shortDescription: 'Displays mandatory or batting powerplay active field restrictions.',
    defaultDurationSec: 5,
    supportsPlayerPhoto: false,
    priority: 45,
  },
  {
    id: 'POWERPLAY_END',
    category: 'OVER_BALL',
    number: 80,
    name: 'Powerplay End Score Summary',
    shortDescription: 'Powerplay overs summary comparing team run rate against par.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: false,
    priority: 55,
  },
  {
    id: 'END_OF_OVER',
    category: 'OVER_BALL',
    number: 81,
    name: 'End of Over Transition',
    shortDescription: 'Clean broadcast transition between bowling ends.',
    defaultDurationSec: 4,
    supportsPlayerPhoto: false,
    priority: 40,
  },
  {
    id: 'OVER_BY_OVER_SUMMARY',
    category: 'OVER_BALL',
    number: 82,
    name: 'Over-by-Over Worm Summary',
    shortDescription: 'Bar chart overview of runs scored in every completed over.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: false,
    priority: 50,
  },

  // --- 8. MATCH SITUATION (83 - 90) ---
  {
    id: 'REQUIRED_RUN_RATE',
    category: 'MATCH_SITUATION',
    number: 83,
    name: 'Required Run Rate Pressure',
    shortDescription: 'Displays escalating RRR in tense death overs.',
    defaultDurationSec: 5,
    supportsPlayerPhoto: false,
    priority: 55,
  },
  {
    id: 'PARTNERSHIP',
    category: 'MATCH_SITUATION',
    number: 84,
    name: 'Partnership Card',
    shortDescription: 'Current batting partnership runs, balls, and individual shares.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: true,
    priority: 55,
  },
  {
    id: 'PARTNERSHIP_MILESTONE',
    category: 'MATCH_SITUATION',
    number: 85,
    name: 'Partnership Milestone (50, 100, 150)',
    shortDescription: 'Celebrates 50 or 100-run stand stabilizing or dominating innings.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: true,
    priority: 70,
  },
  {
    id: 'RUNS_REQUIRED',
    category: 'MATCH_SITUATION',
    number: 86,
    name: 'Runs Required Equation',
    shortDescription: 'Large numeric display of runs needed from balls remaining.',
    defaultDurationSec: 5,
    supportsPlayerPhoto: false,
    priority: 60,
  },
  {
    id: 'BALLS_REMAINING',
    category: 'MATCH_SITUATION',
    number: 87,
    name: 'Balls Remaining Countdown',
    shortDescription: 'Countdown pulse during the final two overs of a run chase.',
    defaultDurationSec: 4.5,
    supportsPlayerPhoto: false,
    priority: 60,
  },
  {
    id: 'TARGET_GRAPHIC',
    category: 'MATCH_SITUATION',
    number: 88,
    name: 'Target Announcement',
    shortDescription: 'Official target score set at conclusion of first innings.',
    defaultDurationSec: 7,
    supportsPlayerPhoto: false,
    priority: 75,
  },
  {
    id: 'MATCH_SITUATION',
    category: 'MATCH_SITUATION',
    number: 89,
    name: 'Match Situation Overview',
    shortDescription: 'Comprehensive overview of wickets in hand, overs left, and par score.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: false,
    priority: 55,
  },
  {
    id: 'WIN_PROBABILITY',
    category: 'MATCH_SITUATION',
    number: 90,
    name: 'Win Probability Indicator',
    shortDescription: 'Displays verified win percentage model if active in engine.',
    defaultDurationSec: 5,
    supportsPlayerPhoto: false,
    priority: 45,
  },

  // --- 9. INNINGS / RESULT (91 - 100) ---
  {
    id: 'INNINGS_BREAK',
    category: 'INNINGS_RESULT',
    number: 91,
    name: 'Innings Break Board',
    shortDescription: 'Full scorecard at innings close with top scorers and leading bowlers.',
    defaultDurationSec: 10,
    supportsPlayerPhoto: false,
    priority: 85,
  },
  {
    id: 'INNINGS_SUMMARY',
    category: 'INNINGS_RESULT',
    number: 92,
    name: 'Innings Highlights Summary',
    shortDescription: 'Key statistical milestones, partnership summary, and run rate graph.',
    defaultDurationSec: 8,
    supportsPlayerPhoto: false,
    priority: 80,
  },
  {
    id: 'TOP_SCORER',
    category: 'INNINGS_RESULT',
    number: 93,
    name: 'Top Scorer Spotlight',
    shortDescription: 'Featured batsman of the innings with boundary wagon breakdown.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: true,
    priority: 70,
  },
  {
    id: 'BEST_BOWLER',
    category: 'INNINGS_RESULT',
    number: 94,
    name: 'Best Bowler Spotlight',
    shortDescription: 'Featured bowler of the innings with key wickets taken.',
    defaultDurationSec: 6,
    supportsPlayerPhoto: true,
    priority: 70,
  },
  {
    id: 'TEAM_SCORE_SUMMARY',
    category: 'INNINGS_RESULT',
    number: 95,
    name: 'Team Score Breakdown',
    shortDescription: 'Extras, run rate by phase, and batting partnerships overview.',
    defaultDurationSec: 7,
    supportsPlayerPhoto: false,
    priority: 65,
  },
  {
    id: 'MATCH_RESULT',
    category: 'INNINGS_RESULT',
    number: 96,
    name: 'Official Match Result',
    shortDescription: 'Grand championship result banner declaring match winner and margin.',
    defaultDurationSec: 15,
    supportsPlayerPhoto: false,
    priority: 95,
  },
  {
    id: 'WINNING_TEAM',
    category: 'INNINGS_RESULT',
    number: 97,
    name: 'Winning Team Celebration',
    shortDescription: 'Victorious team emblem, roster celebration, and tournament points.',
    defaultDurationSec: 10,
    supportsPlayerPhoto: false,
    priority: 90,
  },
  {
    id: 'PLAYER_OF_MATCH',
    category: 'INNINGS_RESULT',
    number: 98,
    name: 'Player of the Match',
    shortDescription: 'MVP award presentation card with photo and match-winning performance summary.',
    defaultDurationSec: 10,
    supportsPlayerPhoto: true,
    priority: 95,
  },
  {
    id: 'TOURNAMENT_RESULT',
    category: 'INNINGS_RESULT',
    number: 99,
    name: 'Tournament Standings / Final',
    shortDescription: 'Championship trophy presentation or points table standings.',
    defaultDurationSec: 12,
    supportsPlayerPhoto: false,
    priority: 95,
  },
  {
    id: 'END_OF_MATCH',
    category: 'INNINGS_RESULT',
    number: 100,
    name: 'Broadcast Sign-Off / Outro',
    shortDescription: 'Final tournament credits, next fixture notice, and sponsor roll.',
    defaultDurationSec: 10,
    supportsPlayerPhoto: false,
    priority: 90,
  },
];

// ---------------------------------------------------------------------------
// 20 ORIGINAL CRICSPHERE TEMPLATE FAMILIES
// ---------------------------------------------------------------------------

export const CRICSPHERE_BUILTIN_TEMPLATES: BroadcastTemplateDefinition[] = [
  // 1. CRICSPHERE CHAMPIONS
  {
    templateId: 'tpl_champions',
    family: 'champions',
    templateName: 'CricSphere Champions',
    category: 'CHAMPIONSHIP',
    description:
      'Grand international tournament aesthetics featuring imperial gold borders, deep navy velvet tones, and regal victory laurels.',
    backgroundStyle: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
    primaryColor: '#F59E0B', // Amber Gold
    secondaryColor: '#1E3A8A', // Deep Navy
    accentColor: '#38BDF8', // Sky Blue
    textColor: '#FFFFFF',
    mutedTextColor: '#94A3B8',
    sponsorColor: '#FBBF24',
    typography: 'display',
    borderRadius: 'md',
    animationStyle: 'cinematic',
    scorebugStyle: 'angled_badge',
    batterStyle: 'angled_sport',
    bowlerStyle: 'angled_sport',
    wicketStyle: 'regal_banner',
    boundaryStyle: 'gold_ribbon',
    milestoneStyle: 'gold_laurel',
    currentOverStyle: 'dots_pill',
    partnershipStyle: 'bridge_card',
    inningsBreakStyle: 'championship_board',
    resultStyle: 'champions_crest',
    sponsorStyle: 'top_crown',
    transitionStyle: 'slide_left',
    isBuiltIn: true,
    colorVariations: [
      {
        id: 'champ_gold_navy',
        name: 'Gold & Navy (Default)',
        primaryColor: '#F59E0B',
        secondaryColor: '#1E3A8A',
        accentColor: '#38BDF8',
        textColor: '#FFFFFF',
        backgroundColor: '#0F172A',
      },
      {
        id: 'champ_royal_ruby',
        name: 'Royal Ruby & Gold',
        primaryColor: '#E11D48',
        secondaryColor: '#881337',
        accentColor: '#F59E0B',
        textColor: '#FFFFFF',
        backgroundColor: '#1C060E',
      },
      {
        id: 'champ_emerald_crest',
        name: 'Emerald & Platinum',
        primaryColor: '#10B981',
        secondaryColor: '#064E3B',
        accentColor: '#E2E8F0',
        textColor: '#FFFFFF',
        backgroundColor: '#031E16',
      },
      {
        id: 'champ_midnight_sapphire',
        name: 'Midnight Sapphire',
        primaryColor: '#3B82F6',
        secondaryColor: '#172554',
        accentColor: '#60A5FA',
        textColor: '#FFFFFF',
        backgroundColor: '#050B17',
      },
    ],
  },

  // 2. CRICSPHERE URBAN FLOW
  {
    templateId: 'tpl_urban_flow',
    family: 'urban_flow',
    templateName: 'CricSphere Urban Flow',
    category: 'URBAN',
    description:
      'Fast-paced modern urban sports broadcast graphics with sharp angular cuts, electric cyan and neon rose high-contrast highlights.',
    backgroundStyle: 'linear-gradient(135deg, #020617 0%, #0F172A 100%)',
    primaryColor: '#06B6D4', // Electric Cyan
    secondaryColor: '#F43F5E', // Neon Rose
    accentColor: '#A855F7', // Violet
    textColor: '#F8FAFC',
    mutedTextColor: '#94A3B8',
    sponsorColor: '#22D3EE',
    typography: 'mono',
    borderRadius: 'none',
    animationStyle: 'fast',
    scorebugStyle: 'neon_hud',
    batterStyle: 'split_badge',
    bowlerStyle: 'split_badge',
    wicketStyle: 'bold_slant',
    boundaryStyle: 'cyber_glitch',
    milestoneStyle: 'modern_pill',
    currentOverStyle: 'hud_boxes',
    partnershipStyle: 'split_pill',
    inningsBreakStyle: 'clean_table',
    resultStyle: 'victory_banner',
    sponsorStyle: 'corner_capsule',
    transitionStyle: 'wipe_angle',
    isBuiltIn: true,
    colorVariations: [
      {
        id: 'urban_cyan_rose',
        name: 'Cyan & Neon Rose (Default)',
        primaryColor: '#06B6D4',
        secondaryColor: '#F43F5E',
        accentColor: '#A855F7',
        textColor: '#F8FAFC',
        backgroundColor: '#020617',
      },
      {
        id: 'urban_electric_purple',
        name: 'Electric Purple & Cyan',
        primaryColor: '#A855F7',
        secondaryColor: '#06B6D4',
        accentColor: '#F43F5E',
        textColor: '#FFFFFF',
        backgroundColor: '#090314',
      },
      {
        id: 'urban_solar_orange',
        name: 'Solar Orange & Acid Lime',
        primaryColor: '#F97316',
        secondaryColor: '#84CC16',
        accentColor: '#06B6D4',
        textColor: '#FFFFFF',
        backgroundColor: '#0F0802',
      },
      {
        id: 'urban_laser_red',
        name: 'Laser Red & White',
        primaryColor: '#EF4444',
        secondaryColor: '#1E293B',
        accentColor: '#38BDF8',
        textColor: '#FFFFFF',
        backgroundColor: '#080203',
      },
      {
        id: 'urban_matrix_green',
        name: 'Cyber Matrix Green',
        primaryColor: '#10B981',
        secondaryColor: '#064E3B',
        accentColor: '#FACC15',
        textColor: '#F0FDF4',
        backgroundColor: '#020D08',
      },
    ],
  },

  // 3. CRICSPHERE MINOR LEAGUE (MANDATORY COMPLETE VISUAL FAMILY)
  {
    templateId: 'tpl_minor_league',
    family: 'minor_league',
    templateName: 'CricSphere Minor League',
    category: 'LEAGUE_T20',
    description:
      'Dynamic sports package engineered specifically for professional T20 franchise leagues, domestic leagues, and club tournaments. Features bold angled cards, high-contrast score presentation, and player cards.',
    backgroundStyle: 'linear-gradient(135deg, #0B1329 0%, #152244 50%, #0B1329 100%)',
    primaryColor: '#2563EB', // League Royal Blue
    secondaryColor: '#F59E0B', // Energetic Amber
    accentColor: '#10B981', // Emerald Finish
    textColor: '#FFFFFF',
    mutedTextColor: '#CBD5E1',
    sponsorColor: '#FBBF24',
    typography: 'headline',
    borderRadius: 'md',
    animationStyle: 'smooth',
    scorebugStyle: 'angled_badge',
    batterStyle: 'angled_sport',
    bowlerStyle: 'angled_sport',
    wicketStyle: 'shatter_box',
    boundaryStyle: 'explosive_banner',
    milestoneStyle: 'angled_sport',
    currentOverStyle: 'angled_strip',
    partnershipStyle: 'angled_duo',
    inningsBreakStyle: 'split_hero',
    resultStyle: 'trophy_spotlight',
    sponsorStyle: 'bottom_badge',
    transitionStyle: 'wipe_angle',
    isBuiltIn: true,
    colorVariations: [
      {
        id: 'minor_blue_gold',
        name: 'Royal Blue & Gold (Default)',
        primaryColor: '#2563EB',
        secondaryColor: '#F59E0B',
        accentColor: '#10B981',
        textColor: '#FFFFFF',
        backgroundColor: '#0B1329',
      },
      {
        id: 'minor_crimson_gold',
        name: 'Crimson Red & Gold',
        primaryColor: '#DC2626',
        secondaryColor: '#F59E0B',
        accentColor: '#FFFFFF',
        textColor: '#FFFFFF',
        backgroundColor: '#1E0A0A',
      },
      {
        id: 'minor_forest_gold',
        name: 'Green & Gold',
        primaryColor: '#059669',
        secondaryColor: '#F59E0B',
        accentColor: '#34D399',
        textColor: '#FFFFFF',
        backgroundColor: '#061C14',
      },
      {
        id: 'minor_purple_electric',
        name: 'Purple & Electric Yellow',
        primaryColor: '#7C3AED',
        secondaryColor: '#FBBF24',
        accentColor: '#C084FC',
        textColor: '#FFFFFF',
        backgroundColor: '#130826',
      },
      {
        id: 'minor_orange_slate',
        name: 'Blaze Orange & Deep Slate',
        primaryColor: '#EA580C',
        secondaryColor: '#334155',
        accentColor: '#FDE047',
        textColor: '#FFFFFF',
        backgroundColor: '#1A0B04',
      },
      {
        id: 'minor_cyan_navy',
        name: 'Teal Cyan & Deep Navy',
        primaryColor: '#0891B2',
        secondaryColor: '#1E3A8A',
        accentColor: '#38BDF8',
        textColor: '#FFFFFF',
        backgroundColor: '#04151F',
      },
      {
        id: 'minor_pure_gold',
        name: 'Premier Gold & Carbon',
        primaryColor: '#D97706',
        secondaryColor: '#1E293B',
        accentColor: '#FDE68A',
        textColor: '#FFFFFF',
        backgroundColor: '#171207',
      },
      {
        id: 'minor_dark_stealth',
        name: 'Dark Stealth & Silver',
        primaryColor: '#18181B',
        secondaryColor: '#3F3F46',
        accentColor: '#38BDF8',
        textColor: '#FAFAFA',
        backgroundColor: '#09090B',
      },
      {
        id: 'minor_light_broadcast',
        name: 'Light Stadium Broadcast',
        primaryColor: '#1E293B',
        secondaryColor: '#2563EB',
        accentColor: '#EA580C',
        textColor: '#0F172A',
        backgroundColor: '#F8FAFC',
      },
    ],
  },

  // 4. CRICSPHERE PRIME FAME
  {
    templateId: 'tpl_prime_fame',
    family: 'prime_fame',
    templateName: 'CricSphere Prime Fame',
    category: 'PREMIUM_ELITE',
    description:
      'Luxurious elite broadcast styling featuring titanium accents, brushed platinum bezels, champagne highlights, and subtle glassmorphic sheen.',
    backgroundStyle: 'linear-gradient(135deg, #18181B 0%, #27272A 100%)',
    primaryColor: '#EAB308', // Champagne Gold
    secondaryColor: '#475569', // Titanium Slate
    accentColor: '#F43F5E', // Prime Ruby
    textColor: '#FAFAFA',
    mutedTextColor: '#A1A1AA',
    sponsorColor: '#FDE047',
    typography: 'display',
    borderRadius: 'lg',
    animationStyle: 'cinematic',
    scorebugStyle: 'glass_capsule',
    batterStyle: 'full_card',
    bowlerStyle: 'full_card',
    wicketStyle: 'regal_banner',
    boundaryStyle: 'gold_ribbon',
    milestoneStyle: 'gold_laurel',
    currentOverStyle: 'dots_pill',
    partnershipStyle: 'radial_summary',
    inningsBreakStyle: 'championship_board',
    resultStyle: 'trophy_spotlight',
    sponsorStyle: 'top_crown',
    transitionStyle: 'scale_bounce',
    isBuiltIn: true,
    colorVariations: [
      {
        id: 'prime_champagne_gold',
        name: 'Champagne Gold (Default)',
        primaryColor: '#EAB308',
        secondaryColor: '#475569',
        accentColor: '#F43F5E',
        textColor: '#FAFAFA',
        backgroundColor: '#18181B',
      },
      {
        id: 'prime_obsidian_black',
        name: 'Obsidian Black & Platinum',
        primaryColor: '#E2E8F0',
        secondaryColor: '#1E293B',
        accentColor: '#60A5FA',
        textColor: '#FFFFFF',
        backgroundColor: '#09090B',
      },
      {
        id: 'prime_brushed_silver',
        name: 'Brushed Silver & Ice Blue',
        primaryColor: '#CBD5E1',
        secondaryColor: '#334155',
        accentColor: '#38BDF8',
        textColor: '#FFFFFF',
        backgroundColor: '#0F172A',
      },
      {
        id: 'prime_burgundy_velvet',
        name: 'Burgundy Velvet & Rose Gold',
        primaryColor: '#BE123C',
        secondaryColor: '#881337',
        accentColor: '#FDA4AF',
        textColor: '#FFFFFF',
        backgroundColor: '#1B040B',
      },
      {
        id: 'prime_deep_navy',
        name: 'Deep Navy & Pure Brass',
        primaryColor: '#1D4ED8',
        secondaryColor: '#0F172A',
        accentColor: '#F59E0B',
        textColor: '#FFFFFF',
        backgroundColor: '#060E1E',
      },
    ],
  },

  // 5. CRICSPHERE ANIMATED SPIDER
  {
    templateId: 'tpl_animated_spider',
    family: 'animated_spider',
    templateName: 'CricSphere Animated Spider',
    category: 'ANIMATED_DYNAMIC',
    description:
      'Original dynamic animated sports identity powered by energetic radar pulses, spiderweb geometric velocity vectors, and high-frequency motion.',
    backgroundStyle: 'linear-gradient(135deg, #09090B 0%, #18181B 100%)',
    primaryColor: '#8B5CF6', // Electric Violet
    secondaryColor: '#06B6D4', // Web Cyan
    accentColor: '#EC4899', // Pulse Magenta
    textColor: '#FFFFFF',
    mutedTextColor: '#A1A1AA',
    sponsorColor: '#C084FC',
    typography: 'headline',
    borderRadius: 'lg',
    animationStyle: 'spider_pulse',
    scorebugStyle: 'neon_hud',
    batterStyle: 'lower_ribbon',
    bowlerStyle: 'lower_ribbon',
    wicketStyle: 'shatter_box',
    boundaryStyle: 'cyber_glitch',
    milestoneStyle: 'fire_burst',
    currentOverStyle: 'hud_boxes',
    partnershipStyle: 'split_pill',
    inningsBreakStyle: 'clean_table',
    resultStyle: 'victory_banner',
    sponsorStyle: 'corner_capsule',
    transitionStyle: 'spider_zoom',
    isBuiltIn: true,
    colorVariations: [
      {
        id: 'spider_violet_cyan',
        name: 'Neon Violet & Web Cyan (Default)',
        primaryColor: '#8B5CF6',
        secondaryColor: '#06B6D4',
        accentColor: '#EC4899',
        textColor: '#FFFFFF',
        backgroundColor: '#09090B',
      },
      {
        id: 'spider_crimson_venom',
        name: 'Crimson Venom',
        primaryColor: '#EF4444',
        secondaryColor: '#18181B',
        accentColor: '#F59E0B',
        textColor: '#FFFFFF',
        backgroundColor: '#0F0305',
      },
      {
        id: 'spider_toxic_lime',
        name: 'Toxic Lime & Cyber Blue',
        primaryColor: '#84CC16',
        secondaryColor: '#0284C7',
        accentColor: '#A855F7',
        textColor: '#FFFFFF',
        backgroundColor: '#050D02',
      },
      {
        id: 'spider_amber_energy',
        name: 'Amber Energy & Carbon',
        primaryColor: '#F59E0B',
        secondaryColor: '#7C3AED',
        accentColor: '#22D3EE',
        textColor: '#FFFFFF',
        backgroundColor: '#0D0802',
      },
    ],
  },

  // 6. CRICSPHERE PRO STATIC
  {
    templateId: 'tpl_pro_static',
    family: 'pro_static',
    templateName: 'CricSphere Pro Static',
    category: 'STATIC_PRO',
    description:
      'Ultra-stable, zero-jitter static broadcast overlay built for clean television delivery, crisp legibility, and zero latency.',
    backgroundStyle: '#0F172A',
    primaryColor: '#1E293B',
    secondaryColor: '#3B82F6',
    accentColor: '#10B981',
    textColor: '#F8FAFC',
    mutedTextColor: '#94A3B8',
    sponsorColor: '#60A5FA',
    typography: 'sans',
    borderRadius: 'sm',
    animationStyle: 'static',
    scorebugStyle: 'solid_box',
    batterStyle: 'lower_ribbon',
    bowlerStyle: 'lower_ribbon',
    wicketStyle: 'regal_banner',
    boundaryStyle: 'explosive_banner',
    milestoneStyle: 'modern_pill',
    currentOverStyle: 'compact_row',
    partnershipStyle: 'bridge_card',
    inningsBreakStyle: 'clean_table',
    resultStyle: 'victory_banner',
    sponsorStyle: 'integrated',
    transitionStyle: 'fade_instant',
    isBuiltIn: true,
    colorVariations: [
      {
        id: 'static_pro_dark',
        name: 'Pro Dark (Default)',
        primaryColor: '#1E293B',
        secondaryColor: '#3B82F6',
        accentColor: '#10B981',
        textColor: '#F8FAFC',
        backgroundColor: '#0F172A',
      },
      {
        id: 'static_pro_navy',
        name: 'Television Navy',
        primaryColor: '#172554',
        secondaryColor: '#2563EB',
        accentColor: '#F59E0B',
        textColor: '#FFFFFF',
        backgroundColor: '#0B132B',
      },
      {
        id: 'static_pro_steel',
        name: 'Steel Grey',
        primaryColor: '#334155',
        secondaryColor: '#64748B',
        accentColor: '#38BDF8',
        textColor: '#F1F5F9',
        backgroundColor: '#1E293B',
      },
    ],
  },

  // 7. CRICSPHERE BASIC STATIC
  {
    templateId: 'tpl_basic_static',
    family: 'basic_static',
    templateName: 'CricSphere Basic Static',
    category: 'LIGHTWEIGHT',
    description:
      'Ultra-lightweight static graphics specifically optimized for local club streams, low-bandwidth connections, and mobile streaming encoders.',
    backgroundStyle: '#000000',
    primaryColor: '#18181B',
    secondaryColor: '#27272A',
    accentColor: '#38BDF8',
    textColor: '#FFFFFF',
    mutedTextColor: '#A1A1AA',
    sponsorColor: '#7DD3FC',
    typography: 'sans',
    borderRadius: 'none',
    animationStyle: 'static',
    scorebugStyle: 'minimalist_bar',
    batterStyle: 'split_badge',
    bowlerStyle: 'split_badge',
    wicketStyle: 'bold_slant',
    boundaryStyle: 'explosive_banner',
    milestoneStyle: 'modern_pill',
    currentOverStyle: 'compact_row',
    partnershipStyle: 'split_pill',
    inningsBreakStyle: 'clean_table',
    resultStyle: 'victory_banner',
    sponsorStyle: 'integrated',
    transitionStyle: 'fade_instant',
    isBuiltIn: true,
    colorVariations: [
      {
        id: 'basic_static_black',
        name: 'Minimal Black (Default)',
        primaryColor: '#18181B',
        secondaryColor: '#27272A',
        accentColor: '#38BDF8',
        textColor: '#FFFFFF',
        backgroundColor: '#000000',
      },
      {
        id: 'basic_static_blue',
        name: 'Club Blue',
        primaryColor: '#1E3A8A',
        secondaryColor: '#1D4ED8',
        accentColor: '#F59E0B',
        textColor: '#FFFFFF',
        backgroundColor: '#0F172A',
      },
      {
        id: 'basic_static_white',
        name: 'Clean Light Monochrome',
        primaryColor: '#F1F5F9',
        secondaryColor: '#CBD5E1',
        accentColor: '#0284C7',
        textColor: '#0F172A',
        backgroundColor: '#FFFFFF',
      },
    ],
  },

  // 8. CRICSPHERE ANIMATED BASIC
  {
    templateId: 'tpl_animated_basic',
    family: 'animated_basic',
    templateName: 'CricSphere Animated Basic',
    category: 'LIGHTWEIGHT',
    description:
      'Lightweight animated graphics with clean entrance slides, soft scale badges, and responsive transition timings.',
    backgroundStyle: 'linear-gradient(135deg, #111827 0%, #1F2937 100%)',
    primaryColor: '#3B82F6',
    secondaryColor: '#10B981',
    accentColor: '#F59E0B',
    textColor: '#FFFFFF',
    mutedTextColor: '#9CA3AF',
    sponsorColor: '#FBBF24',
    typography: 'sans',
    borderRadius: 'md',
    animationStyle: 'smooth',
    scorebugStyle: 'stacked_ribbon',
    batterStyle: 'lower_ribbon',
    bowlerStyle: 'lower_ribbon',
    wicketStyle: 'bold_slant',
    boundaryStyle: 'explosive_banner',
    milestoneStyle: 'modern_pill',
    currentOverStyle: 'dots_pill',
    partnershipStyle: 'bridge_card',
    inningsBreakStyle: 'clean_table',
    resultStyle: 'victory_banner',
    sponsorStyle: 'bottom_badge',
    transitionStyle: 'slide_left',
    isBuiltIn: true,
    colorVariations: [
      {
        id: 'anim_basic_blue',
        name: 'Vibrant Blue (Default)',
        primaryColor: '#3B82F6',
        secondaryColor: '#10B981',
        accentColor: '#F59E0B',
        textColor: '#FFFFFF',
        backgroundColor: '#111827',
      },
      {
        id: 'anim_basic_coral',
        name: 'Coral Orange & Teal',
        primaryColor: '#F97316',
        secondaryColor: '#14B8A6',
        accentColor: '#FACC15',
        textColor: '#FFFFFF',
        backgroundColor: '#18110D',
      },
      {
        id: 'anim_basic_emerald',
        name: 'Grass Emerald',
        primaryColor: '#10B981',
        secondaryColor: '#059669',
        accentColor: '#38BDF8',
        textColor: '#FFFFFF',
        backgroundColor: '#061912',
      },
    ],
  },

  // 9. CRICSPHERE BLACK PRO (PRESERVE EXISTING BLACK TEMPLATE)
  {
    templateId: 'tpl_black_pro',
    family: 'black_pro',
    templateName: 'CricSphere Black Pro',
    category: 'CLASSIC',
    description:
      'The authoritative CricSphere deep-black broadcast suite. Preserves classic TV lower-third contrast, crisp typographic numbers, and sponsor bar.',
    backgroundStyle: '#09090B',
    primaryColor: '#18181B',
    secondaryColor: '#27272A',
    accentColor: '#F59E0B',
    textColor: '#FFFFFF',
    mutedTextColor: '#71717A',
    sponsorColor: '#FBBF24',
    typography: 'display',
    borderRadius: 'md',
    animationStyle: 'smooth',
    scorebugStyle: 'solid_box',
    batterStyle: 'angled_sport',
    bowlerStyle: 'angled_sport',
    wicketStyle: 'impact_flash',
    boundaryStyle: 'explosive_banner',
    milestoneStyle: 'gold_laurel',
    currentOverStyle: 'dots_pill',
    partnershipStyle: 'bridge_card',
    inningsBreakStyle: 'split_hero',
    resultStyle: 'trophy_spotlight',
    sponsorStyle: 'top_crown',
    transitionStyle: 'slide_left',
    isBuiltIn: true,
    colorVariations: [
      {
        id: 'black_pro_gold',
        name: 'Black & Gold Accent (Default)',
        primaryColor: '#18181B',
        secondaryColor: '#27272A',
        accentColor: '#F59E0B',
        textColor: '#FFFFFF',
        backgroundColor: '#09090B',
      },
      {
        id: 'black_pro_cyan',
        name: 'Black & Cyan Ice',
        primaryColor: '#18181B',
        secondaryColor: '#27272A',
        accentColor: '#06B6D4',
        textColor: '#FFFFFF',
        backgroundColor: '#09090B',
      },
      {
        id: 'black_pro_crimson',
        name: 'Black & Crimson Fire',
        primaryColor: '#18181B',
        secondaryColor: '#27272A',
        accentColor: '#EF4444',
        textColor: '#FFFFFF',
        backgroundColor: '#09090B',
      },
    ],
  },

  // 10. CRICSPHERE BLUE ELITE
  {
    templateId: 'tpl_blue_elite',
    family: 'blue_elite',
    templateName: 'CricSphere Blue Elite',
    category: 'COLOR_THEMED',
    description: 'Premier blue tournament identity with royal sapphire ribbons, icy cyan outlines, and silver accents.',
    backgroundStyle: 'linear-gradient(135deg, #0A192F 0%, #172A45 100%)',
    primaryColor: '#1D4ED8',
    secondaryColor: '#0284C7',
    accentColor: '#38BDF8',
    textColor: '#FFFFFF',
    mutedTextColor: '#94A3B8',
    sponsorColor: '#67E8F9',
    typography: 'headline',
    borderRadius: 'md',
    animationStyle: 'smooth',
    scorebugStyle: 'angled_badge',
    batterStyle: 'angled_sport',
    bowlerStyle: 'angled_sport',
    wicketStyle: 'impact_flash',
    boundaryStyle: 'explosive_banner',
    milestoneStyle: 'modern_pill',
    currentOverStyle: 'dots_pill',
    partnershipStyle: 'bridge_card',
    inningsBreakStyle: 'clean_table',
    resultStyle: 'victory_banner',
    sponsorStyle: 'bottom_badge',
    transitionStyle: 'slide_left',
    isBuiltIn: true,
    colorVariations: [
      {
        id: 'blue_elite_royal',
        name: 'Royal Sapphire (Default)',
        primaryColor: '#1D4ED8',
        secondaryColor: '#0284C7',
        accentColor: '#38BDF8',
        textColor: '#FFFFFF',
        backgroundColor: '#0A192F',
      },
      {
        id: 'blue_elite_deep_navy',
        name: 'Deep Midnight Navy',
        primaryColor: '#1E3A8A',
        secondaryColor: '#1E40AF',
        accentColor: '#F59E0B',
        textColor: '#FFFFFF',
        backgroundColor: '#050E1F',
      },
    ],
  },

  // 11. CRICSPHERE RED FIRE
  {
    templateId: 'tpl_red_fire',
    family: 'red_fire',
    templateName: 'CricSphere Red Fire',
    category: 'COLOR_THEMED',
    description: 'High-intensity scarlet crimson and fiery gold styling, tailored for fierce rivalry matches and derby series.',
    backgroundStyle: 'linear-gradient(135deg, #1C0A0A 0%, #360D0D 100%)',
    primaryColor: '#DC2626',
    secondaryColor: '#991B1B',
    accentColor: '#F59E0B',
    textColor: '#FFFFFF',
    mutedTextColor: '#FCA5A5',
    sponsorColor: '#FDE047',
    typography: 'display',
    borderRadius: 'md',
    animationStyle: 'fast',
    scorebugStyle: 'angled_badge',
    batterStyle: 'angled_sport',
    bowlerStyle: 'angled_sport',
    wicketStyle: 'flame_burst',
    boundaryStyle: 'flame_burst',
    milestoneStyle: 'fire_burst',
    currentOverStyle: 'hud_boxes',
    partnershipStyle: 'angled_duo',
    inningsBreakStyle: 'split_hero',
    resultStyle: 'trophy_spotlight',
    sponsorStyle: 'bottom_badge',
    transitionStyle: 'wipe_angle',
    isBuiltIn: true,
    colorVariations: [
      {
        id: 'red_fire_crimson',
        name: 'Crimson Flame (Default)',
        primaryColor: '#DC2626',
        secondaryColor: '#991B1B',
        accentColor: '#F59E0B',
        textColor: '#FFFFFF',
        backgroundColor: '#1C0A0A',
      },
      {
        id: 'red_fire_volcano',
        name: 'Volcanic Amber',
        primaryColor: '#B91C1C',
        secondaryColor: '#EA580C',
        accentColor: '#FDE047',
        textColor: '#FFFFFF',
        backgroundColor: '#1A0606',
      },
    ],
  },

  // 12. CRICSPHERE GOLD PREMIER
  {
    templateId: 'tpl_gold_premier',
    family: 'gold_premier',
    templateName: 'CricSphere Gold Premier',
    category: 'COLOR_THEMED',
    description: 'Bespoke championship gold palette with warm brass trim and dark obsidian backing.',
    backgroundStyle: 'linear-gradient(135deg, #18150D 0%, #2A2417 100%)',
    primaryColor: '#D97706',
    secondaryColor: '#78350F',
    accentColor: '#FDE68A',
    textColor: '#FFFFFF',
    mutedTextColor: '#FCD34D',
    sponsorColor: '#F59E0B',
    typography: 'display',
    borderRadius: 'md',
    animationStyle: 'cinematic',
    scorebugStyle: 'glass_capsule',
    batterStyle: 'full_card',
    bowlerStyle: 'full_card',
    wicketStyle: 'regal_banner',
    boundaryStyle: 'gold_ribbon',
    milestoneStyle: 'gold_laurel',
    currentOverStyle: 'dots_pill',
    partnershipStyle: 'bridge_card',
    inningsBreakStyle: 'championship_board',
    resultStyle: 'champions_crest',
    sponsorStyle: 'top_crown',
    transitionStyle: 'scale_bounce',
    isBuiltIn: true,
    colorVariations: [
      {
        id: 'gold_premier_imperial',
        name: 'Imperial Gold (Default)',
        primaryColor: '#D97706',
        secondaryColor: '#78350F',
        accentColor: '#FDE68A',
        textColor: '#FFFFFF',
        backgroundColor: '#18150D',
      },
    ],
  },

  // 13. CRICSPHERE GREEN NATIONAL
  {
    templateId: 'tpl_green_national',
    family: 'green_national',
    templateName: 'CricSphere Green National',
    category: 'COLOR_THEMED',
    description: 'National green identity featuring deep emerald, crisp white crests, and gold stars.',
    backgroundStyle: 'linear-gradient(135deg, #042416 0%, #084028 100%)',
    primaryColor: '#059669',
    secondaryColor: '#065F46',
    accentColor: '#F59E0B',
    textColor: '#FFFFFF',
    mutedTextColor: '#A7F3D0',
    sponsorColor: '#FBBF24',
    typography: 'headline',
    borderRadius: 'md',
    animationStyle: 'smooth',
    scorebugStyle: 'angled_badge',
    batterStyle: 'angled_sport',
    bowlerStyle: 'angled_sport',
    wicketStyle: 'regal_banner',
    boundaryStyle: 'explosive_banner',
    milestoneStyle: 'gold_laurel',
    currentOverStyle: 'dots_pill',
    partnershipStyle: 'bridge_card',
    inningsBreakStyle: 'clean_table',
    resultStyle: 'champions_crest',
    sponsorStyle: 'bottom_badge',
    transitionStyle: 'slide_left',
    isBuiltIn: true,
    colorVariations: [
      {
        id: 'green_national_emerald',
        name: 'Emerald National (Default)',
        primaryColor: '#059669',
        secondaryColor: '#065F46',
        accentColor: '#F59E0B',
        textColor: '#FFFFFF',
        backgroundColor: '#042416',
      },
    ],
  },

  // 14. CRICSPHERE PURPLE NIGHT
  {
    templateId: 'tpl_purple_night',
    family: 'purple_night',
    templateName: 'CricSphere Purple Night',
    category: 'COLOR_THEMED',
    description: 'Night match broadcast aesthetic with deep plum shades, radiant purple glow, and bright gold numbers.',
    backgroundStyle: 'linear-gradient(135deg, #1A0B2E 0%, #2E1065 100%)',
    primaryColor: '#7C3AED',
    secondaryColor: '#4C1D95',
    accentColor: '#FDE047',
    textColor: '#FFFFFF',
    mutedTextColor: '#DDD6FE',
    sponsorColor: '#C084FC',
    typography: 'headline',
    borderRadius: 'lg',
    animationStyle: 'smooth',
    scorebugStyle: 'angled_badge',
    batterStyle: 'angled_sport',
    bowlerStyle: 'angled_sport',
    wicketStyle: 'impact_flash',
    boundaryStyle: 'explosive_banner',
    milestoneStyle: 'modern_pill',
    currentOverStyle: 'dots_pill',
    partnershipStyle: 'split_pill',
    inningsBreakStyle: 'split_hero',
    resultStyle: 'trophy_spotlight',
    sponsorStyle: 'corner_capsule',
    transitionStyle: 'slide_left',
    isBuiltIn: true,
    colorVariations: [
      {
        id: 'purple_night_electric',
        name: 'Electric Night Purple (Default)',
        primaryColor: '#7C3AED',
        secondaryColor: '#4C1D95',
        accentColor: '#FDE047',
        textColor: '#FFFFFF',
        backgroundColor: '#1A0B2E',
      },
    ],
  },

  // 15. CRICSPHERE CYAN FUTURE
  {
    templateId: 'tpl_cyan_future',
    family: 'cyan_future',
    templateName: 'CricSphere Cyan Future',
    category: 'COLOR_THEMED',
    description: 'Futuristic high-tech cricket presentation with cyber cyan, sharp telemetry lines, and laser blue accents.',
    backgroundStyle: 'linear-gradient(135deg, #041D24 0%, #083344 100%)',
    primaryColor: '#0891B2',
    secondaryColor: '#155E75',
    accentColor: '#22D3EE',
    textColor: '#F0FDFA',
    mutedTextColor: '#99F6E4',
    sponsorColor: '#67E8F9',
    typography: 'mono',
    borderRadius: 'none',
    animationStyle: 'fast',
    scorebugStyle: 'neon_hud',
    batterStyle: 'split_badge',
    bowlerStyle: 'split_badge',
    wicketStyle: 'bold_slant',
    boundaryStyle: 'cyber_glitch',
    milestoneStyle: 'modern_pill',
    currentOverStyle: 'hud_boxes',
    partnershipStyle: 'split_pill',
    inningsBreakStyle: 'clean_table',
    resultStyle: 'victory_banner',
    sponsorStyle: 'corner_capsule',
    transitionStyle: 'wipe_angle',
    isBuiltIn: true,
    colorVariations: [
      {
        id: 'cyan_future_cyber',
        name: 'Cyber Cyan (Default)',
        primaryColor: '#0891B2',
        secondaryColor: '#155E75',
        accentColor: '#22D3EE',
        textColor: '#F0FDFA',
        backgroundColor: '#041D24',
      },
    ],
  },

  // 16. CRICSPHERE ORANGE ENERGY
  {
    templateId: 'tpl_orange_energy',
    family: 'orange_energy',
    templateName: 'CricSphere Orange Energy',
    category: 'COLOR_THEMED',
    description: 'High-voltage sunset orange styling representing raw batting power, rapid run scoring, and summer energy.',
    backgroundStyle: 'linear-gradient(135deg, #241204 0%, #431407 100%)',
    primaryColor: '#EA580C',
    secondaryColor: '#9A3412',
    accentColor: '#FDE047',
    textColor: '#FFFFFF',
    mutedTextColor: '#FED7AA',
    sponsorColor: '#FBBF24',
    typography: 'display',
    borderRadius: 'md',
    animationStyle: 'fast',
    scorebugStyle: 'angled_badge',
    batterStyle: 'angled_sport',
    bowlerStyle: 'angled_sport',
    wicketStyle: 'flame_burst',
    boundaryStyle: 'flame_burst',
    milestoneStyle: 'fire_burst',
    currentOverStyle: 'hud_boxes',
    partnershipStyle: 'angled_duo',
    inningsBreakStyle: 'split_hero',
    resultStyle: 'trophy_spotlight',
    sponsorStyle: 'bottom_badge',
    transitionStyle: 'wipe_angle',
    isBuiltIn: true,
    colorVariations: [
      {
        id: 'orange_energy_solar',
        name: 'Solar Orange (Default)',
        primaryColor: '#EA580C',
        secondaryColor: '#9A3412',
        accentColor: '#FDE047',
        textColor: '#FFFFFF',
        backgroundColor: '#241204',
      },
    ],
  },

  // 17. CRICSPHERE WHITE MINIMAL
  {
    templateId: 'tpl_white_minimal',
    family: 'white_minimal',
    templateName: 'CricSphere White Minimal',
    category: 'LIGHTWEIGHT',
    description: 'Clean modern daylight studio look with pure white backgrounds, crisp charcoal typography, and sharp subtle borders.',
    backgroundStyle: '#FFFFFF',
    primaryColor: '#0F172A',
    secondaryColor: '#F1F5F9',
    accentColor: '#2563EB',
    textColor: '#0F172A',
    mutedTextColor: '#64748B',
    sponsorColor: '#1D4ED8',
    typography: 'sans',
    borderRadius: 'sm',
    animationStyle: 'minimal_fade',
    scorebugStyle: 'minimalist_bar',
    batterStyle: 'lower_ribbon',
    bowlerStyle: 'lower_ribbon',
    wicketStyle: 'bold_slant',
    boundaryStyle: 'explosive_banner',
    milestoneStyle: 'modern_pill',
    currentOverStyle: 'compact_row',
    partnershipStyle: 'bridge_card',
    inningsBreakStyle: 'clean_table',
    resultStyle: 'victory_banner',
    sponsorStyle: 'integrated',
    transitionStyle: 'fade_instant',
    isBuiltIn: true,
    colorVariations: [
      {
        id: 'white_minimal_studio',
        name: 'Studio White & Slate (Default)',
        primaryColor: '#0F172A',
        secondaryColor: '#F1F5F9',
        accentColor: '#2563EB',
        textColor: '#0F172A',
        backgroundColor: '#FFFFFF',
      },
    ],
  },

  // 18. CRICSPHERE DARK NEON
  {
    templateId: 'tpl_dark_neon',
    family: 'dark_neon',
    templateName: 'CricSphere Dark Neon',
    category: 'URBAN',
    description: 'Night tournament package with deep pitch-black backdrops and ultra-saturated neon lime and laser magenta lines.',
    backgroundStyle: '#030712',
    primaryColor: '#84CC16', // Neon Lime
    secondaryColor: '#111827',
    accentColor: '#F43F5E',
    textColor: '#FFFFFF',
    mutedTextColor: '#9CA3AF',
    sponsorColor: '#A3E635',
    typography: 'mono',
    borderRadius: 'none',
    animationStyle: 'fast',
    scorebugStyle: 'neon_hud',
    batterStyle: 'split_badge',
    bowlerStyle: 'split_badge',
    wicketStyle: 'shatter_box',
    boundaryStyle: 'cyber_glitch',
    milestoneStyle: 'fire_burst',
    currentOverStyle: 'hud_boxes',
    partnershipStyle: 'split_pill',
    inningsBreakStyle: 'clean_table',
    resultStyle: 'victory_banner',
    sponsorStyle: 'corner_capsule',
    transitionStyle: 'wipe_angle',
    isBuiltIn: true,
    colorVariations: [
      {
        id: 'dark_neon_lime',
        name: 'Neon Lime & Carbon (Default)',
        primaryColor: '#84CC16',
        secondaryColor: '#111827',
        accentColor: '#F43F5E',
        textColor: '#FFFFFF',
        backgroundColor: '#030712',
      },
    ],
  },

  // 19. CRICSPHERE STADIUM
  {
    templateId: 'tpl_stadium',
    family: 'stadium',
    templateName: 'CricSphere Stadium LED',
    category: 'VENUE',
    description: 'High-visibility stadium matrix display engineered for ground Jumbotrons, LED boundary screens, and far-distance legibility.',
    backgroundStyle: '#000000',
    primaryColor: '#FACC15', // High-lux yellow
    secondaryColor: '#18181B',
    accentColor: '#EF4444',
    textColor: '#FFFFFF',
    mutedTextColor: '#A1A1AA',
    sponsorColor: '#FDE047',
    typography: 'headline',
    borderRadius: 'none',
    animationStyle: 'static',
    scorebugStyle: 'solid_box',
    batterStyle: 'full_card',
    bowlerStyle: 'full_card',
    wicketStyle: 'bold_slant',
    boundaryStyle: 'explosive_banner',
    milestoneStyle: 'modern_pill',
    currentOverStyle: 'compact_row',
    partnershipStyle: 'radial_summary',
    inningsBreakStyle: 'split_hero',
    resultStyle: 'victory_banner',
    sponsorStyle: 'top_crown',
    transitionStyle: 'fade_instant',
    isBuiltIn: true,
    colorVariations: [
      {
        id: 'stadium_amber_led',
        name: 'Amber Stadium LED (Default)',
        primaryColor: '#FACC15',
        secondaryColor: '#18181B',
        accentColor: '#EF4444',
        textColor: '#FFFFFF',
        backgroundColor: '#000000',
      },
      {
        id: 'stadium_pure_white_led',
        name: 'Pure White Lux LED',
        primaryColor: '#FFFFFF',
        secondaryColor: '#27272A',
        accentColor: '#38BDF8',
        textColor: '#FFFFFF',
        backgroundColor: '#000000',
      },
    ],
  },

  // 20. CRICSPHERE INTERNATIONAL
  {
    templateId: 'tpl_international',
    family: 'international',
    templateName: 'CricSphere International',
    category: 'INTERNATIONAL',
    description:
      'Standard World Cricket television broadcast lower-third styling seen on international bilateral series and ICC world championships.',
    backgroundStyle: 'linear-gradient(135deg, #0A192F 0%, #172554 100%)',
    primaryColor: '#1D4ED8', // International Blue
    secondaryColor: '#F59E0B', // Gold Accent
    accentColor: '#E2E8F0', // Platinum White
    textColor: '#FFFFFF',
    mutedTextColor: '#CBD5E1',
    sponsorColor: '#FBBF24',
    typography: 'sans',
    borderRadius: 'md',
    animationStyle: 'cinematic',
    scorebugStyle: 'angled_badge',
    batterStyle: 'angled_sport',
    bowlerStyle: 'angled_sport',
    wicketStyle: 'regal_banner',
    boundaryStyle: 'gold_ribbon',
    milestoneStyle: 'gold_laurel',
    currentOverStyle: 'dots_pill',
    partnershipStyle: 'bridge_card',
    inningsBreakStyle: 'championship_board',
    resultStyle: 'champions_crest',
    sponsorStyle: 'top_crown',
    transitionStyle: 'slide_left',
    isBuiltIn: true,
    colorVariations: [
      {
        id: 'intl_blue_gold',
        name: 'World Cricket Blue & Gold (Default)',
        primaryColor: '#1D4ED8',
        secondaryColor: '#F59E0B',
        accentColor: '#E2E8F0',
        textColor: '#FFFFFF',
        backgroundColor: '#0A192F',
      },
      {
        id: 'intl_white_clean',
        name: 'Pure International Clean',
        primaryColor: '#0F172A',
        secondaryColor: '#3B82F6',
        accentColor: '#10B981',
        textColor: '#FFFFFF',
        backgroundColor: '#050B14',
      },
    ],
  },
  // 21. PSL SUPER LEAGUE OFFICIAL
  {
    templateId: 'tpl_psl_super_league',
    family: 'psl_super_league',
    templateName: 'PSL Super League Official',
    category: 'LEAGUE_T20',
    description:
      'Iconic Pakistan Super League visual language featuring deep emerald diagonal slashes, vibrant green and cobalt split banners, and 3D chrome metallic Vs medallions.',
    backgroundStyle: 'linear-gradient(135deg, #012213 0%, #023B1E 60%, #01160B 100%)',
    primaryColor: '#00A651', // PSL Emerald Green
    secondaryColor: '#0F2A7A', // United / Kings Royal Blue
    accentColor: '#FACC15', // Multan / Peshawar Gold
    textColor: '#FFFFFF',
    mutedTextColor: '#94A3B8',
    sponsorColor: '#22C55E',
    typography: 'display',
    borderRadius: 'lg',
    animationStyle: 'cinematic',
    scorebugStyle: 'angled_badge',
    batterStyle: 'angled_sport',
    bowlerStyle: 'angled_sport',
    wicketStyle: 'flame_burst',
    boundaryStyle: 'gold_ribbon',
    milestoneStyle: 'gold_laurel',
    currentOverStyle: 'dots_pill',
    partnershipStyle: 'bridge_card',
    inningsBreakStyle: 'championship_board',
    resultStyle: 'champions_crest',
    sponsorStyle: 'integrated',
    transitionStyle: 'wipe_angle',
    isBuiltIn: true,
    colorVariations: [
      {
        id: 'psl_multan_united',
        name: 'Multan Emerald & Islamabad Blue (Default)',
        primaryColor: '#00A651',
        secondaryColor: '#0F2A7A',
        accentColor: '#FACC15',
        textColor: '#FFFFFF',
        backgroundColor: '#012213',
      },
      {
        id: 'psl_lahore_peshawar',
        name: 'Qalandars Neon & Zalmi Gold',
        primaryColor: '#84CC16',
        secondaryColor: '#EAB308',
        accentColor: '#0F172A',
        textColor: '#FFFFFF',
        backgroundColor: '#051A08',
      },
      {
        id: 'psl_karachi_quetta',
        name: 'Kings Blue & Gladiators Purple',
        primaryColor: '#2563EB',
        secondaryColor: '#7C3AED',
        accentColor: '#F59E0B',
        textColor: '#FFFFFF',
        backgroundColor: '#080E24',
      },
    ],
  },
  // 22. INTERNATIONAL MODERN (TAMASHA STYLE)
  {
    templateId: 'tpl_intl_modern',
    family: 'international_modern',
    templateName: 'International Modern (Tamasha Style)',
    category: 'INTERNATIONAL',
    description:
      'Broadcast lower-third package inspired by live Asian & ICC international coverage with royal indigo gradients, dual circular crest medallions, crisp toss block, and delivery dots.',
    backgroundStyle: 'linear-gradient(135deg, #201188 0%, #1A093D 100%)',
    primaryColor: '#38BDF8', // Cyan
    secondaryColor: '#6D28D9', // Violet Powerplay
    accentColor: '#FBBF24', // Gold striker bat
    textColor: '#FFFFFF',
    mutedTextColor: '#C084FC',
    sponsorColor: '#38BDF8',
    typography: 'sans',
    borderRadius: 'md',
    animationStyle: 'fast',
    scorebugStyle: 'glass_capsule',
    batterStyle: 'angled_sport',
    bowlerStyle: 'angled_sport',
    wicketStyle: 'regal_banner',
    boundaryStyle: 'cyber_glitch',
    milestoneStyle: 'gold_laurel',
    currentOverStyle: 'dots_pill',
    partnershipStyle: 'bridge_card',
    inningsBreakStyle: 'championship_board',
    resultStyle: 'champions_crest',
    sponsorStyle: 'corner_capsule',
    transitionStyle: 'slide_left',
    isBuiltIn: true,
    colorVariations: [
      {
        id: 'intl_tamasha_indigo',
        name: 'Tamasha Indigo & Cyan (Default)',
        primaryColor: '#38BDF8',
        secondaryColor: '#6D28D9',
        accentColor: '#FBBF24',
        textColor: '#FFFFFF',
        backgroundColor: '#160838',
      },
      {
        id: 'intl_sapphire_sky',
        name: 'Sapphire & Sky Blue',
        primaryColor: '#0284C7',
        secondaryColor: '#1E40AF',
        accentColor: '#F59E0B',
        textColor: '#FFFFFF',
        backgroundColor: '#08142C',
      },
      {
        id: 'intl_crimson_gold',
        name: 'Crimson & Sovereign Gold',
        primaryColor: '#E11D48',
        secondaryColor: '#881337',
        accentColor: '#F59E0B',
        textColor: '#FFFFFF',
        backgroundColor: '#1C060E',
      },
    ],
  },
  // 24+ International Scoring Layout Templates (Nations & Global Leagues)
  ...CRICSPHERE_INTERNATIONAL_TEMPLATES,
];

// ---------------------------------------------------------------------------
// BROADCAST TEMPLATE REGISTRY
// ---------------------------------------------------------------------------

class BroadcastTemplateRegistryService {
  private customTemplates: BroadcastTemplateDefinition[] = [];
  private tournamentDefaults: Map<string, TournamentBroadcastSettings> = new Map();
  private boardDefaults: Map<string, BoardBroadcastSettings> = new Map();

  constructor() {
    this.loadPersistedDefaults();
  }

  private loadPersistedDefaults() {
    if (typeof window === 'undefined') return;
    try {
      const storedT = localStorage.getItem('cricsphere_tournament_broadcast_defaults');
      if (storedT) {
        const parsed = JSON.parse(storedT);
        Object.entries(parsed).forEach(([k, v]) => {
          this.tournamentDefaults.set(k, v as TournamentBroadcastSettings);
        });
      }
      const storedB = localStorage.getItem('cricsphere_board_broadcast_defaults');
      if (storedB) {
        const parsed = JSON.parse(storedB);
        Object.entries(parsed).forEach(([k, v]) => {
          this.boardDefaults.set(k, v as BoardBroadcastSettings);
        });
      }
    } catch {
      // Ignored
    }
  }

  private persistDefaults() {
    if (typeof window === 'undefined') return;
    try {
      const tObj: Record<string, any> = {};
      this.tournamentDefaults.forEach((v, k) => (tObj[k] = v));
      localStorage.setItem('cricsphere_tournament_broadcast_defaults', JSON.stringify(tObj));

      const bObj: Record<string, any> = {};
      this.boardDefaults.forEach((v, k) => (bObj[k] = v));
      localStorage.setItem('cricsphere_board_broadcast_defaults', JSON.stringify(bObj));
    } catch {
      // Ignored
    }
  }

  /**
   * Returns all CricSphere template definitions + professional families + international themes + custom registered ones
   */
  public getAllTemplates(): BroadcastTemplateDefinition[] {
    return [
      ...CRICSPHERE_INTERNATIONAL_TEMPLATES,
      ...CRICSPHERE_BUILTIN_TEMPLATES,
      ...CRICSPHERE_PROFESSIONAL_FAMILIES,
      ...this.customTemplates,
    ];
  }

  /**
   * Resolves a template definition by ID or Family name
   */
  public getTemplate(idOrFamily: string): BroadcastTemplateDefinition {
    const all = this.getAllTemplates();
    const match = all.find((t) => t.templateId === idOrFamily || t.family === idOrFamily);
    if (match) return match;

    // Handle family aliases & backward compatibility
    if (idOrFamily === 'urban') return this.getTemplate('urban_flow');
    if (idOrFamily === 'premium') return this.getTemplate('intl_icc_worldcup');
    if (idOrFamily === 'premium_broadcast') return this.getTemplate('intl_tamasha_stream');
    if (idOrFamily === 'modern_international' || idOrFamily === 'international') return this.getTemplate('intl_tamasha_stream');
    if (idOrFamily === 'animated' || idOrFamily === 'animated_basic') return this.getTemplate('animated_sports');
    if (idOrFamily === 'basic' || idOrFamily === 'basic_static') return this.getTemplate('intl_tamasha_stream');
    if (idOrFamily === 'minimal' || idOrFamily === 'white_minimal') return this.getTemplate('clean_white');
    if (idOrFamily === 'modern') return this.getTemplate('intl_tamasha_stream');
    if (idOrFamily === 'black_pro') return this.getTemplate('pro_dark');
    if (idOrFamily === 'black_premium') return this.getTemplate('intl_icc_worldcup');
    if (idOrFamily === 'champions') return this.getTemplate('intl_tamasha_stream');

    // Default fallback to premier International Broadcast Template
    return CRICSPHERE_INTERNATIONAL_TEMPLATES[0]; // India Star Sports Ultra / International
  }

  /**
   * Filter templates by category
   */
  public getTemplatesByCategory(cat: string): BroadcastTemplateDefinition[] {
    if (cat === 'ALL') return this.getAllTemplates();
    return this.getAllTemplates().filter((t) => t.category === cat);
  }

  /**
   * Get all 100 graphic definitions
   */
  public getGraphicLibrary(): GraphicDefinitionItem[] {
    return CRICSPHERE_GRAPHIC_LIBRARY;
  }

  /**
   * Register a custom branding template
   */
  public registerCustomTemplate(template: BroadcastTemplateDefinition): void {
    const existingIdx = this.customTemplates.findIndex((t) => t.templateId === template.templateId);
    if (existingIdx >= 0) {
      this.customTemplates[existingIdx] = template;
    } else {
      this.customTemplates.push(template);
    }
  }

  /**
   * Delete a custom template
   */
  public deleteCustomTemplate(templateId: string): void {
    this.customTemplates = this.customTemplates.filter((t) => t.templateId !== templateId);
  }

  // --- TOURNAMENT & BOARD DEFAULTS ---

  public getTournamentDefault(tournamentId: string): TournamentBroadcastSettings | null {
    return this.tournamentDefaults.get(tournamentId) || null;
  }

  public setTournamentDefault(tournamentId: string, settings: TournamentBroadcastSettings): void {
    this.tournamentDefaults.set(tournamentId, settings);
    this.persistDefaults();
  }

  public getBoardDefault(boardId: string = 'default'): BoardBroadcastSettings | null {
    return this.boardDefaults.get(boardId) || null;
  }

  public setBoardDefault(boardId: string, settings: BoardBroadcastSettings): void {
    this.boardDefaults.set(boardId, settings);
    this.persistDefaults();
  }

  /**
   * Core resolution method: takes overlay config, tournament settings, board defaults,
   * and returns a finalized BroadcastTemplateDefinition with colors and styles resolved.
   */
  public resolveActiveTemplate(
    overlayConfig?: BroadcastOverlayConfig,
    tournamentSettings?: TournamentBroadcastSettings | null,
    boardSettings?: BoardBroadcastSettings | null
  ): BroadcastTemplateDefinition {
    // 1. Determine effective family (defaults to premier International theme)
    let effectiveFamily: BroadcastTemplateFamily = 'intl_tamasha_stream';
    let effectiveColorVariationId: string | undefined = undefined;
    let customColorOverrides = {
      primaryColor: overlayConfig?.primaryColor,
      secondaryColor: overlayConfig?.secondaryColor,
      accentColor: overlayConfig?.accentColor,
      textColor: overlayConfig?.textColor,
      sponsorColor: overlayConfig?.sponsorColor,
    };

    if (overlayConfig?.templateSource === 'tournament_default' && tournamentSettings?.defaultTemplateFamily) {
      effectiveFamily = tournamentSettings.defaultTemplateFamily;
      effectiveColorVariationId = tournamentSettings.defaultColorVariationId;
      if (tournamentSettings.customColors) {
        customColorOverrides = { ...tournamentSettings.customColors, ...customColorOverrides };
      }
    } else if (overlayConfig?.templateSource === 'board_default' && boardSettings?.defaultTemplateFamily) {
      effectiveFamily = boardSettings.defaultTemplateFamily;
      effectiveColorVariationId = boardSettings.defaultColorVariationId;
      if (boardSettings.customColors) {
        customColorOverrides = { ...boardSettings.customColors, ...customColorOverrides };
      }
    } else if (overlayConfig?.templateFamily && overlayConfig.templateFamily !== 'champions') {
      effectiveFamily = overlayConfig.templateFamily;
      effectiveColorVariationId = overlayConfig.selectedColorVariationId;
    } else if (tournamentSettings?.defaultTemplateFamily) {
      effectiveFamily = tournamentSettings.defaultTemplateFamily;
      effectiveColorVariationId = tournamentSettings.defaultColorVariationId;
    } else if (boardSettings?.defaultTemplateFamily) {
      effectiveFamily = boardSettings.defaultTemplateFamily;
      effectiveColorVariationId = boardSettings.defaultColorVariationId;
    }

    // 2. Lookup base template
    const baseTemplate = this.getTemplate(effectiveFamily);

    // 3. Apply color variation if selected
    let chosenVariation: BroadcastColorVariation | undefined;
    if (effectiveColorVariationId) {
      chosenVariation = baseTemplate.colorVariations.find((v) => v.id === effectiveColorVariationId);
    }
    if (!chosenVariation && baseTemplate.colorVariations.length > 0) {
      chosenVariation = baseTemplate.colorVariations[0];
    }

    // 4. Return cloned and customized definition
    return {
      ...baseTemplate,
      primaryColor: customColorOverrides.primaryColor || chosenVariation?.primaryColor || baseTemplate.primaryColor,
      secondaryColor: customColorOverrides.secondaryColor || chosenVariation?.secondaryColor || baseTemplate.secondaryColor,
      accentColor: customColorOverrides.accentColor || chosenVariation?.accentColor || baseTemplate.accentColor,
      textColor: customColorOverrides.textColor || chosenVariation?.textColor || baseTemplate.textColor,
      sponsorColor: customColorOverrides.sponsorColor || baseTemplate.sponsorColor,
      backgroundStyle: chosenVariation?.backgroundColor
        ? `linear-gradient(135deg, ${chosenVariation.backgroundColor} 0%, #0F172A 100%)`
        : baseTemplate.backgroundStyle,
    };
  }
}

export const broadcastTemplateRegistry = new BroadcastTemplateRegistryService();
export const CRICSPHERE_TEMPLATE_FAMILIES = CRICSPHERE_BUILTIN_TEMPLATES;
