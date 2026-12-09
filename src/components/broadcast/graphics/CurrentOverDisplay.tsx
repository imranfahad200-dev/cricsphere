import React from 'react';
import { BroadcastBallRecord } from '../../../types';
import { formatDeliveryBadge } from '../../../utils/deliveryNotation';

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
  widePenalty?: number;
  noBallPenalty?: number;
  className?: string;
}

/**
 * Format individual cricket ball text and badges according to Crickslab & ICC scoring engine data:
 * • (dot), 1..6, W / W+1 (wicket), WD / WD+1..WD+4 (wides), NB / NB+1..NB+6 / NB+1B (no ball),
 * 1B..4B (byes), 1LB..4LB (leg byes), 5P (penalty)
 */
export const CurrentOverDisplay: React.FC<CurrentOverDisplayProps> = ({
  balls = [],
  stylePreset = 'broadcast_capsules',
  maxBalls = 6,
  teamColor = '#38BDF8',
  dotRingColor = '#38BDF8',
  widePenalty = 1,
  noBallPenalty = 1,
  className = '',
}) => {
  const displayBalls = balls.length > 0 ? balls.slice(-maxBalls) : [];

  if (displayBalls.length === 0) {
    return (
      <div className={`flex items-center text-[10px] text-slate-400 italic font-mono ${className}`}>
        <span>Over starting...</span>
      </div>
    );
  }

  const formatBall = (b: any) => formatDeliveryBadge(b, { widePenalty, noBallPenalty });

  // --------------------------------------------------------------------------
  // STYLE 1: SIMPLE BALL SEQUENCE
  // --------------------------------------------------------------------------
  if (stylePreset === 'simple_balls') {
    return (
      <div className={`flex items-center gap-1.5 flex-wrap sm:flex-nowrap ${className}`}>
        {displayBalls.map((b, idx) => {
          const { label, kind, isBoundary, tooltip } = formatBall(b);

          let badgeColor = 'bg-slate-800 text-slate-200 border-slate-700';
          if (kind === 'wicket') {
            badgeColor = 'bg-rose-600 text-white border-rose-500 font-black';
          } else if (kind === 'six') {
            badgeColor = 'bg-amber-500 text-slate-950 border-amber-400 font-black';
          } else if (kind === 'four') {
            badgeColor = 'bg-sky-500 text-white border-sky-400 font-black';
          } else if (kind === 'wide') {
            badgeColor = isBoundary
              ? 'bg-sky-900 text-sky-200 border-sky-400 font-black ring-1 ring-sky-400/40'
              : 'bg-sky-950 text-sky-300 border-sky-600 font-bold';
          } else if (kind === 'noball') {
            badgeColor = isBoundary
              ? 'bg-indigo-900 text-indigo-100 border-indigo-400 font-black ring-1 ring-indigo-400/40'
              : 'bg-indigo-950 text-indigo-300 border-indigo-600 font-bold';
          } else if (kind === 'legbye') {
            badgeColor = isBoundary
              ? 'bg-teal-900 text-teal-100 border-teal-400 font-black ring-1 ring-teal-400/40'
              : 'bg-teal-950 text-teal-300 border-teal-600 font-bold';
          } else if (kind === 'bye') {
            badgeColor = isBoundary
              ? 'bg-amber-900 text-amber-100 border-amber-400 font-black ring-1 ring-amber-400/40'
              : 'bg-amber-950 text-amber-300 border-amber-600 font-bold';
          } else if (kind === 'penalty') {
            badgeColor = 'bg-rose-950 text-rose-300 border-rose-600 font-bold';
          }

          return (
            <div
              key={b.id || idx}
              title={tooltip}
              className={`min-w-[24px] h-6 px-1.5 rounded-full border text-[11px] flex items-center justify-center font-mono shadow-sm flex-shrink-0 whitespace-nowrap ${badgeColor}`}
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
          const { label, kind, isBoundary, tooltip } = formatBall(b);

          let bg = 'bg-white/10 text-white border-white/20';
          if (kind === 'wicket') {
            bg = 'bg-gradient-to-r from-rose-600 to-rose-700 text-white border-rose-400 font-black animate-pulse shadow-rose-900/50 shadow-md';
          } else if (kind === 'six') {
            bg = 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 border-amber-300 font-black shadow-amber-900/40 shadow-md';
          } else if (kind === 'four') {
            bg = 'bg-gradient-to-r from-sky-400 to-blue-600 text-white border-sky-300 font-black shadow-sky-900/40 shadow-md';
          } else if (kind === 'wide') {
            bg = isBoundary
              ? 'bg-cyan-900 text-cyan-200 border-cyan-400 font-black shadow-sm'
              : 'bg-cyan-950 text-cyan-300 border-cyan-500/60 font-bold';
          } else if (kind === 'noball') {
            bg = isBoundary
              ? 'bg-indigo-900 text-indigo-100 border-indigo-400 font-black shadow-sm'
              : 'bg-indigo-950 text-indigo-200 border-indigo-500/60 font-bold';
          } else if (kind === 'legbye') {
            bg = isBoundary
              ? 'bg-emerald-900 text-emerald-100 border-emerald-400 font-black shadow-sm'
              : 'bg-emerald-950 text-emerald-300 border-emerald-500/60 font-bold';
          } else if (kind === 'bye') {
            bg = isBoundary
              ? 'bg-amber-900 text-amber-100 border-amber-400 font-black shadow-sm'
              : 'bg-amber-950 text-amber-300 border-amber-500/60 font-bold';
          } else if (kind === 'penalty') {
            bg = 'bg-rose-950 text-rose-300 border-rose-500/60 font-bold';
          }

          return (
            <div
              key={b.id || idx}
              title={tooltip}
              className={`h-5 min-w-[22px] px-1.5 rounded-full border text-[10px] font-mono flex items-center justify-center tracking-tight whitespace-nowrap flex-shrink-0 ${bg}`}
            >
              {label}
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
          const { label, kind, tooltip } = formatBall(b);

          let style: React.CSSProperties = {
            backgroundColor: `${teamColor}22`,
            borderColor: `${teamColor}66`,
            color: teamColor,
          };

          if (kind === 'wicket') {
            style = {
              backgroundColor: '#E11D48',
              borderColor: '#FDA4AF',
              color: '#FFFFFF',
            };
          } else if (kind === 'six') {
            style = {
              backgroundColor: '#F59E0B',
              borderColor: '#FDE68A',
              color: '#0F172A',
            };
          } else if (kind === 'four') {
            style = {
              backgroundColor: '#0284C7',
              borderColor: '#BAE6FD',
              color: '#FFFFFF',
            };
          } else if (kind === 'wide') {
            style = {
              backgroundColor: '#083344',
              borderColor: '#06B6D4',
              color: '#67E8F9',
            };
          } else if (kind === 'noball') {
            style = {
              backgroundColor: '#1E1B4B',
              borderColor: '#6366F1',
              color: '#C7D2FE',
            };
          } else if (kind === 'bye') {
            style = {
              backgroundColor: '#451A03',
              borderColor: '#F59E0B',
              color: '#FDE68A',
            };
          } else if (kind === 'legbye') {
            style = {
              backgroundColor: '#042F2E',
              borderColor: '#14B8A6',
              color: '#99F6E4',
            };
          }

          return (
            <div
              key={b.id || idx}
              title={tooltip}
              style={style}
              className="min-w-[22px] h-5 px-1.5 rounded-lg border font-mono text-[10px] font-black flex items-center justify-center shadow whitespace-nowrap flex-shrink-0"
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
      <div className={`flex items-center gap-1.5 ${className}`}>
        {displayBalls.map((b, idx) => {
          const { label, kind, tooltip } = formatBall(b);
          const ringColor = dotRingColor || '#F59E0B';

          if (kind === 'wicket') {
            return (
              <div
                key={b.id || idx}
                title={tooltip}
                className="min-w-[22px] h-5 px-1.5 rounded-full bg-rose-600 text-white font-mono text-[10px] font-black border border-rose-300 flex items-center justify-center shadow-lg shadow-rose-600/40 animate-pulse whitespace-nowrap flex-shrink-0"
              >
                {label}
              </div>
            );
          }

          if (kind === 'six') {
            return (
              <div
                key={b.id || idx}
                title={tooltip}
                className="w-5 h-5 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-300 text-slate-950 font-mono text-[10px] font-black border border-yellow-200 flex items-center justify-center shadow-lg shadow-amber-500/50 scale-110 flex-shrink-0"
              >
                6
              </div>
            );
          }

          if (kind === 'four') {
            return (
              <div
                key={b.id || idx}
                title={tooltip}
                className="w-5 h-5 rounded-full bg-gradient-to-tr from-sky-600 to-cyan-400 text-white font-mono text-[10px] font-black border border-sky-200 flex items-center justify-center shadow-lg shadow-sky-500/50 flex-shrink-0"
              >
                4
              </div>
            );
          }

          if (kind === 'dot') {
            return (
              <div
                key={b.id || idx}
                title={tooltip}
                className="w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0"
                style={{ borderColor: `${ringColor}80` }}
              >
                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: ringColor }} />
              </div>
            );
          }

          const extraBadgeClass =
            kind === 'wide'
              ? 'bg-cyan-950/90 border-cyan-400/70 text-cyan-200'
              : kind === 'noball'
              ? 'bg-indigo-950/90 border-indigo-400/70 text-indigo-200'
              : kind === 'bye'
              ? 'bg-amber-950/90 border-amber-400/70 text-amber-200'
              : kind === 'legbye'
              ? 'bg-emerald-950/90 border-emerald-400/70 text-emerald-200'
              : 'bg-black/60 border-white/30 text-white';

          return (
            <div
              key={b.id || idx}
              title={tooltip}
              className={`min-w-[22px] h-5 px-1.5 rounded-full border font-mono text-[10px] font-bold flex items-center justify-center whitespace-nowrap flex-shrink-0 ${extraBadgeClass}`}
            >
              {label}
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
        const { label, kind, tooltip } = formatBall(b);

        let colorClass = 'text-slate-300';
        if (kind === 'wicket') {
          colorClass = 'text-rose-400 font-black';
        } else if (kind === 'six') {
          colorClass = 'text-amber-400 font-black';
        } else if (kind === 'four') {
          colorClass = 'text-sky-400 font-black';
        } else if (kind === 'wide') {
          colorClass = 'text-cyan-300 font-bold';
        } else if (kind === 'noball') {
          colorClass = 'text-indigo-300 font-bold';
        } else if (kind === 'bye') {
          colorClass = 'text-amber-300 font-bold';
        } else if (kind === 'legbye') {
          colorClass = 'text-emerald-300 font-bold';
        } else if (kind === 'dot') {
          colorClass = 'text-slate-500 font-bold';
        }

        return (
          <span
            key={b.id || idx}
            title={tooltip}
            className={`px-1.5 py-0.5 rounded bg-white/5 whitespace-nowrap flex-shrink-0 ${colorClass}`}
          >
            {label}
          </span>
        );
      })}
    </div>
  );
};
