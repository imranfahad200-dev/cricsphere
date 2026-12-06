import React, { useState } from 'react';
import { ArrowRight, Sparkles, Trophy, Zap } from 'lucide-react';
import heroStadiumImg from '../../assets/images/crickslab_hero_stadium_1796539309678.jpg';
import appLogoImg from '../../assets/images/crickslab_style_app_logo_1796546344961.jpg';
import { CricSphereLogo } from '../CricSphereLogo';

interface CrickslabStartupSplashProps {
  onSkip?: () => void;
}

export const CrickslabStartupSplash: React.FC<CrickslabStartupSplashProps> = ({ onSkip }) => {
  const [heroLoadedError, setHeroLoadedError] = useState(false);
  const [emblemLoadedError, setEmblemLoadedError] = useState(false);

  return (
    <div
      className="relative min-h-screen min-h-[100dvh] w-full overflow-hidden bg-[#04091A] text-white flex flex-col justify-between select-none"
      onClick={onSkip}
      role="region"
      aria-label="CricSphere startup experience"
    >
      {/* Full-bleed colorful night cricket stadium backdrop */}
      {!heroLoadedError ? (
        <img
          src={heroStadiumImg}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setHeroLoadedError(true)}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-55 scale-105"
        />
      ) : null}

      {/* Crickslab-inspired energetic multi-color stadium light wash */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 18% 18%, rgba(6, 182, 212, 0.34), transparent 45%), radial-gradient(circle at 84% 22%, rgba(245, 158, 11, 0.28), transparent 42%), radial-gradient(circle at 50% 82%, rgba(16, 185, 129, 0.36), transparent 52%), linear-gradient(180deg, rgba(4, 9, 26, 0.72) 0%, rgba(4, 9, 26, 0.48) 45%, rgba(4, 9, 26, 0.94) 100%)',
        }}
      />

      {/* Subtle architectural pitch arc SVG accent */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 600"
        className="absolute inset-x-0 bottom-0 w-full h-64 opacity-30 pointer-events-none"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="pitchArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#06B6D4" />
            <stop offset="50%" stopColor="#22C55E" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>
        <path
          d="M0,560 Q600,190 1200,560"
          fill="none"
          stroke="url(#pitchArcGrad)"
          strokeWidth="4"
        />
        <path
          d="M90,590 Q600,275 1110,590"
          fill="none"
          stroke="url(#pitchArcGrad)"
          strokeWidth="2"
          strokeDasharray="10 12"
        />
      </svg>

      {/* Top Strip */}
      <div className="relative z-10 flex items-center justify-between px-5 sm:px-8 pt-6">
        <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-cyan-300">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Global Cricket Hub</span>
        </div>
        {onSkip && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSkip();
            }}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white transition flex items-center gap-1.5 whitespace-nowrap"
          >
            <span>Enter Now</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Center Colorful Stadium Crest & Wordmark */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center max-w-2xl mx-auto">
        <div className="anim-float-emblem relative mb-6">
          <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-3xl p-1 bg-gradient-to-br from-emerald-400 via-lime-400 to-cyan-400 shadow-2xl">
            <div className="w-full h-full rounded-[20px] overflow-hidden bg-[#031418] flex items-center justify-center">
              {!emblemLoadedError ? (
                <img
                  src={appLogoImg}
                  alt="CricSphere App Logo"
                  referrerPolicy="no-referrer"
                  onError={() => setEmblemLoadedError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <CricSphereLogo variant="icon" size={88} />
              )}
            </div>
          </div>
          <div className="mt-3 mx-auto h-1.5 w-20 rounded-full bg-gradient-to-r from-emerald-400 via-lime-400 to-cyan-400" />
        </div>

        <h1 className="font-display text-4xl sm:text-6xl font-black tracking-tight text-white">
          Cric
          <span className="bg-gradient-to-r from-emerald-400 via-lime-300 to-cyan-300 bg-clip-text text-transparent">
            Sphere
          </span>
        </h1>

        <p className="mt-3 text-sm sm:text-base font-medium text-slate-100/90 max-w-md">
          Live Ball-by-Ball Scoring, Tournaments &amp; Broadcast Graphics
        </p>
        <p className="mt-1.5 text-sm sm:text-base font-semibold text-emerald-300" dir="rtl">
          کرکٹ اسکورنگ، ٹورنامنٹس اور اسٹیڈیم گرافکس کا نیا انداز
        </p>

        {/* Highlight Icons Row (clean flat icons, zero telemetry pills) */}
        <div className="mt-7 grid grid-cols-3 gap-4 sm:gap-8 text-xs font-semibold text-slate-200">
          <div className="flex flex-col items-center gap-1.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center">
              <Zap className="w-4 h-4" />
            </div>
            <span>Live Scoring</span>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 flex items-center justify-center">
              <Trophy className="w-4 h-4" />
            </div>
            <span>Leagues</span>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-300 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <span>Broadcast FX</span>
          </div>
        </div>
      </div>

      {/* Bottom Colorful Momentum Loader */}
      <div className="relative z-10 px-6 pb-8 max-w-sm w-full mx-auto space-y-2.5 text-center">
        <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
          <div className="anim-splash-progress h-full w-full rounded-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-amber-400" />
        </div>
        <p className="text-[11px] font-medium text-slate-300">
          Opening Stadium Workspace...
        </p>
      </div>
    </div>
  );
};
