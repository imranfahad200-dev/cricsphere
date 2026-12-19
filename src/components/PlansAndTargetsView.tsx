import React, { useState } from 'react';
import { SmartTarget, BowlingCorrectionPlan, Player, UserRole } from '../types';
import { db } from '../services/db';
import {
  Target,
  AlertTriangle,
  Plus,
  CheckCircle2,
  Clock,
  Filter,
  Check,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { Back3DButton } from './common/Back3DButton';

interface PlansAndTargetsViewProps {
  targets: SmartTarget[];
  bowlingPlans: BowlingCorrectionPlan[];
  players: Player[];
  currentRole: UserRole;
  onOpenAddTarget: () => void;
  onOpenAddBowlingPlan: () => void;
  onSelectPlayer: (playerId: string) => void;
  onBack?: () => void;
}

export const PlansAndTargetsView: React.FC<PlansAndTargetsViewProps> = ({
  targets,
  bowlingPlans,
  players,
  currentRole,
  onOpenAddTarget,
  onOpenAddBowlingPlan,
  onSelectPlayer,
  onBack,
}) => {
  const safePlayers = players || [];
  const safeTargets = targets || [];
  const safeBowlingPlans = bowlingPlans || [];

  const [activeTab, setActiveTab] = useState<'bowling_flaws' | 'smart_targets'>('bowling_flaws');
  const [statusFilter, setStatusFilter] = useState<'All' | 'In Progress' | 'Completed' | 'Not Started'>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  const filteredTargets = safeTargets.filter((t) => {
    const matchStatus = statusFilter === 'All' || t.status === statusFilter;
    const matchCategory = categoryFilter === 'All' || t.category === categoryFilter;
    return matchStatus && matchCategory;
  });

  const filteredPlans = safeBowlingPlans.filter((p) => {
    if (statusFilter === 'All') return true;
    return p.status === statusFilter;
  });

  return (
    <div className="space-y-4 pb-4 px-3 pt-3 max-w-5xl mx-auto">
      {/* Top Header */}
      <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-[#09142B] via-[#13173A] to-[#231024] border border-amber-400/30 shadow-[0_18px_46px_rgba(2,6,23,0.6)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          {onBack && <Back3DButton onClick={onBack} label="Back" />}
          <div>
            <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              Correction Plans &amp; SMART Targets
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Biomechanical flaw eradication and measurable developmental milestones
            </p>
          </div>
        </div>

        {currentRole !== 'player' && (
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenAddBowlingPlan}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-orange-400 hover:from-rose-400 hover:to-orange-300 text-white text-xs font-black shadow-lg shadow-rose-500/20 transition active:scale-95"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>+ Bowling Flaw Plan</span>
            </button>
            <button
              onClick={onOpenAddTarget}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 hover:from-emerald-300 hover:to-teal-200 text-slate-950 text-xs font-black shadow-lg shadow-emerald-500/20 transition active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ SMART Target</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Mode Tabs */}
      <div className="cs-tab-rail p-1.5 rounded-2xl inline-flex items-center gap-1.5 max-w-full overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveTab('bowling_flaws')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition whitespace-nowrap ${
            activeTab === 'bowling_flaws'
              ? 'bg-gradient-to-r from-rose-500 to-orange-400 text-white shadow-lg shadow-rose-500/25'
              : 'text-slate-100/90 hover:text-white hover:bg-white/10'
          }`}
        >
          <AlertTriangle className={`w-4 h-4 ${activeTab === 'bowling_flaws' ? 'text-white' : 'text-rose-300'}`} />
          <span>Bowling Biomechanical Plans</span>
          <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black tabular-nums ${activeTab === 'bowling_flaws' ? 'bg-white/20 text-white' : 'bg-white/10 text-rose-200'}`}>
            {bowlingPlans.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('smart_targets')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition whitespace-nowrap ${
            activeTab === 'smart_targets'
              ? 'bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950 shadow-lg shadow-emerald-500/25'
              : 'text-slate-100/90 hover:text-white hover:bg-white/10'
          }`}
        >
          <Target className={`w-4 h-4 ${activeTab === 'smart_targets' ? 'text-slate-950' : 'text-emerald-300'}`} />
          <span>SMART Targets Board</span>
          <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black tabular-nums ${activeTab === 'smart_targets' ? 'bg-slate-950/20 text-slate-950' : 'bg-white/10 text-emerald-200'}`}>
            {targets.length}
          </span>
        </button>
      </div>

      {/* Status Filter Sub-bar */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto text-xs pb-1">
        <div className="flex items-center gap-1.5">
          {['All', 'In Progress', 'Completed', 'Not Started'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st as any)}
              className={`px-3 py-1 rounded-lg font-bold transition ${
                statusFilter === st
                  ? 'bg-white/15 text-white border border-white/25'
                  : 'bg-[#050A17]/80 text-slate-300 border border-white/10 hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {activeTab === 'smart_targets' && (
          <div className="flex items-center gap-1.5">
            {['All', 'Batting', 'Bowling', 'Fielding', 'Fitness', 'Mental'].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                  categoryFilter === cat
                    ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-400/40'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* VIEW 1: BOWLING BIOMECHANICAL CORRECTION PLANS */}
      {activeTab === 'bowling_flaws' && (
        <div className="space-y-3">
          {filteredPlans.length === 0 ? (
            <div className="cs-panel text-center py-12 border border-dashed border-white/15 rounded-2xl p-6">
              <p className="text-xs text-slate-300">No bowling correction plans in this view.</p>
            </div>
          ) : (
            filteredPlans.map((plan) => {
              const player = safePlayers.find((p) => p.id === plan.playerId);
              return (
                <div
                  key={plan.id}
                  className="cs-panel p-4 rounded-2xl border border-rose-500/25 shadow-xl space-y-2.5 hover:border-rose-400/50 transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      onClick={() => onSelectPlayer(plan.playerId)}
                      className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition"
                    >
                      {player && (
                        <img
                          src={player.photoUrl}
                          alt={player.name}
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 rounded-lg object-cover border border-white/15"
                        />
                      )}
                      <div>
                        <span className="text-xs font-black text-white hover:underline">
                          {player?.name || 'Academy Bowler'}
                        </span>
                        <p className="text-[10px] text-slate-300">{player?.bowlingStyle}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-200 font-bold border border-rose-400/35">
                        {plan.severity} Severity
                      </span>
                      <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                        plan.status === 'Completed' ? 'bg-emerald-400/20 text-emerald-300' : 'bg-amber-400/20 text-amber-300'
                      }`}>
                        {plan.status}
                      </span>
                    </div>
                  </div>

                  <h3 className="text-sm font-bold text-rose-200">{plan.problem}</h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-[#050A17]/90 border border-white/10">
                      <span className="text-[10px] font-bold text-slate-300 uppercase block mb-0.5">Biomechanical Cause</span>
                      <p className="text-slate-200 text-[11px] leading-relaxed">{plan.cause}</p>
                    </div>

                    <div className="p-2.5 rounded-xl bg-[#050A17]/90 border border-white/10">
                      <span className="text-[10px] font-bold text-emerald-300 uppercase block mb-0.5">Physical Action Correction</span>
                      <p className="text-emerald-200 text-[11px] leading-relaxed">{plan.correction}</p>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#050A17]/90 border border-white/10 text-xs">
                    <span className="text-[10px] font-bold text-amber-300 uppercase block mb-0.5">Remedial Drill &amp; Target</span>
                    <p className="text-white text-[11px]"><span className="text-slate-300">Drill:</span> {plan.recommendedDrill}</p>
                    <p className="text-slate-200 text-[11px] mt-0.5"><span className="text-slate-300">Milestone:</span> {plan.target} (Deadline: {plan.deadline})</p>
                  </div>

                  {/* Progress bar and control */}
                  <div className="pt-2 border-t border-slate-800 flex items-center gap-3">
                    <span className="text-[11px] text-slate-400 font-semibold">Progress:</span>
                    <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-red-500 rounded-full transition-all" style={{ width: `${plan.progress}%` }}></div>
                    </div>
                    <span className="text-xs font-black text-white">{plan.progress}%</span>

                    {currentRole !== 'player' && plan.status !== 'Completed' && (
                      <button
                        onClick={() => {
                          db.updateBowlingPlan(plan.id, {
                            progress: 100,
                            status: 'Completed',
                          });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-950 text-emerald-400 border border-emerald-800 text-[11px] font-bold hover:bg-emerald-900 transition flex items-center gap-1"
                      >
                        <Check className="w-3 h-3" />
                        <span>Mark Resolved</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* VIEW 2: SMART TARGETS BOARD */}
      {activeTab === 'smart_targets' && (
        <div className="space-y-3">
          {filteredTargets.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-slate-800 rounded-2xl p-6">
              <p className="text-xs text-slate-400">No SMART targets match the current filter.</p>
            </div>
          ) : (
            filteredTargets.map((target) => {
              const player = safePlayers.find((p) => p.id === target.playerId);
              return (
                <div
                  key={target.id}
                  className="p-4 rounded-2xl bg-slate-900/95 border border-slate-800 shadow-xl space-y-2.5 hover:border-emerald-700/50 transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      onClick={() => onSelectPlayer(target.playerId)}
                      className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition"
                    >
                      {player && (
                        <img
                          src={player.photoUrl}
                          alt={player.name}
                          className="w-8 h-8 rounded-lg object-cover border border-slate-700"
                        />
                      )}
                      <div>
                        <span className="text-xs font-black text-white hover:underline">
                          {player?.name || 'Player'}
                        </span>
                        <p className="text-[10px] text-slate-400">{player?.group} • {player?.primaryRole}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-emerald-300 font-semibold border border-slate-700">
                        {target.category}
                      </span>
                      <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                        target.status === 'Completed' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
                      }`}>
                        {target.status}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-white">{target.objective}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      <span className="text-slate-500 font-semibold">Identified Flaw:</span> {target.problem}
                    </p>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-850 text-xs space-y-1">
                    <p className="text-emerald-300"><span className="text-slate-500">Drill:</span> {target.drillOrExercise}</p>
                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                      <span>Target: <b className="text-white">{target.targetValue}</b></span>
                      <span>Current: <b className="text-amber-300">{target.currentValue}</b></span>
                      <span>Deadline: <b className="text-slate-300">{target.deadline}</b></span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-800 flex items-center gap-3">
                    <span className="text-[11px] text-slate-400 font-semibold">Progress:</span>
                    <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${target.progress}%` }}></div>
                    </div>
                    <span className="text-xs font-black text-white">{target.progress}%</span>

                    {currentRole !== 'player' && target.status !== 'Completed' && (
                      <button
                        onClick={() => {
                          db.updateTarget(target.id, {
                            progress: 100,
                            status: 'Completed',
                            completedAt: new Date().toISOString().split('T')[0],
                          });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-950 text-emerald-400 border border-emerald-800 text-[11px] font-bold hover:bg-emerald-900 transition flex items-center gap-1"
                      >
                        <Check className="w-3 h-3" />
                        <span>Achieved</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
