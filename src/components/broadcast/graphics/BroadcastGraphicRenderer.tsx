import React from 'react';
import {
  BroadcastMatchState,
  BroadcastOverlayConfig,
  BroadcastGraphicType,
  BroadcastTemplateConfig,
} from '../../../types';
import { broadcastTemplateRegistry } from '../../../services/broadcastTemplateRegistry';
import { CricSphereScorebug } from './CricSphereScorebug';
import { CricSphereEventGraphic } from './CricSphereEventGraphics';
import { CricSphereScorecardGraphic } from './CricSphereScorecardGraphics';
import { CricSphereTeamAndMatchGraphic } from './CricSphereTeamAndMatchGraphics';
import { BoardOfficialGraphic } from './BoardOfficialGraphics';
import { LiveAdBroadcastGraphic } from './LiveAdBroadcastGraphic';
import {
  StyleA_CompactHorizontalScorebug,
  StyleB_PremiumLayeredScorebug,
  StyleC_MinimalModernScorebug,
  StyleD_TeamColourScorebug,
  StyleE_DarkStadiumScorebug,
  StyleF_TournamentSponsorScorebug,
  InternationalModernScorebug,
  WideScorebug,
  ChaseScorebug,
  TeamVsTeamScorebug,
  MatchStatusScorebug,
  CompactScorebug,
  PremiumScorebug,
  MinimalScorebug,
  VerticalSafeScorebug,
  TopBarScorebug,
  StandardScorebug,
} from './ScorebugVariations';

interface BroadcastGraphicRendererProps {
  matchState: BroadcastMatchState;
  overlayConfig?: BroadcastOverlayConfig;
  forcedGraphicType?: BroadcastGraphicType;
}

export const BroadcastGraphicRenderer: React.FC<BroadcastGraphicRendererProps> = ({
  matchState,
  overlayConfig,
  forcedGraphicType,
}) => {
  // Resolve active template dynamically via registry
  const resolvedDef = broadcastTemplateRegistry.resolveActiveTemplate(overlayConfig, null, null);

  const template: BroadcastTemplateConfig = {
    ...resolvedDef,
    id: resolvedDef.templateId,
    name: resolvedDef.templateName,
    fontFamily:
      resolvedDef.typography === 'headline' || resolvedDef.typography === 'display'
        ? 'display'
        : resolvedDef.typography === 'mono'
        ? 'mono'
        : 'sans',
    animationSpeed:
      resolvedDef.animationStyle === 'fast'
        ? 'fast'
        : resolvedDef.animationStyle === 'cinematic'
        ? 'cinematic'
        : 'normal',
    showDropShadow: true,
    showGlassmorphism: resolvedDef.scorebugStyle === 'glass_capsule' || resolvedDef.category === 'PREMIUM_ELITE',
    logoPosition: 'left',
    sponsorPlacement:
      resolvedDef.sponsorStyle === 'top_crown'
        ? 'top'
        : resolvedDef.sponsorStyle === 'bottom_badge'
        ? 'bottom'
        : 'integrated',
    backgroundColor: resolvedDef.colorVariations[0]?.backgroundColor || '#0F172A',
  };

  // Active graphic decision: forced graphic has highest precedence (for live preview/testing),
  // followed by authoritative activeGraphic on matchState
  const activeGraphic = forcedGraphicType
    ? {
        id: 'forced_preview',
        type: forcedGraphicType,
        priority: 999,
        startedAt: Date.now(),
        durationSeconds: 999,
        source: 'MANUAL_OPERATOR' as const,
      }
    : matchState.activeGraphic;

  // Active sponsor matching
  const activeSponsors = overlayConfig?.sponsors || [];
  const scorebugSponsor = activeSponsors.find((s) => s.slots.includes('scorebug_sponsor') && s.campaignActive);
  const boundarySponsor = activeSponsors.find((s) => s.slots.includes('boundary_sponsor') && s.campaignActive);
  const wicketSponsor = activeSponsors.find((s) => s.slots.includes('wicket_sponsor') && s.campaignActive);
  const milestoneSponsor = activeSponsors.find((s) => s.slots.includes('milestone_sponsor') && s.campaignActive);
  const relevantSponsor = milestoneSponsor || boundarySponsor || wicketSponsor || scorebugSponsor;

  // If a temporary broadcast event / graphic is active:
  if (activeGraphic && !activeGraphic.type.startsWith('SCOREBUG')) {
    const graphicType = activeGraphic.type;
    const gTypeStr = graphicType as string;

    // 1. SCORECARDS & STATISTICAL SUMMARIES
    if (
      gTypeStr === 'BATTING_SCORECARD' ||
      gTypeStr === 'BOWLING_SCORECARD' ||
      gTypeStr === 'FULL_SCORECARD' ||
      gTypeStr === 'FULL_SCOREBOARD' ||
      gTypeStr === 'FALL_OF_WICKETS' ||
      gTypeStr === 'EXTRAS' ||
      gTypeStr === 'EXTRAS_BREAKDOWN' ||
      gTypeStr === 'INNINGS_SUMMARY' ||
      gTypeStr === 'MATCH_SUMMARY' ||
      gTypeStr === 'END_OF_MATCH' ||
      gTypeStr === 'BATTING_ANALYSIS' ||
      gTypeStr === 'BOWLING_ANALYSIS' ||
      gTypeStr === 'PLAYER_STATISTICS' ||
      gTypeStr === 'PLAYER_STATS' ||
      gTypeStr === 'PARTNERSHIP_CARD' ||
      gTypeStr === 'PARTNERSHIP_BREAKDOWN'
    ) {
      return (
        <CricSphereScorecardGraphic
          type={graphicType}
          matchState={matchState}
          activeGraphic={activeGraphic}
          template={template}
          sponsor={relevantSponsor}
        />
      );
    }

    // 2. MATCH INTRO, TEAMS, TOSS, OFFICIALS & TOURNAMENT STANDINGS
    if (
      gTypeStr === 'MATCH_INTRO' ||
      gTypeStr === 'MATCH_PREVIEW' ||
      gTypeStr === 'TEAM_A_VS_TEAM_B' ||
      gTypeStr === 'MATCHUP_VERSUS_LEAGUE' ||
      gTypeStr === 'TEAM_LOGOS' ||
      gTypeStr === 'TEAM_LINEUP' ||
      gTypeStr === 'TEAM_SHEET' ||
      gTypeStr === 'PLAYING_XI' ||
      gTypeStr === 'BATTING_XI' ||
      gTypeStr === 'BOWLING_XI' ||
      gTypeStr === 'SQUAD' ||
      gTypeStr === 'TEAM_SQUAD' ||
      gTypeStr === 'SQUAD_LINEUP' ||
      gTypeStr === 'TEAM_COMPARISON' ||
      gTypeStr === 'HEAD_TO_HEAD' ||
      gTypeStr === 'TOSS' ||
      gTypeStr === 'TOSS_RESULT' ||
      gTypeStr === 'OFFICIALS' ||
      gTypeStr === 'MATCH_OFFICIALS' ||
      gTypeStr === 'VENUE' ||
      gTypeStr === 'VENUE_CARD' ||
      gTypeStr === 'MATCH_INFORMATION' ||
      gTypeStr === 'MATCH_CONDITIONS' ||
      gTypeStr === 'TOURNAMENT_INTRO' ||
      gTypeStr === 'LEAGUE_INTRO' ||
      gTypeStr === 'POINTS_TABLE' ||
      gTypeStr === 'TOURNAMENT_POINTS_TABLE' ||
      gTypeStr === 'STANDINGS' ||
      gTypeStr === 'NRR_ANALYSIS' ||
      gTypeStr === 'NET_RUN_RATE' ||
      gTypeStr === 'UPCOMING_MATCHES' ||
      gTypeStr === 'UPCOMING_MATCH' ||
      gTypeStr === 'TOURNAMENT_RESULTS' ||
      gTypeStr === 'RESULTS_ROUNDUP' ||
      gTypeStr === 'PLAYER_LEADERBOARD' ||
      gTypeStr === 'TEAM_LEADERBOARD' ||
      gTypeStr === 'QUALIFICATION_STATUS' ||
      gTypeStr === 'SEMI_FINAL_MATCHUP' ||
      gTypeStr === 'FINAL_MATCHUP' ||
      gTypeStr === 'CHAMPION_CELEBRATION' ||
      gTypeStr === 'CHAMPIONS_CUP'
    ) {
      return (
        <CricSphereTeamAndMatchGraphic
          type={graphicType}
          matchState={matchState}
          activeGraphic={activeGraphic}
          template={template}
          sponsor={relevantSponsor}
        />
      );
    }

    // 3. BOARD OFFICIALS PROFILES
    if (gTypeStr.startsWith('OFFICIAL_')) {
      return (
        <BoardOfficialGraphic
          type={graphicType}
          matchState={matchState}
          activeGraphic={activeGraphic}
          template={template}
          sponsor={relevantSponsor}
        />
      );
    }

    // 4. VERIFIED COMMERCIAL AD STRAPS & BRAND TAKEOVERS
    if (
      gTypeStr === 'SPONSOR_BRAND_TAKEOVER' ||
      gTypeStr === 'LIVE_AD_STRAP' ||
      gTypeStr === 'LIVE_AD' ||
      gTypeStr === 'LIVE_AD_TAKEOVER' ||
      (activeGraphic.data?.isVerifiedAd && (gTypeStr === 'SPONSOR_GRAPHIC' || gTypeStr === 'SPONSOR_SPOTLIGHT'))
    ) {
      return (
        <LiveAdBroadcastGraphic
          activeGraphic={activeGraphic}
          template={template}
          matchState={matchState}
        />
      );
    }

    // 5. UNIFIED EVENT GRAPHIC: BOUNDARIES, WICKETS, MILESTONES, PARTNERSHIPS, INNINGS, MATCH RESULTS, LIVE SCORE LOWER-THIRDS & SPONSORS
    return (
      <CricSphereEventGraphic
        type={graphicType}
        matchState={matchState}
        activeGraphic={activeGraphic}
        template={template}
        sponsor={relevantSponsor}
      />
    );
  }

  // Baseline Scorebug variations
  const layout = overlayConfig?.layoutStyle || 'lower_third';
  const scorebugType = activeGraphic?.type;
  const scorebugComposition = (overlayConfig as any)?.scorebugComposition;

  // CricSphere Professional Scorebug Compositions (Styles A - F)
  if (scorebugComposition === 'STYLE_A' || scorebugType === 'SCOREBUG_STYLE_A' as any) {
    return (
      <StyleA_CompactHorizontalScorebug
        matchState={matchState}
        overlayConfig={overlayConfig}
        template={template}
        activeSponsor={scorebugSponsor}
      />
    );
  }

  if (scorebugComposition === 'STYLE_B' || scorebugType === 'SCOREBUG_STYLE_B' as any) {
    return (
      <StyleB_PremiumLayeredScorebug
        matchState={matchState}
        overlayConfig={overlayConfig}
        template={template}
        activeSponsor={scorebugSponsor}
      />
    );
  }

  if (scorebugComposition === 'STYLE_C' || scorebugType === 'SCOREBUG_STYLE_C' as any) {
    return (
      <StyleC_MinimalModernScorebug
        matchState={matchState}
        overlayConfig={overlayConfig}
        template={template}
        activeSponsor={scorebugSponsor}
      />
    );
  }

  if (scorebugComposition === 'STYLE_D' || scorebugType === 'SCOREBUG_STYLE_D' as any) {
    return (
      <StyleD_TeamColourScorebug
        matchState={matchState}
        overlayConfig={overlayConfig}
        template={template}
        activeSponsor={scorebugSponsor}
      />
    );
  }

  if (scorebugComposition === 'STYLE_E' || scorebugType === 'SCOREBUG_STYLE_E' as any) {
    return (
      <StyleE_DarkStadiumScorebug
        matchState={matchState}
        overlayConfig={overlayConfig}
        template={template}
        activeSponsor={scorebugSponsor}
      />
    );
  }

  if (scorebugComposition === 'STYLE_F' || scorebugType === 'SCOREBUG_STYLE_F' as any) {
    return (
      <StyleF_TournamentSponsorScorebug
        matchState={matchState}
        overlayConfig={overlayConfig}
        template={template}
        activeSponsor={scorebugSponsor}
      />
    );
  }

  const isInternationalFamily =
    template.family.startsWith('intl_') ||
    template.family === 'international_modern' ||
    template.family === 'international' ||
    (template.id && template.id.startsWith('tpl_intl_')) ||
    (template.templateId && template.templateId.startsWith('tpl_intl_'));

  if (
    scorebugType === 'SCOREBUG_INTERNATIONAL_MODERN' ||
    isInternationalFamily
  ) {
    return (
      <InternationalModernScorebug
        matchState={matchState}
        overlayConfig={overlayConfig}
        template={template}
        activeSponsor={scorebugSponsor}
      />
    );
  }

  if (scorebugType === 'SCOREBUG_WIDE') {
    return (
      <WideScorebug
        matchState={matchState}
        overlayConfig={overlayConfig}
        template={template}
        activeSponsor={scorebugSponsor}
      />
    );
  }

  if (scorebugType === 'SCOREBUG_CHASE') {
    return (
      <ChaseScorebug
        matchState={matchState}
        overlayConfig={overlayConfig}
        template={template}
        activeSponsor={scorebugSponsor}
      />
    );
  }

  if (scorebugType === 'SCOREBUG_TEAM_VS_TEAM') {
    return (
      <TeamVsTeamScorebug
        matchState={matchState}
        overlayConfig={overlayConfig}
        template={template}
        activeSponsor={scorebugSponsor}
      />
    );
  }

  if (scorebugType === 'SCOREBUG_MATCH_STATUS') {
    return (
      <MatchStatusScorebug
        matchState={matchState}
        overlayConfig={overlayConfig}
        template={template}
        activeSponsor={scorebugSponsor}
      />
    );
  }

  const layoutStr = layout as string;
  if (layoutStr === 'compact_bug' || layoutStr === 'compact' || scorebugType === 'SCOREBUG_COMPACT') {
    return (
      <CricSphereScorebug
        matchState={matchState}
        overlayConfig={overlayConfig}
        template={template}
        activeSponsor={scorebugSponsor}
        layoutVariant="compact"
      />
    );
  }

  if (layoutStr === 'top_bar' || layoutStr === 'scorebar' || scorebugType === 'SCOREBUG_TOP_BAR') {
    return (
      <CricSphereScorebug
        matchState={matchState}
        overlayConfig={overlayConfig}
        template={template}
        activeSponsor={scorebugSponsor}
        layoutVariant="scorebar"
      />
    );
  }

  if (layoutStr === 'ticker' || scorebugType === 'SCOREBUG_BOTTOM_TICKER') {
    return (
      <CricSphereScorebug
        matchState={matchState}
        overlayConfig={overlayConfig}
        template={template}
        activeSponsor={scorebugSponsor}
        layoutVariant="ticker"
      />
    );
  }

  // Default: Unified CricSphere Main Lower Third Scorebug
  return (
    <CricSphereScorebug
      matchState={matchState}
      overlayConfig={overlayConfig}
      template={template}
      activeSponsor={scorebugSponsor}
      layoutVariant="main"
    />
  );
};
