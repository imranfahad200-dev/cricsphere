import React, { useState, useEffect } from 'react';
import { AdvertisingCampaign } from '../../../types/advertisingTypes';
import {
  Sparkles,
  Phone,
  MapPin,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  Tag,
  Radio,
} from 'lucide-react';
import { CREATIVE_THEMES } from '../../../services/liveAdMarketplaceService';

interface LiveAdScoreboardBannerProps {
  matchId: string;
  onOpenAdvertising?: (matchId: string) => void;
  className?: string;
  variant?: 'inline_banner' | 'sidebar_card' | 'bottom_strip';
}

/**
 * LiveAdScoreboardBanner
 * Automatically queries and renders approved, queued, or active advertiser campaigns
 * for this specific live match.
 *
 * Real-time rotation:
 * - If multiple advertisers exist for this match, smoothly rotates every 12 seconds.
 * - Tracks impressions / play events automatically on the backend.
 * - If no live ads are running, provides an invitation slot for spectators to advertise.
 */
export const LiveAdScoreboardBanner: React.FC<LiveAdScoreboardBannerProps> = ({
  matchId,
  onOpenAdvertising,
  className = '',
  variant = 'inline_banner',
}) => {
  const [campaigns, setCampaigns] = useState<AdvertisingCampaign[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  // Fetch campaigns for this match
  useEffect(() => {
    let isDisposed = false;

    const fetchMatchAds = async () => {
      try {
        const res = await fetch(`/api/ads/campaigns?matchId=${encodeURIComponent(matchId)}`);
        if (res.ok) {
          const json = await res.json();
          if (!isDisposed && json.campaigns) {
            // Keep active, queued, approved, or paid campaigns
            const eligible = json.campaigns.filter((c: any) =>
              ['ACTIVE', 'QUEUED', 'APPROVED', 'PAID'].includes(c.status)
            );
            setCampaigns(eligible);
          }
        }
      } catch (err) {
        console.warn('Failed to load live match ad campaigns', err);
      } finally {
        if (!isDisposed) setLoading(false);
      }
    };

    fetchMatchAds();
    const interval = setInterval(fetchMatchAds, 10000); // 10s polling for newly launched ads

    return () => {
      isDisposed = true;
      clearInterval(interval);
    };
  }, [matchId]);

  // Rotate between active ads every 12 seconds
  useEffect(() => {
    if (campaigns.length <= 1) return;
    const rotTimer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % campaigns.length);
    }, 12000);
    return () => clearInterval(rotTimer);
  }, [campaigns.length]);

  // Record impression play event when active index changes
  useEffect(() => {
    const current = campaigns[activeIndex];
    if (current && current.id) {
      fetch(`/api/ads/campaigns/${encodeURIComponent(current.id)}/record-play`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ durationSeconds: 12 }),
      }).catch(() => {});
    }
  }, [activeIndex, campaigns]);

  const activeAd = campaigns[activeIndex];

  // -------------------------------------------------------------------------
  // CASE A: AN ADVERTISER CAMPAIGN IS LIVE ON THIS MATCH
  // -------------------------------------------------------------------------
  if (activeAd) {
    const snap: any = activeAd.creativeSnapshot || {};
    const matchedTheme =
      CREATIVE_THEMES.find((th) => th.id === activeAd.themeId) ||
      CREATIVE_THEMES.find((th) => th.id === 'PREMIUM') ||
      CREATIVE_THEMES[0];

    const primaryColor = matchedTheme.primaryColor || '#D97706';
    const gradientClass = matchedTheme.gradientClass || 'from-amber-950 via-slate-900 to-yellow-950';

    return (
      <div
        className={`rounded-2xl border overflow-hidden shadow-xl transition-all duration-300 ${className}`}
        style={{ borderColor: primaryColor }}
      >
        <div className={`p-4 bg-gradient-to-r ${gradientClass} backdrop-blur-md text-white`}>
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2 mb-3">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1">
                <Radio className="w-3 h-3 text-emerald-400" />
                <span>LIVE MATCH ADVERTISER</span>
              </span>
              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-white/15 text-white">
                {matchedTheme.name}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {campaigns.length > 1 && (
                <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono">
                  {campaigns.map((_, i) => (
                    <span
                      key={i}
                      className={`w-1.5 h-1.5 rounded-full ${
                        i === activeIndex ? 'bg-amber-400 w-3' : 'bg-white/30'
                      } transition-all`}
                    />
                  ))}
                </div>
              )}
              {onOpenAdvertising && (
                <button
                  type="button"
                  onClick={() => onOpenAdvertising(matchId)}
                  className="text-[10px] font-bold text-amber-300 hover:text-white underline underline-offset-2 flex items-center gap-0.5"
                >
                  <span>Advertise here</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              {/* Photo / Logo */}
              <div className="shrink-0">
                {snap.imageUrl ? (
                  <img
                    src={snap.imageUrl}
                    alt={snap.businessOrPersonName}
                    className="w-14 h-14 rounded-xl object-cover border border-white/30 shadow-md bg-slate-950"
                  />
                ) : (
                  <div
                    className="w-14 h-14 rounded-xl border border-dashed flex items-center justify-center text-amber-300 bg-white/10"
                    style={{ borderColor: `${primaryColor}80` }}
                  >
                    <Sparkles className="w-7 h-7" />
                  </div>
                )}
              </div>

              {/* Text content */}
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="font-black text-sm sm:text-base text-white truncate drop-shadow">
                    {snap.businessOrPersonName || 'Match Sponsor'}
                  </h4>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 font-bold border border-amber-400/40 shrink-0">
                    Verified
                  </span>
                </div>
                <p className="text-xs font-semibold text-amber-200 line-clamp-1">
                  {snap.headline || 'Match Presentation Partner'}
                </p>
                {snap.offerText && (
                  <p className="text-[11px] text-white/90 font-medium flex items-center gap-1.5 line-clamp-1">
                    <Tag className="w-3 h-3 text-amber-400 shrink-0" />
                    <span>{snap.offerText}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Contact / CTA Button */}
            <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/10">
              {snap.contactNumber && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/80 border border-white/20 font-mono text-xs font-bold text-emerald-300">
                  <Phone className="w-3 h-3 text-emerald-400" />
                  <span>{snap.contactNumber}</span>
                </div>
              )}
              {snap.location && (
                <span className="text-[10px] text-slate-300 flex items-center gap-1">
                  <MapPin className="w-2.5 h-2.5 text-rose-400" />
                  <span>{snap.location}</span>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // CASE B: NO ACTIVE ADVERTISER YET — CALLOUT TO ADVERTISE (PROMOTION SLOT)
  // -------------------------------------------------------------------------
  if (!onOpenAdvertising) return null;

  return (
    <div
      onClick={() => onOpenAdvertising(matchId)}
      className={`p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-amber-950/40 via-emerald-950/40 to-slate-900 border border-amber-500/30 hover:border-amber-500/60 transition cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg group ${className}`}
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0 text-lg group-hover:scale-105 transition">
          📢
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h4 className="font-extrabold text-xs sm:text-sm text-white group-hover:text-amber-300 transition">
              Advertise on This Live Match
            </h4>
            <span className="text-[10px] text-amber-400/90 font-bold" dir="rtl">
              اس لائیو میچ میں اپنا اشتہار دکھائیں
            </span>
          </div>
          <p className="text-[11px] text-slate-300">
            Put your shop, brand, or personal greeting in front of cricket fans while the match is live.
          </p>
        </div>
      </div>

      <button
        type="button"
        className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-500 hover:from-amber-400 hover:to-emerald-400 text-slate-950 font-black text-xs transition shadow shrink-0 self-end sm:self-center"
      >
        Create Ad Now
      </button>
    </div>
  );
};
