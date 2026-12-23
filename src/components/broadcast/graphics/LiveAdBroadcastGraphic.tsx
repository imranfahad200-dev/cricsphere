import React from 'react';
import {
  BroadcastActiveGraphic,
  BroadcastTemplateConfig,
  BroadcastMatchState,
} from '../../../types';
import {
  Sparkles,
  Phone,
  MapPin,
  Tag,
  Megaphone,
  Radio,
} from 'lucide-react';
import { CREATIVE_THEMES } from '../../../services/liveAdMarketplaceService';

interface LiveAdBroadcastGraphicProps {
  activeGraphic: BroadcastActiveGraphic;
  template?: BroadcastTemplateConfig;
  matchState?: BroadcastMatchState;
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
}) => {
  const data = activeGraphic.data || {};

  const businessName = data.businessName || activeGraphic.title || 'Match Partner';
  const headline = data.headline || activeGraphic.subtitle || 'Live Broadcast Feature';
  const offerText = data.offerText?.trim();
  const contactNumber = data.contactNumber?.trim();
  const location = data.location?.trim();
  const imageUrl = data.imageUrl || data.bannerUrl || data.logoUrl;
  const placement = data.placement || 'SCOREBUG_LOWER_STRAP';
  const themeId = data.themeId || 'PREMIUM';
  const purposeLabel =
    data.purpose === 'PERSONAL'
      ? 'WISH & GREETING'
      : data.purpose === 'SPECIAL_OFFER'
      ? 'SPECIAL OFFER'
      : data.purpose === 'CRICKET'
      ? 'TEAM PARTNER'
      : 'PARTNER AD';

  const matchedTheme =
    CREATIVE_THEMES.find((th) => th.id === themeId) ||
    CREATIVE_THEMES.find((th) => th.id === 'PREMIUM') ||
    CREATIVE_THEMES[0];

  const primaryColor = data.themeColor || matchedTheme.primaryColor || '#F59E0B';
  const accentColor = data.accentColor || matchedTheme.accentColor || '#FDE68A';

  // Helper to build translucent RGBA from hex
  const hexToRgba = (hex: string, alpha: number) => {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return `rgba(245, 158, 11, ${alpha})`;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  // =========================================================================
  // 1. OVER BREAK SPOTLIGHT (Transparent Floating Broadcast Showcase)
  // =========================================================================
  if (placement === 'OVER_BREAK_SPOTLIGHT' || activeGraphic.type === 'SPONSOR_SPOTLIGHT') {
    return (
      <div className="w-full flex items-center justify-center px-3 py-2 select-none font-sans pointer-events-none">
        <div
          className="relative w-full max-w-2xl flex flex-col sm:flex-row items-center gap-4 sm:gap-6 live-ad-spotlight-enter"
        >
          {/* Floating Transparent Ambient Aura */}
          <div
            className="absolute -inset-6 rounded-full blur-3xl opacity-30 pointer-events-none live-ad-glow"
            style={{
              background: `radial-gradient(circle, ${hexToRgba(primaryColor, 0.75)} 0%, transparent 70%)`,
            }}
          />

          {/* SEPARATE VISUAL / LOGO STAGE */}
          <div className="relative shrink-0 live-ad-logo-pop">
            <div
              className="absolute -inset-2 rounded-3xl opacity-55 blur-lg pointer-events-none"
              style={{
                background: `linear-gradient(135deg, ${hexToRgba(primaryColor, 0.8)}, ${hexToRgba(accentColor, 0.45)})`,
              }}
            />
            {imageUrl ? (
              <div
                className="relative w-24 h-24 sm:w-32 sm:h-32 rounded-3xl overflow-hidden backdrop-blur-md shadow-2xl p-1"
                style={{
                  background: `linear-gradient(135deg, ${hexToRgba(primaryColor, 0.42)}, rgba(2,6,23,0.45))`,
                  border: `2px solid ${hexToRgba(accentColor, 0.82)}`,
                }}
              >
                <img
                  src={imageUrl}
                  alt={businessName}
                  className="w-full h-full object-cover rounded-[20px]"
                />
              </div>
            ) : (
              <div
                className="relative w-24 h-24 sm:w-32 sm:h-32 rounded-3xl backdrop-blur-md flex flex-col items-center justify-center gap-1.5 shadow-2xl"
                style={{
                  background: `linear-gradient(135deg, ${hexToRgba(primaryColor, 0.35)}, rgba(15,23,42,0.42))`,
                  border: `2px solid ${hexToRgba(accentColor, 0.72)}`,
                }}
              >
                <Megaphone className="w-9 h-9 drop-shadow" style={{ color: accentColor }} />
                <span className="text-[10px] font-black tracking-widest uppercase text-white/90">
                  LIVE AD
                </span>
              </div>
            )}
          </div>

          {/* TRANSPARENT GLASS CONTENT PANEL */}
          <div
            className="relative flex-1 min-w-0 w-full rounded-3xl overflow-hidden backdrop-blur-md px-5 py-4 sm:px-6 sm:py-5 text-white shadow-2xl"
            style={{
              background: `linear-gradient(135deg, rgba(2, 6, 23, 0.56) 0%, ${hexToRgba(primaryColor, 0.28)} 52%, rgba(2, 6, 23, 0.5) 100%)`,
              border: `1.5px solid ${hexToRgba(accentColor, 0.6)}`,
              boxShadow: `0 18px 46px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,255,255,0.22)`,
            }}
          >
            {/* Accent Top Laser Bar */}
            <div
              className="absolute top-0 inset-x-0 h-[3px]"
              style={{
                background: `linear-gradient(90deg, transparent, ${accentColor}, ${primaryColor}, transparent)`,
              }}
            />
            {/* Diagonal Light Sweep */}
            <div
              className="absolute inset-y-0 w-24 pointer-events-none live-ad-sheen"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.28), transparent)',
              }}
            />

            <div className="relative z-10 text-center sm:text-left space-y-2">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest shadow"
                  style={{
                    backgroundColor: hexToRgba(primaryColor, 0.36),
                    color: '#FFFFFF',
                    border: `1px solid ${hexToRgba(accentColor, 0.72)}`,
                  }}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
                  <span>{purposeLabel}</span>
                </span>
                {location && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-white/90 drop-shadow">
                    <MapPin className="w-3 h-3" style={{ color: accentColor }} />
                    <span>{location}</span>
                  </span>
                )}
              </div>

              <h2
                className="text-xl sm:text-3xl font-black tracking-tight text-white leading-tight"
                style={{ textShadow: '0 3px 16px rgba(0,0,0,0.75)' }}
              >
                {businessName}
              </h2>

              <p
                className="text-sm sm:text-base font-extrabold leading-snug"
                style={{ color: accentColor, textShadow: '0 2px 10px rgba(0,0,0,0.7)' }}
              >
                {headline}
              </p>

              {(offerText || contactNumber) && (
                <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  {offerText && (
                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-extrabold text-white backdrop-blur-sm"
                      style={{
                        backgroundColor: hexToRgba(primaryColor, 0.34),
                        border: `1px solid ${hexToRgba(accentColor, 0.52)}`,
                      }}
                    >
                      <Tag className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
                      <span className="truncate max-w-[260px]">{offerText}</span>
                    </span>
                  )}
                  {contactNumber && (
                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-mono font-black text-emerald-200 backdrop-blur-sm"
                      style={{
                        backgroundColor: 'rgba(6, 78, 59, 0.5)',
                        border: '1px solid rgba(52, 211, 153, 0.6)',
                      }}
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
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
          className="relative w-full max-w-sm rounded-2xl overflow-hidden backdrop-blur-md p-3.5 text-white shadow-2xl live-ad-strap-enter"
          style={{
            background: `linear-gradient(135deg, rgba(2,6,23,0.58) 0%, ${hexToRgba(primaryColor, 0.34)} 100%)`,
            border: `1.5px solid ${hexToRgba(accentColor, 0.68)}`,
            boxShadow: '0 14px 36px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,255,255,0.2)',
          }}
        >
          <div
            className="absolute inset-y-0 w-16 pointer-events-none live-ad-sheen"
            style={{
              background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.28), transparent)',
            }}
          />
          <div className="relative z-10 flex items-center gap-3">
            <div className="shrink-0 live-ad-logo-pop">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={businessName}
                  className="w-12 h-12 rounded-xl object-cover shadow-lg"
                  style={{ border: `1.5px solid ${hexToRgba(accentColor, 0.8)}` }}
                />
              ) : (
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
                  style={{
                    backgroundColor: hexToRgba(primaryColor, 0.35),
                    border: `1.5px solid ${hexToRgba(accentColor, 0.72)}`,
                  }}
                >
                  <Sparkles className="w-5 h-5" style={{ color: accentColor }} />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-1.5">
                <span
                  className="text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-md text-white"
                  style={{ backgroundColor: hexToRgba(primaryColor, 0.5) }}
                >
                  {purposeLabel}
                </span>
                {location && (
                  <span className="text-[10px] text-white/80 truncate">{location}</span>
                )}
              </div>
              <div
                className="text-sm font-black text-white truncate"
                style={{ textShadow: '0 2px 8px rgba(0,0,0,0.75)' }}
              >
                {businessName}
              </div>
              <div
                className="text-[11px] font-bold truncate"
                style={{ color: accentColor }}
              >
                {headline}
              </div>
              {contactNumber && (
                <div className="text-[10px] font-mono font-bold text-emerald-300 flex items-center gap-1 pt-0.5">
                  <Phone className="w-2.5 h-2.5" />
                  <span className="truncate">{contactNumber}</span>
                </div>
              )}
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
        className="relative w-full rounded-2xl overflow-hidden backdrop-blur-md px-3.5 py-2.5 sm:px-5 sm:py-3 text-white shadow-2xl live-ad-strap-enter"
        style={{
          background: `linear-gradient(90deg, ${hexToRgba(primaryColor, 0.42)} 0%, rgba(2, 6, 23, 0.56) 40%, rgba(2, 6, 23, 0.52) 72%, ${hexToRgba(primaryColor, 0.34)} 100%)`,
          border: `1.5px solid ${hexToRgba(accentColor, 0.65)}`,
          boxShadow: '0 14px 36px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.22)',
        }}
      >
        {/* Top Accent Edge */}
        <div
          className="absolute top-0 inset-x-0 h-[2.5px]"
          style={{
            background: `linear-gradient(90deg, ${accentColor}, ${primaryColor}, transparent 85%)`,
          }}
        />
        {/* Foil Sheen Sweep */}
        <div
          className="absolute inset-y-0 w-24 pointer-events-none live-ad-sheen"
          style={{
            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.26), transparent)',
          }}
        />

        <div className="relative z-10 flex items-center gap-3 sm:gap-4">
          {/* Logo / Avatar */}
          <div className="shrink-0 live-ad-logo-pop">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={businessName}
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover shadow-xl"
                style={{ border: `1.5px solid ${hexToRgba(accentColor, 0.85)}` }}
              />
            ) : (
              <div
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center shadow-xl"
                style={{
                  background: `linear-gradient(135deg, ${hexToRgba(primaryColor, 0.5)}, rgba(2,6,23,0.45))`,
                  border: `1.5px solid ${hexToRgba(accentColor, 0.78)}`,
                }}
              >
                <Radio className="w-5 h-5" style={{ color: accentColor }} />
              </div>
            )}
          </div>

          {/* Primary Text */}
          <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-4">
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2">
                <span
                  className="font-black text-sm sm:text-base text-white truncate"
                  style={{ textShadow: '0 2px 10px rgba(0,0,0,0.8)' }}
                >
                  {businessName}
                </span>
                <span
                  className="inline-flex items-center gap-1 text-[9px] px-2 py-0.5 rounded-full font-black uppercase tracking-wider shrink-0 text-white"
                  style={{
                    backgroundColor: hexToRgba(primaryColor, 0.45),
                    border: `1px solid ${hexToRgba(accentColor, 0.7)}`,
                  }}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
                  <span>{purposeLabel}</span>
                </span>
              </div>

              <p
                className="text-xs sm:text-sm font-bold truncate"
                style={{ color: accentColor, textShadow: '0 1px 8px rgba(0,0,0,0.7)' }}
              >
                {headline}
              </p>

              {offerText && (
                <p className="text-[11px] font-semibold text-white/95 truncate flex items-center gap-1">
                  <Tag className="w-3 h-3 shrink-0" style={{ color: accentColor }} />
                  <span className="truncate">{offerText}</span>
                </p>
              )}
            </div>

            {/* Right Callout Pills */}
            <div className="shrink-0 flex items-center gap-2">
              {contactNumber && (
                <div
                  className="flex items-center gap-1.5 px-3 py-1 rounded-xl font-mono text-xs font-black text-emerald-200 backdrop-blur-sm"
                  style={{
                    backgroundColor: 'rgba(6, 78, 59, 0.5)',
                    border: '1px solid rgba(52, 211, 153, 0.65)',
                  }}
                >
                  <Phone className="w-3 h-3 text-emerald-300 shrink-0" />
                  <span>{contactNumber}</span>
                </div>
              )}
              {location && (
                <div className="hidden md:flex items-center gap-1 px-2.5 py-1 rounded-xl bg-black/30 border border-white/20 text-[11px] font-bold text-white/90">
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
