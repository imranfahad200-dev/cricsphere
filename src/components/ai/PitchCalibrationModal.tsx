import React, { useState } from 'react';
import { PitchCalibrationData, ConfidenceGrade } from '../../types/aiCoachTypes';
import {
  Compass,
  CheckCircle2,
  Sliders,
  RotateCcw,
  Palette,
  X,
  ShieldCheck,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';

interface PitchCalibrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  calibration: PitchCalibrationData;
  onSaveCalibration: (updated: PitchCalibrationData) => void;
}

export const PitchCalibrationModal: React.FC<PitchCalibrationModalProps> = ({
  isOpen,
  onClose,
  calibration,
  onSaveCalibration,
}) => {
  const [mode, setMode] = useState<'AUTOMATIC' | 'MANUAL_NETS'>(calibration.calibrationMode || 'AUTOMATIC');
  const [stumpColor, setStumpColor] = useState<string>(calibration.stumpColorTheme || '#ef4444');
  const [strikerY, setStrikerY] = useState(calibration.strikerEndWicket.y);
  const [bowlerY, setBowlerY] = useState(calibration.bowlerEndWicket.y);
  const [middleAxisX, setMiddleAxisX] = useState(calibration.middleStumpAxis.x1);
  const [corridorWidth, setCorridorWidth] = useState(Math.abs(calibration.offStumpLateralOffset) * 2);
  const [isNetMode, setIsNetMode] = useState(calibration.isNetPracticeMode || false);

  if (!isOpen) return null;

  const handleSave = () => {
    const updated: PitchCalibrationData = {
      ...calibration,
      calibrationMode: mode,
      isNetPracticeMode: isNetMode,
      stumpColorTheme: stumpColor,
      strikerEndWicket: { x: middleAxisX, y: strikerY },
      bowlerEndWicket: { x: middleAxisX, y: bowlerY },
      middleStumpAxis: { x1: middleAxisX, y1: bowlerY, x2: middleAxisX, y2: strikerY },
      offStumpLateralOffset: -corridorWidth / 2,
      legStumpLateralOffset: corridorWidth / 2,
      calibrationConfidence: isNetMode ? 'MEDIUM' : 'HIGH',
    };
    onSaveCalibration(updated);
    onClose();
  };

  const handleReset = () => {
    setMode('AUTOMATIC');
    setStumpColor('#ef4444');
    setStrikerY(0.22);
    setBowlerY(0.88);
    setMiddleAxisX(0.5);
    setCorridorWidth(0.13);
    setIsNetMode(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-xl shadow-2xl p-5 my-6 max-h-[92vh] flex flex-col text-xs">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
              <Compass className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white">
                CRICSPHERE PITCH & STUMP CALIBRATION ENGINE
              </h3>
              <p className="text-[11px] text-slate-400">
                Map camera pixels to calibrated 22-yard coordinate system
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

        {/* Content */}
        <div className="space-y-4 overflow-y-auto pr-1">
          {/* Mode Switcher */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                setMode('AUTOMATIC');
                setIsNetMode(false);
              }}
              className={`p-3 rounded-2xl border text-left transition ${
                mode === 'AUTOMATIC'
                  ? 'border-emerald-500 bg-emerald-500/10 text-white'
                  : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-xs text-white">Automatic Vision Detection</span>
                {mode === 'AUTOMATIC' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
              </div>
              <p className="text-[10px] text-slate-400">
                Detects both wickets, pitch boundaries, and popping creases from footage.
              </p>
            </button>

            <button
              onClick={() => {
                setMode('MANUAL_NETS');
                setIsNetMode(true);
              }}
              className={`p-3 rounded-2xl border text-left transition ${
                mode === 'MANUAL_NETS'
                  ? 'border-amber-500 bg-amber-500/10 text-white'
                  : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-xs text-white">Academy Net Practice Mode</span>
                {mode === 'MANUAL_NETS' && <AlertCircle className="w-3.5 h-3.5 text-amber-400" />}
              </div>
              <p className="text-[10px] text-slate-400">
                Manual crease and stump overrides for practice nets with obscured wickets.
              </p>
            </button>
          </div>

          {/* Interactive Calibration Preview */}
          <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Calibrated Pitch Coordinate Grid
            </span>
            <div className="relative w-full h-44 bg-slate-900 rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center">
              <svg viewBox="0 0 300 160" className="w-full h-full">
                {/* 22-Yard Pitch boundaries (trapezoid projection for depth) */}
                <polygon
                  points="90,20 210,20 250,150 50,150"
                  fill="#1e293b"
                  stroke="#334155"
                  strokeWidth="1.5"
                />

                {/* Popping Crease lines */}
                <line x1="94" y1="36" x2="206" y2="36" stroke="#ffffff" strokeWidth="1.5" strokeDasharray="3,2" />
                <line x1="56" y1="135" x2="244" y2="135" stroke="#ffffff" strokeWidth="1.5" strokeDasharray="3,2" />

                {/* Middle Stump Longitudinal Reference Axis (Red default) */}
                <line
                  x1={middleAxisX * 300}
                  y1={bowlerY * 160}
                  x2={middleAxisX * 300}
                  y2={strikerY * 160}
                  stroke={stumpColor}
                  strokeWidth="2.5"
                  strokeDasharray="4,2"
                />

                {/* Off-Stump Corridor Line */}
                <line
                  x1={(middleAxisX - corridorWidth / 2) * 300 - 8}
                  y1={strikerY * 160}
                  x2={(middleAxisX - corridorWidth / 2) * 300 - 24}
                  y2={bowlerY * 160}
                  stroke="#38bdf8"
                  strokeWidth="1"
                  strokeDasharray="2,2"
                />

                {/* Leg-Stump Corridor Line */}
                <line
                  x1={(middleAxisX + corridorWidth / 2) * 300 + 8}
                  y1={strikerY * 160}
                  x2={(middleAxisX + corridorWidth / 2) * 300 + 24}
                  y2={bowlerY * 160}
                  stroke="#38bdf8"
                  strokeWidth="1"
                  strokeDasharray="2,2"
                />

                {/* Striker Wickets */}
                <circle cx={middleAxisX * 300} cy={strikerY * 160} r="4" fill="#fbbf24" />
                <text x={middleAxisX * 300} y={strikerY * 160 - 7} fill="#fbbf24" fontSize="8" textAnchor="middle" fontWeight="bold">
                  Striker Wicket
                </text>

                {/* Bowler Wickets */}
                <circle cx={middleAxisX * 300} cy={bowlerY * 160} r="4" fill="#10b981" />
                <text x={middleAxisX * 300} y={bowlerY * 160 + 12} fill="#10b981" fontSize="8" textAnchor="middle" fontWeight="bold">
                  Bowler Wicket
                </text>
              </svg>
            </div>
          </div>

          {/* Sliders for Manual Alignment */}
          <div className="space-y-3 bg-slate-950 p-3.5 rounded-2xl border border-slate-800">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-slate-200">
                Middle-Stump Axis Center (X-Align)
              </label>
              <span className="font-mono text-emerald-400 font-bold">{Math.round(middleAxisX * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.3"
              max="0.7"
              step="0.01"
              value={middleAxisX}
              onChange={(e) => setMiddleAxisX(Number(e.target.value))}
              className="w-full accent-emerald-500 cursor-pointer"
            />

            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-slate-200">
                Striker Crease Depth (Y-Distance)
              </label>
              <span className="font-mono text-amber-400 font-bold">{Math.round(strikerY * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="0.4"
              step="0.01"
              value={strikerY}
              onChange={(e) => setStrikerY(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />

            {/* Stump Reference Theme Color Picker */}
            <div className="flex items-center justify-between pt-1">
              <label className="text-[11px] font-bold text-slate-200 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-cyan-400" />
                Stump Reference Line Color
              </label>
              <div className="flex items-center gap-1.5">
                {['#ef4444', '#10b981', '#38bdf8', '#fbbf24', '#ffffff'].map((c) => (
                  <button
                    key={c}
                    onClick={() => setStumpColor(c)}
                    style={{ backgroundColor: c }}
                    className={`w-5 h-5 rounded-full border-2 transition ${
                      stumpColor === c ? 'border-white scale-110 shadow' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-800 pt-3 mt-4">
          <button
            onClick={handleReset}
            className="px-3 py-1.5 rounded-xl text-slate-400 hover:text-white flex items-center gap-1 text-[11px] font-semibold"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Defaults
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-md transition"
            >
              Save Calibration
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
