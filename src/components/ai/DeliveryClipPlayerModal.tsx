import React, { useState } from 'react';
import {
  BowlingDeliveryRecord,
  BowlingLine,
  BowlingLength,
  SwingDirection,
} from '../../types/aiCoachTypes';
import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  FastForward,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Edit3,
  Save,
  X,
  Eye,
  Activity,
  Compass,
} from 'lucide-react';

interface DeliveryClipPlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  delivery: BowlingDeliveryRecord;
  onSaveOverride?: (
    deliveryId: string,
    override: {
      line?: BowlingLine;
      length?: BowlingLength;
      movement?: string;
      notes?: string;
    }
  ) => void;
}

export const DeliveryClipPlayerModal: React.FC<DeliveryClipPlayerModalProps> = ({
  isOpen,
  onClose,
  delivery,
  onSaveOverride,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentFrame, setCurrentFrame] = useState(delivery.releaseFrame || 35);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(0.5); // Slow motion default
  const [isOverrideMode, setIsOverrideMode] = useState(false);

  // Override form states
  const [overrideLine, setOverrideLine] = useState<BowlingLine>(delivery.line);
  const [overrideLength, setOverrideLength] = useState<BowlingLength>(delivery.length);
  const [overrideMovement, setOverrideMovement] = useState<string>(delivery.preBounceSwing);
  const [coachNotes, setCoachNotes] = useState<string>(delivery.coachOverride?.coachNotes || '');
  const [overrideSuccess, setOverrideSuccess] = useState(false);

  if (!isOpen) return null;

  // Frame simulation playback
  React.useEffect(() => {
    if (!isPlaying) return;
    const intervalTime = Math.round(1000 / (60 * playbackSpeed));
    const interval = setInterval(() => {
      setCurrentFrame((prev) => {
        if (prev >= delivery.endFrame) {
          setIsPlaying(false);
          return delivery.startFrame;
        }
        return prev + 1;
      });
    }, intervalTime);
    return () => clearInterval(interval);
  }, [isPlaying, playbackSpeed, delivery]);

  const handleStepFrame = (delta: number) => {
    setIsPlaying(false);
    setCurrentFrame((prev) => Math.max(delivery.startFrame, Math.min(delivery.endFrame, prev + delta)));
  };

  const handleJumpToPhase = (frame: number) => {
    setIsPlaying(false);
    setCurrentFrame(frame);
  };

  const handleSaveOverride = () => {
    if (onSaveOverride) {
      onSaveOverride(delivery.deliveryId, {
        line: overrideLine,
        length: overrideLength,
        movement: overrideMovement,
        notes: coachNotes,
      });
      setOverrideSuccess(true);
      setTimeout(() => setOverrideSuccess(false), 3000);
      setIsOverrideMode(false);
    }
  };

  const progressPercent = Math.min(
    100,
    Math.max(
      0,
      ((currentFrame - delivery.startFrame) / Math.max(1, delivery.endFrame - delivery.startFrame)) * 100
    )
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/90 backdrop-blur-md overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-2xl shadow-2xl p-5 my-6 max-h-[95vh] flex flex-col text-xs">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
          <div className="flex items-center gap-2.5">
            <span className="px-2.5 py-1 rounded-xl bg-emerald-500/20 text-emerald-300 font-mono font-black text-xs border border-emerald-500/30">
              {delivery.deliveryId}
            </span>
            <div>
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                Delivery #{delivery.deliveryNumber} Replay & Clip Analyzer
                {delivery.targetHit ? (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Target Hit
                  </span>
                ) : (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold flex items-center gap-1">
                    <XCircle className="w-3 h-3" /> {delivery.targetFeedback}
                  </span>
                )}
              </h3>
              <p className="text-[11px] text-slate-400">
                120 FPS Synchronized Ball Flight, Release & Pitch Impact Telemetry
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Video Canvas Simulated Player */}
        <div className="relative rounded-2xl bg-black border border-slate-800 overflow-hidden shadow-2xl aspect-video flex items-center justify-center">
          <img
            src={delivery.videoClipUrl || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=800&auto=format&fit=crop&q=80'}
            alt={`Delivery ${delivery.deliveryId}`}
            className="w-full h-full object-cover opacity-60"
          />

          {/* Telemetry Overlays */}
          <div className="absolute top-3 left-3 flex flex-col gap-1 z-20">
            <span className="px-2.5 py-1 rounded-xl bg-slate-900/90 text-emerald-400 text-[10px] font-black uppercase tracking-wider backdrop-blur border border-slate-800 flex items-center gap-1.5">
              <Activity className="w-3 h-3 text-amber-400" />
              Frame: {currentFrame} / {delivery.endFrame}
            </span>
            <span className="px-2 py-0.5 rounded-lg bg-slate-900/80 text-slate-300 text-[10px] font-mono backdrop-blur border border-slate-800">
              Confidence: {delivery.overallConfidence}
            </span>
          </div>

          <div className="absolute top-3 right-3 flex flex-col items-end gap-1 z-20">
            <span className="px-2.5 py-1 rounded-xl bg-purple-500/20 text-purple-300 font-mono font-black text-xs backdrop-blur border border-purple-500/30">
              {delivery.estimatedSpeedKmph ? `${delivery.estimatedSpeedKmph} km/h` : 'SPEED: UNCONFIRMED'}
            </span>
            <span className="px-2 py-0.5 rounded-lg bg-slate-900/80 text-amber-300 text-[10px] font-bold backdrop-blur border border-slate-800">
              Swing: {delivery.preBounceSwing} ({delivery.estimatedSwingMm || 0}mm)
            </span>
          </div>

          {/* Ball Marker Overlay on Frame */}
          <div
            className="absolute z-20 pointer-events-none transition-all duration-75"
            style={{
              left: `${(delivery.bouncePosition.x || 0.5) * 100}%`,
              top: `${(delivery.bouncePosition.y || 0.5) * 100}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <div className="relative flex items-center justify-center">
              <div
                className={`w-6 h-6 rounded-full border-2 animate-ping absolute ${
                  delivery.targetHit ? 'border-emerald-400 bg-emerald-500/30' : 'border-rose-400 bg-rose-500/30'
                }`}
              />
              <div
                className={`w-4 h-4 rounded-full border-2 border-white shadow-lg ${
                  delivery.targetHit ? 'bg-emerald-500' : 'bg-rose-500'
                }`}
              />
            </div>
            <span className="absolute top-5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-slate-950/90 text-[9px] font-black text-white whitespace-nowrap border border-slate-800">
              BOUNCE {delivery.bouncePosition.lengthMetersFromStumps.toFixed(1)}m
            </span>
          </div>

          {/* Bottom Scrub Bar */}
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-950/95 to-transparent p-3 pt-6 z-20 space-y-2">
            <div className="relative w-full h-1.5 bg-slate-800 rounded-full overflow-hidden cursor-pointer">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-75"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* Playback Controls Row */}
            <div className="flex items-center justify-between text-xs text-white">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="p-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition shadow"
                  title={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={() => handleStepFrame(-1)}
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
                  title="Previous Frame"
                >
                  <SkipBack className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleStepFrame(1)}
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
                  title="Next Frame"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Phase jump shortcuts */}
              <div className="flex items-center gap-1 text-[10px]">
                <button
                  onClick={() => handleJumpToPhase(delivery.releaseFrame)}
                  className="px-2 py-0.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-amber-300 font-semibold border border-slate-700/60"
                >
                  Release ({delivery.releaseFrame})
                </button>
                <button
                  onClick={() => handleJumpToPhase(delivery.bounceFrame)}
                  className="px-2 py-0.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-cyan-300 font-semibold border border-slate-700/60"
                >
                  Bounce ({delivery.bounceFrame})
                </button>
              </div>

              {/* Speed toggle */}
              <div className="flex items-center gap-1 text-[10px]">
                {[0.25, 0.5, 1.0].map((s) => (
                  <button
                    key={s}
                    onClick={() => setPlaybackSpeed(s)}
                    className={`px-1.5 py-0.5 rounded-lg font-mono font-bold transition ${
                      playbackSpeed === s
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Delivery Telemetry Specs Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 my-3">
          <div className="p-2.5 rounded-2xl bg-slate-950 border border-slate-800">
            <span className="text-[10px] text-slate-400 block">Classified Line</span>
            <span className="font-bold text-xs text-white">{delivery.line.replace(/_/g, ' ')}</span>
            <span className="text-[9px] text-slate-500 block font-mono">
              {delivery.bouncePosition.lateralOffsetCm > 0 ? '+' : ''}
              {delivery.bouncePosition.lateralOffsetCm} cm off mid
            </span>
          </div>

          <div className="p-2.5 rounded-2xl bg-slate-950 border border-slate-800">
            <span className="text-[10px] text-slate-400 block">Classified Length</span>
            <span className="font-bold text-xs text-white">
              {delivery.length.replace(/_/g, ' ')}
              {delivery.yorkerType && ` (${delivery.yorkerType.replace(/_/g, ' ')})`}
            </span>
            <span className="text-[9px] text-slate-500 block font-mono">
              {delivery.bouncePosition.lengthMetersFromStumps.toFixed(1)}m from stumps
            </span>
          </div>

          <div className="p-2.5 rounded-2xl bg-slate-950 border border-slate-800">
            <span className="text-[10px] text-slate-400 block">Pre-Bounce Swing</span>
            <span className="font-bold text-xs text-amber-300">{delivery.preBounceSwing}</span>
            <span className="text-[9px] text-slate-500 block">
              {delivery.estimatedSwingMm ? `~${delivery.estimatedSwingMm}mm curvature` : 'Straight path'}
            </span>
          </div>

          <div className="p-2.5 rounded-2xl bg-slate-950 border border-slate-800">
            <span className="text-[10px] text-slate-400 block">Post-Bounce Seam</span>
            <span className="font-bold text-xs text-cyan-300">
              {delivery.postBounceDeviation.replace(/_/g, ' ')}
            </span>
            <span className="text-[9px] text-slate-500 block">True pitch reaction</span>
          </div>
        </div>

        {/* Coach Override Section (Sections 34 & 35) */}
        <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-black text-xs text-white flex items-center gap-1.5">
              <Edit3 className="w-3.5 h-3.5 text-amber-400" />
              Coach Observation Review & Override Tool
            </span>
            <button
              onClick={() => setIsOverrideMode(!isOverrideMode)}
              className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[10px] transition"
            >
              {isOverrideMode ? 'Cancel Edit' : 'Override AI Classification'}
            </button>
          </div>

          {delivery.coachOverride && !isOverrideMode && (
            <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 space-y-0.5">
              <div className="flex items-center justify-between">
                <span className="font-bold">Coach Corrected:</span>
                <span className="text-[9px] text-slate-400">by {delivery.coachOverride.reviewedBy}</span>
              </div>
              <p>
                Line: {delivery.coachOverride.correctedLine || delivery.line} • Length:{' '}
                {delivery.coachOverride.correctedLength || delivery.length}
              </p>
              {delivery.coachOverride.coachNotes && (
                <p className="text-slate-300 text-[10px]">Note: "{delivery.coachOverride.coachNotes}"</p>
              )}
            </div>
          )}

          {isOverrideMode && (
            <div className="space-y-2.5 pt-1">
              <p className="text-[10px] text-slate-400">
                Note: AI original classification is permanently preserved for computer vision calibration learning.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-300 block mb-0.5">Corrected Line</label>
                  <select
                    value={overrideLine}
                    onChange={(e) => setOverrideLine(e.target.value as BowlingLine)}
                    className="w-full px-2 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-semibold"
                  >
                    <option value="OFF_STUMP">Off Stump</option>
                    <option value="MIDDLE_STUMP">Middle Stump</option>
                    <option value="LEG_STUMP">Leg Stump</option>
                    <option value="OUTSIDE_OFF">Outside Off</option>
                    <option value="WIDE_OUTSIDE_OFF">Wide Outside Off</option>
                    <option value="DOWN_LEG">Down Leg</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-300 block mb-0.5">Corrected Length</label>
                  <select
                    value={overrideLength}
                    onChange={(e) => setOverrideLength(e.target.value as BowlingLength)}
                    className="w-full px-2 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-semibold"
                  >
                    <option value="GOOD_LENGTH">Good Length</option>
                    <option value="YORKER">Yorker</option>
                    <option value="FULL">Full</option>
                    <option value="BACK_OF_LENGTH">Back of Length</option>
                    <option value="SHORT">Short</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] text-slate-300 block mb-0.5">Coach Review Note</label>
                <input
                  type="text"
                  value={coachNotes}
                  onChange={(e) => setCoachNotes(e.target.value)}
                  placeholder="e.g. Batter came down the pitch making ball look fuller than actual bounce"
                  className="w-full px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                />
              </div>

              <div className="flex justify-end pt-1">
                <button
                  onClick={handleSaveOverride}
                  className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1 shadow"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Coach Correction
                </button>
              </div>
            </div>
          )}

          {overrideSuccess && (
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-300 text-[11px] font-bold text-center">
              Coach review saved successfully!
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
