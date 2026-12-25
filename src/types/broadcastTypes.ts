export type BroadcastLifecycle = 'DRAFT' | 'READY' | 'LIVE' | 'PAUSED' | 'COMPLETED' | 'ARCHIVED';

export type BroadcastEventType =
  | 'BALL_SCORED'
  | 'BOUNDARY_FOUR'
  | 'BOUNDARY_SIX'
  | 'WIDE'
  | 'NO_BALL'
  | 'BYE'
  | 'LEG_BYE'
  | 'WICKET'
  | 'OVER_COMPLETE'
  | 'PARTNERSHIP_MILESTONE'
  | 'BATTER_MILESTONE'
  | 'BOWLER_MILESTONE'
  | 'TEAM_MILESTONE'
  | 'INNINGS_BREAK'
  | 'TARGET_SET'
  | 'MATCH_START'
  | 'MATCH_RESULT'
  | 'TOSS'
  | 'PLAYING_XI'
  | 'REVIEW'
  | 'DRINKS_BREAK'
  | 'STRATEGIC_TIMEOUT'
  | 'RAIN_DELAY'
  | 'TECHNICAL_DELAY'
  | 'MATCH_RESUMED'
  | 'THREE_SIXES_STREAK'
  | 'FIVE_SIXES_STREAK'
  | 'SIX_SIXES_STREAK'
  | 'HAT_TRICK'
  | 'INNINGS_BEST_BOWLER'
  | 'TOP_SCORER'
  | 'TOP_5_BATTERS'
  | 'BATTER_30_PLUS'
  | 'BATTER_25'
  | 'BATTER_50'
  | 'BATTER_75'
  | 'BATTER_100'
  | 'BATTER_150'
  | 'BATTER_200'
  | 'BOWLER_3_WICKETS'
  | 'BOWLER_5_WICKETS'
  | 'BOWLER_10_WICKETS'
  | 'PARTNERSHIP_25'
  | 'PARTNERSHIP_50'
  | 'PARTNERSHIP_100'
  | 'PARTNERSHIP_150_PLUS'
  | 'DOT_BALL'
  | 'OVER_MAIDEN'
  | 'MAIDEN_OVER'
  | 'CEREMONY'
  | 'BOARD_TOP_PERFORMER'
  | 'BOARD_TOP_BATTERS'
  | 'BOARD_TOP_BOWLERS'
  | 'BOARD_TOP_KEEPERS';

export type BroadcastGraphicType =
  | 'MAIDEN_OVER'
  | 'RAIN_INTERRUPTION'
  | 'PARTNERSHIP_CARD'
  | 'PARTNERSHIP_BREAKDOWN'
  // --- 1. LIVE SCORE & SCOREBUGS ---
  | 'SCOREBUG'
  | 'SCOREBUG_COMPACT'
  | 'SCOREBUG_STANDARD'
  | 'SCOREBUG_WIDE'
  | 'SCOREBUG_PREMIUM'
  | 'SCOREBUG_MINIMAL'
  | 'SCOREBUG_VERTICAL_SAFE'
  | 'SCOREBUG_TOP_BAR'
  | 'SCOREBUG_TEAM_VS_TEAM'
  | 'SCOREBUG_CHASE'
  | 'SCOREBUG_TARGET'
  | 'SCOREBUG_RRR'
  | 'SCOREBUG_MATCH_STATUS'
  | 'SCOREBUG_FULL_WIDTH'
  | 'SCOREBUG_CORNER'
  | 'SCOREBUG_BOTTOM_TICKER'
  | 'SCOREBUG_STADIUM'
  | 'SCOREBUG_MOBILE'
  | 'SCOREBUG_SPONSOR_INTEGRATED'
  | 'SCOREBUG_INTERNATIONAL_MODERN'
  | 'MATCHUP_VERSUS_LEAGUE'
  | 'APP_BRAND_SHOWCASE'
  | 'TAMASHA_BROADCASTER_BUG'
  | 'INNINGS_BEST_BOWLER'
  | 'TOP_5_BATTERS'
  | 'BATTER_30_PLUS'
  | 'BOARD_TOP_PERFORMER'
  | 'BOARD_TOP_BATTERS'
  | 'BOARD_TOP_BOWLERS'
  | 'BOARD_TOP_KEEPERS'

  // --- 2. BATTER & MANUAL PLAYER GRAPHICS ---
  | 'BATTER_INTRO'
  | 'BATTER_UPDATE'
  | 'BATTER_MILESTONE'
  | 'BATTER_OUT'
  | 'BATTER_STRIKER_CARD'
  | 'BATTER_NON_STRIKER_CARD'
  | 'BATTER_RUNS'
  | 'BATTER_STRIKE_RATE'
  | 'BATTER_BOUNDARY_STATS'
  | 'BATTER_25'
  | 'BATTER_50'
  | 'BATTER_75'
  | 'BATTER_100'
  | 'BATTER_150'
  | 'BATTER_200'
  | 'BATTER_CAREER_RECORD'
  | 'BATTER_TOURNAMENT_STATS'
  | 'BATTER_PARTNERSHIP'
  | 'PLAYER_PROFILE'
  | 'PLAYER_RECORD'
  | 'PLAYER_CAREER'
  | 'BATTER_CARD'
  | 'BOWLER_CARD'
  | 'PLAYER_INTRODUCTION'
  | 'FIFTY'
  | 'CENTURY'
  | 'FIVE_WICKETS'
  | 'BOWLER_FIVE_WICKETS'
  | 'FOUR'
  | 'SIX'
  | 'NO_BALL'
  | 'EXTRA_NO_BALL'
  | 'WIDE'
  | 'EXTRA_WIDE'
  | 'FREE_HIT'
  | 'MILESTONE'
  | 'END_OF_OVER'
  | 'TARGET'
  | 'BEST_BATTER'
  | 'BEST_BOWLER'
  | 'PLAYER_OF_MATCH'
  | 'TOURNAMENT_TOP_SCORER'
  | 'TOURNAMENT_TOP_WICKET_TAKER'
  | 'TOURNAMENT_TOP_2_BATTERS'
  | 'TOURNAMENT_TOP_BATTERS'
  | 'TOURNAMENT_TOP_2_BOWLERS'
  | 'TOURNAMENT_TOP_BOWLERS'
  | 'TOURNAMENT_TOP_PERFORMERS'
  | 'MOST_SIXES'
  | 'MOST_FOURS'
  | 'BEST_STRIKE_RATE'
  | 'BEST_ECONOMY'

  // --- 3. BOWLER ---
  | 'BOWLER_INTRO'
  | 'BOWLER_SPELL'
  | 'BOWLER_MILESTONE'
  | 'BOWLER_CURRENT'
  | 'BOWLER_FIGURES'
  | 'BOWLER_ECONOMY'
  | 'BOWLER_2_WICKETS'
  | 'BOWLER_3_WICKETS'
  | 'BOWLER_4_WICKETS'
  | 'BOWLER_5_WICKETS'
  | 'BOWLER_HAT_TRICK'
  | 'BOWLER_TOURNAMENT_STATS'

  // --- 4. BOUNDARIES ---
  | 'BOUNDARY_FOUR'
  | 'BOUNDARY_SIX'
  | 'BOUNDARY_FOUR_PLAYER'
  | 'BOUNDARY_SIX_PLAYER'
  | 'BOUNDARY_CONSECUTIVE_FOUR'
  | 'BOUNDARY_CONSECUTIVE_SIX'
  | 'THREE_SIXES_STREAK'
  | 'FIVE_SIXES_STREAK'
  | 'SIX_SIXES_STREAK'
  | 'BOUNDARY_MILESTONE'
  | 'BOUNDARY_SUMMARY'

  // --- 5. WICKETS ---
  | 'WICKET'
  | 'WICKET_DISMISSED_PLAYER'
  | 'WICKET_BOWLER'
  | 'WICKET_BOWLED'
  | 'WICKET_CAUGHT'
  | 'WICKET_LBW'
  | 'WICKET_RUN_OUT'
  | 'WICKET_STUMPED'
  | 'WICKET_HIT_WICKET'
  | 'WICKET_RETIRED'
  | 'HAT_TRICK'
  | 'WICKET_MULTIPLE'
  | 'FALL_OF_WICKETS'

  // --- 6. MATCH EVENTS & FULL SCREEN GRAPHICS ---
  | 'MATCH_PREVIEW'
  | 'TOSS'
  | 'PLAYING_XI'
  | 'TEAM_SHEET'
  | 'TEAM_LINEUP'
  | 'CAPTAIN_CARD'
  | 'VICE_CAPTAIN_CARD'
  | 'WICKETKEEPER_CARD'
  | 'PLAYER_DEBUT'
  | 'PLAYER_MILESTONE'
  | 'TEAM_MILESTONE'
  | 'MATCH_RECORD'
  | 'DRS_REVIEW'
  | 'REVIEW_RESULT'
  | 'DRINKS_BREAK'
  | 'STRATEGIC_TIMEOUT'
  | 'INJURY_BREAK'
  | 'RAIN_DELAY'
  | 'TECHNICAL_DELAY'
  | 'MATCH_RESUMED'
  | 'MATCH_OFFICIALS'
  | 'TEAM_STATISTICS'

  // --- 7. OVER / BALL ---
  | 'CURRENT_OVER'
  | 'PREVIOUS_OVER'
  | 'OVER_CURRENT'
  | 'OVER_LAST'
  | 'OVER_SUMMARY'
  | 'OVER_MAIDEN'
  | 'POWERPLAY'
  | 'POWERPLAY_END'
  | 'END_OF_OVER'
  | 'OVER_BY_OVER_SUMMARY'

  // --- 8. MATCH SITUATION & ANALYTICS ---
  | 'RUN_RATE'
  | 'REQUIRED_RUN_RATE'
  | 'PARTNERSHIP'
  | 'PARTNERSHIP_MILESTONE'
  | 'RUNS_REQUIRED'
  | 'BALLS_REMAINING'
  | 'TARGET'
  | 'TARGET_GRAPHIC'
  | 'MATCH_SITUATION'
  | 'PROJECTED_SCORE'
  | 'WIN_PROBABILITY'
  | 'MANHATTAN'
  | 'WORM'

  // --- 9. INNINGS, RESULTS & TOURNAMENT ---
  | 'BATTING_SCORECARD'
  | 'BOWLING_SCORECARD'
  | 'INNINGS_BREAK'
  | 'INNINGS_SUMMARY'
  | 'FULL_MATCH_SUMMARY'
  | 'TOP_SCORER'
  | 'BEST_BOWLER'
  | 'TEAM_SCORE_SUMMARY'
  | 'MATCH_RESULT'
  | 'MATCH_SUMMARY'
  | 'WINNING_TEAM'
  | 'PLAYER_OF_MATCH'
  | 'TOURNAMENT_RESULT'
  | 'TOURNAMENT_SUMMARY'
  | 'POINTS_TABLE'
  | 'TOURNAMENT_POINTS_TABLE'
  | 'POOL_POINTS_TABLE'
  | 'POOL_A_POINTS_TABLE'
  | 'POOL_B_POINTS_TABLE'
  | 'KNOCKOUT_BRACKET'
  | 'LEADERBOARDS'
  | 'TOURNAMENT_LEADERBOARD'
  | 'TEAM_SQUAD'
  | 'SPONSOR_GRAPHIC'
  | 'SPONSOR_SPOTLIGHT'
  | 'END_OF_MATCH'

  // --- 10. BOARD OFFICIALS GRAPHICS ---
  | 'OFFICIAL_PRESIDENT'
  | 'OFFICIAL_CHAIRMAN'
  | 'OFFICIAL_GENERAL_SECRETARY'
  | 'OFFICIAL_VICE_PRESIDENT'
  | 'OFFICIAL_TREASURER'
  | 'OFFICIAL_SELECTION_PANEL'
  | 'OFFICIAL_SCHEDULING_PANEL'
  | 'OFFICIAL_UMPIRES_PANEL'
  | 'OFFICIAL_DISCIPLINARY_PANEL'
  | 'OFFICIAL_TOURNAMENT_COMMITTEE'
  | 'OFFICIAL_CRICKET_COMMITTEE'
  | 'OFFICIAL_CHIEF_EXECUTIVE'
  | 'OFFICIAL_COMPETITION_DIRECTOR'
  | 'OFFICIAL_HEAD_OF_OFFICIALS'
  | 'OFFICIAL_EXECUTIVE_COMMITTEE'
  | 'OFFICIAL_FULL_LEADERSHIP'
  | 'OFFICIAL_COMMITTEE_MEMBERS'
  | 'OFFICIAL_MEDIA_MANAGER'
  | 'OFFICIAL_CRICKET_OPERATIONS'
  | 'OFFICIAL_EXECUTIVE_MEMBER'
  | 'OFFICIAL_DIGNITARY'
  | 'OFFICIAL_COMMITTEE_LINEUP'
  | 'OFFICIAL_PROFILE'
  | 'OFFICIAL_APPOINTMENT'
  | 'OFFICIAL_CEREMONY'
  | 'OFFICIAL_AWARD_PRESENTER'

  // --- 11. SPONSORS & ALERTS ---
  | 'SPONSOR_SPOTLIGHT'
  | 'TITLE_SPONSOR'
  | 'PRESENTING_SPONSOR'
  | 'MATCH_SPONSOR'
  | 'TOURNAMENT_SPONSOR'
  | 'BOARD_SPONSOR'
  | 'CORNER_SPONSOR'
  | 'LOWER_THIRD_SPONSOR'
  | 'FULLSCREEN_SPONSOR'
  | 'CUSTOM_ALERT'

  // --- 12. UNIFIED CRICSPHERE OVERHAUL GRAPHIC TYPES ---
  | 'MATCH_INTRO'
  | 'TEAM_A_VS_TEAM_B'
  | 'TEAM_LOGOS'
  | 'TEAM_COMPARISON'
  | 'TOSS_RESULT'
  | 'BATTING_XI'
  | 'BOWLING_XI'
  | 'VENUE_CARD'
  | 'MATCH_INFORMATION'
  | 'MAIN_SCOREBUG'
  | 'COMPACT_SCOREBUG'
  | 'SCORE_TICKER'
  | 'SCOREBAR'
  | 'STRIKER_CARD'
  | 'NON_STRIKER_CARD'
  | 'LAST_OVER'
  | 'WICKETS_REMAINING'
  | 'FULL_SCORECARD'
  | 'EXTRAS'
  | 'EXTRAS_BREAKDOWN'
  | 'BATTING_ANALYSIS'
  | 'BOWLING_ANALYSIS'
  | 'PLAYER_STATISTICS'
  | 'OUT'
  | 'CATCH_CELEBRATION'
  | 'DIRECT_HIT'
  | 'DOT_BALL'
  | 'SUPER_OVER'
  | 'BATTER_250_PLUS'
  | 'HALF_CENTURY'
  | 'DOUBLE_CENTURY'
  | 'BOWLER_10_WICKETS'
  | 'NEW_PARTNERSHIP'
  | 'PARTNERSHIP_25'
  | 'PARTNERSHIP_50'
  | 'PARTNERSHIP_100'
  | 'PARTNERSHIP_150_PLUS'
  | 'HIGHEST_PARTNERSHIP'
  | 'PARTNERSHIP_ENDED'
  | 'CURRENT_PARTNERSHIP'
  | 'INNINGS_START'
  | 'POWERPLAY_START'
  | 'CHASE_BEGINS'
  | 'REVISED_TARGET'
  | 'INNINGS_COMPLETE'
  | 'MATCH_WON'
  | 'MATCH_LOST'
  | 'MATCH_TIE'
  | 'MATCH_ABANDONED'
  | 'SUPER_OVER_RESULT'
  | 'BEST_FIELDER'
  | 'FINAL_RESULT'
  | 'TOURNAMENT_INTRO'
  | 'LEAGUE_INTRO'
  | 'STANDINGS'
  | 'NRR_ANALYSIS'
  | 'UPCOMING_MATCHES'
  | 'TOURNAMENT_RESULTS'
  | 'PLAYER_LEADERBOARD'
  | 'TEAM_LEADERBOARD'
  | 'QUALIFICATION_STATUS'
  | 'SEMI_FINAL_MATCHUP'
  | 'FINAL_MATCHUP'
  | 'CHAMPION_CELEBRATION'
  | 'MAIN_SPONSOR'
  | 'CO_SPONSOR'
  | 'TEAM_SPONSOR'
  | 'PLAYER_SPONSOR'
  | 'OVER_SPONSOR'
  | 'BOUNDARY_SPONSOR'
  | 'WICKET_SPONSOR'
  | 'AD_LOWER_THIRD'
  | 'SPONSORED_FOUR'
  | 'SPONSORED_SIX'
  | 'SPONSORED_WICKET'
  | 'SPONSORED_PARTNERSHIP'
  | 'TARGET_SET'
  | 'NO_RESULT'
  | 'LIVE_AD_TAKEOVER'
  | 'SPONSOR_BRAND_TAKEOVER';

export type BroadcastOutputType =
  | 'LOWER_THIRD'
  | 'SCOREBUG'
  | 'FULL_SCREEN'
  | 'FULL_FRAME'
  | 'SIDE_PANEL'
  | 'TICKER'
  | 'STING'
  | 'VERTICAL'
  | 'STADIUM_SCREEN';

export type BroadcastTemplateFamily =
  // --- 6 MANDATORY CRICSPHERE CORE THEMES ---
  | 'cricsphere_classic'
  | 'cricsphere_modern'
  | 'cricsphere_glass'
  | 'cricsphere_bold'
  | 'cricsphere_premium'
  | 'cricsphere_cricket'

  // --- CRICSPHERE PROFESSIONAL FAMILIES ---
  | 'cricsphere_international'
  | 'cricsphere_premium'
  | 'cricsphere_broadcast'
  | 'cricsphere_stadium'
  | 'cricsphere_modern'
  | 'cricsphere_dark'
  | 'cricsphere_night'
  | 'cricsphere_tournament'
  | 'cricsphere_club'
  | 'cricsphere_community'
  | 'cricsphere_sponsor'
  | 'cricsphere_minimal'
  | 'cricsphere_dynamic'
  | 'cricsphere_elite'

  // --- 27 REQUIRED CRICSPHERE PROFESSIONAL FAMILIES ---
  | 'modern_international'
  | 'premium_broadcast'
  | 'champions'
  | 'urban_flow'
  | 'minor_league'
  | 'prime_fame'
  | 'animated_sports'
  | 'pro_static'
  | 'pro_dark'
  | 'black_premium'
  | 'blue_elite'
  | 'red_fire'
  | 'gold_premier'
  | 'green_national'
  | 'purple_night'
  | 'cyan_future'
  | 'orange_energy'
  | 'clean_white'
  | 'dark_neon'
  | 'stadium'
  | 'international'
  | 'tournament'
  | 'club_cricket'
  | 'community_cricket'
  | 'sponsor_focused'
  | 'minimal_professional'
  | 'futuristic_cricket'

  // Backward compatibility aliases:
  | 'animated_spider'
  | 'basic_static'
  | 'animated_basic'
  | 'black_pro'
  | 'white_minimal'
  | 'psl_super_league'
  | 'international_modern'
  | 'urban'
  | 'premium'
  | 'animated'
  | 'minimal'
  | 'modern'
  | 'basic'
  | 'custom'
  // 24 Dedicated International Scoring Layout Themes
  | 'intl_india_star'
  | 'intl_pakistan_ptv'
  | 'intl_australia_fox'
  | 'intl_england_sky'
  | 'intl_south_africa'
  | 'intl_new_zealand'
  | 'intl_west_indies'
  | 'intl_sri_lanka'
  | 'intl_afghanistan'
  | 'intl_bangladesh'
  | 'intl_icc_worldcup'
  | 'intl_ipl_premier'
  | 'intl_bbl_australia'
  | 'intl_hundred_ecb'
  | 'intl_cpl_caribbean'
  | 'intl_sa20_league'
  | 'intl_mlc_usa'
  | 'intl_asia_cup'
  | 'intl_champions_trophy'
  | 'intl_tamasha_stream'
  | 'intl_supersport_africa'
  | 'intl_willow_hd'
  | 'intl_sony_sports'
  | 'intl_euro_t20';

export type BroadcastFormatProfile = 'T20' | 'T20I' | 'ODI' | 'ONE_DAY' | 'TEST' | 'CUSTOM';

export type SponsorSlot =
  | 'top_sponsor'
  | 'scorebug_sponsor'
  | 'boundary_sponsor'
  | 'wicket_sponsor'
  | 'milestone_sponsor'
  | 'lower_third_sponsor'
  | 'fullscreen_sponsor';

export interface BroadcastSponsor {
  id: string;
  name: string;
  tagline?: string;
  logoUrl?: string;
  logo?: string;
  bannerUrl?: string;
  slots: SponsorSlot[];
  campaignActive: boolean;
  websiteUrl?: string;
  accentColor?: string;
  sponsorTier?: 'Tournament Sponsor' | 'Match Sponsor' | 'Board Sponsor' | 'Team Sponsor' | 'Graphic Sponsor';
  visibility?: {
    scorebug?: boolean;
    four?: boolean;
    six?: boolean;
    wicket?: boolean;
    milestone?: boolean;
    result?: boolean;
  };
}

export interface SocialPostDraft {
  id: string;
  matchId: string;
  event: BroadcastEventType | string;
  platform: 'X_TWITTER' | 'FACEBOOK' | 'INSTAGRAM' | 'WHATSAPP';
  postType: string;
  content: string;
  status: 'DRAFT' | 'APPROVED' | 'PUBLISHED' | 'FAILED' | 'REJECTED';
  timestamp: number;
  approvedBy?: string;
  publishedAt?: number;
  error?: string;
  statsData?: Record<string, any>;
}

export interface BroadcastAuditLog {
  id: string;
  matchId: string;
  action:
    | 'URL_GENERATED'
    | 'URL_REGENERATED'
    | 'URL_REVOKED'
    | 'BROADCAST_ENABLED'
    | 'BROADCAST_DISABLED'
    | 'TEMPLATE_CHANGED'
    | 'AUTOPILOT_CHANGED'
    | 'MANUAL_GRAPHIC_TRIGGERED'
    | 'SPONSOR_CHANGED'
    | 'SOCIAL_POST_APPROVED'
    | 'SOCIAL_POST_PUBLISHED'
    | 'CONFIG_CHANGED';
  operator: string;
  details: string;
  timestamp: number;
}

export type CameraLayer = 'Camera 1' | 'Camera 2' | 'Camera 3' | 'Replay' | 'Wide' | 'Close-up';

export interface BroadcastHealthTelemetry {
  scoringConnection: 'LIVE' | 'OFFLINE';
  broadcastConnection: 'CONNECTED' | 'RECONNECTING' | 'OFFLINE' | 'ERROR';
  lastUpdateMs: number;
  latencyMs: number;
  overlayStatus: 'LIVE' | 'STANDBY' | 'DISABLED';
  tokenStatus: 'VALID' | 'INVALID' | 'REVOKED';
  eventQueueSize: number;
  reconnectAttempts: number;
  serverStatus: 'LIVE' | 'CONNECTED' | 'OFFLINE';
  redundancyStatus: 'PRIMARY ONLY';
  activeCameraLayer: CameraLayer;
}

export interface SponsorExposureRecord {
  id: string;
  matchId: string;
  sponsorId: string;
  sponsorName: string;
  graphicType: BroadcastGraphicType;
  slot: SponsorSlot;
  timestamp: number;
  durationSeconds: number;
}

export interface AutopilotSequenceStep {
  id: string;
  graphicType: BroadcastGraphicType;
  durationSeconds: number;
  delaySeconds?: number;
  label?: string;
  title?: string;
  subtitle?: string;
  data?: Record<string, any>;
}

export interface GraphicAutopilotRule {
  id: string;
  name?: string;
  triggerEvent: BroadcastEventType | string;
  graphicType: BroadcastGraphicType;
  sequence?: AutopilotSequenceStep[];
  priority: number; // Higher number = higher priority
  durationSeconds: number;
  delaySeconds: number;
  cooldownSeconds: number;
  enabled: boolean;
  returnGraphic: BroadcastGraphicType;
  boardScopeId?: string;
  competitionScopeId?: string;
  formatScope?: BroadcastFormatProfile | 'ALL';
  mode?: 'MANUAL_ONLY' | 'AUTO_ONLY' | 'MANUAL_AND_AUTO';
}

export interface BroadcastColorVariation {
  id: string;
  name: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  textColor: string;
  backgroundColor: string;
  badgeBg?: string;
  cardBg?: string;
}

export type BroadcastTemplateCategory =
  | 'CHAMPIONSHIP'
  | 'LEAGUE_T20'
  | 'URBAN'
  | 'PREMIUM_ELITE'
  | 'ANIMATED_DYNAMIC'
  | 'STATIC_PRO'
  | 'LIGHTWEIGHT'
  | 'CLASSIC'
  | 'COLOR_THEMED'
  | 'VENUE'
  | 'INTERNATIONAL';

export interface BroadcastTemplateDefinition {
  templateId: string;
  family: BroadcastTemplateFamily;
  templateName: string;
  category: BroadcastTemplateCategory;
  description: string;
  previewImage?: string;
  backgroundStyle: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  textColor: string;
  mutedTextColor?: string;
  sponsorColor?: string;
  typography: 'display' | 'sans' | 'mono' | 'headline';
  borderRadius: 'none' | 'sm' | 'md' | 'lg' | 'xl' | 'full';
  animationStyle: 'cinematic' | 'fast' | 'smooth' | 'spider_pulse' | 'static' | 'minimal_fade';
  scorebugStyle: 'angled_badge' | 'glass_capsule' | 'neon_hud' | 'solid_box' | 'stacked_ribbon' | 'minimalist_bar';
  batterStyle: 'full_card' | 'split_badge' | 'lower_ribbon' | 'angled_sport';
  bowlerStyle: 'full_card' | 'split_badge' | 'lower_ribbon' | 'angled_sport';
  wicketStyle: 'impact_flash' | 'shatter_box' | 'regal_banner' | 'bold_slant' | 'flame_burst';
  boundaryStyle: 'explosive_banner' | 'urban_slant' | 'flame_burst' | 'cyber_glitch' | 'gold_ribbon';
  milestoneStyle: 'gold_laurel' | 'fire_burst' | 'modern_pill' | 'angled_sport';
  currentOverStyle: 'dots_pill' | 'hud_boxes' | 'compact_row' | 'angled_strip';
  partnershipStyle: 'bridge_card' | 'split_pill' | 'radial_summary' | 'angled_duo';
  inningsBreakStyle: 'championship_board' | 'clean_table' | 'split_hero';
  resultStyle: 'victory_banner' | 'trophy_spotlight' | 'champions_crest';
  backgroundColor?: string;
  borderColor?: string;
  gradient?: string;
  fontWeight?: 'normal' | 'medium' | 'semibold' | 'bold' | 'black';
  logoPlacement?: 'left' | 'right' | 'integrated' | 'dual';
  playerImageStyle?: 'circle' | 'shield' | 'cutout' | 'rounded_rect';
  sponsorStyle: 'top_crown' | 'corner_capsule' | 'bottom_badge' | 'integrated' | 'strip' | 'full_banner';
  transitionStyle: 'slide_left' | 'wipe_angle' | 'scale_bounce' | 'fade_instant' | 'spider_zoom';
  colorVariations: BroadcastColorVariation[];
  isBuiltIn?: boolean;
}

export type BroadcastQueueStatus =
  | 'QUEUED'
  | 'PENDING'
  | 'PLAYING'
  | 'PAUSED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'FAILED';

export interface BroadcastGraphicQueueItem {
  id: string;
  queueId?: string;
  eventId?: string;
  boardId?: string;
  matchId?: string;
  competitionId?: string;
  graphicId?: string;
  templateId?: string;
  eventType?: BroadcastEventType | string;
  type: BroadcastGraphicType;
  title: string;
  subtitle?: string;
  category: string;
  outputType?: BroadcastOutputType;
  durationSeconds: number;
  duration?: number;
  priority?: number;
  data?: Record<string, any>;
  payload?: Record<string, any>;
  createdAt: number;
  status: BroadcastQueueStatus;
  errorReason?: string;
}

export interface BroadcastTemplateConfig extends BroadcastTemplateDefinition {
  id: string;
  name: string;
  fontFamily: 'sans' | 'mono' | 'serif' | 'display';
  animationSpeed: 'normal' | 'fast' | 'cinematic';
  showDropShadow: boolean;
  showGlassmorphism: boolean;
  logoPosition: 'left' | 'right' | 'integrated';
  sponsorPlacement: 'top' | 'right' | 'integrated' | 'bottom';
  backgroundColor: string;
}

export type GraphicLifecycleStatus = 'QUEUED' | 'PLAYING' | 'COMPLETED' | 'CANCELLED';

export interface BroadcastActiveGraphic {
  id: string;
  type: BroadcastGraphicType;
  priority: number;
  startedAt: number;
  durationSeconds: number;
  source: 'AUTOPILOT' | 'MANUAL_OPERATOR';
  title?: string;
  subtitle?: string;
  status?: GraphicLifecycleStatus;
  sourceType?: 'AUTO' | 'MANUAL';
  eventId?: string;
  innings?: number;
  over?: number;
  ball?: number;
  playerId?: string;
  playerName?: string;
  playerImage?: string;
  teamId?: string;
  teamLogo?: string;
  createdAt?: number;
  data?: Record<string, any>;
}

export interface OperatorShortcut {
  key: string;
  label: string;
  graphicType: BroadcastGraphicType;
  action: 'SHOW_GRAPHIC' | 'TOGGLE_AUTOPILOT' | 'CLEAR_GRAPHIC' | 'SKIP_QUEUE' | 'REPLAY';
  description: string;
}

export interface BroadcastEvent {
  id: string;
  matchId: string;
  type: BroadcastEventType;
  title: string;
  description: string;
  timestamp: number;
  inningsNumber?: number;
  overNumber?: number;
  ballNumber?: number;
  source?: 'AUTO' | 'MANUAL' | 'MANUAL_REPLAY';
  data?: Record<string, any>;
}

export interface BroadcastBallRecord {
  ballNumber: number;
  text: string;
  runs: number;
  isWicket: boolean;
  isExtra: boolean;
  extraType?: string;
  isFour: boolean;
  isSix: boolean;
}

export interface BroadcastBatterState {
  id: string;
  name: string;
  photoUrl?: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  isOnStrike?: boolean;
  isOut?: boolean;
  dismissalNote?: string;
}

export interface BroadcastBowlerState {
  id: string;
  name: string;
  photoUrl?: string;
  overs: string;
  maidens: number;
  runs: number;
  runsConceded?: number;
  wickets: number;
  economy: number;
}

export interface BroadcastMatchState {
  matchId: string;
  boardId?: string;
  secureToken: string;
  broadcastStatus: BroadcastLifecycle;
  competitionId?: string;
  competitionName: string;
  matchTitle: string;
  venue: string;
  format: string;
  homeTeam: string;
  awayTeam: string;
  homeShortName: string;
  awayShortName: string;
  homeLogo?: string;
  awayLogo?: string;
  innings: number;
  battingTeamId: string;
  battingTeamName: string;
  battingTeamShort: string;
  battingTeamLogo?: string;
  bowlingTeamId: string;
  bowlingTeamName: string;
  bowlingTeamShort: string;
  bowlingTeamLogo?: string;
  runs: number;
  wickets: number;
  overs: string;
  legalBalls: number;
  totalOvers: number;
  currentRunRate: number;
  requiredRunRate?: number;
  target?: number;
  runsRequired?: number;
  ballsRemaining?: number;
  striker: BroadcastBatterState;
  nonStriker: BroadcastBatterState;
  bowler: BroadcastBowlerState;
  currentOverBalls: BroadcastBallRecord[];
  partnershipRuns: number;
  partnershipBalls: number;
  currentPartnershipBatters?: {
    batter1Name: string;
    batter1Runs: number;
    batter2Name: string;
    batter2Runs: number;
  };
  matchStatus: string;
  statusNote?: string;
  powerplayActive?: boolean;
  lastEvent?: BroadcastEvent;
  activeGraphic?: BroadcastActiveGraphic | null;
  timestamp: number;
}

export interface TournamentBroadcastSettings {
  defaultTemplateFamily?: BroadcastTemplateFamily;
  defaultColorVariationId?: string;
  defaultGraphicPack?: 'FULL_PROFESSIONAL' | 'COMPACT' | 'MINIMAL_STATIC';
  customColors?: {
    primaryColor?: string;
    secondaryColor?: string;
    accentColor?: string;
    textColor?: string;
    sponsorColor?: string;
  };
  boardLogo?: string;
  tournamentLogo?: string;
  teamLogoOverride?: Record<string, string>;
  sponsorLogo?: string;
}

export interface BoardBroadcastSettings {
  defaultTemplateFamily?: BroadcastTemplateFamily;
  defaultColorVariationId?: string;
  defaultGraphicPack?: 'FULL_PROFESSIONAL' | 'COMPACT' | 'MINIMAL_STATIC';
  customColors?: {
    primaryColor?: string;
    secondaryColor?: string;
    accentColor?: string;
    textColor?: string;
    sponsorColor?: string;
  };
  boardLogo?: string;
}

export interface BroadcastOverlayConfig {
  enabled: boolean;
  token: string;
  lifecycleStatus?: BroadcastLifecycle;
  layoutStyle?: 'lower_third' | 'top_bar' | 'compact_bug' | 'premium' | 'minimal' | 'vertical_safe' | 'ticker' | 'scorebar' | string;
  broadcastPackageId?: string;
  tickerDesignId?: 'world_cup_apex' | 'sky_razor_light' | 'emerald_stadium_pro' | 'royal_gold_elite' | 'firestorm_t20' | 'monaco_glass_minimal';
  tickerPlayStyle?: 'kinetic_slice' | 'shockwave_slam' | 'broadcast_curtain' | 'cinema_flip' | 'power_rise' | 'glass_glide';
  scoreNumberStyle?: 'frosted_glass' | 'split_flap' | 'neon_kinetic' | 'editorial_mono' | 'metallic_chrome';
  autoLogoColors?: boolean;
  theme?: 'transparent' | 'dark_broadcast' | 'chroma_green' | BroadcastTemplateFamily | string;
  templateId?: string;
  templateFamily?: BroadcastTemplateFamily;
  templateSource?: 'tournament_default' | 'board_default' | 'custom_template';
  selectedColorVariationId?: string;
  colorVariationId?: string;
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  textColor?: string;
  sponsorColor?: string;
  borderRadius?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | 'full';
  boardLogo?: string;
  tournamentLogo?: string;
  sponsorLogoOverride?: string;
  formatProfile?: BroadcastFormatProfile;
  autopilotEnabled?: boolean;
  customTitle?: string;
  showSponsor?: boolean;
  sponsorName?: string;
  sponsorLogo?: string;
  sponsors?: BroadcastSponsor[];
  showStriker?: boolean;
  showBowler?: boolean;
  showRecentBalls?: boolean;
  showRunRates?: boolean;
  showTarget?: boolean;
  scale?: number; // 0.8 - 1.2
  opacity?: number; // 0.5 - 1.0
  createdAt?: string;
  updatedAt?: string;
}
