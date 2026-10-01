import React from 'react';

export type LogoVariant = 'horizontal' | 'icon' | 'stacked' | 'monochrome' | 'white' | 'dark' | 'broadcast';

interface CricSphereLogoProps {
  className?: string;
  size?: number;
  variant?: LogoVariant;
  showText?: boolean;
  showTagline?: boolean;
  lightBackground?: boolean;
}

export const CricSphereLogo: React.FC<CricSphereLogoProps> = ({
  className = '',
  size = 36,
  variant = 'horizontal',
  showText = false,
  showTagline = false,
  lightBackground = false,
}) => {
  // If horizontal variant is requested and showText is not explicitly set, default to showing text
  const shouldRenderText = showText || variant === 'horizontal' || variant === 'stacked';
  const isStacked = variant === 'stacked';
  const isMonochrome = variant === 'monochrome';
  const isWhite = variant === 'white';

  // Primary colors
  const cyanGradStart = isMonochrome ? (lightBackground ? '#0f172a' : '#ffffff') : isWhite ? '#ffffff' : '#00D9FF';
  const cyanGradEnd = isMonochrome ? (lightBackground ? '#0f172a' : '#ffffff') : isWhite ? '#e2e8f0' : '#00A3FF';
  const limeAccent = isMonochrome ? (lightBackground ? '#0f172a' : '#ffffff') : isWhite ? '#ffffff' : '#B8FF3D';
  const coralDetail = isMonochrome ? (lightBackground ? '#475569' : '#94a3b8') : isWhite ? '#f1f5f9' : '#FF5A5F';
  const navyBase = isMonochrome ? (lightBackground ? '#000000' : '#ffffff') : isWhite ? '#ffffff' : '#111A4D';

  const textCricColor = lightBackground
    ? isMonochrome
      ? '#0f172a'
      : '#0a0f29'
    : '#ffffff';
  const textSphereColor = lightBackground
    ? isMonochrome
      ? '#334155'
      : '#008ba3'
    : isWhite
    ? '#ffffff'
    : '#00D9FF';

  return (
    <div
      className={`inline-flex items-center ${isStacked ? 'flex-col justify-center text-center gap-2' : 'gap-2.5'} select-none ${className}`}
      aria-label="CricSphere Brand Identity"
    >
      {/* Precision Vector Emblem: The Aerodynamic C-Sphere */}
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 transition-transform duration-300 hover:scale-105"
      >
        <defs>
          {/* Electric Cyan to Aqua Gradient for primary C-arc */}
          <linearGradient id={`cs-cyan-grad-${size}`} x1="15%" y1="10%" x2="90%" y2="90%">
            <stop offset="0%" stopColor={cyanGradStart} />
            <stop offset="100%" stopColor={cyanGradEnd} />
          </linearGradient>

          {/* Dynamic Velocity Neon Lime Gradient */}
          <linearGradient id={`cs-lime-grad-${size}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={limeAccent} />
            <stop offset="100%" stopColor={cyanGradStart} />
          </linearGradient>

          {/* Subtle Ambient Depth Gradient for Background Squircle if requested */}
          <linearGradient id={`cs-squircle-grad-${size}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#162261" />
            <stop offset="60%" stopColor="#0B1133" />
            <stop offset="100%" stopColor="#05081A" />
          </linearGradient>

          {/* Precision Cricket Seam Gradient with micro coral accent */}
          <linearGradient id={`cs-seam-grad-${size}`} x1="20%" y1="20%" x2="80%" y2="80%">
            <stop offset="0%" stopColor={limeAccent} />
            <stop offset="50%" stopColor={coralDetail} />
            <stop offset="100%" stopColor={cyanGradStart} />
          </linearGradient>

          {/* High Energy Vector Glow */}
          <filter id={`cs-glow-emblem-${size}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* 1. Outer Orbital Dynamic "C" Shell (Forward Kinetic Momentum) */}
        {/* Sweeps clockwise from top-right around through the left and finishes bottom-right with an athletic razor taper */}
        <path
          d="M 68 18 C 42 16 18 34 18 56 C 18 78 40 92 68 86 C 52 82 34 72 34 56 C 34 39 48 26 68 18 Z"
          fill={`url(#cs-cyan-grad-${size})`}
        />

        {/* 2. Core Cricket Seam Curve (Subtle twin parabolic spine along the inner C arc) */}
        <path
          d="M 64 27 C 46 32 36 43 36 56 C 36 69 46 76 64 79"
          stroke={`url(#cs-seam-grad-${size})`}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.9"
        />

        {/* 3. Micro Precision Seam Stitches (Orthogonal stitch vectors representing data packets & MCC cricket seam) */}
        <g stroke={coralDetail} strokeWidth="1.8" strokeLinecap="round" opacity="0.85">
          {/* Top stitch pair */}
          <line x1="56" y1="27" x2="59" y2="33" />
          <line x1="47" y1="33" x2="50" y2="39" />
          {/* Center apex stitch pair */}
          <line x1="40" y1="42" x2="43" y2="47" />
          <line x1="37" y1="53" x2="43" y2="54" />
          <line x1="39" y1="62" x2="44" y2="60" />
          {/* Bottom stitch pair */}
          <line x1="48" y1="71" x2="52" y2="66" />
          <line x1="57" y1="78" x2="60" y2="72" />
        </g>

        {/* 4. Live Speed & Telemetry Motion Ring (Upper Sphere Arc) */}
        <path
          d="M 52 14 C 64 12 79 17 86 28 C 91 36 91 46 87 54"
          stroke={limeAccent}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray="18 6"
        />

        {/* 5. Live Data Telemetry Nodes (Real-time speed, scoring & telemetry pulses) */}
        {/* Node 1: Fast ball exit vector */}
        <circle cx="86" cy="28" r="4.2" fill={limeAccent} />
        <circle cx="86" cy="28" r="7" stroke={limeAccent} strokeWidth="1.2" opacity="0.4" />

        {/* Node 2: Connected Ecosystem Satellite Node */}
        <circle cx="88" cy="46" r="3" fill={cyanGradStart} />

        {/* Node 3: Ground / DRS Impact Pulse */}
        <circle cx="73" cy="85" r="3.2" fill={coralDetail} />

        {/* 6. Inner Negative-Space Cricket Core Glow */}
        <circle cx="58" cy="54" r="9" fill={cyanGradStart} opacity="0.12" />
      </svg>

      {/* Modern High-Performance Wordmark "CRICSPHERE" */}
      {shouldRenderText && (
        <div className={`flex flex-col ${isStacked ? 'items-center' : 'items-start'} justify-center leading-none`}>
          <div className="flex items-center tracking-wider font-sans font-black uppercase text-base sm:text-lg select-none">
            <span
              style={{
                color: textCricColor,
                letterSpacing: '0.08em',
                fontWeight: 900,
              }}
            >
              CRIC
            </span>
            <span
              style={{
                color: textSphereColor,
                letterSpacing: '0.08em',
                fontWeight: 900,
                textShadow: lightBackground || isMonochrome ? 'none' : '0 0 16px rgba(0,217,255,0.45)',
              }}
            >
              SPHERE
            </span>
          </div>

          {showTagline && (
            <span
              className="text-[9px] font-mono font-bold tracking-[0.22em] uppercase mt-0.5"
              style={{ color: lightBackground ? '#64748b' : '#94a3b8' }}
            >
              Global Cricket Ecosystem
            </span>
          )}
        </div>
      )}
    </div>
  );
};
