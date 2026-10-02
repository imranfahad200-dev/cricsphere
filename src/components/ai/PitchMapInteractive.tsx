import React, { useState } from 'react';
import {
  BowlingDeliveryRecord,
  PitchCalibrationData,
  DeliveryTargetZone,
  BowlingLine,
  BowlingLength,
} from '../../types/aiCoachTypes';
import {
  Layers,
  Flame,
  Target,
  Filter,
  Eye,
  CheckCircle2,
  XCircle,
  Play,
  RotateCcw,
} from 'lucide-react';

interface PitchMapInteractiveProps {
  deliveries: BowlingDeliveryRecord[];
  calibration: PitchCalibrationData;
  target: DeliveryTargetZone;
  selectedDeliveryId?: string;
  onSelectDelivery: (delivery: BowlingDeliveryRecord) => void;
  onOpenClipModal?: (delivery: BowlingDeliveryRecord) => void;
}

export const PitchMapInteractive: React.FC<PitchMapInteractiveProps> = ({
  deliveries,
  calibration,
  target,
  selectedDeliveryId,
  onSelectDelivery,
  onOpenClipModal,
}) => {
  const [filterType, setFilterType] = useState<string>('ALL');
  const [isHeatmapMode, setIsHeatmapMode] = useState<boolean>(false);
  const [colorCoding, setColorCoding] = useState<'TARGET' | 'LENGTH' | 'SWING'>('TARGET');

  // Filter deliveries
  const filteredDeliveries = deliveries.filter((d) => {
    if (filterType === 'ALL') return true;
    if (filterType === 'TARGET_HIT') return d.targetHit;
    if (filterType === 'TARGET_MISS') return !d.targetHit;
    if (filterType === 'GOOD_LENGTH') return d.length === 'GOOD_LENGTH';
    if (filterType === 'YORKER') return d.length === 'YORKER';
    if (filterType === 'SHORT') return d.length === 'SHORT' || d.length === 'BOUNCER';
    if (filterType === 'OUTSWING') return d.preBounceSwing === 'OUTSWING';
    if (filterType === 'INSWING') return d.preBounceSwing === 'INSWING';
    if (filterType === 'OFF_STUMP') return d.line === 'OFF_STUMP' || d.line === 'OUTSIDE_OFF';
    if (filterType === 'MIDDLE_STUMP') return d.line === 'MIDDLE_STUMP';
    if (filterType === 'LEG_STUMP') return d.line === 'LEG_STUMP';
    return true;
  });

  // Pitch coordinate dimensions for SVG
  const svgWidth = 440;
  const svgHeight = 520;

  // Convert real pitch coordinates (lateralOffsetCm, lengthMetersFromStumps) to SVG (x, y)
  // Striker stumps are at top (y = 60), Bowler stumps at bottom (y = 480)
  // Pitch total length = 20.12m
  // Middle stump is at x = 220
  const pitchLengthMeters = 20.12;
  const middleX = svgWidth / 2;
  const strikerStumpY = 55;
  const bowlerStumpY = 485;
  const pitchVisualLength = bowlerStumpY - strikerStumpY;

  const toSvgCoords = (lateralOffsetCm: number, lengthMetersFromStumps: number) => {
    // 1m lateral = ~120px scale
    const x = middleX + (lateralOffsetCm / 100) * 115;
    const y = strikerStumpY + (lengthMetersFromStumps / pitchLengthMeters) * pitchVisualLength;
    return { x, y };
  };

  // Target Zone rectangle coordinates
  const targetTopLeft = toSvgCoords(target.minLateralOffsetCm, target.minMetersFromStumps);
  const targetBottomRight = toSvgCoords(target.maxLateralOffsetCm, target.maxMetersFromStumps);
  const targetBoxX = Math.min(targetTopLeft.x, targetBottomRight.x);
  const targetBoxY = Math.min(targetTopLeft.y, targetBottomRight.y);
  const targetBoxW = Math.abs(targetBottomRight.x - targetTopLeft.x);
  const targetBoxH = Math.abs(targetBottomRight.y - targetTopLeft.y);

  // Color mapper for delivery balls
  const getBallColor = (d: BowlingDeliveryRecord) => {
    if (colorCoding === 'TARGET') {
      return d.targetHit ? '#10b981' : '#f43f5e';
    }
    if (colorCoding === 'LENGTH') {
      if (d.length === 'YORKER') return '#a855f7';
      if (d.length === 'GOOD_LENGTH') return '#10b981';
      if (d.length === 'FULL') return '#38bdf8';
      if (d.length === 'BACK_OF_LENGTH') return '#fbbf24';
      return '#f97316';
    }
    // SWING
    if (d.preBounceSwing === 'OUTSWING') return '#38bdf8';
    if (d.preBounceSwing === 'INSWING') return '#fbbf24';
    return '#94a3b8';
  };

  return (
    <div className="p-4 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-3.5 text-xs">
      {/* Header and Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
            <Target className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              Calibrated Pitch Map & Trajectory Clusters
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono">
                {filteredDeliveries.length} / {deliveries.length} Balls
              </span>
            </h3>
            <p className="text-[11px] text-slate-400">
              Interactive 22-Yard Strike Plane with Middle Stump Longitudinal Reference
            </p>
          </div>
        </div>

        {/* View Options: Heatmap and Color Mode */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => setIsHeatmapMode(!isHeatmapMode)}
            className={`px-3 py-1.5 rounded-xl font-bold transition flex items-center gap-1.5 ${
              isHeatmapMode
                ? 'bg-rose-500 text-slate-950 shadow-md font-black'
                : 'bg-slate-950 border border-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-amber-300" />
            Heatmap Density
          </button>

          <select
            value={colorCoding}
            onChange={(e) => setColorCoding(e.target.value as any)}
            className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 font-bold"
          >
            <option value="TARGET">Color: Target Hit/Miss</option>
            <option value="LENGTH">Color: Length Band</option>
            <option value="SWING">Color: Swing Direction</option>
          </select>
        </div>
      </div>

      {/* Filter Chips Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-[11px]">
        {[
          { id: 'ALL', label: 'All Deliveries' },
          { id: 'TARGET_HIT', label: '✓ Target Hits' },
          { id: 'TARGET_MISS', label: '✗ Target Misses' },
          { id: 'GOOD_LENGTH', label: 'Good Length' },
          { id: 'YORKER', label: 'Yorkers' },
          { id: 'SHORT', label: 'Short / Bouncers' },
          { id: 'OUTSWING', label: 'Outswing' },
          { id: 'INSWING', label: 'Inswing' },
          { id: 'OFF_STUMP', label: 'Off Channel' },
        ].map((btn) => (
          <button
            key={btn.id}
            onClick={() => setFilterType(btn.id)}
            className={`px-2.5 py-1 rounded-xl whitespace-nowrap font-bold transition ${
              filterType === btn.id
                ? 'bg-emerald-500 text-slate-950 shadow'
                : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* Main Pitch Canvas */}
      <div className="relative rounded-2xl bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border border-slate-800 p-2 flex items-center justify-center overflow-hidden">
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full max-w-md h-auto select-none">
          <defs>
            {/* Heatmap blur filter */}
            <filter id="heatmapGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="16" />
            </filter>
            <radialGradient id="clusterGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.8" />
              <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Surrounding grass outfield */}
          <rect x="0" y="0" width={svgWidth} height={svgHeight} fill="#064e3b" opacity="0.3" rx="16" />

          {/* Calibrated Pitch Surface (22 Yards) */}
          <rect
            x={middleX - 110}
            y={strikerStumpY - 15}
            width={220}
            height={pitchVisualLength + 30}
            fill="#1e293b"
            stroke="#334155"
            strokeWidth="1.5"
            rx="4"
          />

          {/* Pitch Length Grid Lines (Lengths) */}
          {[
            { label: 'Popping Crease (1.2m)', m: 1.2, color: '#ffffff' },
            { label: 'Yorker Band (2.5m)', m: 2.5, color: '#64748b' },
            { label: 'Full Pitch (5.0m)', m: 5.0, color: '#64748b' },
            { label: 'Good Length (6.0m - 8.0m)', m: 8.0, color: '#10b981' },
            { label: 'Back of Length (10.0m)', m: 10.0, color: '#64748b' },
            { label: 'Short Length (12.5m)', m: 12.5, color: '#64748b' },
          ].map((line, idx) => {
            const y = strikerStumpY + (line.m / pitchLengthMeters) * pitchVisualLength;
            return (
              <g key={idx}>
                <line
                  x1={middleX - 110}
                  y1={y}
                  x2={middleX + 110}
                  y2={y}
                  stroke={line.color}
                  strokeWidth={line.color === '#ffffff' ? 2 : 1}
                  strokeDasharray={line.color === '#ffffff' ? undefined : '3,3'}
                  opacity={line.color === '#ffffff' ? 0.9 : 0.45}
                />
                <text
                  x={middleX + 114}
                  y={y + 3}
                  fill={line.color}
                  fontSize="7.5"
                  fontWeight="bold"
                  opacity="0.8"
                >
                  {line.label}
                </text>
              </g>
            );
          })}

          {/* Middle Stump Longitudinal Reference Axis (Red default as requested) */}
          <line
            x1={middleX}
            y1={strikerStumpY - 20}
            x2={middleX}
            y2={bowlerStumpY + 15}
            stroke={calibration.stumpColorTheme || '#ef4444'}
            strokeWidth="2.5"
            strokeDasharray="4,2"
          />
          <text
            x={middleX}
            y={strikerStumpY - 26}
            fill={calibration.stumpColorTheme || '#ef4444'}
            fontSize="8"
            textAnchor="middle"
            fontWeight="bold"
          >
            MIDDLE STUMP AXIS
          </text>

          {/* Off-Stump & Leg-Stump Channel Corridor Guides */}
          {/* Off-Stump Corridor */}
          <line
            x1={middleX - 14}
            y1={strikerStumpY}
            x2={middleX - 14}
            y2={bowlerStumpY}
            stroke="#38bdf8"
            strokeWidth="1"
            strokeDasharray="2,2"
            opacity="0.6"
          />
          <text x={middleX - 18} y={strikerStumpY - 5} fill="#38bdf8" fontSize="7" textAnchor="end">
            Off
          </text>

          {/* Leg-Stump Corridor */}
          <line
            x1={middleX + 14}
            y1={strikerStumpY}
            x2={middleX + 14}
            y2={bowlerStumpY}
            stroke="#38bdf8"
            strokeWidth="1"
            strokeDasharray="2,2"
            opacity="0.6"
          />
          <text x={middleX + 18} y={strikerStumpY - 5} fill="#38bdf8" fontSize="7">
            Leg
          </text>

          {/* Striker Wickets (3 Stumps + Bails) */}
          <g>
            <rect x={middleX - 12} y={strikerStumpY - 2} width="3" height="4" fill="#fbbf24" />
            <rect x={middleX - 1.5} y={strikerStumpY - 2} width="3" height="4" fill="#fbbf24" />
            <rect x={middleX + 9} y={strikerStumpY - 2} width="3" height="4" fill="#fbbf24" />
            <rect x={middleX - 14} y={strikerStumpY - 4} width="28" height="2" fill="#f59e0b" />
          </g>

          {/* Bowler Wickets (3 Stumps + Bails) */}
          <g>
            <rect x={middleX - 12} y={bowlerStumpY} width="3" height="4" fill="#fbbf24" />
            <rect x={middleX - 1.5} y={bowlerStumpY} width="3" height="4" fill="#fbbf24" />
            <rect x={middleX + 9} y={bowlerStumpY} width="3" height="4" fill="#fbbf24" />
            <rect x={middleX - 14} y={bowlerStumpY + 4} width="28" height="2" fill="#f59e0b" />
            <text x={middleX} y={bowlerStumpY + 16} fill="#94a3b8" fontSize="7.5" textAnchor="middle" fontWeight="bold">
              BOWLING CREASE (BOWLER END)
            </text>
          </g>

          {/* Active Target Zone Box */}
          <rect
            x={targetBoxX}
            y={targetBoxY}
            width={targetBoxW}
            height={targetBoxH}
            fill="#10b981"
            fillOpacity="0.18"
            stroke="#10b981"
            strokeWidth="2"
            strokeDasharray="4,2"
            rx="4"
          />
          <text
            x={targetBoxX + targetBoxW / 2}
            y={targetBoxY - 5}
            fill="#34d399"
            fontSize="8"
            textAnchor="middle"
            fontWeight="black"
          >
            TARGET: {target.title.toUpperCase()}
          </text>

          {/* HEATMAP LAYER (Section 31 & 32) */}
          {isHeatmapMode && (
            <g filter="url(#heatmapGlow)">
              {filteredDeliveries.map((d) => {
                const { x, y } = toSvgCoords(
                  d.bouncePosition.lateralOffsetCm,
                  d.bouncePosition.lengthMetersFromStumps
                );
                return (
                  <circle
                    key={`heat-${d.deliveryId}`}
                    cx={x}
                    cy={y}
                    r="22"
                    fill="url(#clusterGlow)"
                    opacity="0.65"
                  />
                );
              })}
            </g>
          )}

          {/* Individual Delivery Bounce Markers */}
          {filteredDeliveries.map((d) => {
            const { x, y } = toSvgCoords(
              d.bouncePosition.lateralOffsetCm,
              d.bouncePosition.lengthMetersFromStumps
            );
            const isSelected = selectedDeliveryId === d.deliveryId;
            const ballColor = getBallColor(d);

            return (
              <g
                key={d.deliveryId}
                className="cursor-pointer transition-transform hover:scale-125"
                onClick={() => {
                  onSelectDelivery(d);
                  if (onOpenClipModal) onOpenClipModal(d);
                }}
              >
                {/* Ripple ring for selected ball */}
                {isSelected && (
                  <circle
                    cx={x}
                    cy={y}
                    r="12"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2"
                    className="animate-ping"
                  />
                )}
                {/* Shadow */}
                <circle cx={x} cy={y + 1} r="5" fill="#000000" opacity="0.4" />
                {/* Main Ball Dot */}
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? 6.5 : 5}
                  fill={ballColor}
                  stroke="#ffffff"
                  strokeWidth={isSelected ? 2 : 1}
                />
                {/* Ball number label */}
                <text
                  x={x}
                  y={y - 7}
                  fill="#ffffff"
                  fontSize="6.5"
                  textAnchor="middle"
                  fontWeight="black"
                  className="pointer-events-none drop-shadow"
                >
                  #{d.deliveryNumber}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Floating Quick Stats on Canvas */}
        <div className="absolute top-4 left-4 p-2 rounded-xl bg-slate-950/90 border border-slate-800 text-[10px] space-y-1 backdrop-blur pointer-events-none">
          <div className="flex items-center gap-1.5 font-bold text-white">
            <Target className="w-3 h-3 text-emerald-400" />
            <span>Target Accuracy:</span>
            <span className="text-emerald-400 font-mono">
              {deliveries.length > 0
                ? Math.round(
                    (deliveries.filter((d) => d.targetHit).length / deliveries.length) * 100
                  )
                : 0}
              %
            </span>
          </div>
          <p className="text-slate-400 text-[9px]">Tap ball to inspect 120 FPS replay</p>
        </div>
      </div>
    </div>
  );
};
