import React from 'react';
import {
  BroadcastMatchState,
  BroadcastOverlayConfig,
  BroadcastGraphicType,
  BroadcastTemplateConfig,
} from '../../../types';
import { broadcastTemplateRegistry } from '../../../services/broadcastTemplateRegistry';
import {
  StandardScorebug,
  CompactScorebug,
  PremiumScorebug,
  MinimalScorebug,
  VerticalSafeScorebug,
  TopBarScorebug,
  WideScorebug,
  ChaseScorebug,
  TeamVsTeamScorebug,
  MatchStatusScorebug,
  InternationalModernScorebug,
  StyleA_CompactHorizontalScorebug,
  StyleB_PremiumLayeredScorebug,
  StyleC_MinimalModernScorebug,
  StyleD_TeamColourScorebug,
  StyleE_DarkStadiumScorebug,
  StyleF_TournamentSponsorScorebug,
} from './ScorebugVariations';
import {
  WicketGraphic,
  BoundaryGraphic,
  StreakSixesGraphic,
  HatTrickGraphic,
  BatterGraphic,
  BowlerGraphic,
  PartnershipGraphic,
  OverSummaryGraphic,
  MatchSituationGraphic,
  InningsBreakGraphic,
  MatchResultGraphic,
  TossAndTeamGraphic,
  ReviewAndDelayGraphic,
  LeagueVersusMatchupGraphic,
  ExtrasGraphic,
  MilestoneCelebrationGraphic,
} from './FullscreenAndLowerThirdGraphics';
import {
  InningsBestBowlerGraphic,
  FeaturedBatterGraphic,
  Top5BattersGraphic,
  OverEndPerformanceGraphic,
  BoardPerformanceGraphic,
} from './PerformanceGraphicsPack';
import { ExpandedBroadcastGraphic } from './ExpandedGraphicPacks';
import { BoardOfficialGraphic } from './BoardOfficialGraphics';
import { TournamentAndTeamGraphic } from './TournamentAndTeamGraphics';
import {
  TournamentTop2BattersGraphic,
  TournamentTop2BowlersGraphic,
} from './TournamentTopPerformersGraphics';
import { LiveAdBroadcastGraphic } from './LiveAdBroadcastGraphic';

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

  // If a temporary broadcast event / graphic is active:
  if (activeGraphic && !activeGraphic.type.startsWith('SCOREBUG')) {
    switch (activeGraphic.type) {
      case 'WICKET':
        return (
          <WicketGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={wicketSponsor}
          />
        );
      case 'FOUR':
      case 'BOUNDARY_FOUR':
        return (
          <BoundaryGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={boundarySponsor}
            isSix={false}
          />
        );
      case 'SIX':
      case 'BOUNDARY_SIX':
        return (
          <BoundaryGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={boundarySponsor}
            isSix={true}
          />
        );
      case 'NO_BALL':
      case 'EXTRA_NO_BALL':
        return (
          <ExtrasGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={milestoneSponsor}
            extraKind="no_ball"
          />
        );
      case 'WIDE':
      case 'EXTRA_WIDE':
        return (
          <ExtrasGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={milestoneSponsor}
            extraKind="wide"
          />
        );
      case 'FREE_HIT':
        return (
          <ExtrasGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={milestoneSponsor}
            extraKind="free_hit"
          />
        );
      case 'FIFTY':
        return (
          <MilestoneCelebrationGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={milestoneSponsor}
            milestoneKind="fifty"
          />
        );
      case 'CENTURY':
        return (
          <MilestoneCelebrationGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={milestoneSponsor}
            milestoneKind="century"
          />
        );
      case 'FIVE_WICKETS':
      case 'BOWLER_FIVE_WICKETS':
        return (
          <MilestoneCelebrationGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={milestoneSponsor}
            milestoneKind="five_wickets"
          />
        );
      case 'MILESTONE':
        return (
          <MilestoneCelebrationGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={milestoneSponsor}
            milestoneKind="generic"
          />
        );
      case 'THREE_SIXES_STREAK':
        return (
          <StreakSixesGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={boundarySponsor}
            streakCount={3}
          />
        );
      case 'FIVE_SIXES_STREAK':
        return (
          <StreakSixesGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={boundarySponsor}
            streakCount={5}
          />
        );
      case 'SIX_SIXES_STREAK':
        return (
          <StreakSixesGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={boundarySponsor}
            streakCount={6}
          />
        );
      case 'HAT_TRICK':
        return (
          <HatTrickGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={wicketSponsor}
          />
        );
      case 'BATTER_UPDATE':
      case 'BATTER_MILESTONE':
      case 'BATTER_OUT':
        return (
          <BatterGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={milestoneSponsor}
          />
        );
      case 'BOWLER_SPELL':
      case 'BOWLER_MILESTONE':
        return (
          <BowlerGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={milestoneSponsor}
          />
        );
      case 'PARTNERSHIP':
        return (
          <PartnershipGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={milestoneSponsor}
          />
        );
      case 'END_OF_OVER':
      case 'OVER_SUMMARY':
        return (
          <OverSummaryGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
          />
        );
      case 'TARGET':
      case 'MATCH_SITUATION':
      case 'PROJECTED_SCORE':
        return (
          <MatchSituationGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
          />
        );
      case 'INNINGS_BREAK':
        return (
          <InningsBreakGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
          />
        );
      case 'MATCH_RESULT':
      case 'MATCH_SUMMARY':
        return (
          <MatchResultGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
          />
        );
      case 'TOSS':
      case 'PLAYING_XI':
      case 'TEAM_SHEET':
        return (
          <TossAndTeamGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
          />
        );
      case 'MATCHUP_VERSUS_LEAGUE':
        return (
          <LeagueVersusMatchupGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={milestoneSponsor}
          />
        );
      case 'DRS_REVIEW':
      case 'DRINKS_BREAK':
      case 'RAIN_DELAY':
        return (
          <ReviewAndDelayGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
          />
        );
      case 'INNINGS_BEST_BOWLER':
      case 'BEST_BOWLER':
        return (
          <InningsBestBowlerGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={milestoneSponsor}
          />
        );
      case 'TOP_SCORER':
        return (
          <FeaturedBatterGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={milestoneSponsor}
          />
        );
      case 'TOP_5_BATTERS':
        return (
          <Top5BattersGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={milestoneSponsor}
          />
        );
      case 'BATTER_30_PLUS':
      case 'BOWLER_3_WICKETS':
        return (
          <OverEndPerformanceGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={milestoneSponsor}
          />
        );
      case 'BOARD_TOP_PERFORMER':
      case 'BOARD_TOP_BATTERS':
      case 'BOARD_TOP_BOWLERS':
      case 'BOARD_TOP_KEEPERS':
        return (
          <BoardPerformanceGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={milestoneSponsor}
          />
        );
      case 'OFFICIAL_PRESIDENT':
      case 'OFFICIAL_CHAIRMAN':
      case 'OFFICIAL_GENERAL_SECRETARY':
      case 'OFFICIAL_VICE_PRESIDENT':
      case 'OFFICIAL_TREASURER':
      case 'OFFICIAL_SELECTION_PANEL':
      case 'OFFICIAL_SCHEDULING_PANEL':
      case 'OFFICIAL_UMPIRES_PANEL':
      case 'OFFICIAL_DISCIPLINARY_PANEL':
      case 'OFFICIAL_TOURNAMENT_COMMITTEE':
      case 'OFFICIAL_CRICKET_COMMITTEE':
      case 'OFFICIAL_CHIEF_EXECUTIVE':
      case 'OFFICIAL_COMPETITION_DIRECTOR':
      case 'OFFICIAL_HEAD_OF_OFFICIALS':
      case 'OFFICIAL_EXECUTIVE_COMMITTEE':
      case 'OFFICIAL_FULL_LEADERSHIP':
      case 'OFFICIAL_COMMITTEE_MEMBERS':
      case 'OFFICIAL_MEDIA_MANAGER':
      case 'OFFICIAL_CRICKET_OPERATIONS':
      case 'OFFICIAL_EXECUTIVE_MEMBER':
      case 'OFFICIAL_DIGNITARY':
      case 'OFFICIAL_COMMITTEE_LINEUP':
      case 'OFFICIAL_PROFILE':
      case 'OFFICIAL_APPOINTMENT':
      case 'OFFICIAL_CEREMONY':
      case 'OFFICIAL_AWARD_PRESENTER':
        return (
          <BoardOfficialGraphic
            type={activeGraphic.type}
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={milestoneSponsor || scorebugSponsor}
          />
        );
      case 'TOURNAMENT_TOP_2_BATTERS':
      case 'TOURNAMENT_TOP_BATTERS':
      case 'TOURNAMENT_TOP_SCORER':
        return (
          <TournamentTop2BattersGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={milestoneSponsor || scorebugSponsor}
          />
        );
      case 'TOURNAMENT_TOP_2_BOWLERS':
      case 'TOURNAMENT_TOP_BOWLERS':
      case 'TOURNAMENT_TOP_WICKET_TAKER':
        return (
          <TournamentTop2BowlersGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={milestoneSponsor || scorebugSponsor}
          />
        );
      case 'TOURNAMENT_TOP_PERFORMERS':
        return activeGraphic.data?.performerType === 'bowlers' ? (
          <TournamentTop2BowlersGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={milestoneSponsor || scorebugSponsor}
          />
        ) : (
          <TournamentTop2BattersGraphic
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={milestoneSponsor || scorebugSponsor}
          />
        );
      case 'POINTS_TABLE':
      case 'TOURNAMENT_POINTS_TABLE':
      case 'POOL_POINTS_TABLE':
      case 'POOL_A_POINTS_TABLE':
      case 'POOL_B_POINTS_TABLE':
      case 'KNOCKOUT_BRACKET':
      case 'PLAYER_PROFILE':
      case 'PLAYER_RECORD':
      case 'PLAYER_CAREER':
      case 'SPONSOR_BRAND_TAKEOVER':
      case 'LIVE_AD_STRAP':
      case 'LIVE_AD':
      case 'LIVE_AD_TAKEOVER':
        return (
          <LiveAdBroadcastGraphic
            activeGraphic={activeGraphic}
            template={template}
            matchState={matchState}
          />
        );
      case 'SPONSOR_GRAPHIC':
      case 'SPONSOR_SPOTLIGHT':
        // If it's a verified live advertiser campaign, render with LiveAdBroadcastGraphic
        if (activeGraphic.data?.isVerifiedAd || activeGraphic.data?.campaignId) {
          return (
            <LiveAdBroadcastGraphic
              activeGraphic={activeGraphic}
              template={template}
              matchState={matchState}
            />
          );
        }
        return (
          <TournamentAndTeamGraphic
            type={activeGraphic.type}
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={milestoneSponsor || scorebugSponsor}
          />
        );
      default:
        // Render via ExpandedBroadcastGraphic for all 90+ specialized catalog items
        return (
          <ExpandedBroadcastGraphic
            type={activeGraphic.type}
            matchState={matchState}
            activeGraphic={activeGraphic}
            template={template}
            sponsor={milestoneSponsor || scorebugSponsor}
          />
        );
    }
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

  if (layout === 'compact_bug' || scorebugType === 'SCOREBUG_COMPACT') {
    return (
      <CompactScorebug
        matchState={matchState}
        overlayConfig={overlayConfig}
        template={template}
        activeSponsor={scorebugSponsor}
      />
    );
  }

  if (layout === 'premium' || scorebugType === 'SCOREBUG_PREMIUM') {
    return (
      <PremiumScorebug
        matchState={matchState}
        overlayConfig={overlayConfig}
        template={template}
        activeSponsor={scorebugSponsor}
      />
    );
  }

  if (layout === 'minimal' || scorebugType === 'SCOREBUG_MINIMAL') {
    return (
      <MinimalScorebug
        matchState={matchState}
        overlayConfig={overlayConfig}
        template={template}
        activeSponsor={scorebugSponsor}
      />
    );
  }

  if (layout === 'vertical_safe' || scorebugType === 'SCOREBUG_VERTICAL_SAFE') {
    return (
      <VerticalSafeScorebug
        matchState={matchState}
        overlayConfig={overlayConfig}
        template={template}
        activeSponsor={scorebugSponsor}
      />
    );
  }

  if (layout === 'top_bar' || scorebugType === 'SCOREBUG_TOP_BAR') {
    return (
      <TopBarScorebug
        matchState={matchState}
        overlayConfig={overlayConfig}
        template={template}
        activeSponsor={scorebugSponsor}
      />
    );
  }

  // Default: Standard Lower Third
  return (
    <StandardScorebug
      matchState={matchState}
      overlayConfig={overlayConfig}
      template={template}
      activeSponsor={scorebugSponsor}
    />
  );
};
