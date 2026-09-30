import React from 'react';

interface CricSphereLogoProps {
  className?: string;
  size?: number;
  showText?: boolean;
}

export const CricSphereLogo: React.FC<CricSphereLogoProps> = ({
  className = '',
  size = 40,
  showText = false,
}) => {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {/* Unique CricSphere Sports-Tech Icon */}
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-md"
        aria-label="CricSphere Logo"
      >
        <defs>
          {/* Background Badge Gradient */}
          <linearGradient id="cs-bg-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#064e3b" />
            <stop offset="50%" stopColor="#022c22" />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>

          {/* Central Sphere Gradient */}
          <radialGradient id="cs-sphere-grad" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="45%" stopColor="#047857" />
            <stop offset="85%" stopColor="#064e3b" />
            <stop offset="100%" stopColor="#022c22" />
          </radialGradient>

          {/* Global Connectivity Orbit Gradient */}
          <linearGradient id="cs-orbit-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="50%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#a3e635" />
          </linearGradient>

          {/* Cricket Seam Gradient */}
          <linearGradient id="cs-seam-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="50%" stopColor="#fef08a" />
            <stop offset="100%" stopColor="#ffffff" />
          </linearGradient>

          {/* Core Accent Glow */}
          <filter id="cs-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="1.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Outer Premium Squircle Container */}
        <rect
          x="1.5"
          y="1.5"
          width="45"
          height="45"
          rx="13"
          fill="url(#cs-bg-grad)"
          stroke="#10b981"
          strokeWidth="1.2"
          strokeOpacity="0.45"
        />

        {/* Global Tech Orbit Ring (Back Arc) */}
        <path
          d="M 8.5 24 C 8.5 16.5 39.5 14 41.5 22"
          stroke="url(#cs-orbit-grad)"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeOpacity="0.45"
          strokeDasharray="3 2"
        />

        {/* The CricSphere - Core Cricket Ball & Globe */}
        <circle
          cx="24"
          cy="24"
          r="15"
          fill="url(#cs-sphere-grad)"
          stroke="#059669"
          strokeWidth="1.2"
        />

        {/* Sphere 3D Highlight Shine */}
        <ellipse
          cx="20"
          cy="16"
          rx="7"
          ry="3.5"
          fill="#ffffff"
          opacity="0.22"
          transform="rotate(-28 20 16)"
        />

        {/* Global Connectivity Meridian (Longitude Grid) */}
        <ellipse
          cx="24"
          cy="24"
          rx="7.5"
          ry="15"
          fill="none"
          stroke="#a7f3d0"
          strokeWidth="0.9"
          strokeDasharray="2 2"
          opacity="0.5"
        />

        {/* Latitude Equator Line */}
        <path
          d="M 9.5 24 Q 24 28 38.5 24"
          fill="none"
          stroke="#a7f3d0"
          strokeWidth="0.8"
          strokeDasharray="2 1.5"
          opacity="0.4"
        />

        {/* Signature Cricket Ball Seam (Dynamic Curved Seam) */}
        <path
          d="M 13.5 13.5 Q 22 25 34.5 34.5"
          fill="none"
          stroke="url(#cs-seam-grad)"
          strokeWidth="2.2"
          strokeLinecap="round"
          filter="url(#cs-glow)"
        />

        {/* Cricket Seam Precision Stitches */}
        <g stroke="#ffffff" strokeWidth="1.1" strokeLinecap="round" opacity="0.9">
          <line x1="16.5" y1="14.5" x2="14.5" y2="17" />
          <line x1="20.5" y1="18.5" x2="18.5" y2="21" />
          <line x1="24.5" y1="22.5" x2="22.5" y2="25" />
          <line x1="28.5" y1="26.5" x2="26.5" y2="29" />
          <line x1="32.5" y1="30.5" x2="30.5" y2="33" />
        </g>

        {/* Global Tech Orbit Ring (Front Arc - wrapping forward around sphere) */}
        <path
          d="M 6.5 26 C 8.5 34 38.5 34 41.5 24"
          stroke="url(#cs-orbit-grad)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Orbital Network Node (Glowing Tech Satellite Pin) */}
        <circle cx="39.5" cy="24.5" r="2.2" fill="#38bdf8" />
        <circle cx="39.5" cy="24.5" r="4.5" fill="#38bdf8" opacity="0.3" />

        {/* Core Cricket Red Accent Pulse at South-West */}
        <circle cx="9.5" cy="26" r="1.8" fill="#f43f5e" />
      </svg>

      {/* Optional Integrated Text Lockup */}
      {showText && (
        <div className="flex flex-col justify-center">
          <div className="flex items-center gap-1.5 leading-none">
            <span className="text-base sm:text-lg font-black tracking-wider text-white font-sans uppercase">
              CRIC<span className="text-emerald-400">SPHERE</span>
            </span>
          </div>
          <span className="text-[9px] font-mono font-bold tracking-widest text-emerald-400/80 uppercase">
            Global Cricket Platform
          </span>
        </div>
      )}
    </div>
  );
};
