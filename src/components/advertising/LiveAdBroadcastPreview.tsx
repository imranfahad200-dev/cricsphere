import React, { useState } from 'react';
import {
  CreativeThemeOption,
  CreativePlacement,
  CreativePurpose,
  UserAdCreative,
} from '../../types/advertisingTypes';
import { BroadcastActiveGraphic } from '../../types';
import { LiveAdBroadcastGraphic } from '../broadcast/graphics/LiveAdBroadcastGraphic';
import { Tv, Layers, Radio } from 'lucide-react';

interface LiveAdBroadcastPreviewProps {
  placement: CreativePlacement;
  purpose: CreativePurpose;
  theme: CreativeThemeOption;
  creative: Partial<UserAdCreative>;
  matchTitle?: string;
}

export const LiveAdBroadcastPreview: React.FC<LiveAdBroadcastPreviewProps> = ({
  placement,
  purpose,
  theme,
  creative,
  matchTitle = 'Live Cricket Broadcast',
}) => {
  const [backdropMode, setBackdropMode] = useState<'STADIUM' | 'TRANSPARENT'>('STADIUM');

  const previewGraphic: BroadcastActiveGraphic = {
    id: 'ad_preview_live',
    type: 'SPONSOR_BRAND_TAKEOVER',
    priority: 999,
    startedAt: Date.now(),
    durationSeconds: creative.durationSeconds || 12,
    source: 'MANUAL_OPERATOR',
    title: creative.businessOrPersonName?.trim() || 'Your Brand or Message',
    subtitle: creative.headline?.trim() || 'Your headline appears live on broadcast',
    data: {
      placement,
      purpose,
      businessName: creative.businessOrPersonName?.trim() || 'Your Brand or Message',
      headline: creative.headline?.trim() || 'Your headline appears live on broadcast',
      offerText: creative.offerText?.trim() || '',
      contactNumber: creative.contactNumber?.trim() || '',
      location: creative.location?.trim() || '',
      imageUrl: creative.imageUrl || '',
      themeId: theme.id,
      themeColor: theme.primaryColor,
      accentColor: theme.accentColor,
      themeGradient: theme.gradientClass,
      isVerifiedAd: true,
    },
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-500/15 text-emerald-300 border border-emerald-500/35">
            <Radio className="w-3 h-3 animate-pulse" />
            <span>LIVE GRAPHIC PREVIEW</span>
          </span>
        </div>

        <div className="flex bg-slate-950/90 p-0.5 rounded-xl border border-slate-800 text-[10px]">
          <button
            type="button"
            onClick={() => setBackdropMode('STADIUM')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold transition ${
              backdropMode === 'STADIUM'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Tv className="w-3 h-3" />
            <span>Broadcast</span>
          </button>
          <button
            type="button"
            onClick={() => setBackdropMode('TRANSPARENT')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold transition ${
              backdropMode === 'TRANSPARENT'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-3 h-3" />
            <span>Transparent</span>
          </button>
        </div>
      </div>

      <div data-theme-lock="dark" className="relative rounded-3xl overflow-hidden border border-slate-700/80 shadow-2xl">
        <div
          className={`relative w-full aspect-video flex flex-col justify-between p-3 sm:p-4 overflow-hidden select-none ${
            backdropMode === 'STADIUM'
              ? 'bg-gradient-to-b from-sky-950 via-slate-900 to-emerald-950'
              : 'bg-[length:20px_20px] bg-[linear-gradient(45deg,#1e293b_25%,transparent_25%),linear-gradient(-45deg,#1e293b_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#1e293b_75%),linear-gradient(-45deg,transparent_75%,#1e293b_75%)] bg-[position:0_0,0_10px,10px_-10px,-10px_0px] bg-slate-900'
          }`}
        >
          {backdropMode === 'STADIUM' && (
            <>
              <div
                className="absolute inset-0 opacity-35 pointer-events-none"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 50% 25%, rgba(16, 185, 129, 0.45) 0%, rgba(2, 6, 23, 0.9) 82%)',
                }}
              />
              <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-emerald-950/90 via-emerald-900/25 to-transparent pointer-events-none" />
            </>
          )}

          {/* Top Bar */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[9px] font-black uppercase tracking-wider flex items-center gap-1 shadow">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                LIVE
              </span>
              <span className="text-[11px] font-bold text-white/90 drop-shadow truncate">
                {matchTitle}
              </span>
            </div>
            <span className="text-[10px] font-mono font-bold text-emerald-300/90 shrink-0">
              {creative.durationSeconds || 12}s Graphic
            </span>
          </div>

          {/* Exact Live Broadcast Graphic Render */}
          <div
            className={`relative z-10 w-full flex ${
              placement === 'OVER_BREAK_SPOTLIGHT'
                ? 'my-auto items-center justify-center'
                : placement === 'SCOREBOARD_SIDE_BANNER'
                ? 'my-auto items-start justify-end'
                : 'mt-auto items-end justify-center pb-1'
            }`}
          >
            <div className="w-full scale-[0.86] sm:scale-95 origin-center">
              <LiveAdBroadcastGraphic activeGraphic={previewGraphic} />
            </div>
          </div>

          {/* Subtle Ticker Position Indicator for Lower-Third Mode */}
          {placement === 'SCOREBUG_LOWER_STRAP' && backdropMode === 'STADIUM' && (
            <div className="relative z-10 flex items-center justify-between rounded-xl px-3 py-1 bg-slate-950/75 border border-white/15 text-[10px] font-bold text-slate-300">
              <span>TEAM A 142/3 (15.4)</span>
              <span className="text-emerald-400">CRR 9.06</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

