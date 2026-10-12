import React, { useState } from 'react';
import { PoseSkeletonFrame } from '../../types/aiCoachTypes';
import { Layers, Eye, Compass, Activity, Play, Pause, RotateCcw } from 'lucide-react';

interface BiomechanicsVisualOverlayProps {
  mediaUrl?: string;
  frames: PoseSkeletonFrame[];
  width?: number;
  height?: number;
  showControls?: boolean;
}

export const BiomechanicsVisualOverlay: React.FC<BiomechanicsVisualOverlayProps> = ({
  mediaUrl,
  frames = [],
  width = 640,
  height = 380,
  showControls = true,
}) => {
  const [activeFrameIndex, setActiveFrameIndex] = useState(0);
  const [showSkeleton, setShowSkeleton] = useState(true);
  const [showAngles, setShowAngles] = useState(true);
  const [showRefLines, setShowRefLines] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);

  const currentFrame = frames[activeFrameIndex] || frames[0];

  // Toggle playback simulation across keyframe phases
  React.useEffect(() => {
    if (!isPlaying || frames.length <= 1) return;
    const interval = setInterval(() => {
      setActiveFrameIndex((prev) => (prev + 1) % frames.length);
    }, 1200);
    return () => clearInterval(interval);
  }, [isPlaying, frames]);

  if (!currentFrame) {
    return (
      <div className="w-full h-64 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center text-slate-500 text-xs">
        No biomechanical pose frames available.
      </div>
    );
  }

  const pts = currentFrame.points;

  // Convert normalized 0-1 coords to SVG viewBox coordinates
  const svgW = 600;
  const svgH = 380;
  const scaleX = (val: number) => val * svgW;
  const scaleY = (val: number) => val * svgH;

  const skeletonBones = [
    [pts.head, pts.neck],
    [pts.neck, pts.leftShoulder],
    [pts.neck, pts.rightShoulder],
    [pts.leftShoulder, pts.leftElbow],
    [pts.leftElbow, pts.leftWrist],
    [pts.rightShoulder, pts.rightElbow],
    [pts.rightElbow, pts.rightWrist],
    [pts.neck, pts.leftHip],
    [pts.neck, pts.rightHip],
    [pts.leftHip, pts.leftKnee],
    [pts.leftKnee, pts.leftAnkle],
    [pts.rightHip, pts.rightKnee],
    [pts.rightKnee, pts.rightAnkle],
  ];

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden shadow-2xl relative">
      {/* Top Banner overlay indicator */}
      <div className="absolute top-3 left-3 z-20 flex items-center gap-2">
        <span className="px-2.5 py-1 rounded-xl bg-slate-900/90 text-emerald-400 border border-emerald-500/30 text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow-md backdrop-blur">
          <Activity className="w-3 h-3 text-amber-400 animate-pulse" />
          {currentFrame.phaseLabel}
        </span>
        <span className="px-2 py-0.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[9px] font-bold">
          REFERENCE POSE MODEL
        </span>
      </div>

      {/* Layer Toggles & View Controls */}
      {showControls && (
        <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5 bg-slate-900/90 p-1 rounded-xl border border-slate-800 shadow-md backdrop-blur">
          <button
            onClick={() => setShowSkeleton(!showSkeleton)}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition flex items-center gap-1 ${
              showSkeleton ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'text-slate-400 hover:text-white'
            }`}
            title="Toggle Kinetic Skeleton"
          >
            <Eye className="w-3 h-3" />
            <span>Pose</span>
          </button>

          <button
            onClick={() => setShowAngles(!showAngles)}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition flex items-center gap-1 ${
              showAngles ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'text-slate-400 hover:text-white'
            }`}
            title="Toggle Biomechanical Angles"
          >
            <Compass className="w-3 h-3" />
            <span>Angles</span>
          </button>

          <button
            onClick={() => setShowRefLines(!showRefLines)}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition flex items-center gap-1 ${
              showRefLines ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-slate-400 hover:text-white'
            }`}
            title="Toggle Reference Plane Lines"
          >
            <Layers className="w-3 h-3" />
            <span>Ref</span>
          </button>
        </div>
      )}

      {/* Media Canvas & SVG Overlay */}
      <div className="relative w-full aspect-video sm:aspect-[16/9] bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center overflow-hidden">
        {mediaUrl && (
          mediaUrl.startsWith('blob:') || mediaUrl.includes('.mp4') || mediaUrl.includes('.webm') || mediaUrl.includes('.mov') ? (
            <video
              src={mediaUrl}
              playsInline
              controls
              className="absolute inset-0 w-full h-full object-contain opacity-75"
            />
          ) : (
            <img
              src={mediaUrl}
              alt="Cricket Biomechanical Frame"
              className="absolute inset-0 w-full h-full object-cover opacity-65 filter contrast-125"
            />
          )
        )}

        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="relative z-10 w-full h-full pointer-events-none"
        >
          {/* Reference Lines */}
          {showRefLines &&
            currentFrame.referenceLines?.map((ref) => (
              <g key={ref.id}>
                <line
                  x1={scaleX(ref.from.x)}
                  y1={scaleY(ref.from.y)}
                  x2={scaleX(ref.to.x)}
                  y2={scaleY(ref.to.y)}
                  stroke={ref.color}
                  strokeWidth="2.5"
                  strokeDasharray={ref.dashed ? '6 4' : undefined}
                  strokeLinecap="round"
                  opacity="0.9"
                />
                <text
                  x={scaleX(ref.to.x) + 6}
                  y={scaleY(ref.to.y) + 4}
                  fill={ref.color}
                  fontSize="10"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {ref.label}
                </text>
              </g>
            ))}

          {/* Skeleton Bones */}
          {showSkeleton &&
            skeletonBones.map(([p1, p2], idx) => (
              <line
                key={`bone-${idx}`}
                x1={scaleX(p1.x)}
                y1={scaleY(p1.y)}
                x2={scaleX(p2.x)}
                y2={scaleY(p2.y)}
                stroke="#10b981"
                strokeWidth="3.5"
                strokeLinecap="round"
                opacity="0.9"
              />
            ))}

          {/* Skeleton Joint Keypoints */}
          {showSkeleton &&
            Object.entries(pts).map(([name, pt]) => (
              <g key={`joint-${name}`}>
                <circle
                  cx={scaleX(pt.x)}
                  cy={scaleY(pt.y)}
                  r="5"
                  fill="#f59e0b"
                  stroke="#ffffff"
                  strokeWidth="2"
                  opacity="0.95"
                />
                <circle
                  cx={scaleX(pt.x)}
                  cy={scaleY(pt.y)}
                  r="8"
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="1"
                  opacity="0.4"
                />
              </g>
            ))}

          {/* Angle Arcs & Degree Indicators */}
          {showAngles &&
            currentFrame.angleArcs?.map((arc) => (
              <g key={arc.id}>
                <circle
                  cx={scaleX(arc.center.x)}
                  cy={scaleY(arc.center.y)}
                  r="24"
                  fill="none"
                  stroke={arc.color}
                  strokeWidth="2"
                  strokeDasharray="4 3"
                  opacity="0.85"
                />
                <rect
                  x={scaleX(arc.center.x) + 8}
                  y={scaleY(arc.center.y) - 18}
                  width="100"
                  height="20"
                  rx="6"
                  fill="#090d16"
                  stroke={arc.color}
                  strokeWidth="1"
                  opacity="0.92"
                />
                <text
                  x={scaleX(arc.center.x) + 14}
                  y={scaleY(arc.center.y) - 4}
                  fill="#ffffff"
                  fontSize="10"
                  fontWeight="bold"
                  fontFamily="sans-serif"
                >
                  {arc.label}
                </text>
              </g>
            ))}
        </svg>
      </div>

      {/* Frame Scrubber & Phase Steps Bar */}
      {showControls && frames.length > 1 && (
        <div className="p-3 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition"
              title={isPlaying ? 'Pause Playback' : 'Play Kinematic Phases'}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => {
                setIsPlaying(false);
                setActiveFrameIndex(0);
              }}
              className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white transition"
              title="Reset to Initial Phase"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 flex items-center gap-2">
            {frames.map((f, idx) => (
              <button
                key={`step-${idx}`}
                onClick={() => {
                  setIsPlaying(false);
                  setActiveFrameIndex(idx);
                }}
                className={`flex-1 py-1.5 px-2 rounded-xl text-[10px] font-bold truncate transition ${
                  activeFrameIndex === idx
                    ? 'bg-emerald-500 text-slate-950 shadow-md font-black'
                    : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                {idx + 1}. {f.phaseLabel}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
