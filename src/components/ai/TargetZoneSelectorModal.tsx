import React, { useState } from 'react';
import {
  DeliveryTargetZone,
  BowlingLine,
  BowlingLength,
  SwingDirection,
} from '../../types/aiCoachTypes';
import { Target, X, CheckCircle2, Sliders, Shield } from 'lucide-react';

interface TargetZoneSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTarget: DeliveryTargetZone;
  onSaveTarget: (target: DeliveryTargetZone) => void;
}

export const TargetZoneSelectorModal: React.FC<TargetZoneSelectorModalProps> = ({
  isOpen,
  onClose,
  currentTarget,
  onSaveTarget,
}) => {
  const [selectedPreset, setSelectedPreset] = useState<string>('custom');
  const [title, setTitle] = useState(currentTarget.title);
  const [line, setLine] = useState<BowlingLine>(currentTarget.line);
  const [length, setLength] = useState<BowlingLength>(currentTarget.length);
  const [minMeters, setMinMeters] = useState(currentTarget.minMetersFromStumps);
  const [maxMeters, setMaxMeters] = useState(currentTarget.maxMetersFromStumps);
  const [minLateral, setMinLateral] = useState(currentTarget.minLateralOffsetCm);
  const [maxLateral, setMaxLateral] = useState(currentTarget.maxLateralOffsetCm);
  const [targetBalls, setTargetBalls] = useState(currentTarget.targetDeliveriesCount || 24);

  if (!isOpen) return null;

  const presets = [
    {
      id: 'good_length_off',
      label: 'Off-Stump Good Length',
      desc: 'Top of off-stump channel (5.8m - 7.8m)',
      line: 'OFF_STUMP' as BowlingLine,
      length: 'GOOD_LENGTH' as BowlingLength,
      minM: 5.8,
      maxM: 7.8,
      minLat: -22,
      maxLat: -4,
    },
    {
      id: 'middle_yorker',
      label: 'Middle-Stump Toe-Crusher Yorker',
      desc: 'Blockhole at base of middle stump (1.2m - 2.5m)',
      line: 'MIDDLE_STUMP' as BowlingLine,
      length: 'YORKER' as BowlingLength,
      minM: 1.2,
      maxM: 2.5,
      minLat: -8,
      maxLat: 8,
    },
    {
      id: 'wide_yorker',
      label: 'Wide Yorker Death Defense',
      desc: 'Tramline white guideline outside off (1.2m - 2.4m)',
      line: 'OUTSIDE_OFF' as BowlingLine,
      length: 'YORKER' as BowlingLength,
      minM: 1.2,
      maxM: 2.4,
      minLat: -42,
      maxLat: -26,
    },
    {
      id: 'fourth_stump_corridor',
      label: '4th-Stump Channel of Uncertainty',
      desc: 'Testing edge corridor (6.2m - 8.2m)',
      line: 'OUTSIDE_OFF' as BowlingLine,
      length: 'GOOD_LENGTH' as BowlingLength,
      minM: 6.2,
      maxM: 8.2,
      minLat: -32,
      maxLat: -18,
    },
  ];

  const handleApplyPreset = (p: typeof presets[0]) => {
    setSelectedPreset(p.id);
    setTitle(p.label);
    setLine(p.line);
    setLength(p.length);
    setMinMeters(p.minM);
    setMaxMeters(p.maxM);
    setMinLateral(p.minLat);
    setMaxLateral(p.maxLat);
  };

  const handleSave = () => {
    const updated: DeliveryTargetZone = {
      id: `target-${Date.now()}`,
      title,
      line,
      length,
      minMetersFromStumps: minMeters,
      maxMetersFromStumps: maxMeters,
      minLateralOffsetCm: minLateral,
      maxLateralOffsetCm: maxLateral,
      targetDeliveriesCount: targetBalls,
    };
    onSaveTarget(updated);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg shadow-2xl p-5 my-6 max-h-[92vh] flex flex-col text-xs">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
              <Target className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white">SET BOWLING TARGET ZONE</h3>
              <p className="text-[11px] text-slate-400">
                Define the intended landing zone for AI target vs actual tracking
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-4 overflow-y-auto pr-1">
          {/* Preset Targets */}
          <div>
            <label className="text-[11px] font-bold text-slate-300 block mb-1.5">
              Coaching Target Templates
            </label>
            <div className="grid grid-cols-2 gap-2">
              {presets.map((p) => (
                <button
                  key={p.id}
                  onClick={() => handleApplyPreset(p)}
                  className={`p-2.5 rounded-2xl border text-left transition ${
                    selectedPreset === p.id
                      ? 'border-emerald-500 bg-emerald-500/10 text-white'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <span className="font-bold text-xs text-white block">{p.label}</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5 leading-tight">
                    {p.desc}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Target Name */}
          <div>
            <label className="text-[11px] font-bold text-slate-300 block mb-1">Target Name</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-semibold focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Line & Length Selectors */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-300 block mb-1">Line Corridor</label>
              <select
                value={line}
                onChange={(e) => setLine(e.target.value as BowlingLine)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-semibold focus:outline-none focus:border-emerald-500"
              >
                <option value="OFF_STUMP">Off Stump Corridor</option>
                <option value="MIDDLE_STUMP">Middle Stump</option>
                <option value="LEG_STUMP">Leg Stump</option>
                <option value="OUTSIDE_OFF">Outside Off (4th Stump)</option>
                <option value="WIDE_OUTSIDE_OFF">Wide Outside Off</option>
                <option value="DOWN_LEG">Down Leg Side</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-300 block mb-1">Length Category</label>
              <select
                value={length}
                onChange={(e) => setLength(e.target.value as BowlingLength)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-semibold focus:outline-none focus:border-emerald-500"
              >
                <option value="GOOD_LENGTH">Good Length (5.5m - 8.0m)</option>
                <option value="YORKER">Yorker (1.2m - 2.8m)</option>
                <option value="FULL">Full Pitch (2.8m - 5.5m)</option>
                <option value="BACK_OF_LENGTH">Back of Length (8.0m - 10.5m)</option>
                <option value="SHORT">Short Pitch (10.5m - 13.5m)</option>
              </select>
            </div>
          </div>

          {/* Number of target balls */}
          <div>
            <label className="text-[11px] font-bold text-slate-300 block mb-1">
              Target Deliveries in Session
            </label>
            <div className="flex items-center gap-2">
              {[12, 18, 24, 36].map((num) => (
                <button
                  key={num}
                  onClick={() => setTargetBalls(num)}
                  className={`flex-1 py-1.5 rounded-xl font-bold border transition ${
                    targetBalls === num
                      ? 'border-emerald-500 bg-emerald-500/20 text-white'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  {num} Balls
                </button>
              ))}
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
            onClick={handleSave}
            className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-md transition"
          >
            Apply Target Zone
          </button>
        </div>
      </div>
    </div>
  );
};
