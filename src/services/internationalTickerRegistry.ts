export type InternationalTickerDesignId =
  | 'world_cup_apex'
  | 'sky_razor_light'
  | 'emerald_stadium_pro'
  | 'royal_gold_elite'
  | 'firestorm_t20'
  | 'monaco_glass_minimal';

export type TickerPlayStyleId =
  | 'kinetic_slice'
  | 'shockwave_slam'
  | 'broadcast_curtain'
  | 'cinema_flip'
  | 'power_rise'
  | 'glass_glide';

export type ScoreNumberStyleId =
  | 'frosted_glass'
  | 'split_flap'
  | 'neon_kinetic'
  | 'editorial_mono'
  | 'metallic_chrome';

export interface ScoreNumberStyleSpec {
  id: ScoreNumberStyleId;
  label: string;
  shortLabel: string;
  description: string;
}

export const SCORE_NUMBER_STYLES: ScoreNumberStyleSpec[] = [
  {
    id: 'frosted_glass',
    label: 'Glass Prism',
    shortLabel: 'Glass',
    description: 'Frosted luminous glass tile with specular sheen around the total score.',
  },
  {
    id: 'split_flap',
    label: 'Split-Flap 3D',
    shortLabel: 'Flap',
    description: 'Stadium mechanical split-flap cards with center hinge line on every digit.',
  },
  {
    id: 'neon_kinetic',
    label: 'Neon Rim',
    shortLabel: 'Neon',
    description: 'Ultra-sharp glowing rimmed numerals built for night T20 floodlights.',
  },
  {
    id: 'editorial_mono',
    label: 'Clean TV Bold',
    shortLabel: 'Clean',
    description: 'Borderless high-impact display numerals like Willow & Sky feeds.',
  },
  {
    id: 'metallic_chrome',
    label: 'Chrome Foil',
    shortLabel: 'Chrome',
    description: 'Brushed liquid-chrome numerals floating inside smoked dark glass.',
  },
];

export function getScoreNumberStyle(id?: string): ScoreNumberStyleSpec {
  return SCORE_NUMBER_STYLES.find((s) => s.id === id) || SCORE_NUMBER_STYLES[0];
}

export interface TickerPlayStyleSpec {
  id: TickerPlayStyleId;
  label: string;
  shortLabel: string;
  description: string;
  cssClass: string;
  durationMs: number;
}

export interface InternationalTickerDesign {
  id: InternationalTickerDesignId;
  name: string;
  tag: string;
  inspiration: string;
  isLightSurface: boolean;
  defaultPlayStyle: TickerPlayStyleId;
  geometry: 'chamfer' | 'razor' | 'wing' | 'bevel' | 'skew' | 'capsule';
  palette: {
    stripBg: string;
    stripBgAlt: string;
    scorePodBg: string;
    scorePodText: string;
    textPrimary: string;
    textSecondary: string;
    textMuted: string;
    border: string;
    accent: string;
    accentAlt: string;
    accentInk: string;
    fourPrimary: string;
    fourSecondary: string;
    sixPrimary: string;
    sixSecondary: string;
    wicketPrimary: string;
    wicketSecondary: string;
    recordPrimary: string;
    recordSecondary: string;
    squadHeaderBg: string;
    glow: string;
  };
  clipPath: string;
  cardClipPath: string;
  borderRadius: string;
  zoneVariant: 'chamfer_split' | 'editorial_bar' | 'turf_cards' | 'gold_frames' | 'neon_slant' | 'frosted_pills';
  zones: {
    scorePodClip: string;
    scorePodRadius: string;
    scorePodBorder: string;
    batterBg: string;
    batterBorder: string;
    batterAccent: string;
    batterAccentBar: 'left' | 'bottom' | 'top';
    batterText: string;
    batterMuted: string;
    batterRadius: string;
    batterClip: string;
    bowlerBg: string;
    bowlerBorder: string;
    bowlerAccent: string;
    bowlerAccentBar: 'left' | 'bottom' | 'top';
    bowlerText: string;
    bowlerMuted: string;
    bowlerRadius: string;
    bowlerClip: string;
  };
}

export const TICKER_PLAY_STYLES: TickerPlayStyleSpec[] = [
  {
    id: 'kinetic_slice',
    label: 'Kinetic Slice',
    shortLabel: 'Slice',
    description: 'Razor-fast diagonal broadcast reveal with metallic sheen sweep.',
    cssClass: 'ticker-play-kinetic-slice',
    durationMs: 460,
  },
  {
    id: 'shockwave_slam',
    label: 'Shockwave Slam',
    shortLabel: 'Slam',
    description: 'High-impact scale slam built for T20 fours, sixes, and wickets.',
    cssClass: 'ticker-play-shockwave-slam',
    durationMs: 440,
  },
  {
    id: 'broadcast_curtain',
    label: 'Shutter Curtain',
    shortLabel: 'Curtain',
    description: 'Clean horizontal broadcast shutter wipe inspired by world feeds.',
    cssClass: 'ticker-play-broadcast-curtain',
    durationMs: 500,
  },
  {
    id: 'cinema_flip',
    label: '3D Cinema Flip',
    shortLabel: '3D Flip',
    description: 'Perspective 3D panel flip for prestige finals and milestones.',
    cssClass: 'ticker-play-cinema-flip',
    durationMs: 540,
  },
  {
    id: 'power_rise',
    label: 'Stadium Rise',
    shortLabel: 'Rise',
    description: 'Elastic upward launch from the lower broadcast safe margin.',
    cssClass: 'ticker-play-power-rise',
    durationMs: 480,
  },
  {
    id: 'glass_glide',
    label: 'Glass Glide',
    shortLabel: 'Glide',
    description: 'Silky blur-to-sharp horizontal glide with minimal overshoot.',
    cssClass: 'ticker-play-glass-glide',
    durationMs: 480,
  },
];

export const INTERNATIONAL_TICKER_DESIGNS: InternationalTickerDesign[] = [
  {
    id: 'world_cup_apex',
    name: 'World Cup Apex',
    tag: 'ICC Flagship',
    inspiration: 'Midnight Navy · Electric Cyan · Championship Gold',
    isLightSurface: false,
    defaultPlayStyle: 'kinetic_slice',
    geometry: 'chamfer',
    palette: {
      stripBg: 'linear-gradient(100deg, rgba(7, 15, 36, 0.96) 0%, rgba(11, 24, 56, 0.96) 55%, rgba(7, 15, 36, 0.96) 100%)',
      stripBgAlt: 'rgba(4, 10, 26, 0.94)',
      scorePodBg: 'linear-gradient(135deg, #00C8FF 0%, #0066FF 100%)',
      scorePodText: '#FFFFFF',
      textPrimary: '#FFFFFF',
      textSecondary: '#D6E4FF',
      textMuted: '#8BA6D9',
      border: 'rgba(255, 255, 255, 0.14)',
      accent: '#22D3EE',
      accentAlt: '#FBBF24',
      accentInk: '#041326',
      fourPrimary: '#22D3EE',
      fourSecondary: '#0369A1',
      sixPrimary: '#EC4899',
      sixSecondary: '#F59E0B',
      wicketPrimary: '#EF4444',
      wicketSecondary: '#7F1D1D',
      recordPrimary: '#FBBF24',
      recordSecondary: '#22D3EE',
      squadHeaderBg: 'linear-gradient(90deg, #0044CC 0%, #0891B2 100%)',
      glow: '0 10px 34px rgba(0, 140, 255, 0.22)',
    },
    clipPath: 'polygon(10px 0%, 100% 0%, calc(100% - 10px) 100%, 0% 100%)',
    cardClipPath: 'polygon(12px 0%, 100% 0%, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0% 100%, 0% 12px)',
    borderRadius: '6px',
    zoneVariant: 'chamfer_split',
    zones: {
      scorePodClip: 'polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%)',
      scorePodRadius: '2px',
      scorePodBorder: 'rgba(125, 211, 252, 0.55)',
      batterBg: 'linear-gradient(135deg, rgba(14, 165, 233, 0.22) 0%, rgba(12, 37, 82, 0.72) 100%)',
      batterBorder: 'rgba(56, 189, 248, 0.34)',
      batterAccent: '#38BDF8',
      batterAccentBar: 'left',
      batterText: '#FFFFFF',
      batterMuted: '#BAE6FD',
      batterRadius: '3px',
      batterClip: 'polygon(6px 0%, 100% 0%, calc(100% - 6px) 100%, 0% 100%)',
      bowlerBg: 'linear-gradient(135deg, rgba(251, 191, 36, 0.18) 0%, rgba(30, 22, 62, 0.82) 100%)',
      bowlerBorder: 'rgba(251, 191, 36, 0.38)',
      bowlerAccent: '#FBBF24',
      bowlerAccentBar: 'left',
      bowlerText: '#FFFFFF',
      bowlerMuted: '#FDE68A',
      bowlerRadius: '3px',
      bowlerClip: 'polygon(6px 0%, 100% 0%, calc(100% - 6px) 100%, 0% 100%)',
    },
  },
  {
    id: 'sky_razor_light',
    name: 'Sky Razor Daylight',
    tag: 'Crisp Light Feed',
    inspiration: 'Porcelain White · Slate Ink · Crimson Pulse',
    isLightSurface: true,
    defaultPlayStyle: 'broadcast_curtain',
    geometry: 'razor',
    palette: {
      stripBg: 'linear-gradient(180deg, rgba(255, 255, 255, 0.98) 0%, rgba(241, 245, 249, 0.97) 100%)',
      stripBgAlt: 'rgba(226, 232, 240, 0.92)',
      scorePodBg: 'linear-gradient(135deg, #0F172A 0%, #1E3A8A 100%)',
      scorePodText: '#FFFFFF',
      textPrimary: '#0F172A',
      textSecondary: '#1E293B',
      textMuted: '#475569',
      border: 'rgba(15, 23, 42, 0.14)',
      accent: '#E11D48',
      accentAlt: '#0284C7',
      accentInk: '#FFFFFF',
      fourPrimary: '#0284C7',
      fourSecondary: '#0F172A',
      sixPrimary: '#E11D48',
      sixSecondary: '#F59E0B',
      wicketPrimary: '#DC2626',
      wicketSecondary: '#0F172A',
      recordPrimary: '#B45309',
      recordSecondary: '#0F172A',
      squadHeaderBg: 'linear-gradient(90deg, #0F172A 0%, #BE123C 100%)',
      glow: '0 10px 30px rgba(15, 23, 42, 0.2)',
    },
    clipPath: 'none',
    cardClipPath: 'none',
    borderRadius: '8px',
    zoneVariant: 'editorial_bar',
    zones: {
      scorePodClip: 'none',
      scorePodRadius: '6px',
      scorePodBorder: 'rgba(30, 58, 138, 0.45)',
      batterBg: 'rgba(219, 234, 254, 0.85)',
      batterBorder: 'rgba(37, 99, 235, 0.25)',
      batterAccent: '#1D4ED8',
      batterAccentBar: 'bottom',
      batterText: '#0F172A',
      batterMuted: '#334155',
      batterRadius: '5px',
      batterClip: 'none',
      bowlerBg: 'rgba(255, 228, 230, 0.88)',
      bowlerBorder: 'rgba(225, 29, 72, 0.28)',
      bowlerAccent: '#BE123C',
      bowlerAccentBar: 'bottom',
      bowlerText: '#0F172A',
      bowlerMuted: '#475569',
      bowlerRadius: '5px',
      bowlerClip: 'none',
    },
  },
  {
    id: 'emerald_stadium_pro',
    name: 'Emerald Stadium Pro',
    tag: 'Turf Floodlight',
    inspiration: 'Deep Forest · Fresh Mint · Warm Gold',
    isLightSurface: false,
    defaultPlayStyle: 'power_rise',
    geometry: 'wing',
    palette: {
      stripBg: 'linear-gradient(105deg, rgba(4, 24, 18, 0.96) 0%, rgba(6, 46, 34, 0.96) 55%, rgba(4, 22, 16, 0.96) 100%)',
      stripBgAlt: 'rgba(2, 18, 13, 0.94)',
      scorePodBg: 'linear-gradient(135deg, #10B981 0%, #047857 100%)',
      scorePodText: '#FFFFFF',
      textPrimary: '#F0FDF4',
      textSecondary: '#DCFCE7',
      textMuted: '#86EFAC',
      border: 'rgba(110, 231, 183, 0.2)',
      accent: '#34D399',
      accentAlt: '#FBBF24',
      accentInk: '#022C22',
      fourPrimary: '#38BDF8',
      fourSecondary: '#064E3B',
      sixPrimary: '#F59E0B',
      sixSecondary: '#D97706',
      wicketPrimary: '#F43F5E',
      wicketSecondary: '#4C0519',
      recordPrimary: '#34D399',
      recordSecondary: '#FBBF24',
      squadHeaderBg: 'linear-gradient(90deg, #065F46 0%, #10B981 100%)',
      glow: '0 10px 30px rgba(16, 185, 129, 0.2)',
    },
    clipPath: 'none',
    cardClipPath: 'none',
    borderRadius: '10px',
    zoneVariant: 'turf_cards',
    zones: {
      scorePodClip: 'none',
      scorePodRadius: '8px',
      scorePodBorder: 'rgba(110, 231, 183, 0.5)',
      batterBg: 'rgba(16, 185, 129, 0.16)',
      batterBorder: 'rgba(52, 211, 153, 0.34)',
      batterAccent: '#34D399',
      batterAccentBar: 'top',
      batterText: '#F0FDF4',
      batterMuted: '#A7F3D0',
      batterRadius: '6px',
      batterClip: 'none',
      bowlerBg: 'rgba(245, 158, 11, 0.16)',
      bowlerBorder: 'rgba(251, 191, 36, 0.36)',
      bowlerAccent: '#FBBF24',
      bowlerAccentBar: 'top',
      bowlerText: '#FFFBEB',
      bowlerMuted: '#FDE68A',
      bowlerRadius: '6px',
      bowlerClip: 'none',
    },
  },
  {
    id: 'royal_gold_elite',
    name: 'Royal Gold Elite',
    tag: 'Championship Final',
    inspiration: 'Matte Charcoal · Champagne Gold · Deep Plum',
    isLightSurface: false,
    defaultPlayStyle: 'cinema_flip',
    geometry: 'bevel',
    palette: {
      stripBg: 'linear-gradient(105deg, rgba(13, 11, 18, 0.97) 0%, rgba(25, 20, 36, 0.96) 52%, rgba(13, 11, 18, 0.97) 100%)',
      stripBgAlt: 'rgba(8, 7, 12, 0.96)',
      scorePodBg: 'linear-gradient(135deg, #F5C542 0%, #C78E0C 100%)',
      scorePodText: '#140E02',
      textPrimary: '#FFFBEB',
      textSecondary: '#F3EAD4',
      textMuted: '#B8A882',
      border: 'rgba(245, 197, 66, 0.28)',
      accent: '#F5C542',
      accentAlt: '#A78BFA',
      accentInk: '#140E02',
      fourPrimary: '#38BDF8',
      fourSecondary: '#312E81',
      sixPrimary: '#F5C542',
      sixSecondary: '#7C3AED',
      wicketPrimary: '#E11D48',
      wicketSecondary: '#2E0916',
      recordPrimary: '#F5C542',
      recordSecondary: '#A78BFA',
      squadHeaderBg: 'linear-gradient(90deg, #3B0764 0%, #B45309 100%)',
      glow: '0 10px 32px rgba(245, 197, 66, 0.18)',
    },
    clipPath: 'polygon(8px 0%, calc(100% - 8px) 0%, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0% calc(100% - 8px), 0% 8px)',
    cardClipPath: 'polygon(10px 0%, calc(100% - 10px) 0%, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0% calc(100% - 10px), 0% 10px)',
    borderRadius: '4px',
    zoneVariant: 'gold_frames',
    zones: {
      scorePodClip: 'polygon(6px 0%, calc(100% - 6px) 0%, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0% calc(100% - 6px), 0% 6px)',
      scorePodRadius: '2px',
      scorePodBorder: 'rgba(253, 224, 71, 0.65)',
      batterBg: 'rgba(245, 197, 66, 0.11)',
      batterBorder: 'rgba(245, 197, 66, 0.36)',
      batterAccent: '#F5C542',
      batterAccentBar: 'left',
      batterText: '#FFFBEB',
      batterMuted: '#E7D5A8',
      batterRadius: '3px',
      batterClip: 'none',
      bowlerBg: 'rgba(139, 92, 246, 0.18)',
      bowlerBorder: 'rgba(167, 139, 250, 0.42)',
      bowlerAccent: '#C4B5FD',
      bowlerAccentBar: 'left',
      bowlerText: '#F5F3FF',
      bowlerMuted: '#DDD6FE',
      bowlerRadius: '3px',
      bowlerClip: 'none',
    },
  },
  {
    id: 'firestorm_t20',
    name: 'T20 Firestorm Neon',
    tag: 'Franchise T20',
    inspiration: 'Graphite Black · Ember Coral · Crisp Cyan',
    isLightSurface: false,
    defaultPlayStyle: 'shockwave_slam',
    geometry: 'skew',
    palette: {
      stripBg: 'linear-gradient(105deg, rgba(16, 11, 24, 0.96) 0%, rgba(30, 14, 38, 0.96) 55%, rgba(16, 11, 24, 0.96) 100%)',
      stripBgAlt: 'rgba(10, 7, 16, 0.95)',
      scorePodBg: 'linear-gradient(135deg, #F97316 0%, #E11D48 100%)',
      scorePodText: '#FFFFFF',
      textPrimary: '#FFFFFF',
      textSecondary: '#FCE7F3',
      textMuted: '#D6A4BE',
      border: 'rgba(249, 115, 22, 0.28)',
      accent: '#FB923C',
      accentAlt: '#38BDF8',
      accentInk: '#FFFFFF',
      fourPrimary: '#38BDF8',
      fourSecondary: '#0F172A',
      sixPrimary: '#F97316',
      sixSecondary: '#E11D48',
      wicketPrimary: '#EF4444',
      wicketSecondary: '#240014',
      recordPrimary: '#38BDF8',
      recordSecondary: '#FB923C',
      squadHeaderBg: 'linear-gradient(90deg, #C2410C 0%, #BE123C 100%)',
      glow: '0 10px 32px rgba(249, 115, 22, 0.2)',
    },
    clipPath: 'polygon(12px 0%, 100% 0%, calc(100% - 12px) 100%, 0% 100%)',
    cardClipPath: 'polygon(12px 0%, 100% 0%, calc(100% - 12px) 100%, 0% 100%)',
    borderRadius: '4px',
    zoneVariant: 'neon_slant',
    zones: {
      scorePodClip: 'polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%)',
      scorePodRadius: '2px',
      scorePodBorder: 'rgba(253, 186, 116, 0.55)',
      batterBg: 'linear-gradient(125deg, rgba(249, 115, 22, 0.24) 0%, rgba(44, 15, 36, 0.72) 100%)',
      batterBorder: 'rgba(251, 146, 60, 0.42)',
      batterAccent: '#FB923C',
      batterAccentBar: 'bottom',
      batterText: '#FFFFFF',
      batterMuted: '#FED7AA',
      batterRadius: '3px',
      batterClip: 'polygon(7px 0%, 100% 0%, calc(100% - 7px) 100%, 0% 100%)',
      bowlerBg: 'linear-gradient(125deg, rgba(14, 165, 233, 0.24) 0%, rgba(15, 23, 42, 0.8) 100%)',
      bowlerBorder: 'rgba(56, 189, 248, 0.44)',
      bowlerAccent: '#38BDF8',
      bowlerAccentBar: 'bottom',
      bowlerText: '#FFFFFF',
      bowlerMuted: '#BAE6FD',
      bowlerRadius: '3px',
      bowlerClip: 'polygon(7px 0%, 100% 0%, calc(100% - 7px) 100%, 0% 100%)',
    },
  },
  {
    id: 'monaco_glass_minimal',
    name: 'Monaco Glass Minimal',
    tag: 'Ultra-Clean Ribbon',
    inspiration: 'Smoked Glass · Platinum · Cobalt Edge',
    isLightSurface: false,
    defaultPlayStyle: 'glass_glide',
    geometry: 'capsule',
    palette: {
      stripBg: 'linear-gradient(180deg, rgba(17, 24, 39, 0.88) 0%, rgba(10, 14, 24, 0.92) 100%)',
      stripBgAlt: 'rgba(10, 15, 28, 0.86)',
      scorePodBg: 'linear-gradient(135deg, #2563EB 0%, #0EA5E9 100%)',
      scorePodText: '#FFFFFF',
      textPrimary: '#F8FAFC',
      textSecondary: '#E2E8F0',
      textMuted: '#94A3B8',
      border: 'rgba(255, 255, 255, 0.16)',
      accent: '#38BDF8',
      accentAlt: '#34D399',
      accentInk: '#041226',
      fourPrimary: '#38BDF8',
      fourSecondary: '#1D4ED8',
      sixPrimary: '#10B981',
      sixSecondary: '#0284C7',
      wicketPrimary: '#F43F5E',
      wicketSecondary: '#1E1B2E',
      recordPrimary: '#E2E8F0',
      recordSecondary: '#38BDF8',
      squadHeaderBg: 'linear-gradient(90deg, #1E3A8A 0%, #0284C7 100%)',
      glow: '0 10px 34px rgba(15, 23, 42, 0.35)',
    },
    clipPath: 'none',
    cardClipPath: 'none',
    borderRadius: '18px',
    zoneVariant: 'frosted_pills',
    zones: {
      scorePodClip: 'none',
      scorePodRadius: '12px',
      scorePodBorder: 'rgba(125, 211, 252, 0.4)',
      batterBg: 'rgba(56, 189, 248, 0.14)',
      batterBorder: 'rgba(56, 189, 248, 0.28)',
      batterAccent: '#38BDF8',
      batterAccentBar: 'top',
      batterText: '#F8FAFC',
      batterMuted: '#BAE6FD',
      batterRadius: '10px',
      batterClip: 'none',
      bowlerBg: 'rgba(16, 185, 129, 0.14)',
      bowlerBorder: 'rgba(52, 211, 153, 0.28)',
      bowlerAccent: '#34D399',
      bowlerAccentBar: 'top',
      bowlerText: '#F8FAFC',
      bowlerMuted: '#A7F3D0',
      bowlerRadius: '10px',
      bowlerClip: 'none',
    },
  },
];

export function getTickerDesign(id?: string): InternationalTickerDesign {
  return (
    INTERNATIONAL_TICKER_DESIGNS.find((d) => d.id === id) ||
    INTERNATIONAL_TICKER_DESIGNS[0]
  );
}

export function getPlayStyleSpec(id?: string): TickerPlayStyleSpec {
  return (
    TICKER_PLAY_STYLES.find((s) => s.id === id) ||
    TICKER_PLAY_STYLES[0]
  );
}
