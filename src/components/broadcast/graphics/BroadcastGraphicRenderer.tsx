import React from 'react';
import {
  BroadcastMatchState,
  BroadcastOverlayConfig,
  BroadcastGraphicType,
  BroadcastTemplateConfig,
} from '../../../types';
import { broadcastTemplateRegistry } from '../../../services/broadcastTemplateRegistry';
import { BoardOfficialGraphic } from './BoardOfficialGraphics';
import { LiveAdBroadcastGraphic } from './LiveAdBroadcastGraphic';
import { InternationalTickerSuite } from './InternationalTickerSuite';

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

  const activeSponsors = overlayConfig?.sponsors || [];
  const scorebugSponsor = activeSponsors.find((s) => s.slots.includes('scorebug_sponsor') && s.campaignActive);
  const boundarySponsor = activeSponsors.find((s) => s.slots.includes('boundary_sponsor') && s.campaignActive);
  const wicketSponsor = activeSponsors.find((s) => s.slots.includes('wicket_sponsor') && s.campaignActive);
  const milestoneSponsor = activeSponsors.find((s) => s.slots.includes('milestone_sponsor') && s.campaignActive);
  const relevantSponsor = milestoneSponsor || boundarySponsor || wicketSponsor || scorebugSponsor;

  const gTypeStr = (activeGraphic?.type || '') as string;

  // Keep Board Officials and Verified Commercial Ads functional via existing integrations
  if (activeGraphic && gTypeStr.startsWith('OFFICIAL_')) {
    const resolvedDef = broadcastTemplateRegistry.resolveActiveTemplate(overlayConfig, null, null);
    const template: BroadcastTemplateConfig = {
      ...resolvedDef,
      id: resolvedDef.templateId,
      name: resolvedDef.templateName,
      fontFamily: 'display',
      animationSpeed: 'normal',
      showDropShadow: true,
      showGlassmorphism: true,
      logoPosition: 'left',
      sponsorPlacement: 'integrated',
      backgroundColor: resolvedDef.colorVariations[0]?.backgroundColor || '#0F172A',
    };
    return (
      <BoardOfficialGraphic
        type={activeGraphic.type}
        matchState={matchState}
        activeGraphic={activeGraphic}
        template={template}
        sponsor={relevantSponsor}
      />
    );
  }

  if (
    activeGraphic &&
    (gTypeStr === 'SPONSOR_BRAND_TAKEOVER' ||
      gTypeStr === 'LIVE_AD_STRAP' ||
      gTypeStr === 'LIVE_AD' ||
      gTypeStr === 'LIVE_AD_TAKEOVER' ||
      (activeGraphic.data?.isVerifiedAd &&
        (gTypeStr === 'SPONSOR_GRAPHIC' || gTypeStr === 'SPONSOR_SPOTLIGHT')))
  ) {
    const resolvedDef = broadcastTemplateRegistry.resolveActiveTemplate(overlayConfig, null, null);
    const template: BroadcastTemplateConfig = {
      ...resolvedDef,
      id: resolvedDef.templateId,
      name: resolvedDef.templateName,
      fontFamily: 'display',
      animationSpeed: 'normal',
      showDropShadow: true,
      showGlassmorphism: true,
      logoPosition: 'left',
      sponsorPlacement: 'integrated',
      backgroundColor: resolvedDef.colorVariations[0]?.backgroundColor || '#0F172A',
    };
    return (
      <LiveAdBroadcastGraphic
        activeGraphic={activeGraphic}
        template={template}
        matchState={matchState}
      />
    );
  }

  // ALL scorebugs, tickers, boundaries (4/6), wickets, squads, and player records
  // now render exclusively through the new International Ticker Suite.
  return (
    <InternationalTickerSuite
      matchState={matchState}
      overlayConfig={overlayConfig}
      activeGraphic={activeGraphic}
      sponsor={relevantSponsor}
    />
  );
};
