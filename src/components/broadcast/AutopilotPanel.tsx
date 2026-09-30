import React, { useState, useEffect } from 'react';
import {
  GraphicAutopilotRule,
  BroadcastFormatProfile,
  BroadcastEventType,
} from '../../types';
import { broadcastService } from '../../services/broadcastService';
import {
  Sliders,
  Play,
  Pause,
  RotateCcw,
  Zap,
  CheckCircle2,
  Clock,
  Shield,
  Layers,
  Sparkles,
} from 'lucide-react';

interface AutopilotPanelProps {
  matchId: string;
  format?: string;
  onNotify?: (msg: string) => void;
}

export const AutopilotPanel: React.FC<AutopilotPanelProps> = ({
  matchId,
  format,
  onNotify,
}) => {
  const [enabled, setEnabled] = useState<boolean>(() =>
    broadcastService.isAutopilotEnabled(matchId)
  );
  const [rules, setRules] = useState<GraphicAutopilotRule[]>(() =>
    broadcastService.getAutopilotRules(matchId)
  );
  const [selectedFormat, setSelectedFormat] = useState<BroadcastFormatProfile>(
    (format?.toUpperCase() as BroadcastFormatProfile) || 'T20'
  );

  useEffect(() => {
    setEnabled(broadcastService.isAutopilotEnabled(matchId));
    setRules(broadcastService.getAutopilotRules(matchId));
  }, [matchId]);

  const toggleAutopilot = () => {
    const next = !enabled;
    setEnabled(next);
    broadcastService.setAutopilotEnabled(matchId, next);
    onNotify?.(next ? 'Autopilot Engine activated' : 'Autopilot Engine paused');
  };

  const handleFormatChange = (fmt: BroadcastFormatProfile) => {
    setSelectedFormat(fmt);
    broadcastService.resetAutopilotRules(matchId, fmt);
    setRules(broadcastService.getAutopilotRules(matchId));
    onNotify?.(`Loaded autopilot pacing rules for format: ${fmt}`);
  };

  const handleToggleRule = (index: number) => {
    const updated = [...rules];
    updated[index].enabled = !updated[index].enabled;
    setRules(updated);
    broadcastService.updateAutopilotRules(matchId, updated);
  };

  const handleUpdateDuration = (index: number, val: number) => {
    const updated = [...rules];
    updated[index].durationSeconds = Math.max(1, Math.min(60, val));
    setRules(updated);
    broadcastService.updateAutopilotRules(matchId, updated);
  };

  const handleUpdateCooldown = (index: number, val: number) => {
    const updated = [...rules];
    updated[index].cooldownSeconds = Math.max(0, Math.min(120, val));
    setRules(updated);
    broadcastService.updateAutopilotRules(matchId, updated);
  };

  const handleReset = () => {
    broadcastService.resetAutopilotRules(matchId, selectedFormat);
    setRules(broadcastService.getAutopilotRules(matchId));
    onNotify?.('Reset autopilot rules to standard match defaults.');
  };

  return (
    <div className="space-y-6">
      {/* HEADER CONTROLS */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-black text-white">Broadcast Autopilot Engine</span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                enabled
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
              }`}
            >
              {enabled ? 'AUTOPILOT ARMED' : 'OPERATOR MANUAL MODE'}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-xl">
            Autopilot listens to scoring events from the authoritative engine, resolves graphic priority conflicts, and auto-returns to the scorebug after configured duration.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <button
            onClick={toggleAutopilot}
            className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs transition-all shadow-md ${
              enabled
                ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-600/20'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20'
            }`}
          >
            {enabled ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{enabled ? 'Pause Autopilot' : 'Enable Autopilot'}</span>
          </button>

          <button
            onClick={handleReset}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all border border-slate-700"
            title="Reset rules to format defaults"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* PACING FORMAT SELECTOR */}
      <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
        <div>
          <span className="font-bold text-slate-200">Match Format Pacing Preset:</span>
          <p className="text-[11px] text-slate-500">
            Adapts graphic on-screen duration and cooldowns to match format rhythm.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {(['T20', 'ODI', 'TEST'] as const).map((fmt) => (
            <button
              key={fmt}
              onClick={() => handleFormatChange(fmt)}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                selectedFormat === fmt
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              {fmt === 'T20' ? 'T20 / Fast Paced' : fmt === 'ODI' ? 'ODI / 50 Overs' : 'Test Match / Extended'}
            </button>
          ))}
        </div>
      </div>

      {/* PRIORITY MATRIX EXPLANATION */}
      <div className="p-4 rounded-xl bg-indigo-950/20 border border-indigo-900/40 text-xs">
        <div className="font-bold text-indigo-300 flex items-center gap-1.5 mb-1.5">
          <Shield className="w-4 h-4 text-indigo-400" />
          <span>Priority Arbitration Hierarchy (Collision Prevention)</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-300">
          <span className="px-2 py-0.5 rounded bg-slate-900 text-emerald-400 border border-slate-800 font-bold">
            Match Result (100)
          </span>
          <span>&gt;</span>
          <span className="px-2 py-0.5 rounded bg-slate-900 text-amber-400 border border-slate-800 font-bold">
            Innings Break (90)
          </span>
          <span>&gt;</span>
          <span className="px-2 py-0.5 rounded bg-slate-900 text-rose-400 border border-slate-800 font-bold">
            Wicket (80)
          </span>
          <span>&gt;</span>
          <span className="px-2 py-0.5 rounded bg-slate-900 text-indigo-400 border border-slate-800 font-bold">
            Milestone (70)
          </span>
          <span>&gt;</span>
          <span className="px-2 py-0.5 rounded bg-slate-900 text-amber-300 border border-slate-800 font-bold">
            Six (60)
          </span>
          <span>&gt;</span>
          <span className="px-2 py-0.5 rounded bg-slate-900 text-sky-400 border border-slate-800 font-bold">
            Four (50)
          </span>
          <span>&gt;</span>
          <span className="px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800 font-bold">
            Over End (40)
          </span>
        </div>
      </div>

      {/* RULES CONFIGURATION TABLE */}
      <div className="rounded-2xl border border-slate-800 overflow-hidden bg-slate-900/60 shadow-xl">
        <div className="p-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="text-xs font-bold text-slate-200 flex items-center gap-2">
            <Sliders className="w-4 h-4 text-indigo-400" />
            <span>Configured Graphic Triggers ({rules.length})</span>
          </div>
          <span className="text-[11px] text-slate-400">Durations in seconds</span>
        </div>

        <div className="divide-y divide-slate-800 overflow-x-auto">
          {rules.map((rule, idx) => (
            <div
              key={rule.id}
              className={`p-3.5 flex items-center justify-between gap-4 text-xs transition-colors ${
                rule.enabled ? 'hover:bg-slate-800/40' : 'opacity-50 bg-slate-950/40'
              }`}
            >
              {/* RULE IDENTIFIER & TRIGGER */}
              <div className="flex items-center gap-3 min-w-[200px]">
                <input
                  type="checkbox"
                  checked={rule.enabled}
                  onChange={() => handleToggleRule(idx)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 focus:ring-offset-slate-900 cursor-pointer"
                />
                <div>
                  <div className="font-black text-white">{rule.triggerEvent}</div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    Graphic: <span className="text-indigo-300 font-bold">{rule.graphicType}</span>
                  </div>
                </div>
              </div>

              {/* PRIORITY BADGE */}
              <div className="hidden sm:block text-center font-mono">
                <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-bold border border-slate-700 text-[10px]">
                  P: {rule.priority}
                </span>
              </div>

              {/* DURATION INPUT */}
              <div className="flex items-center gap-2">
                <span className="text-slate-400 text-[11px]">Hold:</span>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={rule.durationSeconds}
                  onChange={(e) => handleUpdateDuration(idx, parseInt(e.target.value) || 1)}
                  className="w-16 px-2 py-1 bg-slate-950 border border-slate-700 rounded-lg text-center font-mono text-xs text-white focus:outline-none focus:border-indigo-500"
                />
                <span className="text-slate-500 text-[11px]">s</span>
              </div>

              {/* COOLDOWN INPUT */}
              <div className="flex items-center gap-2">
                <span className="text-slate-400 text-[11px]">Cooldown:</span>
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={rule.cooldownSeconds}
                  onChange={(e) => handleUpdateCooldown(idx, parseInt(e.target.value) || 0)}
                  className="w-16 px-2 py-1 bg-slate-950 border border-slate-700 rounded-lg text-center font-mono text-xs text-white focus:outline-none focus:border-indigo-500"
                />
                <span className="text-slate-500 text-[11px]">s</span>
              </div>

              {/* RETURN BEHAVIOR */}
              <div className="hidden md:block text-right font-mono text-[10px] text-slate-400">
                Returns: <span className="text-slate-300 font-bold">{rule.returnGraphic || 'SCOREBUG'}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
