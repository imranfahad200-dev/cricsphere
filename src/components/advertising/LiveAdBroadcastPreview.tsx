import React, { useState } from 'react';
import {
  CreativeTemplate,
  CreativeThemeOption,
  UserAdCreative,
} from '../../types/advertisingTypes';
import {
  Tv,
  Smartphone,
  Sparkles,
  Phone,
  MapPin,
  CheckCircle2,
  Share2,
  ShieldCheck,
  Radio,
} from 'lucide-react';

interface LiveAdBroadcastPreviewProps {
  template: CreativeTemplate;
  theme: CreativeThemeOption;
  creative: Partial<UserAdCreative>;
  matchTitle?: string;
  isUrdu?: boolean;
}

export const LiveAdBroadcastPreview: React.FC<LiveAdBroadcastPreviewProps> = ({
  template,
  theme,
  creative,
  matchTitle = 'Lahore Qalandars vs Karachi Kings',
  isUrdu = false,
}) => {
  const [previewMode, setPreviewMode] = useState<'BROADCAST' | 'MOBILE_SCOREBOARD'>('BROADCAST');

  const displayName = creative.businessOrPersonName?.trim() || (isUrdu ? 'آپ کے کاروبار یا برانڈ کا نام' : 'Your Business or Brand Name');
  const displayHeadline = creative.headline?.trim() || (isUrdu ? 'آپ کا شاندار ہیڈ لائن پیغام' : 'Your High-Impact Headline Message');
  const displayOffer = creative.offerText?.trim() || (isUrdu ? 'خصوصی آفر، ڈسکاؤنٹ یا نعرہ' : 'Special Offer, Discount or Catchy Slogan');
  const displayContact = creative.contactNumber?.trim() || (isUrdu ? '0300-1234567 • واٹس ایپ' : '0300-1234567 • WhatsApp Orders');
  const displayLocation = creative.location?.trim() || (isUrdu ? 'لاہور، پاکستان' : 'Lahore, Pakistan');

  return (
    <div className="space-y-3">
      {/* Top Banner & View Switcher */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
            <Radio className="w-3 h-3 text-emerald-400 animate-pulse" />
            <span>{isUrdu ? 'لائیو پریویو' : 'REALISTIC LIVE PREVIEW'}</span>
          </span>
          <span className="hidden sm:inline text-xs text-slate-400">
            {isUrdu
              ? 'آپ کا اشتہار لائیو میچ میں اس طرح نظر آئے گا۔'
              : 'Your ad will appear like this during the live match.'}
          </span>
        </div>

        {/* View Mode Switcher */}
        <div className="flex bg-slate-950 p-0.5 rounded-xl border border-slate-800 text-[10px]">
          <button
            type="button"
            onClick={() => setPreviewMode('BROADCAST')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold transition ${
              previewMode === 'BROADCAST'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Tv className="w-3 h-3" />
            <span>{isUrdu ? 'براڈکاسٹ اسٹریم' : 'Broadcast'}</span>
          </button>
          <button
            type="button"
            onClick={() => setPreviewMode('MOBILE_SCOREBOARD')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold transition ${
              previewMode === 'MOBILE_SCOREBOARD'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Smartphone className="w-3 h-3" />
            <span>{isUrdu ? 'موبائل اسکور بورڈ' : 'Mobile'}</span>
          </button>
        </div>
      </div>

      {/* Main Preview Container */}
      <div className="relative rounded-3xl overflow-hidden border border-slate-700/80 bg-slate-950 shadow-2xl">
        {previewMode === 'BROADCAST' ? (
          /* ================= 16:9 BROADCAST TV STREAM SIMULATOR ================= */
          <div className="relative w-full aspect-video bg-gradient-to-b from-sky-950 via-slate-900 to-emerald-950 overflow-hidden flex flex-col justify-between p-3 sm:p-5 select-none">
            {/* Simulated Live Cricket Action Background */}
            <div
              className="absolute inset-0 opacity-25 bg-cover bg-center mix-blend-overlay pointer-events-none"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 50% 30%, rgba(16, 185, 129, 0.4) 0%, rgba(2, 6, 23, 0.95) 85%)',
              }}
            />

            {/* Stadium Floodlights & Pitch Grid Effect */}
            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-emerald-950/80 via-emerald-900/30 to-transparent pointer-events-none" />
            <div className="absolute top-3 left-3 flex items-center gap-2 z-10">
              <span className="px-2 py-0.5 rounded-md bg-red-600 text-white text-[9px] font-black uppercase tracking-wider flex items-center gap-1 shadow-md animate-pulse">
                <span className="w-1.5 h-1.5 rounded-full bg-white" />
                LIVE
              </span>
              <span className="text-[10px] font-bold text-white/80 drop-shadow truncate max-w-[200px] sm:max-w-xs">
                {matchTitle}
              </span>
            </div>

            <div className="absolute top-3 right-3 text-[10px] font-mono font-bold text-emerald-400/90 z-10 flex items-center gap-1.5">
              <span>CRICSPHERE HD</span>
              <span className="text-[8px] px-1 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40">
                1080p 60fps
              </span>
            </div>

            {/* Middle Content Area (Varies by Placement) */}
            <div className="my-auto z-10 w-full flex items-center justify-center">
              {template.placement === 'OVER_BREAK_SPOTLIGHT' && (
                /* Centered Full Broadcast Spotlight Card */
                <div
                  className={`w-full max-w-xl mx-auto p-4 sm:p-6 rounded-3xl border ${theme.borderClass} bg-gradient-to-r ${theme.gradientClass} backdrop-blur-xl shadow-2xl flex items-center gap-4 sm:gap-6 animate-in zoom-in-95 duration-200`}
                >
                  {/* Photo / Logo Avatar */}
                  <div className="shrink-0">
                    {creative.imageUrl ? (
                      <img
                        src={creative.imageUrl}
                        alt="Creative"
                        className={`w-20 h-20 sm:w-28 sm:h-28 object-cover border-2 border-white/40 shadow-xl ${
                          template.specs.shape === 'circle' ? 'rounded-full' : 'rounded-2xl'
                        }`}
                      />
                    ) : (
                      <div
                        className={`w-20 h-20 sm:w-28 sm:h-28 bg-white/10 border-2 border-dashed border-white/30 flex flex-col items-center justify-center text-white/60 p-2 text-center ${
                          template.specs.shape === 'circle' ? 'rounded-full' : 'rounded-2xl'
                        }`}
                      >
                        <Sparkles className="w-6 h-6 mb-1 text-amber-400" />
                        <span className="text-[9px] font-bold">Your Photo</span>
                      </div>
                    )}
                  </div>

                  {/* Text Details */}
                  <div className="min-w-0 flex-1 space-y-1 sm:space-y-1.5 text-left">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-400/20 text-amber-300 border border-amber-400/40">
                        {template.categoryLabel}
                      </span>
                      {creative.location && (
                        <span className="text-[10px] text-white/70 flex items-center gap-1">
                          <MapPin className="w-2.5 h-2.5" />
                          <span className="truncate">{displayLocation}</span>
                        </span>
                      )}
                    </div>

                    <h4 className="text-sm sm:text-lg font-black text-white leading-tight drop-shadow truncate">
                      {displayName}
                    </h4>

                    <p className="text-xs sm:text-sm font-bold text-amber-300 line-clamp-2">
                      {displayHeadline}
                    </p>

                    {template.supportedFields.hasOffer && creative.offerText && (
                      <p className="text-[11px] sm:text-xs text-white/90 line-clamp-1 bg-white/10 px-2.5 py-1 rounded-xl">
                        {displayOffer}
                      </p>
                    )}

                    {template.supportedFields.hasContact && (
                      <div className="text-[10px] sm:text-xs font-mono font-bold text-emerald-300 pt-0.5 flex items-center gap-1.5">
                        <Phone className="w-3 h-3 shrink-0" />
                        <span className="truncate">{displayContact}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Television Scorebug + Ad Placement */}
            <div className="w-full max-w-3xl mx-auto z-10 space-y-1">
              {/* Simulated Authentic Match Scorebug */}
              <div className="flex items-stretch rounded-xl overflow-hidden border border-slate-700/80 bg-slate-950/95 shadow-xl text-xs font-bold text-white">
                <div className="bg-emerald-600 px-3 py-1.5 flex items-center gap-1.5 font-black uppercase tracking-wider text-[11px]">
                  <span>LQ</span>
                  <span className="text-slate-950 bg-white px-1.5 py-0.5 rounded text-[10px]">154/4</span>
                </div>
                <div className="px-3 py-1.5 flex items-center gap-2 text-slate-300 text-[11px]">
                  <span>16.2 Ov</span>
                  <span className="text-slate-500">•</span>
                  <span className="text-emerald-400 font-mono">CRR 9.42</span>
                  <span className="text-slate-500">•</span>
                  <span className="text-slate-400">Target 175</span>
                </div>
                <div className="ml-auto px-3 py-1.5 bg-slate-900 border-l border-slate-800 text-[10px] text-slate-300 flex items-center gap-2">
                  <span>Shaheen 2/28</span>
                  <span className="text-emerald-400">Fakhar 48*(29)</span>
                </div>
              </div>

              {/* Lower Third Strap (When template is LOWER_STRAP or MILESTONE) */}
              {(template.placement === 'SCOREBUG_LOWER_STRAP' ||
                template.placement === 'MILESTONE_CONGRATS' ||
                template.placement === 'SCOREBOARD_SIDE_BANNER') && (
                <div
                  className={`w-full p-2 sm:p-2.5 rounded-2xl border ${theme.borderClass} bg-gradient-to-r ${theme.gradientClass} backdrop-blur-md shadow-lg flex items-center gap-3 transition animate-in slide-in-from-bottom-2 duration-150`}
                >
                  {/* Logo / Thumbnail */}
                  <div className="shrink-0">
                    {creative.imageUrl ? (
                      <img
                        src={creative.imageUrl}
                        alt="Ad"
                        className={`w-9 h-9 sm:w-11 sm:h-11 object-cover border border-white/40 shadow ${
                          template.specs.shape === 'circle' ? 'rounded-full' : 'rounded-xl'
                        }`}
                      />
                    ) : (
                      <div
                        className={`w-9 h-9 sm:w-11 sm:h-11 bg-white/15 border border-dashed border-white/40 flex items-center justify-center text-white/70 ${
                          template.specs.shape === 'circle' ? 'rounded-full' : 'rounded-xl'
                        }`}
                      >
                        <Sparkles className="w-4 h-4 text-amber-300" />
                      </div>
                    )}
                  </div>

                  {/* Body Text */}
                  <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-xs sm:text-sm text-white truncate drop-shadow">
                          {displayName}
                        </span>
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-400/20 text-amber-300 font-bold border border-amber-400/30 shrink-0">
                          {template.categoryLabel}
                        </span>
                      </div>
                      <p className="text-[11px] font-semibold text-amber-200 truncate">
                        {displayHeadline}
                      </p>
                    </div>

                    {/* Offer / Contact Action */}
                    <div className="shrink-0 flex items-center gap-2 text-right">
                      {creative.offerText && (
                        <span className="hidden md:inline text-[10px] text-white/90 font-medium bg-white/10 px-2 py-0.5 rounded-md truncate max-w-xs">
                          {displayOffer}
                        </span>
                      )}
                      {template.supportedFields.hasContact && (
                        <span className="text-[10px] sm:text-xs font-mono font-bold text-emerald-300 bg-emerald-950/60 border border-emerald-500/40 px-2 py-0.5 rounded-lg flex items-center gap-1">
                          <Phone className="w-2.5 h-2.5 shrink-0" />
                          <span className="truncate max-w-[120px] sm:max-w-none">{displayContact}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* ================= MOBILE INTERACTIVE SCOREBOARD SIMULATOR ================= */
          <div className="w-full bg-slate-900 p-3 sm:p-4 space-y-3">
            {/* Header */}
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                <span className="font-bold text-white">Live Match Interactive Scoreboard</span>
              </div>
              <span className="text-emerald-400 font-mono font-bold">CricSphere App</span>
            </div>

            {/* Simulated Score Card */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border border-slate-800 text-center space-y-1">
              <div className="text-xs text-slate-400">{matchTitle}</div>
              <div className="text-2xl font-black text-white">
                154 / 4 <span className="text-sm font-normal text-slate-400">(16.2 Ov)</span>
              </div>
              <div className="text-xs text-emerald-400 font-bold">Target 175 • Need 21 runs in 22 balls</div>
            </div>

            {/* ADVERTISEMENT STRAP IN MOBILE SCOREBOARD */}
            <div
              className={`p-3 rounded-2xl border ${theme.borderClass} bg-gradient-to-r ${theme.gradientClass} shadow-xl flex items-center gap-3 animate-in fade-in duration-150`}
            >
              {creative.imageUrl ? (
                <img
                  src={creative.imageUrl}
                  alt="Creative"
                  className={`w-12 h-12 object-cover border border-white/40 shadow shrink-0 ${
                    template.specs.shape === 'circle' ? 'rounded-full' : 'rounded-xl'
                  }`}
                />
              ) : (
                <div
                  className={`w-12 h-12 bg-white/10 border border-dashed border-white/30 flex items-center justify-center text-white/60 shrink-0 ${
                    template.specs.shape === 'circle' ? 'rounded-full' : 'rounded-xl'
                  }`}
                >
                  <Sparkles className="w-5 h-5 text-amber-300" />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h5 className="font-black text-xs text-white truncate">{displayName}</h5>
                  <span className="text-[8px] px-1 py-0.2 rounded bg-amber-400/20 text-amber-300 font-bold">
                    SPONSORED
                  </span>
                </div>
                <p className="text-[11px] font-bold text-amber-200 line-clamp-1">{displayHeadline}</p>
                {creative.offerText && (
                  <p className="text-[10px] text-white/80 line-clamp-1">{displayOffer}</p>
                )}
                {template.supportedFields.hasContact && (
                  <div className="text-[9px] font-mono font-bold text-emerald-300 pt-0.5 flex items-center gap-1">
                    <Phone className="w-2.5 h-2.5" />
                    <span className="truncate">{displayContact}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Bottom Guarantee Banner */}
        <div className="px-4 py-2.5 bg-slate-950 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-1.5 text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span className="font-semibold">
              {isUrdu
                ? 'براڈکاسٹ لیول پر کوالٹی محفوظ رکھی جاتی ہے'
                : '100% Broadcast-Safe Layout Guaranteed'}
            </span>
          </div>
          <span className="text-[10px] font-mono text-slate-500">
            {template.placementLabel}
          </span>
        </div>
      </div>
    </div>
  );
};
