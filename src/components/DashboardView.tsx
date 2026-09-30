import React from 'react';
import { AcademyState, UserRole, Player } from '../types';
import { db } from '../services/db';
import {
  Users,
  Target,
  CheckCircle2,
  AlertTriangle,
  Award,
  Sparkles,
  TrendingUp,
  UserPlus,
  Calendar,
  Activity,
  ArrowRight,
  Flame,
  Radio,
  ChevronRight,
  Trophy,
  DollarSign,
} from 'lucide-react';

interface DashboardViewProps {
  state: AcademyState;
  currentRole: UserRole;
  selectedPlayerId?: string;
  onNavigateTab?: (tab: 'dashboard' | 'players' | 'training' | 'targets' | 'more' | 'ai_coach') => void;
  onNavigate?: (tab: any) => void;
  onSelectPlayer: (playerId: string) => void;
  onOpenAiCoach?: (flaw?: string, player?: Player) => void;
  onAddPlayer?: () => void;
  onOpenAddPlayer?: () => void;
  onNewSession?: () => void;
  onOpenNewSession?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  currentRole,
  selectedPlayerId,
  onNavigateTab,
  onNavigate,
  onSelectPlayer,
  onOpenAiCoach,
  onAddPlayer,
  onOpenAddPlayer,
  onNewSession,
  onOpenNewSession,
}) => {
  const navigate = (tab: any) => {
    if (onNavigateTab) onNavigateTab(tab);
    else if (onNavigate) onNavigate(tab);
  };
  const handleAddPlayer = () => {
    if (onAddPlayer) onAddPlayer();
    else if (onOpenAddPlayer) onOpenAddPlayer();
  };
  const handleNewSession = () => {
    if (onNewSession) onNewSession();
    else if (onOpenNewSession) onOpenNewSession();
  };

  const players = state?.players || [];
  const sessions = state?.sessions || [];
  const targets = state?.targets || [];
  const bowlingPlans = state?.bowlingPlans || [];

  const todayStr = new Date().toISOString().split('T')[0];
  const todaySessions = sessions.filter((s) => s.date === todayStr);

  const pendingTargets = targets.filter((t) => t.status !== 'Completed');
  const completedTargets = targets.filter((t) => t.status === 'Completed');

  // Attendance average
  const totalAttendance = players.reduce((acc, p) => acc + p.attendanceRating, 0);
  const avgAttendance = players.length ? Math.round(totalAttendance / players.length) : 100;

  // Players needing attention (either overallRating < 75 or has high severity bowling/batting flaw)
  const highSeverityPlans = bowlingPlans.filter((p) => p.severity === 'High');
  const attentionPlayerIds = new Set([
    ...highSeverityPlans.map((p) => p.playerId),
    ...players.filter((p) => p.overallRating < 75).map((p) => p.id),
  ]);
  const attentionPlayers = players.filter((p) => attentionPlayerIds.has(p.id));

  // Top performers
  const topPerformers = [...players].sort((a, b) => b.overallRating - a.overallRating).slice(0, 3);

  // If in Player role, display personal dashboard
  if (currentRole === 'player') {
    const player: Player | undefined = (players || []).find((p) => p.id === selectedPlayerId) || players[0];
    if (!player) {
      return (
        <div className="p-8 text-center text-slate-400">
          <p>No player profile available.</p>
        </div>
      );
    }
    const playerTargets = targets.filter((t) => t.playerId === player.id);
    const playerPlans = bowlingPlans.filter((p) => p.playerId === player.id);
    const evaluation = db.calculatePlayer100PointScore(player.id);

    return (
      <div className="space-y-4 pb-20 px-3 pt-3 max-w-4xl mx-auto">
        {/* Player Profile Banner */}
        <div className="bg-gradient-to-br from-emerald-900/90 via-slate-900 to-emerald-950 p-4 rounded-2xl border border-emerald-500/30 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>

          <div className="flex items-center gap-3.5 relative z-10">
            <img
              src={player.photoUrl}
              alt={player.name}
              className="w-16 h-16 rounded-2xl object-cover border-2 border-amber-400 shadow-md"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-white truncate">{player.name}</h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
                  {player.group}
                </span>
              </div>
              <p className="text-xs text-emerald-300 font-medium truncate">{player.primaryRole}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">ID: {player.id} • Age: {player.age} • {player.battingStyle}</p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-black text-amber-400 tracking-tight">{player.overallRating}</div>
              <div className="text-[9px] uppercase tracking-wider font-bold text-slate-300">Rating / 100</div>
              <span className={`inline-block mt-0.5 text-[9px] px-1.5 py-0.5 rounded font-bold ${
                evaluation.level === 'Elite' ? 'bg-amber-400/20 text-amber-300' :
                evaluation.level === 'Performance' ? 'bg-emerald-400/20 text-emerald-300' :
                'bg-blue-400/20 text-blue-300'
              }`}>
                {evaluation.level}
              </span>
            </div>
          </div>
        </div>

        {/* Live Match Broadcast Banner for Player */}
        <div
          id="card-live-match-player"
          onClick={() => onNavigate && onNavigate('live_match')}
          className="cursor-pointer bg-gradient-to-r from-red-950/60 via-slate-900 to-slate-900 border border-red-500/40 hover:border-red-400/70 p-3.5 rounded-2xl shadow-xl flex items-center justify-between transition group active:scale-[0.99]"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-600/20 border border-red-500/40 flex items-center justify-center text-red-400 group-hover:scale-105 transition shrink-0">
              <Radio className="w-4 h-4 text-red-400 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-red-500 text-white font-black uppercase tracking-wider flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></span>
                  MATCH LIVE
                </span>
                <span className="text-xs font-bold text-slate-300">IFCC vs Rawalpindi Colts</span>
              </div>
              <p className="text-xs font-black text-emerald-400 mt-0.5">
                IFCC 148/3 (16.4 ov) • Need 25 off 20 balls
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <span className="text-xs font-bold text-emerald-400 group-hover:underline">Watch Live</span>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-400 transition" />
          </div>
        </div>

        {/* 100-Point Academy Evaluation Summary */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-400" />
              100-Point Evaluation System
            </h3>
            <span className="text-xs font-black text-white bg-slate-800 px-2 py-0.5 rounded-lg">
              {evaluation.totalScore} / 100
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-850">
              <div className="text-[10px] text-slate-400">Attendance ({evaluation.breakdown.attendance.weight} pts)</div>
              <div className="text-base font-bold text-white mt-0.5">{evaluation.breakdown.attendance.score} pts</div>
              <div className="text-[10px] text-emerald-400">{evaluation.breakdown.attendance.actualPercentage}% attended</div>
            </div>
            <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-850">
              <div className="text-[10px] text-slate-400">Warm-up & Fitness ({evaluation.breakdown.warmupFitness.weight} pts)</div>
              <div className="text-base font-bold text-white mt-0.5">{evaluation.breakdown.warmupFitness.score} pts</div>
              <div className="text-[10px] text-emerald-400">Score: {player.fitnessRating}/100</div>
            </div>
            <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-850">
              <div className="text-[10px] text-slate-400">Match Performance ({evaluation.breakdown.matchPerformance.weight} pts)</div>
              <div className="text-base font-bold text-white mt-0.5">{evaluation.breakdown.matchPerformance.score} pts</div>
              <div className="text-[10px] text-emerald-400">Score: {player.matchRating}/100</div>
            </div>
            <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-850">
              <div className="text-[10px] text-slate-400">Fielding & Attitude ({evaluation.breakdown.fieldingAttitude.weight} pts)</div>
              <div className="text-base font-bold text-white mt-0.5">{evaluation.breakdown.fieldingAttitude.score} pts</div>
              <div className="text-[10px] text-emerald-400">Score: {player.fieldingRating}/100</div>
            </div>
            <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-850">
              <div className="text-[10px] text-slate-400">Discipline & Conduct ({evaluation.breakdown.disciplineConduct.weight} pts)</div>
              <div className="text-base font-bold text-white mt-0.5">{evaluation.breakdown.disciplineConduct.score} pts</div>
              <div className="text-[10px] text-emerald-400">Score: {player.mentalRating}/100</div>
            </div>
            <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-850">
              <div className="text-[10px] text-slate-400">Responsibilities ({evaluation.breakdown.academyResponsibilities.weight} pts)</div>
              <div className="text-base font-bold text-white mt-0.5">{evaluation.breakdown.academyResponsibilities.score} pts</div>
              <div className="text-[10px] text-emerald-400">Score: {evaluation.breakdown.academyResponsibilities.actualRating}/100</div>
            </div>
          </div>
        </div>

        {/* Skill Rating Meters */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5 mb-1">
            <Activity className="w-4 h-4" />
            Core Technical Ratings
          </h3>
          {[
            { label: 'Batting Technique', val: player.battingRating, color: 'bg-emerald-500' },
            { label: 'Bowling Mechanics', val: player.bowlingRating, color: 'bg-blue-500' },
            { label: 'Fielding & Agility', val: player.fieldingRating, color: 'bg-amber-500' },
            { label: 'Fitness & Conditioning', val: player.fitnessRating, color: 'bg-teal-500' },
            { label: 'Discipline & Punctuality', val: player.mentalRating, color: 'bg-indigo-500' },
          ].map((item) => (
            <div key={item.label} className="space-y-1">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-slate-300">{item.label}</span>
                <span className="text-white font-bold">{item.val} / 100</span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${item.color} transition-all duration-500`}
                  style={{ width: `${item.val}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>

        {/* Active Targets for Player */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              <Target className="w-4 h-4 text-amber-400" />
              My Assigned SMART Targets ({playerTargets.length})
            </h3>
            <button
              onClick={() => navigate('targets')}
              className="text-[11px] text-emerald-400 hover:underline flex items-center gap-1"
            >
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {playerTargets.length === 0 ? (
            <p className="text-xs text-slate-400 py-3 text-center">No pending targets. Keep up the high standard!</p>
          ) : (
            <div className="space-y-2.5">
              {playerTargets.map((t) => (
                <div key={t.id} className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">{t.problem}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                      t.status === 'Completed' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
                    }`}>
                      {t.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300"><span className="text-slate-500">Drill:</span> {t.drillOrExercise}</p>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                    <span>Target: {t.targetValue}</span>
                    <span>Deadline: {t.deadline}</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${t.progress}%` }}></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bowling Correction Plan (if any) */}
        {playerPlans.length > 0 && (
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg">
            <h3 className="text-xs font-bold uppercase tracking-wider text-red-400 flex items-center gap-1.5 mb-3">
              <AlertTriangle className="w-4 h-4 text-red-400" />
              Bowling Biomechanics Correction Plan
            </h3>
            <div className="space-y-2.5">
              {playerPlans.map((plan) => (
                <div key={plan.id} className="p-3 rounded-xl bg-slate-950/80 border border-red-950/50 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-red-300">{plan.problem}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-900/40 text-red-400 font-bold border border-red-800/40">
                      Severity: {plan.severity}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300"><span className="text-slate-500">Cause:</span> {plan.cause}</p>
                  <p className="text-[11px] text-emerald-400"><span className="text-slate-500">Correction:</span> {plan.correction}</p>
                  <p className="text-[11px] text-amber-300"><span className="text-slate-500">Drill:</span> {plan.recommendedDrill}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Coach Imran Fahad Notes */}
        {player.coachNotes && (
          <div className="bg-emerald-950/30 border border-emerald-800/40 rounded-2xl p-4 shadow-lg">
            <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-amber-400" />
              Head Coach Imran Fahad's Notes
            </h4>
            <p className="text-xs text-slate-300 italic leading-relaxed">
              "{player.coachNotes}"
            </p>
          </div>
        )}
      </div>
    );
  }

  // Admin / Coach Dashboard View
  return (
    <div className="space-y-4 pb-20 px-3 pt-3 max-w-5xl mx-auto">
      {/* Academy Top Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-slate-900 to-emerald-950 p-4 rounded-2xl border border-emerald-600/30 shadow-xl flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-widest text-amber-400">Headquarters</span>
            <span className="text-[10px] px-2 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold">
              Live Session Active
            </span>
          </div>
          <h2 className="text-lg font-black text-white mt-0.5">Imran Fahad Cricket Academy</h2>
          <p className="text-xs text-slate-400">Professional Coaching & Player Development Console</p>
        </div>
        <button
          onClick={() => onOpenAiCoach?.()}
          className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-bold shadow-lg shadow-emerald-950 hover:brightness-110 active:scale-95 transition"
        >
          <Sparkles className="w-4 h-4 text-amber-300" />
          AI Coach Assistant
        </button>
      </div>

      {/* Live Match Broadcast Center Card */}
      <div
        id="card-live-match-broadcast"
        onClick={() => onNavigate && onNavigate('live_match')}
        className="cursor-pointer bg-gradient-to-r from-red-950/60 via-slate-900 to-slate-900 border border-red-500/40 hover:border-red-400/70 p-3.5 sm:p-4 rounded-2xl shadow-xl flex items-center justify-between transition group active:scale-[0.99]"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-600/20 border border-red-500/40 flex items-center justify-center text-red-400 group-hover:scale-105 transition shrink-0">
            <Radio className="w-5 h-5 text-red-400 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-500 text-white font-black uppercase tracking-wider flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></span>
                LIVE MATCH BROADCAST
              </span>
              <span className="text-xs font-bold text-slate-300">Academy T20 Final</span>
            </div>
            <div className="text-xs sm:text-sm font-black text-white mt-1 flex items-center gap-2 flex-wrap">
              <span className="text-emerald-400">IFCC 148/3 (16.4 ov)</span>
              <span className="text-slate-500">•</span>
              <span className="text-xs text-amber-300 font-semibold">Target 173 • Need 25 off 20b</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline-block text-xs font-bold text-emerald-400 group-hover:underline">
            Scoreboard & Share →
          </span>
          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-400 transition" />
        </div>
      </div>

      {/* Tournament Hub & Commercial Sponsorships Card */}
      <div
        id="card-tournaments-hub"
        onClick={() => navigate('tournaments')}
        className="cursor-pointer bg-gradient-to-r from-amber-950/40 via-slate-900 to-slate-900 border border-amber-500/30 hover:border-amber-400/60 p-3.5 sm:p-4 rounded-2xl shadow-xl flex items-center justify-between transition group active:scale-[0.99]"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 group-hover:scale-105 transition shrink-0">
            <Trophy className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-black uppercase tracking-wider border border-amber-500/30 flex items-center gap-1">
                <DollarSign className="w-3 h-3 text-amber-300" />
                TOURNAMENTS & SPONSORSHIP HUB
              </span>
              <span className="text-xs font-bold text-slate-300">Commercial & Ad Engine</span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Manage sponsors, advertising packages, revenue analytics, contracts & tournament fixtures
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline-block text-xs font-bold text-amber-400 group-hover:underline">
            Manage Sponsors →
          </span>
          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-amber-400 transition" />
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-slate-900/90 border border-slate-800 p-3 rounded-2xl shadow">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-semibold">Total Players</span>
            <Users className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-white">{players.length}</div>
          <div className="text-[10px] text-emerald-400 mt-0.5">Across 4 Dev Groups</div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 p-3 rounded-2xl shadow">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-semibold">Today's Sessions</span>
            <Calendar className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-black text-white">{todaySessions.length}</div>
          <div className="text-[10px] text-blue-400 mt-0.5">{sessions.length} recorded total</div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 p-3 rounded-2xl shadow">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-semibold">Avg Attendance</span>
            <CheckCircle2 className="w-4 h-4 text-teal-400" />
          </div>
          <div className="text-2xl font-black text-white">{avgAttendance}%</div>
          <div className="text-[10px] text-teal-400 mt-0.5">Overall academy score</div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 p-3 rounded-2xl shadow">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-semibold">Pending Targets</span>
            <Target className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-white">{pendingTargets.length}</div>
          <div className="text-[10px] text-amber-400 mt-0.5">{completedTargets.length} achieved</div>
        </div>
      </div>

      {/* Quick Action Buttons (Android Mobile Optimized) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button
          onClick={handleAddPlayer}
          className="flex items-center justify-center gap-2 p-3 rounded-xl bg-slate-900 border border-emerald-800/40 text-xs font-bold text-emerald-300 hover:bg-slate-800 transition active:scale-98"
        >
          <UserPlus className="w-4 h-4 text-emerald-400" />
          + Add Player
        </button>

        <button
          onClick={handleNewSession}
          className="flex items-center justify-center gap-2 p-3 rounded-xl bg-slate-900 border border-blue-800/40 text-xs font-bold text-blue-300 hover:bg-slate-800 transition active:scale-98"
        >
          <Calendar className="w-4 h-4 text-blue-400" />
          + New Session
        </button>

        <button
          onClick={() => onOpenAiCoach?.()}
          className="flex items-center justify-center gap-2 p-3 rounded-xl bg-slate-900 border border-amber-800/40 text-xs font-bold text-amber-300 hover:bg-slate-800 transition active:scale-98"
        >
          <Sparkles className="w-4 h-4 text-amber-400" />
          AI Diagnosis
        </button>

        <button
          onClick={() => navigate('targets')}
          className="flex items-center justify-center gap-2 p-3 rounded-xl bg-slate-900 border border-purple-800/40 text-xs font-bold text-purple-300 hover:bg-slate-800 transition active:scale-98"
        >
          <Target className="w-4 h-4 text-purple-400" />
          SMART Targets
        </button>
      </div>

      {/* Today's Training Schedule */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-emerald-400" />
            Today's Training Schedule ({todaySessions.length})
          </h3>
          <button
            onClick={() => navigate('training')}
            className="text-xs text-emerald-400 hover:underline flex items-center gap-1"
          >
            All Sessions <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {todaySessions.length === 0 ? (
          <div className="text-center py-6 border border-dashed border-slate-800 rounded-xl">
            <p className="text-xs text-slate-400">No scheduled sessions for today.</p>
            <button
              onClick={onNewSession}
              className="mt-2 text-xs text-emerald-400 font-bold hover:underline"
            >
              + Create Training Session
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {todaySessions.map((session) => (
              <div
                key={session.id}
                onClick={() => navigate('training')}
                className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-emerald-700/50 cursor-pointer transition space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white">{session.startTime} - {session.endTime}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                      {session.group}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium">
                      {session.sessionType}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-medium">Coach: {session.coachName}</span>
                </div>
                <p className="text-xs text-slate-300 line-clamp-1">{session.objective}</p>
                <div className="text-[10px] text-emerald-400 font-medium">
                  {session.records.length} players listed • Click to view or take attendance
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Two Column Grid: High Priority Bowling Flaws & Top Performers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Bowling Correction Plans Section */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-red-400 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-red-400" />
              Bowling Flaw Correction Plans
            </h3>
            <button
              onClick={() => navigate('targets')}
              className="text-[11px] text-red-400 hover:underline"
            >
              View Board
            </button>
          </div>

          <div className="space-y-2">
            {bowlingPlans.slice(0, 3).map((plan) => {
              const player = (players || []).find((p) => p.id === plan.playerId);
              return (
                <div
                  key={plan.id}
                  onClick={() => {
                    onSelectPlayer(plan.playerId);
                    navigate('players');
                  }}
                  className="p-2.5 rounded-xl bg-slate-950/80 border border-red-950/40 hover:border-red-600/50 cursor-pointer transition space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">{player?.name || 'Player'}</span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-red-900/30 text-red-300 font-bold">
                      {plan.severity} Severity
                    </span>
                  </div>
                  <p className="text-xs text-red-400 font-semibold">{plan.problem}</p>
                  <p className="text-[11px] text-slate-400 truncate">Drill: {plan.recommendedDrill}</p>
                  <div className="flex items-center gap-2 pt-1">
                    <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-red-500 rounded-full" style={{ width: `${plan.progress}%` }}></div>
                    </div>
                    <span className="text-[10px] text-slate-400 font-bold">{plan.progress}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Performers & Elite Academy Squad */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-400" />
              Elite Development Leaders
            </h3>
            <button
              onClick={() => navigate('players')}
              className="text-[11px] text-amber-400 hover:underline"
            >
              All Players
            </button>
          </div>

          <div className="space-y-2">
            {topPerformers.map((p, idx) => (
              <div
                key={p.id}
                onClick={() => {
                  onSelectPlayer(p.id);
                  navigate('players');
                }}
                className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-amber-500/40 cursor-pointer transition flex items-center gap-3"
              >
                <div className="w-6 text-center font-black text-sm text-amber-400">
                  #{idx + 1}
                </div>
                <img
                  src={p.photoUrl}
                  alt={p.name}
                  className="w-10 h-10 rounded-xl object-cover border border-slate-700"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-white truncate">{p.name}</span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-300 font-semibold">
                      {p.group}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">{p.primaryRole}</p>
                </div>
                <div className="text-right">
                  <div className="text-base font-black text-amber-400">{p.overallRating}</div>
                  <div className="text-[9px] text-slate-400">Rating / 100</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Players Needing Attention Alert Row */}
      {attentionPlayers.length > 0 && (
        <div className="bg-amber-950/20 border border-amber-800/40 rounded-2xl p-4 shadow-lg">
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5 mb-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            Attention Flagged: Technical or Attendance Follow-up Required
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {attentionPlayers.map((p) => (
              <div
                key={p.id}
                onClick={() => {
                  onSelectPlayer(p.id);
                  navigate('players');
                }}
                className="p-2.5 rounded-xl bg-slate-900 border border-amber-900/30 hover:border-amber-600/50 cursor-pointer transition flex items-center justify-between"
              >
                <div>
                  <span className="text-xs font-bold text-white">{p.name}</span>
                  <p className="text-[10px] text-slate-400">{p.group} • {p.primaryRole}</p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-black text-amber-400">{p.overallRating}/100</span>
                  <p className="text-[9px] text-red-400">Needs Review</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
