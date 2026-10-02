import React, { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  X,
  Compass,
  Layers,
  Shield,
  Zap,
} from 'lucide-react';

interface CameraSetupAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmSetup?: (config: {
    primaryRole: string;
    fps: number;
    resolution: string;
    cameraCount: number;
  }) => void;
}

export const CameraSetupAssistantModal: React.FC<CameraSetupAssistantModalProps> = ({
  isOpen,
  onClose,
  onConfirmSetup,
}) => {
  const [primaryRole, setPrimaryRole] = useState<'BOWLER_END' | 'STRIKER_END' | 'SIDE_ON' | 'ELEVATED'>('BOWLER_END');
  const [cameraCount, setCameraCount] = useState<number>(1);
  const [fps, setFps] = useState<number>(120);
  const [resolution, setResolution] = useState<string>('1080p');

  // Interactive Checklist states
  const [bothWicketsVisible, setBothWicketsVisible] = useState(true);
  const [alignedPitchCenter, setAlignedPitchCenter] = useState(true);
  const [cameraStableTripod, setCameraStableTripod] = useState(true);
  const [adequateLighting, setAdequateLighting] = useState(true);
  const [fullPitchFraming, setFullPitchFraming] = useState(true);

  if (!isOpen) return null;

  // Derive live guidance warnings
  const guidanceMessages: string[] = [];
  if (!bothWicketsVisible) {
    guidanceMessages.push('Both wickets required for full pitch calibration and trajectory measurement.');
  }
  if (!alignedPitchCenter) {
    guidanceMessages.push('Align camera with pitch centre along middle-stump axis to avoid parallax distortion.');
  }
  if (!cameraStableTripod) {
    guidanceMessages.push('Camera stability is poor. Mount phone/camera on a stable tripod for sub-millimeter precision.');
  }
  if (!adequateLighting) {
    guidanceMessages.push('Lighting is insufficient. High shutter speed requires bright natural or turf floodlighting.');
  }
  if (!fullPitchFraming) {
    guidanceMessages.push('Move camera farther back (8-10m behind bowling stumps) to frame entire delivery flight.');
  }

  const isSetupOptimal = guidanceMessages.length === 0;

  const handleConfirm = () => {
    if (onConfirmSetup) {
      onConfirmSetup({
        primaryRole,
        fps,
        resolution,
        cameraCount,
      });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-xl shadow-2xl p-5 my-6 max-h-[92vh] flex flex-col text-xs">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
              <Camera className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white">
                CRICSPHERE BOWLING VISION CAMERA SETUP ASSISTANT
              </h3>
              <p className="text-[11px] text-slate-400">
                Recommended Primary View: Bowler-End / Behind-Bowler View
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-4 overflow-y-auto pr-1">
          {/* Camera Role Selection (Sections 25, 26) */}
          <div>
            <label className="text-[11px] font-bold text-slate-300 block mb-1.5">
              Primary Camera Angle & Role
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                {
                  id: 'BOWLER_END',
                  label: 'Bowler-End (Recommended)',
                  desc: 'Behind bowler looking down pitch. Best for line, length, swing & pitch map.',
                  badge: 'Primary Tracking',
                },
                {
                  id: 'SIDE_ON',
                  label: 'Side-On (Crease View)',
                  desc: '90° to bowling crease. Best for front knee brace & release height.',
                  badge: 'Action Biomechanics',
                },
                {
                  id: 'STRIKER_END',
                  label: 'Striker-End (Front View)',
                  desc: 'Behind keeper looking at bowler. Verifies seam angle and arm slot.',
                  badge: 'Corridor Check',
                },
                {
                  id: 'ELEVATED',
                  label: 'Elevated Stand View',
                  desc: 'Mounted 3-5m high behind bowler. Captures complete parabolic trajectory.',
                  badge: 'Tactical Overview',
                },
              ].map((role) => (
                <button
                  key={role.id}
                  onClick={() => setPrimaryRole(role.id as any)}
                  className={`p-2.5 rounded-2xl border text-left transition ${
                    primaryRole === role.id
                      ? 'border-emerald-500 bg-emerald-500/15 text-white'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-white">{role.label}</span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-emerald-400 font-mono">
                      {role.badge}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1 leading-tight">{role.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Live Diagnostic Guidance Box (Section 3) */}
          <div
            className={`p-3.5 rounded-2xl border ${
              isSetupOptimal
                ? 'bg-emerald-950/20 border-emerald-500/40 text-emerald-200'
                : 'bg-amber-950/20 border-amber-500/40 text-amber-200'
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              {isSetupOptimal ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="font-black text-xs text-emerald-300">
                    Camera Positioning Verified: Ready for Calibrated Tracking
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  <span className="font-black text-xs text-amber-300">
                    Camera Setup Guidance Needed ({guidanceMessages.length} Warnings)
                  </span>
                </>
              )}
            </div>

            {guidanceMessages.length > 0 && (
              <ul className="space-y-1 mt-2 text-[11px] list-disc list-inside text-amber-200/90 font-medium">
                {guidanceMessages.map((msg, i) => (
                  <li key={i}>{msg}</li>
                ))}
              </ul>
            )}
          </div>

          {/* Interactive Calibration Pre-flight Checklist */}
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Pre-Flight Quality Check (Toggle items to simulate environment)
            </span>

            <div className="space-y-2">
              {[
                {
                  state: bothWicketsVisible,
                  setter: setBothWicketsVisible,
                  label: 'Both bowling and striker wickets clearly in frame',
                  desc: 'Required for 22-yard coordinate calibration',
                },
                {
                  state: alignedPitchCenter,
                  setter: setAlignedPitchCenter,
                  label: 'Lens centered on middle stump line',
                  desc: 'Prevents angular skew across the corridor',
                },
                {
                  state: cameraStableTripod,
                  setter: setCameraStableTripod,
                  label: 'Camera mounted on stable tripod (Zero handheld jitter)',
                  desc: 'Essential for high-precision release & bounce coordinates',
                },
                {
                  state: adequateLighting,
                  setter: setAdequateLighting,
                  label: 'High illumination without direct sun flare into lens',
                  desc: 'Allows crisp 120fps tracking without motion blur',
                },
                {
                  state: fullPitchFraming,
                  setter: setFullPitchFraming,
                  label: 'Entire pitch and delivery run-up framed without clipping',
                  desc: 'Recommended distance: 8 to 10 meters behind bowler stumps',
                },
              ].map((item, idx) => (
                <div
                  key={idx}
                  onClick={() => item.setter(!item.state)}
                  className="flex items-start gap-2.5 p-2 rounded-xl hover:bg-slate-900 cursor-pointer transition select-none"
                >
                  <input
                    type="checkbox"
                    checked={item.state}
                    onChange={() => {}}
                    className="mt-0.5 accent-emerald-500 rounded"
                  />
                  <div>
                    <span className="font-bold text-xs text-white block">{item.label}</span>
                    <span className="text-[10px] text-slate-400">{item.desc}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Frame Rate & Multi-Camera Setup */}
          <div className="grid grid-cols-2 gap-3 bg-slate-950 p-3 rounded-2xl border border-slate-800">
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Recommended Frame Rate</label>
              <select
                value={fps}
                onChange={(e) => setFps(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-bold"
              >
                <option value={120}>120 FPS Slow Motion (Recommended)</option>
                <option value={60}>60 FPS Standard</option>
                <option value={30}>30 FPS (Minimum)</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Number of Synchronized Cameras</label>
              <select
                value={cameraCount}
                onChange={(e) => setCameraCount(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-bold"
              >
                <option value={1}>1 Camera (Bowler End Single View)</option>
                <option value={2}>2 Cameras (Bowler End + Side-On)</option>
                <option value={3}>3 Cameras (Bowler + Side + Striker End)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-800 pt-3 mt-4">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-md transition"
          >
            Confirm & Calibrate Camera
          </button>
        </div>
      </div>
    </div>
  );
};
