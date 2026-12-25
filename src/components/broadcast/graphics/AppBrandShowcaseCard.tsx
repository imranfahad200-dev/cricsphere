import React from 'react';
import { BroadcastMatchState } from '../../../types';
import {
  BroadcastPackageTheme,
  getBroadcastPackage,
} from '../../../services/broadcastPackageRegistry';

interface AppBrandShowcaseCardProps {
  matchState: BroadcastMatchState;
  opacity?: number;
  broadcastPackage?: BroadcastPackageTheme;
}

const PLATFORM_FEATURES = [
  { label: 'LIVE SCORING', color: '#22D3EE' },
  { label: '4K GRAPHICS', color: '#10B981' },
  { label: 'PRO STATS', color: '#FACC15' },
  { label: 'BOARDS & LEAGUES', color: '#A78BFA' },
];

const ENERGY_PARTICLES = [
  { left: '6%', bottom: '18%', size: 6, dx: '18px', dur: '3.1s', delay: '0s', color: '#22D3EE' },
  { left: '15%', bottom: '8%', size: 5, dx: '-12px', dur: '3.5s', delay: '0.4s', color: '#10B981' },
  { left: '28%', bottom: '14%', size: 7, dx: '22px', dur: '2.9s', delay: '0.7s', color: '#FACC15' },
  { left: '48%', bottom: '10%', size: 5, dx: '-16px', dur: '3.3s', delay: '0.25s', color: '#38BDF8' },
  { left: '66%', bottom: '16%', size: 6, dx: '14px', dur: '3.0s', delay: '0.55s', color: '#34D399' },
  { left: '84%', bottom: '12%', size: 7, dx: '-20px', dur: '2.8s', delay: '0.8s', color: '#FDE047' },
  { left: '94%', bottom: '8%', size: 5, dx: '-14px', dur: '3.4s', delay: '0.15s', color: '#A78BFA' },
];

/**
 * Glossy 3D-styled CricSphere Cricket Ball Emblem SVG with counter-rotating orbits
 */
const CricSphereOrbObject: React.FC = () => (
  <div
    className="relative w-[124px] h-[124px] sm:w-[152px] sm:h-[152px] flex items-center justify-center shrink-0"
    style={{ perspective: '900px' }}
  >
    {/* Expanding radar pulses behind the sphere */}
    <div
      aria-hidden="true"
      className="app-radar-pulse pointer-events-none absolute inset-3 rounded-full border-2 border-cyan-300/80"
      style={{ boxShadow: '0 0 24px rgba(34,211,238,0.6)' }}
    />
    <div
      aria-hidden="true"
      className="app-radar-pulse pointer-events-none absolute inset-3 rounded-full border border-emerald-300/75"
      style={{ animationDelay: '1.2s' }}
    />

    {/* Orbit Ring A (Cyan + Gold satellite) */}
    <div
      aria-hidden="true"
      className="app-orbit-a pointer-events-none absolute inset-0 rounded-full"
      style={{
        border: '2.5px solid rgba(34,211,238,0.9)',
        boxShadow: '0 0 18px rgba(34,211,238,0.85), inset 0 0 12px rgba(34,211,238,0.45)',
      }}
    >
      <span
        className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-amber-300"
        style={{ boxShadow: '0 0 14px #FACC15, 0 0 6px #FFFFFF' }}
      />
    </div>

    {/* Orbit Ring B (Emerald + White satellite) */}
    <div
      aria-hidden="true"
      className="app-orbit-b pointer-events-none absolute inset-1.5 rounded-full"
      style={{
        border: '2px solid rgba(52,211,153,0.92)',
        boxShadow: '0 0 16px rgba(16,185,129,0.8)',
      }}
    >
      <span
        className="absolute -bottom-1.5 right-6 w-2.5 h-2.5 rounded-full bg-white"
        style={{ boxShadow: '0 0 12px #22D3EE, 0 0 6px #FFFFFF' }}
      />
    </div>

    {/* Center 3D Glossy Sphere + Rotating Cricket Seam */}
    <div className="relative w-[78px] h-[78px] sm:w-[96px] sm:h-[96px] flex items-center justify-center">
      <svg
        viewBox="0 0 120 120"
        className="w-full h-full"
        style={{
          filter:
            'drop-shadow(0 0 20px rgba(34,211,238,0.75)) drop-shadow(0 12px 22px rgba(0,0,0,0.65))',
        }}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="csBrandBallGrad" cx="32%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="18%" stopColor="#67E8F9" />
            <stop offset="52%" stopColor="#0284C7" />
            <stop offset="82%" stopColor="#065F46" />
            <stop offset="100%" stopColor="#022C22" />
          </radialGradient>
          <radialGradient id="csBrandGlassRim" cx="50%" cy="50%" r="50%">
            <stop offset="76%" stopColor="rgba(255,255,255,0)" />
            <stop offset="94%" stopColor="rgba(250,204,21,0.45)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0.85)" />
          </radialGradient>
          <clipPath id="csBrandSphereClip">
            <circle cx="60" cy="60" r="50" />
          </clipPath>
        </defs>

        {/* Sphere base */}
        <circle cx="60" cy="60" r="50" fill="url(#csBrandBallGrad)" />

        {/* Rotating stitched cricket seam & latitude arc inside sphere */}
        <g clipPath="url(#csBrandSphereClip)" className="app-ball-spin" style={{ transformOrigin: '60px 60px' }}>
          <path
            d="M-4 38 C 32 52, 88 68, 124 82"
            stroke="#FEF08A"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray="6 5"
            fill="none"
          />
          <path
            d="M-4 28 C 32 42, 88 58, 124 72"
            stroke="rgba(255,255,255,0.82)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="4 6"
            fill="none"
          />
          <path
            d="M-4 48 C 32 62, 88 78, 124 92"
            stroke="rgba(255,255,255,0.72)"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeDasharray="4 6"
            fill="none"
          />
        </g>

        {/* Crisp glass specular highlight */}
        <ellipse cx="42" cy="36" rx="18" ry="10" transform="rotate(-28 42 36)" fill="rgba(255,255,255,0.52)" />
        <ellipse cx="38" cy="33" rx="7" ry="4" transform="rotate(-28 38 33)" fill="#FFFFFF" />

        {/* Outer prismatic glass rim */}
        <circle cx="60" cy="60" r="50" fill="url(#csBrandGlassRim)" stroke="rgba(255,255,255,0.88)" strokeWidth="2" />
      </svg>
    </div>

    {/* Ground glow reflection */}
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 w-[74%] h-[9px] rounded-full blur-md"
      style={{
        background: 'linear-gradient(90deg, transparent, #22D3EE, #FACC15, #10B981, transparent)',
        opacity: 0.92,
      }}
    />
  </div>
);

export const AppBrandShowcaseCard: React.FC<AppBrandShowcaseCardProps> = ({
  matchState,
  opacity = 1,
  broadcastPackage,
}) => {
  const pkg = broadcastPackage || getBroadcastPackage();
  const gt = pkg.graphicsTheme;
  const copy = pkg.copy;
  const textShadow = gt.textShadow;
  const featureColors = [gt.accentA, gt.accentB, gt.accentC, gt.accentA];

  return (
    <div
      className="pointer-events-none select-none relative overflow-visible mx-auto w-[96vw] max-w-[920px]"
      style={{ opacity }}
      role="status"
      aria-label="Powered by CricSphere Live Cricket Platform"
    >
      {/* Floating Luminous Energy Particles */}
      <div aria-hidden="true" className="pointer-events-none absolute -inset-x-6 -top-8 -bottom-4 overflow-visible z-0">
        {ENERGY_PARTICLES.map((pt, i) => (
          <span
            key={i}
            className="milestone-sparkle-float absolute rounded-full"
            style={{
              left: pt.left,
              bottom: pt.bottom,
              width: `${pt.size}px`,
              height: `${pt.size}px`,
              background: pt.color,
              boxShadow: `0 0 12px ${pt.color}, 0 0 5px #FFFFFF`,
              ['--spark-dx' as string]: pt.dx,
              ['--spark-dur' as string]: pt.dur,
              ['--spark-delay' as string]: pt.delay,
            }}
          />
        ))}
      </div>

      {/*
        TWO SEPARATE TRANSPARENT FLOATING ZONES:
        1) LEFT: Next-level 3D-styled rotating CricSphere orb emblem
        2) RIGHT: Translucent holographic identity & platform capability showcase
      */}
      <div className="relative z-10 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-5 overflow-visible">
        {/* LEFT: SEPARATE 3D ORBITING CRICSPHERE OBJECT */}
        <div className="app-crest-flip-in shrink-0">
          <div className="app-crest-float">
            <CricSphereOrbObject />
          </div>
        </div>

        {/* RIGHT: SEPARATE TRANSPARENT GLASS IDENTITY PANEL */}
        <div
          className={`app-panel-reveal relative flex-1 min-w-0 w-full overflow-hidden backdrop-blur-md ${gt.borderRadiusClass}`}
          style={{
            background: gt.brandGradient,
            clipPath: gt.clipPath,
            border: `1.5px solid ${gt.brandBorder}`,
            boxShadow: gt.shadow,
          }}
        >
          {/* Sweeping Diagonal Holographic Foil */}
          <div
            aria-hidden="true"
            className="milestone-foil-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(186,230,253,0.28) 50%, rgba(255,255,255,0.42) 65%, transparent 100%)',
            }}
          />

          {/* Top Eyebrow Bar */}
          <div
            className="relative z-10 flex items-center justify-between gap-2 px-4 sm:px-6 py-1.5 border-b"
            style={{ borderColor: gt.dividerColor, background: gt.ribbonBg }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="relative flex h-2.5 w-2.5 shrink-0">
                <span
                  className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                  style={{ background: gt.accentA }}
                />
                <span
                  className="relative inline-flex rounded-full h-2.5 w-2.5"
                  style={{ background: gt.accentA, boxShadow: `0 0 8px ${gt.accentA}` }}
                />
              </span>
              <span
                className={`text-[10px] font-black uppercase ${gt.kickerTracking} truncate`}
                style={{ color: gt.accentB, textShadow }}
              >
                POWERED BY OFFICIAL PLATFORM · {pkg.shortName.toUpperCase()}
              </span>
            </div>

            {/* Animated Broadcast Signal Bars */}
            <div className="flex items-end gap-[2.5px] h-3 shrink-0" aria-hidden="true">
              {[0, 0.18, 0.36, 0.54].map((delay, i) => (
                <span
                  key={i}
                  className="app-signal-bar w-[3px] rounded-full"
                  style={{
                    height: `${55 + i * 15}%`,
                    animationDelay: `${delay}s`,
                    background: gt.accentA,
                    boxShadow: `0 0 6px ${gt.accentA}`,
                  }}
                />
              ))}
            </div>
          </div>

          {/* Main Identity Content */}
          <div className="relative z-10 px-4 sm:px-6 py-3.5 sm:py-4 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
              <h2
                className={`app-wordmark-shimmer text-3xl sm:text-[46px] leading-none select-none ${gt.headingFontClass}`}
                style={{
                  backgroundImage: gt.brandWordmarkGradient,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  filter: gt.isLight
                    ? 'none'
                    : `drop-shadow(0 0 18px ${gt.accentA}88) drop-shadow(0 5px 12px rgba(0,0,0,0.68))`,
                }}
              >
                CricSphere
              </h2>

              <span
                className="text-[10px] font-mono font-black uppercase tracking-[0.2em] shrink-0"
                style={{ color: gt.textPrimary, textShadow }}
              >
                {copy.appBrandTag}
              </span>
            </div>

            <p
              className="text-xs sm:text-sm font-bold mt-1 tracking-wide"
              style={{ color: gt.textSecondary, textShadow }}
            >
              {copy.appBrandSubtitle}
            </p>

            {/* Staggered Capability Chips */}
            <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-1.5 sm:gap-2">
              {PLATFORM_FEATURES.map((feat, idx) => {
                const fc = featureColors[idx % featureColors.length];
                return (
                  <span
                    key={feat.label}
                    className="app-chip-pop px-2.5 py-1 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] backdrop-blur-sm"
                    style={{
                      animationDelay: `${0.28 + idx * 0.08}s`,
                      color: gt.textPrimary,
                      background: gt.isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.12)',
                      border: `1px solid ${fc}`,
                      boxShadow: gt.isLight ? 'none' : `0 0 12px ${fc}44`,
                      textShadow,
                    }}
                  >
                    {feat.label}
                  </span>
                );
              })}
            </div>

            {/* Bottom Match Context Whisper */}
            <div
              className="mt-3 pt-2 border-t flex flex-wrap items-center justify-center sm:justify-between gap-2 text-[10px] font-mono font-bold"
              style={{ borderColor: gt.dividerColor, color: gt.textMuted, textShadow }}
            >
              <span>
                LIVE: {matchState.homeShortName || matchState.battingTeamShort} VS{' '}
                {matchState.awayShortName || matchState.bowlingTeamShort} · {matchState.format}
              </span>
              <span className="tracking-[0.16em] uppercase" style={{ color: gt.accentB }}>
                {pkg.code} · {pkg.category.toUpperCase()}
              </span>
            </div>
          </div>

          {/* Luminous Prismatic Bottom Edge */}
          <div className="h-[3px] w-full" style={{ background: gt.beamGradient }} />
        </div>
      </div>
    </div>
  );
};
