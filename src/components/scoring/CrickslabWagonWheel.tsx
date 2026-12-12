import React from 'react';
import { DetailedBall } from '../../types';

export interface WagonWheelZone {
  id: string;
  label: string;
  shortLabel: string;
  /** Angle in degrees from 12 o'clock (top = straight behind wicketkeeper/bowler, clockwise) */
  angleDeg: number;
  startDeg: number;
  endDeg: number;
}

/**
 * 8 International Cricket Fielding Zones (Right-hand batter convention centered on pitch)
 * 0 deg = Top (Straight toward bowler / Long On-Long Off boundary)
 */
export const WAGON_WHEEL_ZONES: WagonWheelZone[] = [
  { id: 'Long Off', label: 'Long Off', shortLabel: 'L-OFF', angleDeg: 337.5, startDeg: 315, endDeg: 360 },
  { id: 'Long On', label: 'Long On', shortLabel: 'L-ON', angleDeg: 22.5, startDeg: 0, endDeg: 45 },
  { id: 'Deep Mid-Wicket', label: 'Mid-Wicket', shortLabel: 'MID-W', angleDeg: 67.5, startDeg: 45, endDeg: 90 },
  { id: 'Square Leg', label: 'Square Leg', shortLabel: 'SQ-LEG', angleDeg: 112.5, startDeg: 90, endDeg: 135 },
  { id: 'Fine Leg', label: 'Fine Leg', shortLabel: 'FINE', angleDeg: 157.5, startDeg: 135, endDeg: 180 },
  { id: 'Third Man', label: 'Third Man', shortLabel: '3RD', angleDeg: 202.5, startDeg: 180, endDeg: 225 },
  { id: 'Point', label: 'Point', shortLabel: 'POINT', angleDeg: 247.5, startDeg: 225, endDeg: 270 },
  { id: 'Cover', label: 'Cover', shortLabel: 'COVER', angleDeg: 292.5, startDeg: 270, endDeg: 315 },
];

function polarToCartesian(cx: number, cy: number, radius: number, angleInDegrees: number) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
  return {
    x: cx + radius * Math.cos(angleInRadians),
    y: cy + radius * Math.sin(angleInRadians),
  };
}

function describeSectorPath(cx: number, cy: number, radius: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, radius, endAngle);
  const end = polarToCartesian(cx, cy, radius, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return [
    'M',
    cx,
    cy,
    'L',
    start.x.toFixed(2),
    start.y.toFixed(2),
    'A',
    radius,
    radius,
    0,
    largeArcFlag,
    0,
    end.x.toFixed(2),
    end.y.toFixed(2),
    'Z',
  ].join(' ');
}

interface CrickslabWagonWheelProps {
  balls?: DetailedBall[];
  mode?: 'viewer' | 'picker';
  pendingRuns?: number;
  onSelectZone?: (zoneLabel: string) => void;
  compact?: boolean;
}

export const CrickslabWagonWheel: React.FC<CrickslabWagonWheelProps> = ({
  balls = [],
  mode = 'viewer',
  pendingRuns,
  onSelectZone,
  compact = false,
}) => {
  const cx = 140;
  const cy = 140;
  const outerR = 122;
  const innerR = 62;

  const shotBalls = balls.filter((b) => Boolean((b as any).shotZone) && (b.batterRuns ?? 0) > 0);

  const zoneTotals = WAGON_WHEEL_ZONES.reduce<Record<string, { runs: number; count: number }>>((acc, z) => {
    acc[z.label] = { runs: 0, count: 0 };
    return acc;
  }, {});

  shotBalls.forEach((b) => {
    const z = (b as any).shotZone as string;
    if (zoneTotals[z]) {
      zoneTotals[z].runs += b.batterRuns || 0;
      zoneTotals[z].count += 1;
    }
  });

  return (
    <div className="flex flex-col items-center justify-center w-full">
      <svg
        viewBox="0 0 280 280"
        className={compact ? 'w-44 h-44 sm:w-52 sm:h-52' : 'w-56 h-56 sm:w-64 sm:h-64'}
        role="img"
        aria-label={mode === 'picker' ? 'Select cricket shot zone on wagon wheel' : 'Innings wagon wheel shot map'}
      >
        <defs>
          <radialGradient id="crickslabTurfGrad" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#0E5A3A" />
            <stop offset="68%" stopColor="#09422A" />
            <stop offset="100%" stopColor="#05291A" />
          </radialGradient>
        </defs>

        {/* Outfield turf */}
        <circle cx={cx} cy={cy} r={outerR + 8} fill="#041E13" stroke="#1E3A2F" strokeWidth="1.5" />
        <circle cx={cx} cy={cy} r={outerR} fill="url(#crickslabTurfGrad)" stroke="#10B981" strokeWidth="2" strokeOpacity="0.65" />

        {/* Interactive / Visual Fielding Sectors */}
        {WAGON_WHEEL_ZONES.map((zone) => {
          const stats = zoneTotals[zone.label];
          const labelPt = polarToCartesian(cx, cy, 92, zone.angleDeg);
          const isPicker = mode === 'picker';

          return (
            <g
              key={zone.id}
              onClick={isPicker && onSelectZone ? () => onSelectZone(zone.label) : undefined}
              className={isPicker ? 'cursor-pointer group' : undefined}
            >
              <path
                d={describeSectorPath(cx, cy, outerR, zone.startDeg, zone.endDeg)}
                fill={stats.runs > 0 && !isPicker ? 'rgba(16, 185, 129, 0.14)' : 'transparent'}
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="1"
                className={isPicker ? 'transition-colors hover:fill-emerald-400/25 active:fill-emerald-400/40' : ''}
              />
              <text
                x={labelPt.x}
                y={labelPt.y - (stats.runs > 0 && !isPicker ? 4 : 0)}
                textAnchor="middle"
                dominantBaseline="central"
                className="pointer-events-none select-none fill-emerald-100/90 font-bold"
                style={{ fontSize: isPicker ? '9.5px' : '8.5px', letterSpacing: '0.03em' }}
              >
                {zone.shortLabel}
              </text>
              {!isPicker && stats.runs > 0 && (
                <text
                  x={labelPt.x}
                  y={labelPt.y + 8}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="pointer-events-none select-none fill-amber-300 font-mono font-bold"
                  style={{ fontSize: '9.5px' }}
                >
                  {stats.runs}r
                </text>
              )}
            </g>
          );
        })}

        {/* 30-yard inner fielding circle */}
        <circle
          cx={cx}
          cy={cy}
          r={innerR}
          fill="none"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.25"
          strokeDasharray="4 4"
          className="pointer-events-none"
        />

        {/* Recorded Shot Rays (Viewer Mode) */}
        {mode === 'viewer' &&
          shotBalls.map((b, i) => {
            const z = WAGON_WHEEL_ZONES.find((item) => item.label === (b as any).shotZone);
            if (!z) return null;
            const spread = ((i % 5) - 2) * 5;
            const len = b.batterRuns >= 6 ? outerR + 3 : b.batterRuns === 4 ? outerR - 2 : Math.min(98, 42 + b.batterRuns * 18);
            const endPt = polarToCartesian(cx, cy, len, z.angleDeg + spread);
            const rayColor = b.batterRuns >= 6 ? '#F59E0B' : b.batterRuns === 4 ? '#38BDF8' : '#34D399';
            return (
              <line
                key={b.id || i}
                x1={cx}
                y1={cy + 8}
                x2={endPt.x}
                y2={endPt.y}
                stroke={rayColor}
                strokeWidth={b.batterRuns >= 4 ? 2.4 : 1.7}
                strokeLinecap="round"
                strokeOpacity="0.9"
                className="pointer-events-none"
              />
            );
          })}

        {/* Central Cricket Pitch Strip */}
        <rect
          x={cx - 8}
          y={cy - 22}
          width="16"
          height="44"
          rx="2"
          fill="#D6B98C"
          stroke="#92744C"
          strokeWidth="1"
          className="pointer-events-none"
        />
        <line x1={cx - 10} y1={cy - 15} x2={cx + 10} y2={cy - 15} stroke="#FFFFFF" strokeWidth="1.2" className="pointer-events-none" />
        <line x1={cx - 10} y1={cy + 15} x2={cx + 10} y2={cy + 15} stroke="#FFFFFF" strokeWidth="1.2" className="pointer-events-none" />

        {/* Batsman Dot at Crease */}
        <circle cx={cx} cy={cy + 13} r="3.5" fill={pendingRuns === 6 ? '#F59E0B' : pendingRuns === 4 ? '#38BDF8' : '#FFFFFF'} className="pointer-events-none" />
      </svg>

      {mode === 'viewer' && (
        <div className="flex items-center justify-center gap-4 text-[10px] font-semibold text-slate-400 mt-1 tabular-nums">
          <span className="flex items-center gap-1">
            <span className="inline-block w-2.5 h-0.5 bg-emerald-400" />
            1–3 Runs
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block w-2.5 h-0.5 bg-sky-400" />
            Four
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block w-2.5 h-0.5 bg-amber-400" />
            Six
          </span>
          <span className="text-slate-500">({shotBalls.length} mapped)</span>
        </div>
      )}
    </div>
  );
};

export const ScoringWagonWheel = CrickslabWagonWheel;

