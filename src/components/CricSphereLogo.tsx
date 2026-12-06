import React, { useId } from 'react';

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
  const uid = useId().replace(/:/g, '');
  const shouldRenderText = showText || variant === 'horizontal' || variant === 'stacked';
  const isStacked = variant === 'stacked';
  const isMonochrome = variant === 'monochrome';
  const isWhite = variant === 'white';

  // Crickslab-inspired vibrant turf emerald, lime, crimson & gold athletic palette
  const hexRimStart = isMonochrome
    ? lightBackground
      ? '#0f172a'
      : '#ffffff'
    : isWhite
      ? '#ffffff'
      : '#34D399';
  const hexRimEnd = isMonochrome
    ? lightBackground
      ? '#334155'
      : '#cbd5e1'
    : isWhite
      ? '#e2e8f0'
      : '#A3E635';
  const leftFacet = isMonochrome
    ? lightBackground
      ? '#1e293b'
      : '#334155'
    : isWhite
      ? '#0f172a'
      : '#065F46';
  const rightFacet = isMonochrome
    ? lightBackground
      ? '#0f172a'
      : '#1e293b'
    : isWhite
      ? '#020617'
      : '#042F2E';
  const stumpColor = isMonochrome && !lightBackground ? '#0f172a' : '#FFFFFF';
  const ballMain = isMonochrome ? (lightBackground ? '#0f172a' : '#ffffff') : isWhite ? '#e2e8f0' : '#E11D48';
  const ballHighlight = isMonochrome ? (lightBackground ? '#475569' : '#e2e8f0') : isWhite ? '#ffffff' : '#F59E0B';

  const textCricColor = lightBackground ? (isMonochrome ? '#0f172a' : '#06281E') : '#FFFFFF';
  const textSphereColor = lightBackground
    ? isMonochrome
      ? '#334155'
      : '#059669'
    : isWhite
      ? '#FFFFFF'
      : '#4ADE80';

  return (
    <div
      className={`inline-flex items-center ${isStacked ? 'flex-col justify-center text-center gap-2' : 'gap-2.5'} select-none ${className}`}
      aria-label="CricSphere Brand Identity"
    >
      {/* Crickslab-Style Hexagonal Turf Crest with Three Stumps & Orbital Crimson Ball */}
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 transition-transform duration-200 hover:scale-105"
      >
        <defs>
          <linearGradient id={`cs-hex-rim-${uid}`} x1="15%" y1="5%" x2="85%" y2="95%">
            <stop offset="0%" stopColor={hexRimStart} />
            <stop offset="100%" stopColor={hexRimEnd} />
          </linearGradient>

          <linearGradient id={`cs-swoosh-${uid}`} x1="10%" y1="75%" x2="90%" y2="25%">
            <stop offset="0%" stopColor={ballMain} />
            <stop offset="65%" stopColor={ballMain} />
            <stop offset="100%" stopColor={ballHighlight} />
          </linearGradient>
        </defs>

        {/* Outer White Frame & Emerald-Lime Hexagonal Shield */}
        <polygon
          points="50,5 90,27.5 90,72.5 50,95 10,72.5 10,27.5"
          fill="#031418"
          stroke={isWhite ? '#FFFFFF' : '#F8FAFC'}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <polygon
          points="50,11 84,30 84,70 50,89 16,70 16,30"
          fill={rightFacet}
          stroke={`url(#cs-hex-rim-${uid})`}
          strokeWidth="4.2"
          strokeLinejoin="round"
        />
        {/* Left Emerald Facet Split */}
        <polygon points="50,11 50,89 16,70 16,30" fill={leftFacet} opacity="0.88" />

        {/* Subtle Behind-Stumps Motion Tail */}
        <path
          d="M 24 60 C 20 48, 38 35, 65 31"
          stroke={ballMain}
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity="0.72"
        />

        {/* Three Clean White Cricket Wickets (Stumps + Bails) */}
        <g fill={stumpColor}>
          {/* Left, Center, Right Stumps */}
          <rect x="33" y="33" width="6.5" height="44" rx="3.2" />
          <rect x="46.75" y="33" width="6.5" height="44" rx="3.2" />
          <rect x="60.5" y="33" width="6.5" height="44" rx="3.2" />
          {/* Left & Right Bails */}
          <rect x="32.5" y="27.5" width="16" height="3.6" rx="1.8" />
          <rect x="51.5" y="27.5" width="16" height="3.6" rx="1.8" />
        </g>

        {/* Dynamic Orbital Ball Trajectory Swoosh */}
        <path
          d="M 21 56 C 24 72, 49 69, 75 43"
          stroke={`url(#cs-swoosh-${uid})`}
          strokeWidth="7.2"
          strokeLinecap="round"
        />
        <path
          d="M 27 61 C 38 66, 54 60, 72 44"
          stroke={ballHighlight}
          strokeWidth="2.1"
          strokeLinecap="round"
          opacity="0.92"
        />

        {/* Stitched Cricket Ball */}
        <circle cx="75" cy="40" r="10.2" fill={ballMain} stroke={ballHighlight} strokeWidth="2.2" />
        <line x1="70.5" y1="33.5" x2="79.5" y2="46.5" stroke="#FEF3C7" strokeWidth="1.4" strokeLinecap="round" strokeDasharray="2 1.8" />
        <line x1="73" y1="32" x2="82" y2="45" stroke="#FEF3C7" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="2 1.8" />
      </svg>

      {/* Athletic Sports-Tech Wordmark */}
      {shouldRenderText && (
        <div className={`flex flex-col ${isStacked ? 'items-center' : 'items-start'} justify-center leading-none`}>
          <div className="flex items-center tracking-wider font-display font-black uppercase text-base sm:text-lg select-none">
            <span
              style={{
                color: textCricColor,
                letterSpacing: '0.07em',
                fontWeight: 900,
              }}
            >
              CRIC
            </span>
            <span
              style={{
                color: textSphereColor,
                letterSpacing: '0.07em',
                fontWeight: 900,
              }}
            >
              SPHERE
            </span>
          </div>

          {showTagline && (
            <span
              className="text-[9px] font-mono font-bold tracking-[0.2em] uppercase mt-0.5"
              style={{ color: lightBackground ? '#475569' : '#94a3b8' }}
            >
              Live Cricket Platform
            </span>
          )}
        </div>
      )}
    </div>
  );
};
