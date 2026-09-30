import React from 'react';
import { BroadcastBallRecord } from '../../../types';

export type CurrentOverDisplayPreset =
  | 'simple_balls'
  | 'broadcast_capsules'
  | 'team_colour'
  | 'premium_animated'
  | 'minimal_ticker';

interface CurrentOverDisplayProps {
  balls: (BroadcastBallRecord | any)[];
  stylePreset?: CurrentOverDisplayPreset;
  maxBalls?: number;
  teamColor?: string;
  dotRingColor?: string;
  className?: string;
}

/**
 * Format individual cricket ball text and badges according to international scoring engine data:
 * 0 (dot), 1, 2, 3, 4, 6, W (wicket), WD (wide), NB (no ball), B (byes), LB (leg byes)
 */
export const CurrentOverDisplay: React.FC<CurrentOverDisplayProps> = ({
  balls = [],
  stylePreset = 'broadcast_capsules',
  maxBalls = 6,
  teamColor = '#38BDF8',
  dotRingColor = '#38BDF8',
  className = '',
}) => {
  // Safe fallback if balls array is empty (e.g. beginning of an over)
  const displayBalls = balls.length > 0 ? balls.slice(-maxBalls) : [];

  if (displayBalls.length === 0) {
    return (
      <div className={`flex items-center text-[10px] text-slate-400 italic font-mono ${className}`}>
        <span>Over starting...</span>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // STYLE 1: SIMPLE BALL SEQUENCE
  // --------------------------------------------------------------------------
  if (stylePreset === 'simple_balls') {
    return (
      <div className={`flex items-center gap-1.5 ${className}`}>
        {displayBalls.map((b, idx) => {
          const isWkt = Boolean(b.isWicket);
          const isFour = (b.batterRuns === 4 || b.runs === 4) && !b.isExtra && !b.extraType;
          const isSix = (b.batterRuns === 6 || b.runs === 6) && !b.isExtra && !b.extraType;
          const isDot = (b.batterRuns === 0 || b.runs === 0) && !b.isWicket && !b.isExtra && !b.extraType;

          let badgeColor = 'bg-slate-800 text-slate-200 border-slate-700';
          let label = b.text || b.batterRuns?.toString() || b.runs?.toString() || '0';

          if (isWkt) {
            badgeColor = 'bg-rose-600 text-white border-rose-500 font-black';
            label = 'W';
          } else if (isSix) {
            badgeColor = 'bg-amber-500 text-slate-950 border-amber-400 font-black';
            label = '6';
          } else if (isFour) {
            badgeColor = 'bg-sky-500 text-white border-sky-400 font-black';
            label = '4';
          } else if (b.extraType === 'wide' || b.text?.includes('wd')) {
            badgeColor = 'bg-sky-950 text-sky-300 border-sky-600 font-bold';
            label = 'WD';
          } else if (b.extraType === 'noball' || b.extraType === 'noBall' || b.text?.includes('nb')) {
            badgeColor = 'bg-indigo-950 text-indigo-300 border-indigo-600 font-bold';
            label = 'NB';
          } else if (b.extraType === 'legbye' || b.extraType === 'legBye' || b.text?.includes('lb')) {
            badgeColor = 'bg-teal-950 text-teal-300 border-teal-600 font-bold';
            label = 'LB';
          } else if (b.extraType === 'bye' || b.text?.includes('b')) {
            badgeColor = 'bg-amber-950 text-amber-300 border-amber-600 font-bold';
            label = 'B';
          } else if (isDot) {
            label = '•';
          }

          return (
            <div
              key={b.id || idx}
              className={`w-6 h-6 rounded-full border text-[11px] flex items-center justify-center font-mono shadow-sm flex-shrink-0 ${badgeColor}`}
            >
              {label}
            </div>
          );
        })}
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // STYLE 2: BROADCAST CAPSULES (Signature TV presentation)
  // --------------------------------------------------------------------------
  if (stylePreset === 'broadcast_capsules') {
    return (
      <div className={`flex items-center gap-1.5 ${className}`}>
        {displayBalls.map((b, idx) => {
          const isWkt = Boolean(b.isWicket);
          const isFour = (b.batterRuns === 4 || b.runs === 4) && !b.isExtra && !b.extraType;
          const isSix = (b.batterRuns === 6 || b.runs === 6) && !b.isExtra && !b.extraType;
          const isDot = (b.batterRuns === 0 || b.runs === 0) && !b.isWicket && !b.isExtra && !b.extraType;

          let bg = 'bg-white/10 text-white border-white/20';
          let text = b.text || b.batterRuns?.toString() || b.runs?.toString() || '0';

          if (isWkt) {
            bg = 'bg-gradient-to-r from-rose-600 to-rose-700 text-white border-rose-400 font-black animate-pulse shadow-rose-900/50 shadow-md';
            text = 'W';
          } else if (isSix) {
            bg = 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 border-amber-300 font-black shadow-amber-900/40 shadow-md';
            text = '6';
          } else if (isFour) {
            bg = 'bg-gradient-to-r from-sky-400 to-blue-600 text-white border-sky-300 font-black shadow-sky-900/40 shadow-md';
            text = '4';
          } else if (b.extraType === 'wide' || b.text?.includes('wd')) {
            bg = 'bg-cyan-950 text-cyan-300 border-cyan-500/60 font-bold';
            text = 'WD';
          } else if (b.extraType === 'noball' || b.extraType === 'noBall' || b.text?.includes('nb')) {
            bg = 'bg-indigo-950 text-indigo-200 border-indigo-500/60 font-bold';
            text = 'NB';
          } else if (b.extraType === 'legbye' || b.extraType === 'legBye' || b.text?.includes('lb')) {
            bg = 'bg-emerald-950 text-emerald-300 border-emerald-500/60 font-bold';
            text = 'LB';
          } else if (b.extraType === 'bye' || b.text?.includes('b')) {
            bg = 'bg-amber-950 text-amber-300 border-amber-500/60 font-bold';
            text = 'B';
          } else if (isDot) {
            text = '•';
          }

          return (
            <div
              key={b.id || idx}
              className={`h-5 min-w-[22px] px-1.5 rounded-full border text-[10px] font-mono flex items-center justify-center tracking-tighter ${bg}`}
            >
              {text}
            </div>
          );
        })}
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // STYLE 3: TEAM-COLOUR BALL SEQUENCE
  // --------------------------------------------------------------------------
  if (stylePreset === 'team_colour') {
    return (
      <div className={`flex items-center gap-1.5 ${className}`}>
        {displayBalls.map((b, idx) => {
          const isWkt = Boolean(b.isWicket);
          const isFour = (b.batterRuns === 4 || b.runs === 4) && !b.isExtra && !b.extraType;
          const isSix = (b.batterRuns === 6 || b.runs === 6) && !b.isExtra && !b.extraType;
          const isDot = (b.batterRuns === 0 || b.runs === 0) && !b.isWicket && !b.isExtra && !b.extraType;

          let style = {
            backgroundColor: `${teamColor}22`,
            borderColor: `${teamColor}66`,
            color: teamColor,
          };

          let label = b.text || b.batterRuns?.toString() || b.runs?.toString() || '0';

          if (isWkt) {
            style = {
              backgroundColor: '#E11D48',
              borderColor: '#FDA4AF',
              color: '#FFFFFF',
            };
            label = 'W';
          } else if (isSix) {
            style = {
              backgroundColor: '#F59E0B',
              borderColor: '#FDE68A',
              color: '#0F172A',
            };
            label = '6';
          } else if (isFour) {
            style = {
              backgroundColor: '#0284C7',
              borderColor: '#BAE6FD',
              color: '#FFFFFF',
            };
            label = '4';
          } else if (isDot) {
            label = '•';
          }

          return (
            <div
              key={b.id || idx}
              style={style}
              className="w-5 h-5 rounded-lg border font-mono text-[10px] font-black flex items-center justify-center shadow"
            >
              {label}
            </div>
          );
        })}
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // STYLE 4: PREMIUM ANIMATED SEQUENCE (Gold laurel accents + glowing rings)
  // --------------------------------------------------------------------------
  if (stylePreset === 'premium_animated') {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        {displayBalls.map((b, idx) => {
          const isWkt = Boolean(b.isWicket);
          const isFour = (b.batterRuns === 4 || b.runs === 4) && !b.isExtra && !b.extraType;
          const isSix = (b.batterRuns === 6 || b.runs === 6) && !b.isExtra && !b.extraType;
          const isDot = (b.batterRuns === 0 || b.runs === 0) && !b.isWicket && !b.isExtra && !b.extraType;

          let ringColor = dotRingColor || '#F59E0B';
          let content = b.text || b.batterRuns?.toString() || b.runs?.toString() || '0';

          if (isWkt) {
            return (
              <div
                key={b.id || idx}
                className="w-5 h-5 rounded-full bg-rose-600 text-white font-mono text-[10px] font-black border border-rose-300 flex items-center justify-center shadow-lg shadow-rose-600/40 animate-pulse"
              >
                W
              </div>
            );
          }

          if (isSix) {
            return (
              <div
                key={b.id || idx}
                className="w-5 h-5 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-300 text-slate-950 font-mono text-[10px] font-black border border-yellow-200 flex items-center justify-center shadow-lg shadow-amber-500/50 scale-110"
              >
                6
              </div>
            );
          }

          if (isFour) {
            return (
              <div
                key={b.id || idx}
                className="w-5 h-5 rounded-full bg-gradient-to-tr from-sky-600 to-cyan-400 text-white font-mono text-[10px] font-black border border-sky-200 flex items-center justify-center shadow-lg shadow-sky-500/50"
              >
                4
              </div>
            );
          }

          if (isDot) {
            return (
              <div
                key={b.id || idx}
                className="w-5 h-5 rounded-full border-2 flex items-center justify-center"
                style={{ borderColor: `${ringColor}80` }}
              >
                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: ringColor }} />
              </div>
            );
          }

          return (
            <div
              key={b.id || idx}
              className="w-5 h-5 rounded-full bg-black/60 border border-white/30 text-white font-mono text-[10px] font-bold flex items-center justify-center"
            >
              {content}
            </div>
          );
        })}
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // STYLE 5: MINIMAL TELEVISION TICKER (Scandinavian hairline data ticker)
  // --------------------------------------------------------------------------
  return (
    <div className={`flex items-center gap-1 font-mono text-xs ${className}`}>
      {displayBalls.map((b, idx) => {
        const isWkt = Boolean(b.isWicket);
        const isFour = (b.batterRuns === 4 || b.runs === 4) && !b.isExtra && !b.extraType;
        const isSix = (b.batterRuns === 6 || b.runs === 6) && !b.isExtra && !b.extraType;
        const isDot = (b.batterRuns === 0 || b.runs === 0) && !b.isWicket && !b.isExtra && !b.extraType;

        let char = b.text || b.batterRuns?.toString() || b.runs?.toString() || '0';
        let colorClass = 'text-slate-300';

        if (isWkt) {
          char = 'W';
          colorClass = 'text-rose-400 font-black';
        } else if (isSix) {
          char = '6';
          colorClass = 'text-amber-400 font-black';
        } else if (isFour) {
          char = '4';
          colorClass = 'text-sky-400 font-black';
        } else if (isDot) {
          char = '•';
          colorClass = 'text-slate-500 font-bold';
        }

        return (
          <span key={b.id || idx} className={`px-1 py-0.5 rounded bg-white/5 ${colorClass}`}>
            {char}
          </span>
        );
      })}
    </div>
  );
};
