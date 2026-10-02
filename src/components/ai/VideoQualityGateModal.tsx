import React from 'react';
import { VideoQualityResult, VideoQualityGateChecklist } from '../../types/aiCoachTypes';
import { ShieldCheck, AlertTriangle, XCircle, CheckCircle2, Video, Camera, Info, X } from 'lucide-react';

interface VideoQualityGateModalProps {
  isOpen: boolean;
  onClose: () => void;
  qualityResult: VideoQualityResult;
  onProceedAnyway?: () => void;
}

export const VideoQualityGateModal: React.FC<VideoQualityGateModalProps> = ({
  isOpen,
  onClose,
  qualityResult,
  onProceedAnyway,
}) => {
  if (!isOpen) return null;

  const { rating, checklist, feedbackMessages, reliableMeasurementList, unreliableMeasurementList } = qualityResult;

  const getRatingBadge = (r: string) => {
    switch (r) {
      case 'GOOD':
        return <span className="px-2.5 py-1 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-black text-xs flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> HIGH PRECISION VERIFIED</span>;
      case 'ACCEPTABLE':
        return <span className="px-2.5 py-1 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30 font-bold text-xs flex items-center gap-1.5"><ShieldCheck className="w-4 h-4" /> ACCEPTABLE FOR ANALYSIS</span>;
      case 'LIMITED':
        return <span className="px-2.5 py-1 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 font-bold text-xs flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> LIMITED RELIABILITY</span>;
      default:
        return <span className="px-2.5 py-1 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 font-black text-xs flex items-center gap-1.5"><XCircle className="w-4 h-4" /> UNSUITABLE FOR MEASUREMENT</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg shadow-2xl p-5 my-6 text-xs text-white space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-cyan-400">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white">Video Quality Gate & Angle Audit</h3>
              <p className="text-[11px] text-slate-400">Computer Vision Biomechanical Feasibility Assessment</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-white bg-slate-950">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Verdict Banner */}
        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between flex-wrap gap-2">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Quality Verdict</span>
            <div className="text-base font-black text-white">{checklist.detectedAngle} View</div>
          </div>
          <div>{getRatingBadge(rating)}</div>
        </div>

        {/* Telemetry Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-slate-400 block text-[10px]">Resolution</span>
            <span className="font-bold text-white">{checklist.resolution}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-slate-400 block text-[10px]">Frame Rate</span>
            <span className="font-bold text-white">{checklist.frameRateFps} fps</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-slate-400 block text-[10px]">Camera Stability</span>
            <span className="font-bold text-emerald-400">{checklist.cameraStability.replace('_', ' ')}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-slate-400 block text-[10px]">Occlusion</span>
            <span className="font-bold text-white">{checklist.occlusionLevel}</span>
          </div>
        </div>

        {/* Check indicators list */}
        <div className="space-y-1.5 p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80">
          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Key Landmarks Detected</span>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="flex items-center gap-1.5">
              {checklist.playerVisibility ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <XCircle className="w-3.5 h-3.5 text-rose-400" />}
              <span>Full Body Skeleton: {checklist.playerVisibility ? 'Visible' : 'Cropped'}</span>
            </div>
            <div className="flex items-center gap-1.5">
              {checklist.pitchVisibility ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <XCircle className="w-3.5 h-3.5 text-amber-400" />}
              <span>Pitch Crease Plane: {checklist.pitchVisibility ? 'Aligned' : 'Missing'}</span>
            </div>
            <div className="flex items-center gap-1.5">
              {checklist.wicketVisibility ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <XCircle className="w-3.5 h-3.5 text-amber-400" />}
              <span>Stump Axis Reference: {checklist.wicketVisibility ? 'Calibrated' : 'Uncalibrated'}</span>
            </div>
            <div className="flex items-center gap-1.5">
              {checklist.ballVisibility ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <XCircle className="w-3.5 h-3.5 text-amber-400" />}
              <span>Release & Flight Ball: {checklist.ballVisibility ? 'Tracked' : 'Occluded'}</span>
            </div>
          </div>
        </div>

        {/* Actionable Feedback Messages */}
        {feedbackMessages.length > 0 && (
          <div className="space-y-1.5">
            <span className="text-[10px] uppercase font-bold text-amber-400 flex items-center gap-1">
              <Info className="w-3 h-3" /> Actionable Recording Feedback
            </span>
            <div className="space-y-1 bg-amber-950/20 border border-amber-500/20 p-2.5 rounded-xl text-[11px] text-amber-200">
              {feedbackMessages.map((msg, i) => (
                <div key={i} className="flex items-start gap-1.5">
                  <span className="text-amber-400 font-bold">•</span>
                  <span>{msg}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Reliable vs Unreliable Measurement breakdown */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px]">
          <div className="p-2.5 rounded-xl bg-emerald-950/20 border border-emerald-500/20">
            <span className="font-bold text-emerald-400 block mb-1">✓ Reliable on {checklist.detectedAngle} View</span>
            <ul className="space-y-0.5 text-slate-300">
              {reliableMeasurementList.map((m, i) => (
                <li key={i}>• {m}</li>
              ))}
            </ul>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
            <span className="font-bold text-slate-400 block mb-1">⚠ Unreliable (Requires other angle)</span>
            <ul className="space-y-0.5 text-slate-400">
              {unreliableMeasurementList.map((m, i) => (
                <li key={i}>• {m}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold hover:bg-slate-700 transition"
          >
            Adjust Camera
          </button>
          {onProceedAnyway && rating !== 'UNSUITABLE' && (
            <button
              onClick={() => {
                onProceedAnyway();
                onClose();
              }}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition shadow-md shadow-emerald-950"
            >
              Proceed to Analysis
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
