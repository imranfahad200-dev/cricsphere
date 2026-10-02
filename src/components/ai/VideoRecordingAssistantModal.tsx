import React, { useState } from 'react';
import { CricketDiscipline, CameraAngle } from '../../types/aiCoachTypes';
import { aiCoachService, CaptureGuidance } from '../../services/aiCoachService';
import { Camera, Check, Compass, AlertCircle, Sparkles, X, ChevronRight } from 'lucide-react';

interface VideoRecordingAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultSkill?: CricketDiscipline;
}

export const VideoRecordingAssistantModal: React.FC<VideoRecordingAssistantModalProps> = ({
  isOpen,
  onClose,
  defaultSkill = 'BOWLING',
}) => {
  const [selectedSkill, setSelectedSkill] = useState<CricketDiscipline>(defaultSkill);
  const [selectedAngle, setSelectedAngle] = useState<CameraAngle>('SIDE_ON');

  if (!isOpen) return null;

  const guidance: CaptureGuidance = aiCoachService.getGuidedCaptureAdvice(selectedSkill, undefined, selectedAngle);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-xl shadow-2xl p-5 my-6 text-xs text-white space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 font-black">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white">Video Capture Assistant & Camera Setup</h3>
              <p className="text-[11px] text-slate-400">Standardized Placement for Maximum Biomechanical Accuracy</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-white bg-slate-950">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Skill Selector Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-950 rounded-2xl border border-slate-800">
          {(['BOWLING', 'BATTING', 'WICKETKEEPING', 'FIELDING'] as CricketDiscipline[]).map((s) => (
            <button
              key={s}
              onClick={() => setSelectedSkill(s)}
              className={`flex-1 py-2 rounded-xl font-bold text-xs transition ${
                selectedSkill === s
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Angle Selector for Bowling & Batting */}
        {(selectedSkill === 'BOWLING' || selectedSkill === 'BATTING') && (
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-400">Target Angle:</span>
            <button
              onClick={() => setSelectedAngle('SIDE_ON')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                selectedAngle === 'SIDE_ON'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'bg-slate-950 text-slate-400 border border-slate-800'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Side-On (90° Crease Plane)</span>
            </button>
            <button
              onClick={() => setSelectedAngle('FRONT_ON')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                selectedAngle === 'FRONT_ON'
                  ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                  : 'bg-slate-950 text-slate-400 border border-slate-800'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Front-On (Stump Line)</span>
            </button>
          </div>
        )}

        {/* Guidance Diagram / Cards */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 border border-emerald-500/20 space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-black text-sm shrink-0 border border-emerald-500/30">
              1
            </div>
            <div>
              <span className="font-bold text-white text-xs block mb-0.5">Camera Positioning & Alignment</span>
              <p className="text-slate-300 leading-relaxed">{guidance.cameraPlacementText}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px]">
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Distance</span>
              <span className="font-black text-amber-400">{guidance.approxDistanceMeters}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Tripod Height</span>
              <span className="font-black text-cyan-400">{guidance.approxHeightMeters}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Frame Rate</span>
              <span className="font-black text-emerald-400">{guidance.recommendedFps} fps slow-mo</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Repetitions</span>
              <span className="font-black text-purple-400">{guidance.recommendedReps} deliveries/shots</span>
            </div>
          </div>
        </div>

        {/* Checklist: What must be visible in frame */}
        <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
          <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider block">
            Mandatory Frame Visibility Checklist
          </span>
          <div className="space-y-1.5">
            {guidance.whatMustBeVisible.map((item, idx) => (
              <div key={idx} className="flex items-center gap-2 text-slate-200">
                <div className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/40">
                  <Check className="w-3 h-3" />
                </div>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Common Pitfalls Warning */}
        <div className="p-3 rounded-2xl bg-amber-950/20 border border-amber-500/20 flex items-start gap-2.5 text-[11px] text-amber-200">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <p>
            Avoid standing too close with a wide-angle lens, which introduces fish-eye distortion in joint angle measurements. A level tripod positioned 6-8 meters back produces the highest kinematic fidelity.
          </p>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition shadow-md shadow-emerald-950"
          >
            Got It, Ready to Record
          </button>
        </div>
      </div>
    </div>
  );
};
