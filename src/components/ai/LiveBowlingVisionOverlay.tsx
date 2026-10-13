import React, { useState, useEffect } from 'react';
import {
  BowlingDeliveryRecord,
  PitchCalibrationData,
  DeliveryTargetZone,
  ConfidenceGrade,
} from '../../types/aiCoachTypes';
import {
  Activity,
  Play,
  Pause,
  RotateCcw,
  Target,
  Sparkles,
  CheckCircle2,
  XCircle,
  Eye,
  Sliders,
  Maximize2,
  Compass,
} from 'lucide-react';

interface LiveBowlingVisionOverlayProps {
  currentDelivery?: BowlingDeliveryRecord;
  calibration: PitchCalibrationData;
  target: DeliveryTargetZone;
  onDeliveryComplete?: (delivery: BowlingDeliveryRecord) => void;
}

export const LiveBowlingVisionOverlay: React.FC<LiveBowlingVisionOverlayProps> = ({
  currentDelivery,
  calibration,
  target,
  onDeliveryComplete,
}) => {
  const [isSimulatingLive, setIsSimulatingLive] = useState(true);
  const [animationStep, setAnimationStep] = useState(0); // 0 to 100%
  const [showStumpAxis, setShowStumpAxis] = useState(true);
  const [showCorridors, setShowCorridors] = useState(true);
  const [showTargetZone, setShowTargetZone] = useState(true);

  // Animate ball delivery in real-time
  useEffect(() => {
    if (!isSimulatingLive) return;
    const interval = setInterval(() => {
      setAnimationStep((prev) => {
        if (prev >= 100) {
          return 0; // loop delivery
        }
        return prev + 2;
      });
    }, 35);
    return () => clearInterval(interval);
  }, [isSimulatingLive]);

  // SVG dimensions
  const svgW = 600;
  const svgH = 340;
  const midX = svgW / 2;
  const strikerY = 60;
  const bowlerY = 300;

  // Ball position interpolation from release to bounce to batter
  const releasePt = { x: midX + 8, y: bowlerY - 20 };
  const bouncePt = {
    x: midX + (currentDelivery?.bouncePosition.lateralOffsetCm || -12) * 1.5,
    y: strikerY + ((currentDelivery?.bouncePosition.lengthMetersFromStumps || 6.8) / 20.12) * (bowlerY - strikerY),
  };
  const endPt = { x: midX + (currentDelivery?.bouncePosition.lateralOffsetCm || -12) * 1.8, y: strikerY };

  // Current ball position based on animation step
  let ballX = releasePt.x;
  let ballY = releasePt.y;
  let currentPhase = 'PRE-RELEASE';

  if (animationStep <= 15) {
    currentPhase = 'RELEASE';
    ballX = releasePt.x;
    ballY = releasePt.y;
  } else if (animationStep <= 65) {
    currentPhase = 'BALL FLIGHT (SWING)';
    const t = (animationStep - 15) / 50;
    // Parabolic arc with swing curve
    const swingOffset = Math.sin(t * Math.PI) * (currentDelivery?.preBounceSwing === 'OUTSWING' ? -18 : 18);
    ballX = releasePt.x + (bouncePt.x - releasePt.x) * t + swingOffset;
    ballY = releasePt.y + (bouncePt.y - releasePt.y) * t;
  } else if (animationStep <= 75) {
    currentPhase = 'PITCH IMPACT (BOUNCE)';
    ballX = bouncePt.x;
    ballY = bouncePt.y;
  } else {
    currentPhase = 'POST-BOUNCE (SEAM/PITCH)';
    const t = (animationStep - 75) / 25;
    ballX = bouncePt.x + (endPt.x - bouncePt.x) * t;
    ballY = bouncePt.y + (endPt.y - bouncePt.y) * t;
  }

  return (
    <div className="rounded-3xl bg-slate-950 border border-slate-800 overflow-hidden shadow-2xl relative text-xs">
      {/* Top Banner HUD: Delivery Telemetry Readout */}
      <div className="absolute top-3 left-3 z-30 flex items-center gap-2">
        <span className="px-3 py-1.5 rounded-xl bg-slate-900/90 text-emerald-400 font-mono font-black text-xs border border-emerald-500/30 backdrop-blur shadow flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
          LIVE VISION: {currentPhase}
        </span>
        <span className="px-2.5 py-1 rounded-xl bg-slate-900/80 text-slate-300 font-mono text-[11px] backdrop-blur border border-slate-850">
          Delivery #{currentDelivery?.deliveryNumber || 1}
        </span>
        {currentDelivery?.isDemoDelivery ? (
          <span className="px-2.5 py-1 rounded-xl bg-amber-500/20 text-amber-300 font-mono text-[10px] font-bold backdrop-blur border border-amber-500/30">
            DEMO BENCHMARK
          </span>
        ) : (
          <span className="px-2.5 py-1 rounded-xl bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold backdrop-blur border border-emerald-500/30">
            REAL VIDEO
          </span>
        )}
      </div>

      {/* Top Right Controls & Honest Confidence */}
      <div className="absolute top-3 right-3 z-30 flex items-center gap-2">
        <div className="px-2.5 py-1 rounded-xl bg-slate-900/90 border border-slate-800 text-[10px] backdrop-blur flex items-center gap-1.5">
          <span className="text-slate-400">Tracking Confidence:</span>
          <span className="font-bold text-emerald-400">
            {currentDelivery?.overallConfidence || 'HIGH'}
          </span>
        </div>

        <button
          onClick={() => setIsSimulatingLive(!isSimulatingLive)}
          className="p-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-slate-800 backdrop-blur shadow transition"
          title={isSimulatingLive ? 'Pause Live Simulation' : 'Resume Live Simulation'}
        >
          {isSimulatingLive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </button>
      </div>

      {/* Live Video Canvas Simulation with Calibrated SVG Overlay */}
      <div className="relative aspect-video max-h-[380px] w-full flex items-center justify-center bg-black">
        {currentDelivery?.videoClipUrl && currentDelivery.videoClipUrl.startsWith('blob:') ? (
          <video
            src={currentDelivery.videoClipUrl}
            muted
            playsInline
            autoPlay
            loop
            className="w-full h-full object-contain opacity-75"
          />
        ) : (
          <img
            src={currentDelivery?.videoClipUrl || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1000&auto=format&fit=crop&q=80'}
            alt="Live Camera Feed"
            className="w-full h-full object-cover opacity-45"
          />
        )}

        {currentDelivery?.isDemoDelivery && (
          <div className="absolute bottom-3 left-3 z-20 px-2.5 py-1 rounded-lg bg-black/75 border border-amber-500/30 text-amber-300 text-[10px] font-mono backdrop-blur">
            ⚠ Simulated trajectory visualization (Demo Benchmark)
          </div>
        )}

        {/* Calibrated Overlay SVG */}
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="absolute inset-0 w-full h-full pointer-events-none select-none">
          <defs>
            <linearGradient id="liveTrajGrad" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="50%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#ef4444" />
            </linearGradient>
          </defs>

          {/* Calibrated Pitch Surface (Perspective Trapezoid) */}
          <polygon
            points={`${midX - 55},${strikerY} ${midX + 55},${strikerY} ${midX + 130},${bowlerY} ${midX - 130},${bowlerY}`}
            fill="#1e293b"
            fillOpacity="0.45"
            stroke="#334155"
            strokeWidth="1.5"
          />

          {/* Popping Crease White Line at Striker End */}
          <line
            x1={midX - 65}
            y1={strikerY + 18}
            x2={midX + 65}
            y2={strikerY + 18}
            stroke="#ffffff"
            strokeWidth="2"
            strokeDasharray="4,2"
            opacity="0.8"
          />

          {/* Middle Stump Longitudinal Reference Axis (Red default as requested) */}
          {showStumpAxis && (
            <g>
              <line
                x1={midX}
                y1={bowlerY + 15}
                x2={midX}
                y2={strikerY - 15}
                stroke={calibration.stumpColorTheme || '#ef4444'}
                strokeWidth="2"
                strokeDasharray="5,3"
                opacity="0.9"
              />
              <text
                x={midX}
                y={strikerY - 18}
                fill={calibration.stumpColorTheme || '#ef4444'}
                fontSize="8"
                textAnchor="middle"
                fontWeight="black"
              >
                STRIKER MIDDLE STUMP
              </text>
            </g>
          )}

          {/* Off-Stump and Leg-Stump Channel Corridors */}
          {showCorridors && (
            <g opacity="0.6">
              <line
                x1={midX - 22}
                y1={strikerY}
                x2={midX - 52}
                y2={bowlerY}
                stroke="#38bdf8"
                strokeWidth="1"
                strokeDasharray="3,3"
              />
              <text x={midX - 26} y={strikerY - 5} fill="#38bdf8" fontSize="7" textAnchor="end">
                Off Corridor
              </text>

              <line
                x1={midX + 22}
                y1={strikerY}
                x2={midX + 52}
                y2={bowlerY}
                stroke="#38bdf8"
                strokeWidth="1"
                strokeDasharray="3,3"
              />
              <text x={midX + 26} y={strikerY - 5} fill="#38bdf8" fontSize="7">
                Leg Corridor
              </text>
            </g>
          )}

          {/* Target Zone Rectangle Overlay */}
          {showTargetZone && (
            <g>
              <rect
                x={midX - 35}
                y={strikerY + 65}
                width={30}
                height={40}
                fill="#10b981"
                fillOpacity="0.22"
                stroke="#10b981"
                strokeWidth="2"
                strokeDasharray="4,2"
                rx="3"
              />
              <text x={midX - 20} y={strikerY + 60} fill="#34d399" fontSize="7.5" textAnchor="middle" fontWeight="bold">
                TARGET ZONE
              </text>
            </g>
          )}

          {/* Striker Wickets (3 Stumps) */}
          <g>
            <rect x={midX - 9} y={strikerY - 4} width="2.5" height="12" fill="#fbbf24" />
            <rect x={midX - 1.2} y={strikerY - 4} width="2.5" height="12" fill="#fbbf24" />
            <rect x={midX + 6.5} y={strikerY - 4} width="2.5" height="12" fill="#fbbf24" />
            <rect x={midX - 11} y={strikerY - 6} width="22" height="2" fill="#f59e0b" />
          </g>

          {/* Release Point Marker */}
          <circle cx={releasePt.x} cy={releasePt.y} r="5" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />
          <text x={releasePt.x} y={releasePt.y + 14} fill="#fcd34d" fontSize="7" textAnchor="middle" fontWeight="bold">
            RELEASE (2.1m)
          </text>

          {/* Pitch Impact / Bounce Marker */}
          {animationStep >= 65 && (
            <g>
              <circle
                cx={bouncePt.x}
                cy={bouncePt.y}
                r="14"
                fill="none"
                stroke={currentDelivery?.targetHit ? '#10b981' : '#f43f5e'}
                strokeWidth="2"
                className="animate-ping"
              />
              <circle
                cx={bouncePt.x}
                cy={bouncePt.y}
                r="6"
                fill={currentDelivery?.targetHit ? '#10b981' : '#f43f5e'}
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <text
                x={bouncePt.x}
                y={bouncePt.y - 10}
                fill={currentDelivery?.targetHit ? '#34d399' : '#f87171'}
                fontSize="8"
                textAnchor="middle"
                fontWeight="black"
              >
                BOUNCE ({currentDelivery?.bouncePosition.lengthMetersFromStumps.toFixed(1)}m)
              </text>
            </g>
          )}

          {/* Ball Live Tracking Icon */}
          <circle cx={ballX} cy={ballY} r="7" fill="#dc2626" stroke="#ffffff" strokeWidth="2" />
        </svg>
      </div>

      {/* Bottom Live HUD Display Bar (Section 6 Example) */}
      <div className="p-3 bg-slate-900 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div>
            <span className="text-[10px] text-slate-400 block">Classified Line</span>
            <span className="font-bold text-xs text-white">
              {currentDelivery?.line.replace(/_/g, ' ') || 'OFF STUMP'}
            </span>
          </div>

          <div className="h-6 w-px bg-slate-800" />

          <div>
            <span className="text-[10px] text-slate-400 block">Classified Length</span>
            <span className="font-bold text-xs text-white">
              {currentDelivery?.length.replace(/_/g, ' ') || 'GOOD LENGTH'}
            </span>
          </div>

          <div className="h-6 w-px bg-slate-800" />

          <div>
            <span className="text-[10px] text-slate-400 block">Movement</span>
            <span className="font-bold text-xs text-amber-300">
              {currentDelivery?.preBounceSwing || 'OUTSWING'}
            </span>
          </div>

          <div className="h-6 w-px bg-slate-800" />

          <div>
            <span className="text-[10px] text-slate-400 block">Target Result</span>
            {currentDelivery?.targetHit ? (
              <span className="font-black text-xs text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> TARGET HIT
              </span>
            ) : (
              <span className="font-black text-xs text-rose-400 flex items-center gap-1">
                <XCircle className="w-3.5 h-3.5" /> {currentDelivery?.targetFeedback || 'MISSED'}
              </span>
            )}
          </div>
        </div>

        {/* View Layer Toggles */}
        <div className="flex items-center gap-1 text-[10px]">
          <button
            onClick={() => setShowStumpAxis(!showStumpAxis)}
            className={`px-2 py-1 rounded-lg border font-bold transition ${
              showStumpAxis ? 'bg-red-500/20 text-red-300 border-red-500/40' : 'bg-slate-800 text-slate-400'
            }`}
          >
            Stump Axis
          </button>
          <button
            onClick={() => setShowCorridors(!showCorridors)}
            className={`px-2 py-1 rounded-lg border font-bold transition ${
              showCorridors ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' : 'bg-slate-800 text-slate-400'
            }`}
          >
            Corridors
          </button>
          <button
            onClick={() => setShowTargetZone(!showTargetZone)}
            className={`px-2 py-1 rounded-lg border font-bold transition ${
              showTargetZone ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-slate-800 text-slate-400'
            }`}
          >
            Target Zone
          </button>
        </div>
      </div>
    </div>
  );
};
