import React from 'react';

interface SignProps {
  className?: string;
}

/**
 * Combined 5-Category Leaderboard Crest
 */
export const AllRankingsEmblem: React.FC<SignProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M4 19.5H20"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <rect x="4.5" y="12" width="4" height="7.5" rx="1" stroke="currentColor" strokeWidth="1.7" />
    <rect x="10" y="6.5" width="4" height="13" rx="1" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.7" />
    <rect x="15.5" y="9.5" width="4" height="10" rx="1" stroke="currentColor" strokeWidth="1.7" />
    <path
      d="M12 2.2L12.7 3.6L14.2 3.8L13.1 4.9L13.4 6.4L12 5.7L10.6 6.4L10.9 4.9L9.8 3.8L11.3 3.6L12 2.2Z"
      fill="currentColor"
    />
  </svg>
);

/**
 * Team Ranking Crest: Governance shield with 3-player squad formation
 */
export const TeamRankingSign: React.FC<SignProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M12 2.5L19.5 5.3V11.2C19.5 16.1 16.3 19.9 12 21.5C7.7 19.9 4.5 16.1 4.5 11.2V5.3L12 2.5Z"
      fill="currentColor"
      fillOpacity="0.14"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    {/* Center Captain */}
    <circle cx="12" cy="8.5" r="1.6" fill="currentColor" />
    <path
      d="M9.3 15.2C9.3 13.4 10.5 12.2 12 12.2C13.5 12.2 14.7 13.4 14.7 15.2"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
    {/* Left & Right Squadmates */}
    <circle cx="8" cy="9.8" r="1.15" fill="currentColor" fillOpacity="0.85" />
    <path
      d="M6.3 14.8C6.3 13.5 7 12.7 8 12.7"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <circle cx="16" cy="9.8" r="1.15" fill="currentColor" fillOpacity="0.85" />
    <path
      d="M17.7 14.8C17.7 13.5 17 12.7 16 12.7"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Batsman Posture Sign: Dynamic helmeted batter executing front-foot cover drive
 */
export const BatsmanPostureSign: React.FC<SignProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Helmeted Head & Visor */}
    <circle cx="11.5" cy="4.8" r="1.9" fill="currentColor" />
    <path d="M13.2 4.8H14.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    {/* Torso leaning into stride */}
    <path
      d="M11 7.2L9.5 12.5"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
    />
    {/* Front & Back Stride Legs */}
    <path
      d="M9.6 12.5L6.5 19.5M9.8 12.5L13.8 16.5L12.8 20.2"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Arms gripping handle */}
    <path
      d="M10.7 8.4L14.3 10.6L15.4 9.5"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Bat swinging through ball */}
    <path
      d="M14.6 9.8L19.6 16.2"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    {/* Cricket Ball & Shot Arc */}
    <circle cx="19.5" cy="8.2" r="1.6" fill="currentColor" />
    <path
      d="M16.2 6.2C17.6 5.4 19.2 5.4 20.4 6.2"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeOpacity="0.7"
    />
  </svg>
);

/**
 * Bowler Posture Sign: Dynamic delivery stride with overhead bowling arm & ball release
 */
export const BowlerPostureSign: React.FC<SignProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Head */}
    <circle cx="11.2" cy="6.2" r="1.8" fill="currentColor" />
    {/* Overhead Bowling Arm & Released Ball */}
    <path
      d="M11.6 8.5L15.4 3.4"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle cx="17.8" cy="3.8" r="1.5" fill="currentColor" />
    {/* Motion Arc */}
    <path
      d="M14 2.5C16.2 2 18.4 3 19.6 5"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeOpacity="0.7"
    />
    {/* Leading Front Arm */}
    <path
      d="M10.8 8.8L6.8 11.2"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    {/* Athletic Torso */}
    <path
      d="M11.2 8.4L10.4 13.8"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
    />
    {/* Delivery Stride Legs */}
    <path
      d="M10.4 13.8L6.4 19.8M10.6 13.8L14.8 17.5L13.8 20.6"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Stumps Target */}
    <path
      d="M19.2 14.5V20.5M20.8 14.5V20.5M18.6 14.5H21.4"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeOpacity="0.85"
    />
  </svg>
);

/**
 * All-Rounder Sign: Crossed Cricket Bat & Seam Ball inside Dual-Discipline Orbit
 */
export const AllRounderPostureSign: React.FC<SignProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Dynamic Orbit Ring */}
    <circle
      cx="12"
      cy="12"
      r="9.2"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeDasharray="4 2.5"
      strokeOpacity="0.65"
    />
    {/* Cricket Bat Blade + Handle */}
    <path
      d="M6.2 17.8L8.4 15.6"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path
      d="M8.6 15.4L14.2 9.8C14.7 9.3 15.5 9.3 16 9.8L16.2 10C16.7 10.5 16.7 11.3 16.2 11.8L10.6 17.4C10.1 17.9 9.3 17.9 8.8 17.4L8.6 17.2C8.1 16.7 8.1 15.9 8.6 15.4Z"
      fill="currentColor"
      fillOpacity="0.25"
      stroke="currentColor"
      strokeWidth="1.7"
    />
    {/* Stitched Seam Cricket Ball */}
    <circle
      cx="15.8"
      cy="7.8"
      r="2.8"
      fill="currentColor"
      fillOpacity="0.9"
    />
    <path
      d="M14.2 6.4C15.2 7.3 16.4 8.3 17.4 9.2"
      stroke="#081326"
      strokeWidth="1.1"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Keeper Posture Sign: Wicketkeeper in classic crouch behind stumps with gloves raised
 */
export const KeeperPostureSign: React.FC<SignProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Three Stumps & Bails */}
    <path
      d="M5.5 5.5V20M8 5.5V20M10.5 5.5V20M4.8 5.5H11.2"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeOpacity="0.85"
    />
    {/* Keeper Helmeted Head in Crouch */}
    <circle cx="15.5" cy="8.2" r="1.8" fill="currentColor" />
    {/* Crouched Torso & Pads */}
    <path
      d="M15.4 10.3L16.2 14.5L13.5 17.8L14.2 20.5M16.2 14.5L19.4 17.5L18.8 20.5"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Raised Keeping Gloves Ready to Catch/Stump */}
    <path
      d="M15.2 11.4L12.6 11.8"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <rect
      x="10.4"
      y="9.8"
      width="3"
      height="3.4"
      rx="1.2"
      fill="currentColor"
      fillOpacity="0.9"
    />
    {/* Incoming Ball */}
    <circle cx="18.8" cy="5.5" r="1.35" fill="currentColor" />
  </svg>
);
