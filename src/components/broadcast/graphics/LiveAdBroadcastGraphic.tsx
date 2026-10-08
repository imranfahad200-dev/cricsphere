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
  CheckCircle2,
  Tag,
  Radio,
  ExternalLink,
} from 'lucide-react';
import { CREATIVE_THEMES } from '../../../services/liveAdMarketplaceService';

interface LiveAdBroadcastGraphicProps {
  activeGraphic: BroadcastActiveGraphic;
  template: BroadcastTemplateConfig;
  matchState?: BroadcastMatchState;
}

/**
 * LiveAdBroadcastGraphic
 * Renders verified advertiser campaigns across:
 * - 1. OVER_BREAK_SPOTLIGHT (Centered broadcast takeover)
 * - 2. SCOREBUG_LOWER_STRAP (Lower-third ticker under or beside the live scorebug)
 * - 3. SCOREBOARD_SIDE_BANNER / MILESTONE_CONGRATS
 *
 * Designed to international broadcast standards (Sky Sports, Star Sports, Willow TV, CricViz, Crex)
 */
export const LiveAdBroadcastGraphic: React.FC<LiveAdBroadcastGraphicProps> = ({
  activeGraphic,
  template,
  matchState,
}) => {
  const data = activeGraphic.data || {};

  const businessName = data.businessName || activeGraphic.title || 'Official Match Partner';
  const headline = data.headline || activeGraphic.subtitle || 'Match Presentation Sponsor';
  const offerText = data.offerText;
  const contactNumber = data.contactNumber;
  const location = data.location;
  const imageUrl = data.imageUrl || data.bannerUrl || data.logoUrl;
  const placement = data.placement || 'SCOREBUG_LOWER_STRAP';
  const themeId = data.themeId || 'PREMIUM';

  // Find theme styling
  const matchedTheme =
    CREATIVE_THEMES.find((th) => th.id === themeId) ||
    CREATIVE_THEMES.find((th) => th.id === 'PREMIUM') ||
    CREATIVE_THEMES[0];

  const primaryColor = data.themeColor || matchedTheme.primaryColor || '#D97706';
  const gradientClass = data.themeGradient || matchedTheme.gradientClass || 'from-amber-950 via-slate-900 to-yellow-950';

  // =========================================================================
  // 1. OVER BREAK SPOTLIGHT / FULLSCREEN COMMERCIAL TAKEOVER
  // =========================================================================
  if (placement === 'OVER_BREAK_SPOTLIGHT' || activeGraphic.type === 'SPONSOR_SPOTLIGHT') {
    return (
      <div className="flex flex-col items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200 select-none font-sans">
        <div
          className="w-full max-w-2xl rounded-3xl border-2 overflow-hidden shadow-2xl backdrop-blur-2xl text-white"
          style={{
            background: `linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(2, 6, 23, 0.98) 100%)`,
            borderColor: primaryColor,
          }}
        >
          {/* Header strip */}
          <div
            className="px-6 py-2.5 flex items-center justify-between border-b"
            style={{
              backgroundColor: `${primaryColor}25`,
              borderColor: `${primaryColor}40`,
            }}
          >
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="font-black text-xs uppercase tracking-widest text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>OFFICIAL MATCH PRESENTATION PARTNER</span>
              </span>
            </div>
            <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400">
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">
                VERIFIED AD
              </span>
              <span>CRICSPHERE LIVE</span>
            </div>
          </div>

          {/* Main spotlight content */}
          <div className="p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6">
            {/* Logo / Photo */}
            <div className="shrink-0">
              {imageUrl ? (
                <div
                  className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl overflow-hidden border-2 shadow-2xl bg-slate-950 flex items-center justify-center p-1"
                  style={{ borderColor: primaryColor }}
                >
                  <img
                    src={imageUrl}
                    alt={businessName}
                    className="w-full h-full object-cover rounded-xl"
                  />
                </div>
              ) : (
                <div
                  className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center p-3 text-center bg-white/5 shadow-xl"
                  style={{ borderColor: `${primaryColor}60` }}
                >
                  <Sparkles className="w-8 h-8 mb-1" style={{ color: primaryColor }} />
                  <span className="text-[10px] font-bold text-white/80">COMMERCIAL PARTNER</span>
                </div>
              )}
            </div>

            {/* Business info */}
            <div className="flex-1 min-w-0 text-center sm:text-left space-y-2">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm"
                  style={{ backgroundColor: `${primaryColor}30`, color: primaryColor, border: `1px solid ${primaryColor}60` }}
                >
                  Featured Brand
                </span>
                {location && (
                  <span className="text-xs text-slate-300 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-rose-400" />
                    <span>{location}</span>
                  </span>
                )}
              </div>

              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight drop-shadow leading-tight">
                {businessName}
              </h2>

              <p className="text-sm sm:text-base font-bold text-amber-200 leading-snug">
                {headline}
              </p>

              {offerText && (
                <div
                  className="p-2 sm:p-2.5 rounded-xl border flex items-center gap-2 text-xs sm:text-sm font-semibold"
                  style={{
                    backgroundColor: `${primaryColor}15`,
                    borderColor: `${primaryColor}40`,
                    color: '#FDE68A',
                  }}
                >
                  <Tag className="w-4 h-4 shrink-0 text-amber-400" />
                  <span className="truncate">{offerText}</span>
                </div>
              )}

              {contactNumber && (
                <div className="pt-1 flex items-center justify-center sm:justify-start gap-2 text-xs font-mono font-bold text-emerald-300">
                  <Phone className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{contactNumber}</span>
                </div>
              )}
            </div>
          </div>

          {/* Footer note */}
          <div className="px-6 py-2 bg-slate-950/80 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span>Live stream commercial presentation</span>
            <span className="font-mono text-emerald-400 font-semibold">
              Broadcast Airtime Active
            </span>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. LOWER THIRD TICKER STRAP (Directly integrated on Live Broadcast Overlay)
  // Used by default for SCOREBUG_LOWER_STRAP, MILESTONE_CONGRATS, and SIDE_BANNER
  // =========================================================================
  return (
    <div className="w-full max-w-4xl mx-auto p-2 animate-in slide-in-from-bottom-3 duration-200 select-none font-sans">
      <div
        className={`w-full rounded-2xl border-2 p-3 shadow-2xl backdrop-blur-xl text-white bg-gradient-to-r ${gradientClass}`}
        style={{ borderColor: primaryColor }}
      >
        <div className="flex items-center gap-3.5">
          {/* Logo / Thumbnail */}
          <div className="shrink-0">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={businessName}
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover border border-white/40 shadow-md bg-slate-950"
              />
            ) : (
              <div
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl border border-dashed flex items-center justify-center text-amber-300 bg-white/10"
                style={{ borderColor: `${primaryColor}80` }}
              >
                <Sparkles className="w-6 h-6" />
              </div>
            )}
          </div>

          {/* Ad details */}
          <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-4">
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="font-black text-sm sm:text-base text-white truncate drop-shadow">
                  {businessName}
                </span>
                <span
                  className="text-[9px] px-2 py-0.5 rounded-full font-black uppercase tracking-wider shrink-0"
                  style={{
                    backgroundColor: `${primaryColor}30`,
                    color: primaryColor,
                    border: `1px solid ${primaryColor}60`,
                  }}
                >
                  LIVE AD
                </span>
              </div>
              <p className="text-xs sm:text-sm font-semibold text-amber-200 truncate">
                {headline}
              </p>
              {offerText && (
                <p className="text-[11px] text-white/90 truncate flex items-center gap-1 font-medium">
                  <span className="text-amber-400 font-bold">Special:</span> {offerText}
                </p>
              )}
            </div>

            {/* Contact / Location callout */}
            <div className="shrink-0 flex items-center gap-3 text-xs">
              {contactNumber && (
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-950/70 border border-white/20 font-mono font-bold text-emerald-300">
                  <Phone className="w-3 h-3 text-emerald-400" />
                  <span>{contactNumber}</span>
                </div>
              )}
              {location && (
                <div className="hidden md:flex items-center gap-1 text-[11px] text-slate-300">
                  <MapPin className="w-3 h-3 text-rose-400" />
                  <span>{location}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
