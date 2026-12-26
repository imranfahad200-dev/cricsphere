import {
  InternationalTickerDesignId,
  ScoreNumberStyleId,
  TickerPlayStyleId,
} from './internationalTickerRegistry';

export type BroadcastPackageId =
  | 'apex_contrast'
  | 'imperial_gold_heritage'
  | 'daylight_editorial'
  | 'emerald_arena_prime'
  | 'firestorm_t20_blitz'
  | 'monaco_glass_studio';

export interface BroadcastPackageCopy {
  // Strip & feed labels
  targetLabel: string;
  needWord: string;
  oversShort: string;
  crrLabel: string;
  rrrLabel: string;
  partnershipLabel: string;
  matchUpdateLabel: string;
  // Boundary & wicket callouts
  fourKicker: string;
  fourHeadline: string;
  sixKicker: string;
  sixHeadline: string;
  wicketKicker: string;
  wicketHeadline: string;
  hatTrickKicker: string;
  hatTrickHeadline: string;
  drsKicker: string;
  drsHeadline: string;
  drsSubtitle: string;
  playerRecordDefault: string;
  // 3D Flipping Scorecard wording
  battingCardTitle: string;
  bowlingCardTitle: string;
  part1Tag: string;
  part2Tag: string;
  nextBowlingHint: string;
  bowlingSideHint: string;
  extrasLabel: string;
  totalLabel: string;
  fowLabel: string;
  bestBowlerTag: string;
  // Extended package wording for all 16 broadcast graphics
  fiftyKicker: string;
  fiftyBadge: string;
  hundredKicker: string;
  hundredBadge: string;
  overSummaryLabel: string;
  overActiveLabel: string;
  targetAnalyticsLabel: string;
  tempoLabel: string;
  matchupLabel: string;
  squadLabel: string;
  appBrandTag: string;
  appBrandSubtitle: string;
  awardPresenterLabel: string;
  sponsorLabel: string;
}

export interface BroadcastPackageGraphicsTheme {
  // Shared surface & geometry signature
  isLight: boolean;
  glassBg: string;
  glassBgAlt: string;
  ribbonBg: string;
  borderColor: string;
  dividerColor: string;
  shadow: string;
  borderRadiusClass: string;
  clipPath?: string;
  headingFontClass: string;
  kickerTracking: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textShadow: string;
  // Tri-color contrast signature
  accentA: string;
  accentB: string;
  accentC: string;
  beamGradient: string;
  // Inline FOUR (4) & SIX (6) sweeps
  fourGradient: string;
  fourGlow: string;
  fourBorder: string;
  fourAccent: string;
  sixGradient: string;
  sixGlow: string;
  sixBorder: string;
  sixAccent: string;
  // WICKET / HAT-TRICK / DRS REVIEW
  wicketGradient: string;
  wicketGlow: string;
  wicketBorder: string;
  wicketAccent: string;
  hatTrickGradient: string;
  hatTrickAccent: string;
  drsGradient: string;
  drsBorder: string;
  drsAccent: string;
  // Milestones: 50 & 100
  fiftyGradient: string;
  fiftyBorder: string;
  fiftyAccentA: string;
  fiftyAccentB: string;
  fiftyNumGradient: string;
  hundredGradient: string;
  hundredBorder: string;
  hundredAccentA: string;
  hundredAccentB: string;
  hundredNumGradient: string;
  // Over Summary & Target/RRR
  overGradient: string;
  overBorder: string;
  overAccent: string;
  targetGradient: string;
  targetBorder: string;
  targetAccent: string;
  targetProgressGradient: string;
  // Matchup VS core badge
  vsCoreGradient: string;
  vsCoreText: string;
  vsCoreBorder: string;
  // App Branding & Sponsor & Award Presenter
  brandGradient: string;
  brandBorder: string;
  brandWordmarkGradient: string;
  officialGradient: string;
  officialBorder: string;
  officialAccentA: string;
  officialAccentB: string;
  sponsorGradient: string;
  sponsorBorder: string;
  sponsorAccentA: string;
  sponsorAccentB: string;
}

export interface BroadcastPackageTheme {
  id: BroadcastPackageId;
  order: number;
  code: string;
  name: string;
  shortName: string;
  category: string;
  tagline: string;
  description: string;
  isDefault?: boolean;
  // Linked strip & motion presets
  tickerDesignId: InternationalTickerDesignId;
  tickerPlayStyle: TickerPlayStyleId;
  scoreNumberStyle: ScoreNumberStyleId;
  autoLogoColors: boolean;
  // Unmistakable package motion, design, and wording identity
  motionLabel: string;
  designSignature: string;
  voiceTone: string;
  // Distinct scorecard & overlay glass/typography signature
  scorecardStyle: {
    backdropBg: string;
    headerBgTint: string;
    rowAltBg: string;
    rowBaseBg: string;
    borderColor: string;
    borderRadiusClass: string;
    clipPath?: string;
    headingFontClass: string;
    letterSpacingClass: string;
    isLight?: boolean;
    textPrimary: string;
    textSecondary: string;
    textMuted: string;
    primaryAccent: string;
    secondaryAccent: string;
    bowlPrimaryAccent: string;
    bowlSecondaryAccent: string;
    cornerStyle: 'brackets' | 'bevel_bar' | 'underline' | 'glow_dots' | 'slant_edge' | 'hairline';
  };
  graphicsTheme: BroadcastPackageGraphicsTheme;
  swatch: {
    bg: string;
    accent: string;
    accentAlt: string;
    text: string;
  };
  copy: BroadcastPackageCopy;
}

export const BROADCAST_PACKAGES: BroadcastPackageTheme[] = [
  // =========================================================================
  // PACKAGE 1 — APEX CONTRAST FLAGSHIP (Electric Navy · Cyan · Gold · Crimson)
  // =========================================================================
  {
    id: 'apex_contrast',
    order: 1,
    code: 'PKG 01',
    name: 'Apex Contrast Flagship',
    shortName: 'Apex Contrast',
    category: 'High-Contrast Flagship',
    tagline: 'Midnight Navy · Electric Cyan · Gold',
    description:
      'Original high-contrast world-feed package with electric cyan, laser gold, and bold kinetic slice graphics across all 16 overlays.',
    isDefault: true,
    tickerDesignId: 'world_cup_apex',
    tickerPlayStyle: 'kinetic_slice',
    scoreNumberStyle: 'frosted_glass',
    autoLogoColors: true,
    motionLabel: 'Kinetic Razor Slice',
    designSignature: 'Tactical HUD Grid · Corner Brackets',
    voiceTone: 'World-Feed Anchor',
    scorecardStyle: {
      backdropBg: 'linear-gradient(145deg, rgba(8, 22, 48, 0.72) 0%, rgba(5, 11, 23, 0.68) 55%, rgba(4, 9, 20, 0.76) 100%)',
      headerBgTint: 'rgba(14, 165, 233, 0.22)',
      rowAltBg: 'rgba(255, 255, 255, 0.06)',
      rowBaseBg: 'rgba(0, 0, 0, 0.14)',
      borderColor: 'rgba(56, 189, 248, 0.36)',
      borderRadiusClass: 'rounded-2xl',
      headingFontClass: 'font-black uppercase tracking-tight',
      letterSpacingClass: 'tracking-[0.2em]',
      textPrimary: '#FFFFFF',
      textSecondary: '#E2E8F0',
      textMuted: '#CBD5E1',
      primaryAccent: '#22D3EE',
      secondaryAccent: '#FBBF24',
      bowlPrimaryAccent: '#0EA5E9',
      bowlSecondaryAccent: '#FBBF24',
      cornerStyle: 'brackets',
    },
    graphicsTheme: {
      isLight: false,
      glassBg: 'linear-gradient(132deg, rgba(8, 24, 54, 0.78) 0%, rgba(6, 14, 30, 0.72) 52%, rgba(7, 46, 68, 0.76) 100%)',
      glassBgAlt: 'linear-gradient(232deg, rgba(14, 165, 233, 0.34) 0%, rgba(8, 20, 42, 0.76) 62%, rgba(2, 6, 23, 0.8) 100%)',
      ribbonBg: 'rgba(0, 0, 0, 0.28)',
      borderColor: 'rgba(56, 189, 248, 0.66)',
      dividerColor: 'rgba(255, 255, 255, 0.22)',
      shadow: '0 20px 48px rgba(0, 0, 0, 0.45), 0 0 28px rgba(34, 211, 238, 0.38)',
      borderRadiusClass: 'rounded-2xl',
      headingFontClass: 'font-black uppercase tracking-tight',
      kickerTracking: 'tracking-[0.26em]',
      textPrimary: '#FFFFFF',
      textSecondary: '#E2E8F0',
      textMuted: '#BAE6FD',
      textShadow: '0 2px 10px rgba(0,0,0,0.88)',
      accentA: '#22D3EE',
      accentB: '#FACC15',
      accentC: '#F43F5E',
      beamGradient: 'linear-gradient(90deg, #06B6D4 0%, #FFFFFF 35%, #FACC15 65%, #3B82F6 100%)',
      fourGradient: 'linear-gradient(105deg, #03152A 0%, #0369A1 42%, #06B6D4 78%, #0C4A6E 100%)',
      fourGlow: 'inset 0 0 28px rgba(34,211,238,0.58)',
      fourBorder: 'rgba(103, 232, 249, 0.85)',
      fourAccent: '#67E8F9',
      sixGradient: 'linear-gradient(105deg, #2B071C 0%, #BE123C 38%, #F59E0B 78%, #3B0764 100%)',
      sixGlow: 'inset 0 0 28px rgba(251,191,36,0.58)',
      sixBorder: 'rgba(253, 224, 71, 0.85)',
      sixAccent: '#FEF08A',
      wicketGradient: 'linear-gradient(112deg, #1B040A 0%, #E11D48 58%, #4C0519 100%)',
      wicketGlow: '0 16px 48px rgba(0,0,0,0.6), 0 0 28px rgba(244,63,94,0.6)',
      wicketBorder: 'rgba(251, 113, 133, 0.78)',
      wicketAccent: '#FB7185',
      hatTrickGradient: 'linear-gradient(112deg, #1E0A3B 0%, #7C3AED 48%, #E11D48 100%)',
      hatTrickAccent: '#FDE047',
      drsGradient: 'linear-gradient(112deg, #071121 0%, #1C133D 52%, #0369A1 100%)',
      drsBorder: 'rgba(56, 189, 248, 0.78)',
      drsAccent: '#38BDF8',
      fiftyGradient: 'linear-gradient(125deg, rgba(34,211,238,0.3) 0%, rgba(37,99,235,0.32) 52%, rgba(8,22,46,0.68) 100%)',
      fiftyBorder: 'rgba(103, 232, 249, 0.78)',
      fiftyAccentA: '#22D3EE',
      fiftyAccentB: '#FDE047',
      fiftyNumGradient: 'linear-gradient(180deg, #FFFFFF 0%, #E0F2FE 34%, #22D3EE 66%, #FDE047 100%)',
      hundredGradient: 'linear-gradient(125deg, rgba(250,204,21,0.32) 0%, rgba(244,63,94,0.3) 48%, rgba(15,10,24,0.7) 100%)',
      hundredBorder: 'rgba(253, 224, 71, 0.82)',
      hundredAccentA: '#FACC15',
      hundredAccentB: '#F43F5E',
      hundredNumGradient: 'linear-gradient(180deg, #FFFFFF 0%, #FEF08A 32%, #FACC15 62%, #FB7185 100%)',
      overGradient: 'linear-gradient(120deg, rgba(16,185,129,0.28) 0%, rgba(10,20,38,0.68) 48%, rgba(14,165,233,0.34) 100%)',
      overBorder: 'rgba(52, 211, 153, 0.72)',
      overAccent: '#34D399',
      targetGradient: 'linear-gradient(122deg, rgba(14,165,233,0.32) 0%, rgba(8,20,42,0.72) 48%, rgba(34,211,238,0.28) 100%)',
      targetBorder: 'rgba(103, 232, 249, 0.78)',
      targetAccent: '#22D3EE',
      targetProgressGradient: 'linear-gradient(90deg, #0284C7 0%, #22D3EE 58%, #FACC15 100%)',
      vsCoreGradient: 'linear-gradient(135deg, #FEF08A 0%, #FACC15 45%, #FB923C 100%)',
      vsCoreText: '#0B1324',
      vsCoreBorder: '#FFFFFF',
      brandGradient: 'linear-gradient(122deg, rgba(6,182,212,0.28) 0%, rgba(15,23,42,0.72) 48%, rgba(16,185,129,0.28) 100%)',
      brandBorder: 'rgba(103, 232, 249, 0.8)',
      brandWordmarkGradient: 'linear-gradient(90deg, #FFFFFF 0%, #67E8F9 28%, #FACC15 52%, #6EE7B7 76%, #FFFFFF 100%)',
      officialGradient: 'linear-gradient(122deg, rgba(250,204,21,0.26) 0%, rgba(10,18,36,0.72) 48%, rgba(14,165,233,0.28) 100%)',
      officialBorder: 'rgba(250, 204, 21, 0.78)',
      officialAccentA: '#FACC15',
      officialAccentB: '#22D3EE',
      sponsorGradient: 'linear-gradient(120deg, rgba(14,165,233,0.38) 0%, rgba(2,6,23,0.74) 48%, rgba(250,204,21,0.28) 100%)',
      sponsorBorder: 'rgba(56, 189, 248, 0.74)',
      sponsorAccentA: '#22D3EE',
      sponsorAccentB: '#FACC15',
    },
    swatch: {
      bg: 'linear-gradient(120deg, #070F24 0%, #0E234E 60%, #083344 100%)',
      accent: '#22D3EE',
      accentAlt: '#FBBF24',
      text: '#FFFFFF',
    },
    copy: {
      targetLabel: 'TARGET',
      needWord: 'need',
      oversShort: 'OV',
      crrLabel: 'CRR',
      rrrLabel: 'RRR',
      partnershipLabel: 'PARTNERSHIP',
      matchUpdateLabel: 'MATCH UPDATE',
      fourKicker: 'BOUNDARY',
      fourHeadline: 'CRACKING FOUR!',
      sixKicker: 'MAXIMUM',
      sixHeadline: 'MASSIVE SIX!',
      wicketKicker: 'Breakthrough',
      wicketHeadline: 'WICKET',
      hatTrickKicker: 'Three in Three',
      hatTrickHeadline: 'HAT-TRICK',
      drsKicker: 'Player Review',
      drsHeadline: 'DRS REVIEW',
      drsSubtitle: 'Third Umpire Decision Pending',
      playerRecordDefault: 'PLAYER RECORDS',
      battingCardTitle: 'BATTING CARD',
      bowlingCardTitle: 'BOWLING FIGURES',
      part1Tag: 'Part 1 / 2',
      part2Tag: 'Part 2 / 2',
      nextBowlingHint: 'Next: Bowl',
      bowlingSideHint: 'Bowling Side',
      extrasLabel: 'Extras',
      totalLabel: 'Total',
      fowLabel: 'FoW',
      bestBowlerTag: 'Best',
      fiftyKicker: 'BRILLIANT FIFTY',
      fiftyBadge: 'FIFTY',
      hundredKicker: 'SUPERB CENTURY',
      hundredBadge: 'CENTURY',
      overSummaryLabel: 'END OF OVER SUMMARY',
      overActiveLabel: 'CURRENT OVER TRACKER',
      targetAnalyticsLabel: 'TARGET & REQUIRED RUN RATE',
      tempoLabel: 'RUN RATE ANALYTICS',
      matchupLabel: 'MATCHUP SHOWDOWN',
      squadLabel: 'PLAYING XI · OFFICIAL SQUADS',
      appBrandTag: 'PRO BROADCAST',
      appBrandSubtitle: 'Global Cricket Scoring, Boards, Leagues & Live 4K Broadcast Engine',
      awardPresenterLabel: 'AWARD PRESENTER',
      sponsorLabel: 'OFFICIAL PARTNER',
    },
  },

  // =========================================================================
  // PACKAGE 2 — IMPERIAL GOLD HERITAGE (Velvet Plum · Champagne Gold · Ruby)
  // =========================================================================
  {
    id: 'imperial_gold_heritage',
    order: 2,
    code: 'PKG 02',
    name: 'Imperial Gold Heritage',
    shortName: 'Imperial Gold',
    category: 'Championship Finals',
    tagline: 'Velvet Obsidian · Champagne Gold · Plum',
    description:
      'Regal championship suite with beveled gold frames, royal plum contrast, serif typography, and ceremonial broadcast graphics.',
    tickerDesignId: 'royal_gold_elite',
    tickerPlayStyle: 'cinema_flip',
    scoreNumberStyle: 'split_flap',
    autoLogoColors: false,
    motionLabel: 'Ceremonial 3D Fold',
    designSignature: 'Octagon Bevel · Champagne Filigree',
    voiceTone: 'Royal Championship',
    scorecardStyle: {
      backdropBg: 'linear-gradient(145deg, rgba(24, 18, 30, 0.78) 0%, rgba(12, 10, 18, 0.74) 55%, rgba(28, 19, 10, 0.78) 100%)',
      headerBgTint: 'rgba(245, 197, 66, 0.22)',
      rowAltBg: 'rgba(245, 197, 66, 0.06)',
      rowBaseBg: 'rgba(0, 0, 0, 0.18)',
      borderColor: 'rgba(245, 197, 66, 0.48)',
      borderRadiusClass: 'rounded-xl',
      clipPath: 'polygon(14px 0%, calc(100% - 14px) 0%, 100% 14px, 100% calc(100% - 14px), calc(100% - 14px) 100%, 14px 100%, 0% calc(100% - 14px), 0% 14px)',
      headingFontClass: 'font-serif font-black uppercase tracking-wide',
      letterSpacingClass: 'tracking-[0.24em]',
      textPrimary: '#FFFBEB',
      textSecondary: '#F3EAD4',
      textMuted: '#E7D5A8',
      primaryAccent: '#F5C542',
      secondaryAccent: '#C4B5FD',
      bowlPrimaryAccent: '#A78BFA',
      bowlSecondaryAccent: '#F5C542',
      cornerStyle: 'bevel_bar',
    },
    graphicsTheme: {
      isLight: false,
      glassBg: 'linear-gradient(135deg, rgba(36, 20, 48, 0.84) 0%, rgba(16, 11, 22, 0.82) 52%, rgba(56, 36, 10, 0.82) 100%)',
      glassBgAlt: 'linear-gradient(235deg, rgba(88, 28, 135, 0.54) 0%, rgba(20, 13, 30, 0.84) 60%, rgba(44, 28, 8, 0.82) 100%)',
      ribbonBg: 'rgba(245, 197, 66, 0.14)',
      borderColor: 'rgba(245, 197, 66, 0.72)',
      dividerColor: 'rgba(245, 197, 66, 0.28)',
      shadow: '0 22px 52px rgba(0, 0, 0, 0.56), 0 0 32px rgba(245, 197, 66, 0.34)',
      borderRadiusClass: 'rounded-xl',
      clipPath: 'polygon(14px 0%, calc(100% - 14px) 0%, 100% 14px, 100% calc(100% - 14px), calc(100% - 14px) 100%, 14px 100%, 0% calc(100% - 14px), 0% 14px)',
      headingFontClass: 'font-serif font-black uppercase tracking-wide',
      kickerTracking: 'tracking-[0.28em]',
      textPrimary: '#FFFBEB',
      textSecondary: '#F3EAD4',
      textMuted: '#E7D5A8',
      textShadow: '0 2px 12px rgba(0,0,0,0.92)',
      accentA: '#F5C542',
      accentB: '#C4B5FD',
      accentC: '#F43F5E',
      beamGradient: 'linear-gradient(90deg, #92400E 0%, #F5C542 35%, #FFFBEB 50%, #A78BFA 75%, #92400E 100%)',
      fourGradient: 'linear-gradient(108deg, #2A1604 0%, #92400E 42%, #F5C542 82%, #3B0764 100%)',
      fourGlow: 'inset 0 0 30px rgba(245,197,66,0.62)',
      fourBorder: 'rgba(253, 230, 138, 0.9)',
      fourAccent: '#FEF08A',
      sixGradient: 'linear-gradient(108deg, #1E0A2E 0%, #6B21A8 38%, #F5C542 78%, #7C2D12 100%)',
      sixGlow: 'inset 0 0 32px rgba(196,181,253,0.62)',
      sixBorder: 'rgba(245, 197, 66, 0.9)',
      sixAccent: '#FDE68A',
      wicketGradient: 'linear-gradient(112deg, #1E060E 0%, #881337 52%, #451A03 100%)',
      wicketGlow: '0 18px 50px rgba(0,0,0,0.68), 0 0 30px rgba(245,197,66,0.45)',
      wicketBorder: 'rgba(245, 197, 66, 0.8)',
      wicketAccent: '#F5C542',
      hatTrickGradient: 'linear-gradient(112deg, #2E1065 0%, #86198F 48%, #B45309 100%)',
      hatTrickAccent: '#FDE68A',
      drsGradient: 'linear-gradient(112deg, #180F26 0%, #4C1D95 52%, #78350F 100%)',
      drsBorder: 'rgba(245, 197, 66, 0.82)',
      drsAccent: '#F5C542',
      fiftyGradient: 'linear-gradient(125deg, rgba(167,139,250,0.34) 0%, rgba(28,17,44,0.8) 50%, rgba(245,197,66,0.3) 100%)',
      fiftyBorder: 'rgba(245, 197, 66, 0.82)',
      fiftyAccentA: '#F5C542',
      fiftyAccentB: '#C4B5FD',
      fiftyNumGradient: 'linear-gradient(180deg, #FFFBEB 0%, #E9D5FF 35%, #A78BFA 66%, #F5C542 100%)',
      hundredGradient: 'linear-gradient(125deg, rgba(245,197,66,0.38) 0%, rgba(136,19,55,0.4) 50%, rgba(18,12,24,0.82) 100%)',
      hundredBorder: 'rgba(253, 230, 138, 0.9)',
      hundredAccentA: '#FDE68A',
      hundredAccentB: '#F5C542',
      hundredNumGradient: 'linear-gradient(180deg, #FFFFFF 0%, #FEF3C7 30%, #F5C542 66%, #D97706 100%)',
      overGradient: 'linear-gradient(120deg, rgba(88,28,135,0.4) 0%, rgba(18,12,26,0.82) 48%, rgba(180,83,9,0.36) 100%)',
      overBorder: 'rgba(245, 197, 66, 0.72)',
      overAccent: '#F5C542',
      targetGradient: 'linear-gradient(122deg, rgba(180,83,9,0.42) 0%, rgba(22,14,32,0.82) 50%, rgba(126,34,206,0.34) 100%)',
      targetBorder: 'rgba(245, 197, 66, 0.8)',
      targetAccent: '#F5C542',
      targetProgressGradient: 'linear-gradient(90deg, #7C3AED 0%, #F5C542 60%, #FEF08A 100%)',
      vsCoreGradient: 'linear-gradient(135deg, #FEF3C7 0%, #F5C542 50%, #92400E 100%)',
      vsCoreText: '#1C0D26',
      vsCoreBorder: '#FEF08A',
      brandGradient: 'linear-gradient(122deg, rgba(88,28,135,0.44) 0%, rgba(16,10,24,0.82) 50%, rgba(180,83,9,0.38) 100%)',
      brandBorder: 'rgba(245, 197, 66, 0.82)',
      brandWordmarkGradient: 'linear-gradient(90deg, #FFFBEB 0%, #F5C542 30%, #E9D5FF 55%, #FDE68A 78%, #FFFBEB 100%)',
      officialGradient: 'linear-gradient(122deg, rgba(245,197,66,0.34) 0%, rgba(20,12,32,0.84) 50%, rgba(136,19,55,0.36) 100%)',
      officialBorder: 'rgba(245, 197, 66, 0.86)',
      officialAccentA: '#F5C542',
      officialAccentB: '#C4B5FD',
      sponsorGradient: 'linear-gradient(120deg, rgba(180,83,9,0.46) 0%, rgba(18,10,26,0.84) 50%, rgba(107,33,168,0.42) 100%)',
      sponsorBorder: 'rgba(245, 197, 66, 0.8)',
      sponsorAccentA: '#F5C542',
      sponsorAccentB: '#E9D5FF',
    },
    swatch: {
      bg: 'linear-gradient(120deg, #0D0B12 0%, #241935 60%, #2B1F09 100%)',
      accent: '#F5C542',
      accentAlt: '#C4B5FD',
      text: '#FFFBEB',
    },
    copy: {
      targetLabel: 'CHASE GOAL',
      needWord: 'requires',
      oversShort: 'OVR',
      crrLabel: 'RATE',
      rrrLabel: 'REQ',
      partnershipLabel: 'CURRENT STAND',
      matchUpdateLabel: 'ROYAL TELECAST',
      fourKicker: 'CLASSIC STROKE',
      fourHeadline: 'GLORIOUS FOUR!',
      sixKicker: 'ROYAL MAXIMUM',
      sixHeadline: 'COLOSSAL SIX!',
      wicketKicker: 'Dismissal',
      wicketHeadline: 'STUMPS SHATTERED',
      hatTrickKicker: 'Historic Trio',
      hatTrickHeadline: 'ROYAL HAT-TRICK',
      drsKicker: 'Official Referral',
      drsHeadline: 'UMPIRE REVIEW',
      drsSubtitle: 'Match Official Replay Underway',
      playerRecordDefault: 'CHAMPIONSHIP HONORS',
      battingCardTitle: 'INNINGS LEDGER',
      bowlingCardTitle: 'BOWLING LEDGER',
      part1Tag: 'Ledger I',
      part2Tag: 'Ledger II',
      nextBowlingHint: 'To Bowl Card',
      bowlingSideHint: 'Bowling Honors',
      extrasLabel: 'Sundries',
      totalLabel: 'Innings Total',
      fowLabel: 'Fall',
      bestBowlerTag: 'Lead',
      fiftyKicker: 'REGAL HALF-CENTURY',
      fiftyBadge: 'HONORARY 50',
      hundredKicker: 'MONUMENTAL CENTURY',
      hundredBadge: 'ROYAL 100',
      overSummaryLabel: 'CHAMBER OVER LEDGER',
      overActiveLabel: 'LIVE OVER CHRONICLE',
      targetAnalyticsLabel: 'CHAMPIONSHIP CHASE BRIEF',
      tempoLabel: 'INNINGS TEMPO',
      matchupLabel: 'GRAND FINAL SHOWDOWN',
      squadLabel: 'ROYAL PLAYING XI',
      appBrandTag: 'CHAMPIONSHIP EDITION',
      appBrandSubtitle: 'The Premier Cricket Ledger, Live Scoring & Royal Broadcast Platform',
      awardPresenterLabel: 'HONORARY PRESENTER',
      sponsorLabel: 'PATRON & PARTNER',
    },
  },

  // =========================================================================
  // PACKAGE 3 — DAYLIGHT EDITORIAL PRO (Porcelain Glass · Navy · Crimson)
  // =========================================================================
  {
    id: 'daylight_editorial',
    order: 3,
    code: 'PKG 03',
    name: 'Daylight Editorial Pro',
    shortName: 'Daylight Pro',
    category: 'Daytime Network',
    tagline: 'Porcelain Frosted · Deep Navy · Crimson',
    description:
      'Crisp TV-network daylight glass suite with razor borders, deep navy typography, and crimson/cobalt editorial contrast across every card.',
    tickerDesignId: 'sky_razor_light',
    tickerPlayStyle: 'broadcast_curtain',
    scoreNumberStyle: 'editorial_mono',
    autoLogoColors: false,
    motionLabel: 'TV Curtain Shutter',
    designSignature: 'Porcelain Razor · Crimson Rule',
    voiceTone: 'Network News Desk',
    scorecardStyle: {
      backdropBg: 'linear-gradient(145deg, rgba(255, 255, 255, 0.88) 0%, rgba(241, 245, 249, 0.84) 60%, rgba(226, 232, 240, 0.88) 100%)',
      headerBgTint: 'rgba(15, 23, 42, 0.08)',
      rowAltBg: 'rgba(15, 23, 42, 0.06)',
      rowBaseBg: 'rgba(255, 255, 255, 0.35)',
      borderColor: 'rgba(15, 23, 42, 0.28)',
      borderRadiusClass: 'rounded-lg',
      headingFontClass: 'font-extrabold uppercase tracking-tight',
      letterSpacingClass: 'tracking-[0.16em]',
      isLight: true,
      textPrimary: '#0F172A',
      textSecondary: '#1E293B',
      textMuted: '#334155',
      primaryAccent: '#BE123C',
      secondaryAccent: '#1D4ED8',
      bowlPrimaryAccent: '#1D4ED8',
      bowlSecondaryAccent: '#BE123C',
      cornerStyle: 'underline',
    },
    graphicsTheme: {
      isLight: true,
      glassBg: 'linear-gradient(135deg, rgba(255, 255, 255, 0.92) 0%, rgba(241, 245, 249, 0.9) 60%, rgba(226, 232, 240, 0.92) 100%)',
      glassBgAlt: 'linear-gradient(235deg, rgba(219, 234, 254, 0.92) 0%, rgba(248, 250, 252, 0.92) 60%, rgba(254, 226, 226, 0.86) 100%)',
      ribbonBg: 'rgba(15, 23, 42, 0.08)',
      borderColor: 'rgba(15, 23, 42, 0.32)',
      dividerColor: 'rgba(15, 23, 42, 0.16)',
      shadow: '0 18px 42px rgba(15, 23, 42, 0.22), 0 0 0 1px rgba(255,255,255,0.8)',
      borderRadiusClass: 'rounded-lg',
      headingFontClass: 'font-extrabold uppercase tracking-tight',
      kickerTracking: 'tracking-[0.2em]',
      textPrimary: '#0F172A',
      textSecondary: '#1E293B',
      textMuted: '#475569',
      textShadow: 'none',
      accentA: '#BE123C',
      accentB: '#1D4ED8',
      accentC: '#0F172A',
      beamGradient: 'linear-gradient(90deg, #0F172A 0%, #1D4ED8 38%, #BE123C 72%, #0F172A 100%)',
      fourGradient: 'linear-gradient(108deg, #0F172A 0%, #1D4ED8 55%, #3B82F6 100%)',
      fourGlow: 'inset 0 0 24px rgba(147,197,253,0.45)',
      fourBorder: 'rgba(15, 23, 42, 0.45)',
      fourAccent: '#DBEAFE',
      sixGradient: 'linear-gradient(108deg, #0F172A 0%, #9F1239 48%, #E11D48 100%)',
      sixGlow: 'inset 0 0 24px rgba(253,164,175,0.45)',
      sixBorder: 'rgba(225, 29, 72, 0.65)',
      sixAccent: '#FFE4E6',
      wicketGradient: 'linear-gradient(112deg, #881337 0%, #E11D48 56%, #0F172A 100%)',
      wicketGlow: '0 16px 38px rgba(15,23,42,0.34), 0 0 24px rgba(225,29,72,0.45)',
      wicketBorder: 'rgba(225, 29, 72, 0.72)',
      wicketAccent: '#FFFFFF',
      hatTrickGradient: 'linear-gradient(112deg, #0F172A 0%, #BE123C 52%, #1D4ED8 100%)',
      hatTrickAccent: '#FDE68A',
      drsGradient: 'linear-gradient(112deg, #0F172A 0%, #1E3A8A 56%, #1D4ED8 100%)',
      drsBorder: 'rgba(29, 78, 216, 0.72)',
      drsAccent: '#93C5FD',
      fiftyGradient: 'linear-gradient(125deg, rgba(255,255,255,0.94) 0%, rgba(219,234,254,0.92) 55%, rgba(241,245,249,0.94) 100%)',
      fiftyBorder: 'rgba(29, 78, 216, 0.6)',
      fiftyAccentA: '#1D4ED8',
      fiftyAccentB: '#BE123C',
      fiftyNumGradient: 'linear-gradient(180deg, #0F172A 0%, #1D4ED8 60%, #3B82F6 100%)',
      hundredGradient: 'linear-gradient(125deg, rgba(255,255,255,0.94) 0%, rgba(254,226,226,0.92) 52%, rgba(254,243,199,0.9) 100%)',
      hundredBorder: 'rgba(190, 18, 60, 0.68)',
      hundredAccentA: '#BE123C',
      hundredAccentB: '#B45309',
      hundredNumGradient: 'linear-gradient(180deg, #0F172A 0%, #BE123C 55%, #D97706 100%)',
      overGradient: 'linear-gradient(120deg, rgba(255,255,255,0.92) 0%, rgba(226,232,240,0.9) 55%, rgba(219,234,254,0.9) 100%)',
      overBorder: 'rgba(29, 78, 216, 0.48)',
      overAccent: '#1D4ED8',
      targetGradient: 'linear-gradient(122deg, rgba(255,255,255,0.94) 0%, rgba(241,245,249,0.92) 55%, rgba(254,226,226,0.88) 100%)',
      targetBorder: 'rgba(190, 18, 60, 0.5)',
      targetAccent: '#BE123C',
      targetProgressGradient: 'linear-gradient(90deg, #0F172A 0%, #1D4ED8 55%, #BE123C 100%)',
      vsCoreGradient: 'linear-gradient(135deg, #0F172A 0%, #1D4ED8 52%, #BE123C 100%)',
      vsCoreText: '#FFFFFF',
      vsCoreBorder: '#FFFFFF',
      brandGradient: 'linear-gradient(122deg, rgba(255,255,255,0.94) 0%, rgba(241,245,249,0.92) 55%, rgba(219,234,254,0.9) 100%)',
      brandBorder: 'rgba(15, 23, 42, 0.36)',
      brandWordmarkGradient: 'linear-gradient(90deg, #0F172A 0%, #1D4ED8 45%, #BE123C 82%, #0F172A 100%)',
      officialGradient: 'linear-gradient(122deg, rgba(255,255,255,0.94) 0%, rgba(248,250,252,0.94) 55%, rgba(254,226,226,0.88) 100%)',
      officialBorder: 'rgba(15, 23, 42, 0.42)',
      officialAccentA: '#BE123C',
      officialAccentB: '#1D4ED8',
      sponsorGradient: 'linear-gradient(120deg, rgba(255,255,255,0.95) 0%, rgba(226,232,240,0.92) 58%, rgba(219,234,254,0.92) 100%)',
      sponsorBorder: 'rgba(15, 23, 42, 0.38)',
      sponsorAccentA: '#1D4ED8',
      sponsorAccentB: '#BE123C',
    },
    swatch: {
      bg: 'linear-gradient(120deg, #FFFFFF 0%, #E2E8F0 65%, #FEE2E2 100%)',
      accent: '#E11D48',
      accentAlt: '#0F172A',
      text: '#0F172A',
    },
    copy: {
      targetLabel: 'SET TARGET',
      needWord: 'to win:',
      oversShort: 'OV',
      crrLabel: 'RR',
      rrrLabel: 'REQ RR',
      partnershipLabel: 'STAND',
      matchUpdateLabel: 'ON TELECAST',
      fourKicker: 'FOUR RUNS',
      fourHeadline: 'BOUNDARY FOUR',
      sixKicker: 'SIX RUNS',
      sixHeadline: 'CLEARS THE ROPE!',
      wicketKicker: 'Wicket Falls',
      wicketHeadline: 'OUT! BREAKTHROUGH',
      hatTrickKicker: 'Three Straight',
      hatTrickHeadline: 'HAT-TRICK!',
      drsKicker: 'TV Referral',
      drsHeadline: 'REVIEW TAKEN',
      drsSubtitle: 'Awaiting Broadcast Replay Verdict',
      playerRecordDefault: 'MATCH ANALYSIS',
      battingCardTitle: 'BATTING SUMMARY',
      bowlingCardTitle: 'BOWLING ANALYSIS',
      part1Tag: 'Sheet 1 of 2',
      part2Tag: 'Sheet 2 of 2',
      nextBowlingHint: 'View Bowling',
      bowlingSideHint: 'Bowling Report',
      extrasLabel: 'Extras',
      totalLabel: 'Final Total',
      fowLabel: 'Wickets',
      bestBowlerTag: 'Pick',
      fiftyKicker: 'HALF-CENTURY REACHED',
      fiftyBadge: '50 RUNS',
      hundredKicker: 'TEST-CLASS CENTURY',
      hundredBadge: '100 RUNS',
      overSummaryLabel: 'OVER REPORT',
      overActiveLabel: 'LIVE OVER DESK',
      targetAnalyticsLabel: 'CHASE EQUATION',
      tempoLabel: 'SCORING RATE',
      matchupLabel: 'HEAD TO HEAD',
      squadLabel: 'CONFIRMED PLAYING XI',
      appBrandTag: 'NETWORK EDITION',
      appBrandSubtitle: 'Authoritative Cricket Scoring, League Operations & Broadcast Suite',
      awardPresenterLabel: 'PRESENTATION GUEST',
      sponsorLabel: 'BROADCAST PARTNER',
    },
  },

  // =========================================================================
  // PACKAGE 4 — EMERALD ARENA PRIME (Turf Emerald · Mint · Amber · Lime)
  // =========================================================================
  {
    id: 'emerald_arena_prime',
    order: 4,
    code: 'PKG 04',
    name: 'Emerald Arena Prime',
    shortName: 'Emerald Arena',
    category: 'Stadium Floodlight',
    tagline: 'Deep Turf Emerald · Fresh Mint · Amber',
    description:
      'Floodlight night-stadium package glowing with lush emerald, electric lime-mint, and stadium amber contrast on every graphic.',
    tickerDesignId: 'emerald_stadium_pro',
    tickerPlayStyle: 'power_rise',
    scoreNumberStyle: 'metallic_chrome',
    autoLogoColors: true,
    motionLabel: 'Floodlight Spring Rise',
    designSignature: 'Turf Pitch Stripes · Glow Dots',
    voiceTone: 'Stadium Announcer',
    scorecardStyle: {
      backdropBg: 'linear-gradient(145deg, rgba(4, 34, 24, 0.76) 0%, rgba(5, 22, 16, 0.72) 55%, rgba(6, 40, 28, 0.78) 100%)',
      headerBgTint: 'rgba(16, 185, 129, 0.25)',
      rowAltBg: 'rgba(16, 185, 129, 0.08)',
      rowBaseBg: 'rgba(0, 0, 0, 0.14)',
      borderColor: 'rgba(52, 211, 153, 0.42)',
      borderRadiusClass: 'rounded-2xl',
      headingFontClass: 'font-black uppercase tracking-tight',
      letterSpacingClass: 'tracking-[0.2em]',
      textPrimary: '#F0FDF4',
      textSecondary: '#DCFCE7',
      textMuted: '#A7F3D0',
      primaryAccent: '#34D399',
      secondaryAccent: '#FBBF24',
      bowlPrimaryAccent: '#F59E0B',
      bowlSecondaryAccent: '#34D399',
      cornerStyle: 'glow_dots',
    },
    graphicsTheme: {
      isLight: false,
      glassBg: 'linear-gradient(132deg, rgba(6, 54, 38, 0.82) 0%, rgba(4, 26, 19, 0.78) 54%, rgba(20, 58, 22, 0.8) 100%)',
      glassBgAlt: 'linear-gradient(232deg, rgba(16, 185, 129, 0.34) 0%, rgba(4, 28, 20, 0.8) 58%, rgba(120, 53, 15, 0.42) 100%)',
      ribbonBg: 'rgba(16, 185, 129, 0.16)',
      borderColor: 'rgba(52, 211, 153, 0.68)',
      dividerColor: 'rgba(167, 243, 208, 0.24)',
      shadow: '0 20px 50px rgba(0, 0, 0, 0.46), 0 0 30px rgba(16, 185, 129, 0.36)',
      borderRadiusClass: 'rounded-2xl',
      headingFontClass: 'font-black uppercase tracking-tight',
      kickerTracking: 'tracking-[0.24em]',
      textPrimary: '#F0FDF4',
      textSecondary: '#DCFCE7',
      textMuted: '#A7F3D0',
      textShadow: '0 2px 10px rgba(0,0,0,0.86)',
      accentA: '#34D399',
      accentB: '#FBBF24',
      accentC: '#A3E635',
      beamGradient: 'linear-gradient(90deg, #059669 0%, #A3E635 32%, #FFFFFF 52%, #FBBF24 76%, #059669 100%)',
      fourGradient: 'linear-gradient(108deg, #022C22 0%, #059669 44%, #34D399 82%, #14532D 100%)',
      fourGlow: 'inset 0 0 28px rgba(52,211,153,0.62)',
      fourBorder: 'rgba(110, 231, 183, 0.86)',
      fourAccent: '#D1FAE5',
      sixGradient: 'linear-gradient(108deg, #064E3B 0%, #65A30D 42%, #FBBF24 84%, #14532D 100%)',
      sixGlow: 'inset 0 0 30px rgba(251,191,36,0.62)',
      sixBorder: 'rgba(251, 191, 36, 0.88)',
      sixAccent: '#FEF3C7',
      wicketGradient: 'linear-gradient(112deg, #27060D 0%, #DC2626 52%, #064E3B 100%)',
      wicketGlow: '0 16px 46px rgba(0,0,0,0.58), 0 0 28px rgba(220,38,38,0.52)',
      wicketBorder: 'rgba(251, 191, 36, 0.72)',
      wicketAccent: '#FBBF24',
      hatTrickGradient: 'linear-gradient(112deg, #064E3B 0%, #D97706 50%, #DC2626 100%)',
      hatTrickAccent: '#D9F99D',
      drsGradient: 'linear-gradient(112deg, #022C22 0%, #0F766E 52%, #F59E0B 100%)',
      drsBorder: 'rgba(52, 211, 153, 0.82)',
      drsAccent: '#A7F3D0',
      fiftyGradient: 'linear-gradient(125deg, rgba(16,185,129,0.34) 0%, rgba(4,34,24,0.78) 50%, rgba(163,230,53,0.28) 100%)',
      fiftyBorder: 'rgba(52, 211, 153, 0.8)',
      fiftyAccentA: '#34D399',
      fiftyAccentB: '#A3E635',
      fiftyNumGradient: 'linear-gradient(180deg, #FFFFFF 0%, #DCFCE7 30%, #34D399 65%, #FBBF24 100%)',
      hundredGradient: 'linear-gradient(125deg, rgba(251,191,36,0.38) 0%, rgba(6,78,59,0.76) 52%, rgba(163,230,53,0.32) 100%)',
      hundredBorder: 'rgba(251, 191, 36, 0.86)',
      hundredAccentA: '#FBBF24',
      hundredAccentB: '#A3E635',
      hundredNumGradient: 'linear-gradient(180deg, #FFFFFF 0%, #FEF3C7 30%, #FBBF24 62%, #34D399 100%)',
      overGradient: 'linear-gradient(120deg, rgba(16,185,129,0.34) 0%, rgba(4,28,20,0.78) 52%, rgba(245,158,11,0.3) 100%)',
      overBorder: 'rgba(110, 231, 183, 0.72)',
      overAccent: '#A3E635',
      targetGradient: 'linear-gradient(122deg, rgba(5,150,105,0.38) 0%, rgba(4,26,19,0.78) 50%, rgba(245,158,11,0.32) 100%)',
      targetBorder: 'rgba(52, 211, 153, 0.78)',
      targetAccent: '#FBBF24',
      targetProgressGradient: 'linear-gradient(90deg, #059669 0%, #34D399 52%, #FBBF24 100%)',
      vsCoreGradient: 'linear-gradient(135deg, #D9F99D 0%, #34D399 48%, #FBBF24 100%)',
      vsCoreText: '#052E16',
      vsCoreBorder: '#F0FDF4',
      brandGradient: 'linear-gradient(122deg, rgba(16,185,129,0.34) 0%, rgba(4,24,18,0.78) 50%, rgba(251,191,36,0.28) 100%)',
      brandBorder: 'rgba(52, 211, 153, 0.8)',
      brandWordmarkGradient: 'linear-gradient(90deg, #F0FDF4 0%, #34D399 30%, #FBBF24 56%, #A3E635 80%, #F0FDF4 100%)',
      officialGradient: 'linear-gradient(122deg, rgba(52,211,153,0.28) 0%, rgba(4,28,20,0.8) 50%, rgba(251,191,36,0.3) 100%)',
      officialBorder: 'rgba(52, 211, 153, 0.78)',
      officialAccentA: '#34D399',
      officialAccentB: '#FBBF24',
      sponsorGradient: 'linear-gradient(120deg, rgba(6,78,59,0.62) 0%, rgba(4,24,18,0.8) 52%, rgba(245,158,11,0.38) 100%)',
      sponsorBorder: 'rgba(110, 231, 183, 0.75)',
      sponsorAccentA: '#34D399',
      sponsorAccentB: '#FBBF24',
    },
    swatch: {
      bg: 'linear-gradient(120deg, #041812 0%, #064E3B 60%, #14532D 100%)',
      accent: '#34D399',
      accentAlt: '#FBBF24',
      text: '#F0FDF4',
    },
    copy: {
      targetLabel: 'TO CHASE',
      needWord: 'needs',
      oversShort: 'OVS',
      crrLabel: 'CRR',
      rrrLabel: 'NEED RR',
      partnershipLabel: 'LINK-UP',
      matchUpdateLabel: 'STADIUM LIVE',
      fourKicker: 'RACING TO FENCE',
      fourHeadline: 'RIPPING FOUR!',
      sixKicker: 'INTO THE CROWD',
      sixHeadline: 'HUGE SIX!',
      wicketKicker: 'Timber!',
      wicketHeadline: 'WICKET! STRUCK',
      hatTrickKicker: 'Back-to-Back 3',
      hatTrickHeadline: 'ARENA HAT-TRICK',
      drsKicker: 'Stadium Review',
      drsHeadline: 'DRS SIGNAL',
      drsSubtitle: 'Crowd Awaits Third Umpire Call',
      playerRecordDefault: 'ARENA SPOTLIGHT',
      battingCardTitle: 'AT THE CREASE',
      bowlingCardTitle: 'ATTACK SPELL',
      part1Tag: 'Phase 1 · Bat',
      part2Tag: 'Phase 2 · Bowl',
      nextBowlingHint: 'Flip to Spell',
      bowlingSideHint: 'Bowling Unit',
      extrasLabel: 'Extras',
      totalLabel: 'Team Score',
      fowLabel: 'FoW',
      bestBowlerTag: 'Star',
      fiftyKicker: 'STADIUM FIFTY',
      fiftyBadge: 'ARENA 50',
      hundredKicker: 'CROWD-ROARING TON',
      hundredBadge: 'ARENA 100',
      overSummaryLabel: 'FLOODLIGHT OVER RECAP',
      overActiveLabel: 'OVER IN PLAY',
      targetAnalyticsLabel: 'STADIUM CHASE RADAR',
      tempoLabel: 'SCORING MOMENTUM',
      matchupLabel: 'UNDER THE LIGHTS',
      squadLabel: 'MATCH DAY SQUADS',
      appBrandTag: 'STADIUM EDITION',
      appBrandSubtitle: 'Live Floodlight Scoring, Tournament Hubs & Pro Ground Broadcast',
      awardPresenterLabel: 'ARENA PRESENTER',
      sponsorLabel: 'STADIUM PARTNER',
    },
  },

  // =========================================================================
  // PACKAGE 5 — FIRESTORM T20 BLITZ (Coral Orange · Magenta · Neon Sky)
  // =========================================================================
  {
    id: 'firestorm_t20_blitz',
    order: 5,
    code: 'PKG 05',
    name: 'Firestorm T20 Blitz',
    shortName: 'Firestorm T20',
    category: 'Franchise T20',
    tagline: 'Smoked Graphite · Ember Coral · Neon Sky',
    description:
      'High-voltage T20 franchise package with skewed slash geometry, bold italic typography, and fiery coral/magenta/electric-sky energy.',
    tickerDesignId: 'firestorm_t20',
    tickerPlayStyle: 'shockwave_slam',
    scoreNumberStyle: 'neon_kinetic',
    autoLogoColors: false,
    motionLabel: 'Shockwave Whip-Slam',
    designSignature: 'Slanted Slash · Speed Chevrons',
    voiceTone: 'T20 Franchise Hype',
    scorecardStyle: {
      backdropBg: 'linear-gradient(145deg, rgba(32, 12, 26, 0.78) 0%, rgba(16, 11, 24, 0.74) 55%, rgba(28, 14, 14, 0.78) 100%)',
      headerBgTint: 'rgba(249, 115, 22, 0.28)',
      rowAltBg: 'rgba(249, 115, 22, 0.09)',
      rowBaseBg: 'rgba(15, 10, 22, 0.24)',
      borderColor: 'rgba(251, 146, 60, 0.48)',
      borderRadiusClass: 'rounded-xl',
      clipPath: 'polygon(14px 0%, 100% 0%, calc(100% - 14px) 100%, 0% 100%)',
      headingFontClass: 'font-black italic uppercase tracking-tight',
      letterSpacingClass: 'tracking-[0.22em]',
      textPrimary: '#FFFFFF',
      textSecondary: '#FCE7F3',
      textMuted: '#FED7AA',
      primaryAccent: '#FB923C',
      secondaryAccent: '#38BDF8',
      bowlPrimaryAccent: '#38BDF8',
      bowlSecondaryAccent: '#FB923C',
      cornerStyle: 'slant_edge',
    },
    graphicsTheme: {
      isLight: false,
      glassBg: 'linear-gradient(130deg, rgba(58, 16, 18, 0.84) 0%, rgba(22, 10, 32, 0.8) 52%, rgba(14, 34, 58, 0.82) 100%)',
      glassBgAlt: 'linear-gradient(230deg, rgba(236, 72, 153, 0.36) 0%, rgba(18, 10, 28, 0.82) 55%, rgba(249, 115, 22, 0.38) 100%)',
      ribbonBg: 'rgba(249, 115, 22, 0.2)',
      borderColor: 'rgba(251, 146, 60, 0.78)',
      dividerColor: 'rgba(251, 146, 60, 0.28)',
      shadow: '0 22px 52px rgba(0, 0, 0, 0.56), 0 0 32px rgba(249, 115, 22, 0.42)',
      borderRadiusClass: 'rounded-xl',
      clipPath: 'polygon(14px 0%, 100% 0%, calc(100% - 14px) 100%, 0% 100%)',
      headingFontClass: 'font-black italic uppercase tracking-tight',
      kickerTracking: 'tracking-[0.26em]',
      textPrimary: '#FFFFFF',
      textSecondary: '#FCE7F3',
      textMuted: '#FED7AA',
      textShadow: '0 3px 12px rgba(0,0,0,0.9)',
      accentA: '#FB923C',
      accentB: '#38BDF8',
      accentC: '#EC4899',
      beamGradient: 'linear-gradient(90deg, #EC4899 0%, #FB923C 34%, #FFFFFF 52%, #38BDF8 76%, #EC4899 100%)',
      fourGradient: 'linear-gradient(108deg, #0C4A6E 0%, #0EA5E9 42%, #EC4899 88%, #1E1B4B 100%)',
      fourGlow: 'inset 0 0 30px rgba(56,189,248,0.68)',
      fourBorder: 'rgba(56, 189, 248, 0.92)',
      fourAccent: '#E0F2FE',
      sixGradient: 'linear-gradient(108deg, #431407 0%, #F97316 40%, #EC4899 78%, #FACC15 100%)',
      sixGlow: 'inset 0 0 32px rgba(251,146,60,0.72)',
      sixBorder: 'rgba(251, 146, 60, 0.94)',
      sixAccent: '#FEF08A',
      wicketGradient: 'linear-gradient(112deg, #450A0A 0%, #EC4899 48%, #EA580C 100%)',
      wicketGlow: '0 18px 50px rgba(0,0,0,0.65), 0 0 32px rgba(236,72,153,0.65)',
      wicketBorder: 'rgba(251, 146, 60, 0.9)',
      wicketAccent: '#FEF08A',
      hatTrickGradient: 'linear-gradient(112deg, #831843 0%, #F97316 50%, #38BDF8 100%)',
      hatTrickAccent: '#FEF08A',
      drsGradient: 'linear-gradient(112deg, #1E1B4B 0%, #EC4899 52%, #0EA5E9 100%)',
      drsBorder: 'rgba(56, 189, 248, 0.88)',
      drsAccent: '#7DD3FC',
      fiftyGradient: 'linear-gradient(125deg, rgba(249,115,22,0.4) 0%, rgba(22,10,32,0.82) 50%, rgba(56,189,248,0.34) 100%)',
      fiftyBorder: 'rgba(251, 146, 60, 0.86)',
      fiftyAccentA: '#FB923C',
      fiftyAccentB: '#38BDF8',
      fiftyNumGradient: 'linear-gradient(180deg, #FFFFFF 0%, #FED7AA 30%, #FB923C 62%, #38BDF8 100%)',
      hundredGradient: 'linear-gradient(125deg, rgba(236,72,153,0.42) 0%, rgba(249,115,22,0.42) 50%, rgba(16,8,28,0.82) 100%)',
      hundredBorder: 'rgba(253, 224, 71, 0.9)',
      hundredAccentA: '#FACC15',
      hundredAccentB: '#EC4899',
      hundredNumGradient: 'linear-gradient(180deg, #FFFFFF 0%, #FEF08A 28%, #FB923C 58%, #EC4899 100%)',
      overGradient: 'linear-gradient(120deg, rgba(249,115,22,0.38) 0%, rgba(20,10,32,0.82) 52%, rgba(236,72,153,0.34) 100%)',
      overBorder: 'rgba(251, 146, 60, 0.82)',
      overAccent: '#38BDF8',
      targetGradient: 'linear-gradient(122deg, rgba(236,72,153,0.38) 0%, rgba(22,10,30,0.82) 50%, rgba(249,115,22,0.42) 100%)',
      targetBorder: 'rgba(251, 146, 60, 0.86)',
      targetAccent: '#FB923C',
      targetProgressGradient: 'linear-gradient(90deg, #EC4899 0%, #FB923C 52%, #FACC15 100%)',
      vsCoreGradient: 'linear-gradient(135deg, #EC4899 0%, #F97316 52%, #FACC15 100%)',
      vsCoreText: '#FFFFFF',
      vsCoreBorder: '#FEF08A',
      brandGradient: 'linear-gradient(122deg, rgba(236,72,153,0.38) 0%, rgba(20,10,30,0.82) 50%, rgba(56,189,248,0.34) 100%)',
      brandBorder: 'rgba(251, 146, 60, 0.84)',
      brandWordmarkGradient: 'linear-gradient(90deg, #FFFFFF 0%, #FB923C 28%, #EC4899 54%, #38BDF8 80%, #FFFFFF 100%)',
      officialGradient: 'linear-gradient(122deg, rgba(249,115,22,0.36) 0%, rgba(22,10,32,0.82) 50%, rgba(236,72,153,0.34) 100%)',
      officialBorder: 'rgba(251, 146, 60, 0.86)',
      officialAccentA: '#FB923C',
      officialAccentB: '#38BDF8',
      sponsorGradient: 'linear-gradient(120deg, rgba(236,72,153,0.44) 0%, rgba(18,8,28,0.84) 50%, rgba(249,115,22,0.44) 100%)',
      sponsorBorder: 'rgba(251, 146, 60, 0.84)',
      sponsorAccentA: '#FB923C',
      sponsorAccentB: '#38BDF8',
    },
    swatch: {
      bg: 'linear-gradient(120deg, #100B18 0%, #431407 58%, #881337 100%)',
      accent: '#FB923C',
      accentAlt: '#38BDF8',
      text: '#FFFFFF',
    },
    copy: {
      targetLabel: 'TARGET',
      needWord: 'wants',
      oversShort: 'OV',
      crrLabel: 'RUNS/OV',
      rrrLabel: 'ASK RATE',
      partnershipLabel: 'BLITZ STAND',
      matchUpdateLabel: 'BLITZ LIVE',
      fourKicker: 'SHOT!',
      fourHeadline: 'SMASHED FOUR!',
      sixKicker: 'LAUNCHED!',
      sixHeadline: 'MONSTER SIX!',
      wicketKicker: 'Gone!',
      wicketHeadline: 'WICKET BLAST',
      hatTrickKicker: 'Unstoppable',
      hatTrickHeadline: 'TRIPLE STRIKE',
      drsKicker: 'Challenge Live',
      drsHeadline: 'DRS CHECK',
      drsSubtitle: 'High-Speed Replay Loading',
      playerRecordDefault: 'BLITZ STATS',
      battingCardTitle: 'RUN ENGINE',
      bowlingCardTitle: 'STRIKE FORCE',
      part1Tag: 'Blitz 1 / 2',
      part2Tag: 'Blitz 2 / 2',
      nextBowlingHint: 'Attack Next',
      bowlingSideHint: 'Bowling Blitz',
      extrasLabel: 'Extras',
      totalLabel: 'Total Fired',
      fowLabel: 'Down',
      bestBowlerTag: 'Fire',
      fiftyKicker: 'BLITZ HALF-TON!',
      fiftyBadge: 'FIRE 50',
      hundredKicker: 'EXPLOSIVE CENTURY!',
      hundredBadge: 'BLITZ 100',
      overSummaryLabel: 'POWER OVER BLAST',
      overActiveLabel: 'BLITZ OVER LIVE',
      targetAnalyticsLabel: 'FIRE CHASE COUNTDOWN',
      tempoLabel: 'BLITZ RUN RATE',
      matchupLabel: 'FRANCHISE CLASH',
      squadLabel: 'T20 LINEUP · FIRE XI',
      appBrandTag: 'BLITZ T20 ENGINE',
      appBrandSubtitle: 'High-Voltage T20 Scoring, Franchise Leagues & Explosive Live Overlays',
      awardPresenterLabel: 'BLITZ PRESENTER',
      sponsorLabel: 'POWERED PARTNER',
    },
  },

  // =========================================================================
  // PACKAGE 6 — MONACO GLASS STUDIO (Smoked Platinum · Cobalt Ice · Mint · Rose)
  // =========================================================================
  {
    id: 'monaco_glass_studio',
    order: 6,
    code: 'PKG 06',
    name: 'Monaco Glass Studio',
    shortName: 'Monaco Glass',
    category: 'Minimalist Glass',
    tagline: 'Smoked Platinum · Cobalt Ice · Mint',
    description:
      'Ultra-refined minimalist capsule glass suite combining smoked platinum, cobalt ice, mint jade, and serene world-feed typography.',
    tickerDesignId: 'monaco_glass_minimal',
    tickerPlayStyle: 'glass_glide',
    scoreNumberStyle: 'frosted_glass',
    autoLogoColors: true,
    motionLabel: 'Liquid Silk Dissolve',
    designSignature: 'Smoked Capsule · Hairline Rim',
    voiceTone: 'Minimalist Boutique',
    scorecardStyle: {
      backdropBg: 'linear-gradient(145deg, rgba(17, 24, 39, 0.68) 0%, rgba(10, 15, 28, 0.64) 60%, rgba(15, 23, 42, 0.72) 100%)',
      headerBgTint: 'rgba(56, 189, 248, 0.16)',
      rowAltBg: 'rgba(255, 255, 255, 0.05)',
      rowBaseBg: 'rgba(255, 255, 255, 0.015)',
      borderColor: 'rgba(255, 255, 255, 0.24)',
      borderRadiusClass: 'rounded-3xl',
      headingFontClass: 'font-bold uppercase tracking-normal',
      letterSpacingClass: 'tracking-[0.22em]',
      textPrimary: '#F8FAFC',
      textSecondary: '#E2E8F0',
      textMuted: '#CBD5E1',
      primaryAccent: '#38BDF8',
      secondaryAccent: '#34D399',
      bowlPrimaryAccent: '#34D399',
      bowlSecondaryAccent: '#38BDF8',
      cornerStyle: 'hairline',
    },
    graphicsTheme: {
      isLight: false,
      glassBg: 'linear-gradient(140deg, rgba(30, 41, 59, 0.68) 0%, rgba(15, 23, 42, 0.64) 55%, rgba(12, 74, 110, 0.6) 100%)',
      glassBgAlt: 'linear-gradient(225deg, rgba(56, 189, 248, 0.26) 0%, rgba(15, 23, 42, 0.66) 58%, rgba(16, 185, 129, 0.24) 100%)',
      ribbonBg: 'rgba(255, 255, 255, 0.08)',
      borderColor: 'rgba(255, 255, 255, 0.34)',
      dividerColor: 'rgba(255, 255, 255, 0.16)',
      shadow: '0 22px 50px rgba(0, 0, 0, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.3)',
      borderRadiusClass: 'rounded-3xl',
      headingFontClass: 'font-bold uppercase tracking-normal',
      kickerTracking: 'tracking-[0.28em]',
      textPrimary: '#F8FAFC',
      textSecondary: '#E2E8F0',
      textMuted: '#CBD5E1',
      textShadow: '0 2px 10px rgba(0,0,0,0.68)',
      accentA: '#38BDF8',
      accentB: '#34D399',
      accentC: '#F472B6',
      beamGradient: 'linear-gradient(90deg, #38BDF8 0%, #E2E8F0 35%, #34D399 68%, #F472B6 100%)',
      fourGradient: 'linear-gradient(108deg, rgba(15,23,42,0.88) 0%, #0284C7 55%, #38BDF8 100%)',
      fourGlow: 'inset 0 0 24px rgba(125,211,252,0.52)',
      fourBorder: 'rgba(255, 255, 255, 0.58)',
      fourAccent: '#E0F2FE',
      sixGradient: 'linear-gradient(108deg, rgba(15,23,42,0.88) 0%, #0D9488 46%, #F472B6 100%)',
      sixGlow: 'inset 0 0 26px rgba(244,114,182,0.5)',
      sixBorder: 'rgba(255, 255, 255, 0.62)',
      sixAccent: '#FCE7F3',
      wicketGradient: 'linear-gradient(112deg, rgba(15,23,42,0.9) 0%, #BE185D 55%, #9D174D 100%)',
      wicketGlow: '0 16px 42px rgba(0,0,0,0.48), 0 0 26px rgba(244,114,182,0.46)',
      wicketBorder: 'rgba(244, 114, 182, 0.65)',
      wicketAccent: '#F9A8D4',
      hatTrickGradient: 'linear-gradient(112deg, #0F172A 0%, #0284C7 48%, #EC4899 100%)',
      hatTrickAccent: '#E0F2FE',
      drsGradient: 'linear-gradient(112deg, rgba(15,23,42,0.9) 0%, #0E7490 55%, #38BDF8 100%)',
      drsBorder: 'rgba(125, 211, 252, 0.72)',
      drsAccent: '#BAE6FD',
      fiftyGradient: 'linear-gradient(130deg, rgba(56,189,248,0.28) 0%, rgba(15,23,42,0.68) 54%, rgba(52,211,153,0.24) 100%)',
      fiftyBorder: 'rgba(255, 255, 255, 0.48)',
      fiftyAccentA: '#38BDF8',
      fiftyAccentB: '#34D399',
      fiftyNumGradient: 'linear-gradient(180deg, #FFFFFF 0%, #BAE6FD 40%, #38BDF8 72%, #34D399 100%)',
      hundredGradient: 'linear-gradient(130deg, rgba(244,114,182,0.3) 0%, rgba(15,23,42,0.68) 54%, rgba(56,189,248,0.28) 100%)',
      hundredBorder: 'rgba(249, 168, 212, 0.64)',
      hundredAccentA: '#F472B6',
      hundredAccentB: '#38BDF8',
      hundredNumGradient: 'linear-gradient(180deg, #FFFFFF 0%, #FCE7F3 35%, #F472B6 70%, #38BDF8 100%)',
      overGradient: 'linear-gradient(125deg, rgba(52,211,153,0.24) 0%, rgba(15,23,42,0.66) 55%, rgba(56,189,248,0.24) 100%)',
      overBorder: 'rgba(255, 255, 255, 0.4)',
      overAccent: '#34D399',
      targetGradient: 'linear-gradient(125deg, rgba(56,189,248,0.26) 0%, rgba(15,23,42,0.68) 55%, rgba(244,114,182,0.22) 100%)',
      targetBorder: 'rgba(255, 255, 255, 0.44)',
      targetAccent: '#38BDF8',
      targetProgressGradient: 'linear-gradient(90deg, #38BDF8 0%, #34D399 58%, #F472B6 100%)',
      vsCoreGradient: 'linear-gradient(135deg, #E0F2FE 0%, #38BDF8 48%, #34D399 100%)',
      vsCoreText: '#0F172A',
      vsCoreBorder: '#FFFFFF',
      brandGradient: 'linear-gradient(125deg, rgba(56,189,248,0.24) 0%, rgba(15,23,42,0.66) 52%, rgba(52,211,153,0.22) 100%)',
      brandBorder: 'rgba(255, 255, 255, 0.44)',
      brandWordmarkGradient: 'linear-gradient(90deg, #FFFFFF 0%, #BAE6FD 32%, #A7F3D0 64%, #FBCFE8 90%, #FFFFFF 100%)',
      officialGradient: 'linear-gradient(125deg, rgba(56,189,248,0.24) 0%, rgba(15,23,42,0.68) 52%, rgba(244,114,182,0.22) 100%)',
      officialBorder: 'rgba(255, 255, 255, 0.46)',
      officialAccentA: '#38BDF8',
      officialAccentB: '#F472B6',
      sponsorGradient: 'linear-gradient(125deg, rgba(30,41,59,0.74) 0%, rgba(15,23,42,0.68) 52%, rgba(56,189,248,0.28) 100%)',
      sponsorBorder: 'rgba(255, 255, 255, 0.44)',
      sponsorAccentA: '#38BDF8',
      sponsorAccentB: '#34D399',
    },
    swatch: {
      bg: 'linear-gradient(120deg, #0F172A 0%, #1E293B 55%, #0C4A6E 100%)',
      accent: '#38BDF8',
      accentAlt: '#34D399',
      text: '#F8FAFC',
    },
    copy: {
      targetLabel: 'GOAL',
      needWord: 'need',
      oversShort: 'OV',
      crrLabel: 'CRR',
      rrrLabel: 'RRR',
      partnershipLabel: 'PARTNERSHIP',
      matchUpdateLabel: 'WORLD FEED',
      fourKicker: 'BOUNDARY · 04',
      fourHeadline: 'EFFORTLESS FOUR',
      sixKicker: 'MAXIMUM · 06',
      sixHeadline: 'PURE TIMING · SIX',
      wicketKicker: 'Dismissal',
      wicketHeadline: 'WICKET CLAIMED',
      hatTrickKicker: 'Three Straight',
      hatTrickHeadline: 'HAT-TRICK',
      drsKicker: 'Official Check',
      drsHeadline: 'DRS REVIEW',
      drsSubtitle: 'Replay Assessment Underway',
      playerRecordDefault: 'PLAYER PROFILE',
      battingCardTitle: 'BATTING OVERVIEW',
      bowlingCardTitle: 'BOWLING SPELL',
      part1Tag: 'View 01',
      part2Tag: 'View 02',
      nextBowlingHint: 'Bowling Next',
      bowlingSideHint: 'Bowling View',
      extrasLabel: 'Extras',
      totalLabel: 'Total',
      fowLabel: 'Wkts',
      bestBowlerTag: 'Top',
      fiftyKicker: 'HALF CENTURY',
      fiftyBadge: '50 · MILESTONE',
      hundredKicker: 'CENTURY',
      hundredBadge: '100 · MILESTONE',
      overSummaryLabel: 'OVER BRIEF',
      overActiveLabel: 'OVER LIVE',
      targetAnalyticsLabel: 'CHASE PROJECTION',
      tempoLabel: 'SCORING PACE',
      matchupLabel: 'FIXTURE PREVIEW',
      squadLabel: 'MATCH SQUADS',
      appBrandTag: 'STUDIO EDITION',
      appBrandSubtitle: 'Minimalist World-Feed Scoring, League Management & Live Glass Graphics',
      awardPresenterLabel: 'AWARD PRESENTER',
      sponsorLabel: 'STUDIO PARTNER',
    },
  },
];

export function getBroadcastPackage(id?: string): BroadcastPackageTheme {
  return (
    BROADCAST_PACKAGES.find((p) => p.id === id) || BROADCAST_PACKAGES[0]
  );
}

/**
 * Resolves the active BroadcastPackage from overlayConfig, matching explicit
 * broadcastPackageId first, then falling back cleanly to tickerDesignId so
 * existing saved broadcasts automatically inherit their matching package!
 */
export function resolveBroadcastPackage(config?: {
  broadcastPackageId?: string;
  tickerDesignId?: string;
}): BroadcastPackageTheme {
  if (config?.broadcastPackageId) {
    const exact = BROADCAST_PACKAGES.find((p) => p.id === config.broadcastPackageId);
    if (exact) return exact;
  }
  if (config?.tickerDesignId) {
    const byDesign = BROADCAST_PACKAGES.find((p) => p.tickerDesignId === config.tickerDesignId);
    if (byDesign) return byDesign;
  }
  return BROADCAST_PACKAGES[0];
}
