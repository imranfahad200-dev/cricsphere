import React from 'react';
import {
  BroadcastActiveGraphic,
  BroadcastTemplateConfig,
  BroadcastMatchState,
  BroadcastSponsor,
} from '../../../types';
import {
  Sparkles,
  Phone,
  MapPin,
  Tag,
  Megaphone,
  Radio,
} from 'lucide-react';
import {
  BroadcastPackageTheme,
  getBroadcastPackage,
} from '../../../services/broadcastPackageRegistry';

interface LiveAdBroadcastGraphicProps {
  activeGraphic: BroadcastActiveGraphic;
  template?: BroadcastTemplateConfig;
  matchState?: BroadcastMatchState;
  sponsor?: BroadcastSponsor | null;
  broadcastPackage?: BroadcastPackageTheme;
}

/**
 * LiveAdBroadcastGraphic
 * Transparent, high-contrast, modernly animated broadcast commercial graphics.
 * Supports:
 * - OVER_BREAK_SPOTLIGHT (floating dual-zone transparent glass spotlight)
 * - SCOREBOARD_SIDE_BANNER (compact floating glass side badge)
 * - SCOREBUG_LOWER_STRAP / MILESTONE_CONGRATS (sleek translucent lower-third strap)
 */
export const LiveAdBroadcastGraphic: React.FC<LiveAdBroadcastGraphicProps> = ({
  activeGraphic,
  sponsor,
  matchState,
  broadcastPackage,
}) => {
  const pkg = broadcastPackage || getBroadcastPackage();
  const gt = pkg.graphicsTheme;
  const copy = pkg.copy;
  const data = activeGraphic.data || {};

  const businessName = data.businessName || sponsor?.name || activeGraphic.title || `${matchState?.competitionName || 'Match'} Partner`;
  const headline = data.headline || activeGraphic.subtitle || `${pkg.name} · Official Broadcast Sponsor`;
  const offerText = data.offerText?.trim();
  const contactNumber = data.contactNumber?.trim();
  const location = data.location?.trim();
  const imageUrl = data.imageUrl || data.bannerUrl || data.logoUrl || sponsor?.logoUrl;
  const placement = data.placement || 'SCOREBUG_LOWER_STRAP';
  const purposeLabel =
    data.purpose === 'PERSONAL'
      ? 'WISH & GREETING'
      : data.purpose === 'SPECIAL_OFFER'
      ? 'SPECIAL OFFER'
      : data.purpose === 'CRICKET'
      ? 'TEAM PARTNER'
      : copy.sponsorLabel;

  const primaryColor = data.themeColor || gt.sponsorAccentA;
  const accentColor = data.accentColor || gt.sponsorAccentB;
  const ts = gt.textShadow;

  // =========================================================================
  // 1. OVER BREAK SPOTLIGHT (Transparent Floating Broadcast Showcase)
  // =========================================================================
  if (placement === 'OVER_BREAK_SPOTLIGHT' || activeGraphic.type === 'SPONSOR_SPOTLIGHT') {
    return (
      <div className="w-full flex items-center justify-center px-3 py-2 select-none font-sans pointer-events-none">
        <div className="relative w-full max-w-2xl flex flex-col sm:flex-row items-center gap-4 sm:gap-6 live-ad-spotlight-enter">
          {/* SEPARATE VISUAL / LOGO STAGE */}
          <div className="relative shrink-0 live-ad-logo-pop">
            {imageUrl ? (
              <div
                className={`relative w-24 h-24 sm:w-28 sm:h-28 overflow-hidden backdrop-blur-md shadow-2xl p-1.5 ${gt.borderRadiusClass}`}
                style={{
                  background: gt.sponsorGradient,
                  border: `2px solid ${gt.sponsorBorder}`,
                }}
              >
                <img
                  src={imageUrl}
                  alt={businessName}
                  className="w-full h-full object-contain rounded-xl"
                />
              </div>
            ) : (
              <div
                className={`relative w-24 h-24 sm:w-28 sm:h-28 backdrop-blur-md flex flex-col items-center justify-center gap-1.5 shadow-2xl ${gt.borderRadiusClass}`}
                style={{
                  background: gt.sponsorGradient,
                  border: `2px solid ${gt.sponsorBorder}`,
                }}
              >
                <Megaphone className="w-9 h-9" style={{ color: primaryColor }} />
                <span className="text-[9px] font-black tracking-widest uppercase" style={{ color: gt.textPrimary }}>
                  {pkg.code}
                </span>
              </div>
            )}
          </div>

          {/* PACKAGE-THEMED GLASS CONTENT PANEL */}
          <div
            className={`relative flex-1 min-w-0 w-full overflow-hidden backdrop-blur-md px-5 py-4 sm:px-6 sm:py-5 ${gt.borderRadiusClass}`}
            style={{
              background: gt.sponsorGradient,
              clipPath: gt.clipPath,
              border: `1.5px solid ${gt.sponsorBorder}`,
              boxShadow: gt.shadow,
              color: gt.textPrimary,
            }}
          >
            <div className="absolute top-0 inset-x-0 h-[3px]" style={{ background: gt.beamGradient }} />
            <div
              className="absolute inset-y-0 w-24 pointer-events-none live-ad-sheen"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.28), transparent)',
              }}
            />

            <div className="relative z-10 text-center sm:text-left space-y-2">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 text-[10px] font-black uppercase ${gt.kickerTracking}`}
                  style={{ color: primaryColor, textShadow: ts }}
                >
                  <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: accentColor }} />
                  <span>{purposeLabel}</span>
                </span>
                {location && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold" style={{ color: gt.textMuted }}>
                    <MapPin className="w-3 h-3" style={{ color: accentColor }} />
                    <span>{location}</span>
                  </span>
                )}
              </div>

              <h2
                className={`text-xl sm:text-3xl leading-tight ${gt.headingFontClass}`}
                style={{ color: gt.textPrimary, textShadow: ts }}
              >
                {businessName}
              </h2>

              <p
                className="text-sm sm:text-base font-extrabold leading-snug"
                style={{ color: accentColor, textShadow: ts }}
              >
                {headline}
              </p>

              {(offerText || contactNumber) && (
                <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  {offerText && (
                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-extrabold backdrop-blur-sm"
                      style={{
                        background: gt.isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.12)',
                        border: `1px solid ${gt.dividerColor}`,
                        color: gt.textPrimary,
                      }}
                    >
                      <Tag className="w-3.5 h-3.5 shrink-0" style={{ color: primaryColor }} />
                      <span className="truncate max-w-[260px]">{offerText}</span>
                    </span>
                  )}
                  {contactNumber && (
                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-mono font-black backdrop-blur-sm"
                      style={{
                        background: gt.isLight ? 'rgba(15,23,42,0.08)' : 'rgba(6, 78, 59, 0.5)',
                        border: `1px solid ${gt.accentA}`,
                        color: gt.textPrimary,
                      }}
                    >
                      <Phone className="w-3.5 h-3.5 shrink-0" style={{ color: gt.accentA }} />
                      <span>{contactNumber}</span>
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. SIDE CORNER BANNER (Compact Transparent Floating Badge)
  // =========================================================================
  if (placement === 'SCOREBOARD_SIDE_BANNER') {
    return (
      <div className="w-full flex justify-end px-3 py-2 select-none font-sans pointer-events-none">
        <div
          className={`relative w-full max-w-sm overflow-hidden backdrop-blur-md p-3.5 live-ad-strap-enter ${gt.borderRadiusClass}`}
          style={{
            background: gt.sponsorGradient,
            clipPath: gt.clipPath,
            border: `1.5px solid ${gt.sponsorBorder}`,
            boxShadow: gt.shadow,
            color: gt.textPrimary,
          }}
        >
          <div className="relative z-10 flex items-center gap-3">
            <div className="shrink-0 live-ad-logo-pop">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={businessName}
                  className="w-12 h-12 rounded-xl object-contain"
                  style={{ border: `1.5px solid ${gt.sponsorBorder}` }}
                />
              ) : (
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center"
                  style={{
                    background: gt.ribbonBg,
                    border: `1.5px solid ${gt.sponsorBorder}`,
                  }}
                >
                  <Sparkles className="w-5 h-5" style={{ color: primaryColor }} />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="text-[9px] font-black uppercase tracking-widest" style={{ color: primaryColor }}>
                {purposeLabel}
              </div>
              <div className={`text-sm truncate ${gt.headingFontClass}`} style={{ color: gt.textPrimary, textShadow: ts }}>
                {businessName}
              </div>
              <div className="text-[11px] font-bold truncate" style={{ color: accentColor }}>
                {headline}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. LOWER-THIRD TICKER STRAP (Default — Ultra-Sleek Transparent Strip)
  // =========================================================================
  return (
    <div className="w-full max-w-4xl mx-auto px-2 py-1.5 select-none font-sans pointer-events-none">
      <div
        className={`relative w-full overflow-hidden backdrop-blur-md px-4 py-3 sm:px-5 sm:py-3.5 live-ad-strap-enter ${gt.borderRadiusClass}`}
        style={{
          background: gt.sponsorGradient,
          clipPath: gt.clipPath,
          border: `1.5px solid ${gt.sponsorBorder}`,
          boxShadow: gt.shadow,
          color: gt.textPrimary,
        }}
      >
        <div className="absolute top-0 inset-x-0 h-[3px]" style={{ background: gt.beamGradient }} />
        <div
          className="absolute inset-y-0 w-24 pointer-events-none live-ad-sheen"
          style={{
            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.26), transparent)',
          }}
        />

        <div className="relative z-10 flex items-center gap-3 sm:gap-4">
          <div className="shrink-0 live-ad-logo-pop">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={businessName}
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-contain"
                style={{ border: `1.5px solid ${gt.sponsorBorder}` }}
              />
            ) : (
              <div
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center"
                style={{
                  background: gt.ribbonBg,
                  border: `1.5px solid ${gt.sponsorBorder}`,
                }}
              >
                <Radio className="w-5 h-5" style={{ color: primaryColor }} />
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-4">
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2">
                <span className={`text-sm sm:text-base truncate ${gt.headingFontClass}`} style={{ color: gt.textPrimary, textShadow: ts }}>
                  {businessName}
                </span>
                <span
                  className="text-[9px] font-black uppercase tracking-widest shrink-0"
                  style={{ color: primaryColor }}
                >
                  · {purposeLabel}
                </span>
              </div>
              <p className="text-xs sm:text-sm font-bold truncate" style={{ color: accentColor, textShadow: ts }}>
                {headline}
              </p>
              {offerText && (
                <p className="text-[11px] font-semibold truncate flex items-center gap-1" style={{ color: gt.textSecondary }}>
                  <Tag className="w-3 h-3 shrink-0" style={{ color: primaryColor }} />
                  <span className="truncate">{offerText}</span>
                </p>
              )}
            </div>

            <div className="shrink-0 flex items-center gap-2">
              {contactNumber && (
                <div
                  className="flex items-center gap-1.5 px-3 py-1 rounded-xl font-mono text-xs font-black backdrop-blur-sm"
                  style={{
                    background: gt.isLight ? 'rgba(15,23,42,0.08)' : 'rgba(6, 78, 59, 0.5)',
                    border: `1px solid ${gt.accentA}`,
                    color: gt.textPrimary,
                  }}
                >
                  <Phone className="w-3 h-3 shrink-0" style={{ color: gt.accentA }} />
                  <span>{contactNumber}</span>
                </div>
              )}
              {location && (
                <div
                  className="hidden md:flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold"
                  style={{
                    background: gt.isLight ? 'rgba(15,23,42,0.08)' : 'rgba(0,0,0,0.3)',
                    border: `1px solid ${gt.dividerColor}`,
                    color: gt.textSecondary,
                  }}
                >
                  <MapPin className="w-3 h-3 shrink-0" style={{ color: accentColor }} />
                  <span className="truncate max-w-[140px]">{location}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
