import React from 'react';
import {
  BroadcastMatchState,
  BroadcastOverlayConfig,
  BroadcastGraphicType,
  BroadcastTemplateConfig,
} from '../../../types';
import { broadcastTemplateRegistry } from '../../../services/broadcastTemplateRegistry';
import { resolveBroadcastPackage } from '../../../services/broadcastPackageRegistry';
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

  const activePackage = resolveBroadcastPackage(overlayConfig);
  const activeSponsors = overlayConfig?.sponsors || [];
  const scorebugSponsor = activeSponsors.find((s) => s.slots.includes('scorebug_sponsor') && s.campaignActive);
  const boundarySponsor = activeSponsors.find((s) => s.slots.includes('boundary_sponsor') && s.campaignActive);
  const wicketSponsor = activeSponsors.find((s) => s.slots.includes('wicket_sponsor') && s.campaignActive);
  const milestoneSponsor = activeSponsors.find((s) => s.slots.includes('milestone_sponsor') && s.campaignActive);
  const relevantSponsor = milestoneSponsor || boundarySponsor || wicketSponsor || scorebugSponsor;

  const gTypeStr = (activeGraphic?.type || '') as string;

  const wrapWithPackageMotion = (node: React.ReactNode) => (
    <div
      key={activePackage.id}
      data-bc-pkg={activePackage.id}
      className="pointer-events-none absolute inset-0"
    >
      {node}
    </div>
  );

  // Board Officials & Award Presenter — themed to the active Broadcast Package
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
    return wrapWithPackageMotion(
      <BoardOfficialGraphic
        type={activeGraphic.type}
        matchState={matchState}
        activeGraphic={activeGraphic}
        template={template}
        sponsor={relevantSponsor}
        broadcastPackage={activePackage}
      />
    );
  }

  // Sponsor Cards & Verified Commercial Ads — themed to the active Broadcast Package
  if (
    activeGraphic &&
    (gTypeStr === 'SPONSOR_BRAND_TAKEOVER' ||
      gTypeStr === 'LIVE_AD_STRAP' ||
      gTypeStr === 'LIVE_AD' ||
      gTypeStr === 'LIVE_AD_TAKEOVER' ||
      gTypeStr === 'SPONSOR_GRAPHIC' ||
      gTypeStr === 'SPONSOR_SPOTLIGHT')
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
    return wrapWithPackageMotion(
      <LiveAdBroadcastGraphic
        activeGraphic={activeGraphic}
        template={template}
        matchState={matchState}
        sponsor={relevantSponsor}
        broadcastPackage={activePackage}
      />
    );
  }

  // ALL scorebugs, tickers, boundaries (4/6), wickets, hat-tricks, DRS, over summary,
  // 50/100 milestones, full scorecard, target/RRR, VS matchup, squads, records & app brand
  // render through the International Ticker Suite with the active Broadcast Package.
  return wrapWithPackageMotion(
    <InternationalTickerSuite
      matchState={matchState}
      overlayConfig={overlayConfig}
      activeGraphic={activeGraphic}
      sponsor={relevantSponsor}
    />
  );
};
