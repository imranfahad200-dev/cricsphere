import React, { useState } from 'react';
import {
  Player,
  AcademyState,
  UserRole,
  SmartTarget,
  BowlingCorrectionPlan,
  BattingAssessment,
  BowlingAssessment,
  FieldingAssessment,
  FitnessRecord,
  MatchRecord,
  MediaItem,
} from '../types';
import { db } from '../services/db';
import { cricketEngine } from '../services/cricketEngine';
import {
  ArrowLeft,
  Award,
  Activity,
  Target,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  TrendingUp,
  Plus,
  Printer,
  Sparkles,
  Phone,
  Video,
  FileText,
  Sliders,
  Shield,
  Trash2,
  Edit,
} from 'lucide-react';

interface PlayerDetailViewProps {
  player: Player;
  state: AcademyState;
  currentRole: UserRole;
  onBack: () => void;
  onOpenAiCoachForPlayer: (player: Player) => void;
  onOpenBattingAssessment: (playerId: string) => void;
  onOpenBowlingAssessment: (playerId: string) => void;
  onOpenAddTarget: (playerId: string) => void;
  onOpenAddBowlingPlan: (playerId: string) => void;
  onOpenAddFitness: (playerId: string) => void;
  onOpenAddMatch: (playerId: string) => void;
  onOpenAddMedia: (playerId: string) => void;
  onPrintReport: (playerId: string) => void;
}

type TabType =
  | 'overview'
  | 'batting'
  | 'bowling'
  | 'fielding_wk'
  | 'fitness'
  | 'targets'
  | 'matches'
  | 'media'
  | 'attendance';

export const PlayerDetailView: React.FC<PlayerDetailViewProps> = ({
  player,
  state,
  currentRole,
  onBack,
  onOpenAiCoachForPlayer,
  onOpenBattingAssessment,
  onOpenBowlingAssessment,
  onOpenAddTarget,
  onOpenAddBowlingPlan,
  onOpenAddFitness,
  onOpenAddMatch,
  onOpenAddMedia,
  onPrintReport,
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('overview');

  const evaluation = db.calculatePlayer100PointScore(player.id);

  const playerTargets = state.targets.filter((t) => t.playerId === player.id);
  const playerPlans = state.bowlingPlans.filter((p) => p.playerId === player.id);
  const playerBattingAssessments = state.battingAssessments.filter((b) => b.playerId === player.id);
  const playerBowlingAssessments = state.bowlingAssessments.filter((b) => b.playerId === player.id);
  const playerFieldingAssessments = state.fieldingAssessments.filter((f) => f.playerId === player.id);
  const playerWkAssessments = state.wicketkeepingAssessments.filter((w) => w.playerId === player.id);
  const playerFitness = state.fitnessRecords.filter((f) => f.playerId === player.id);
  const playerMatches = state.matches.filter((m) => m.playerId === player.id);
  const playerMedia = state.media.filter((m) => m.playerId === player.id);

  // Sessions where player participated
  const playerSessions = state.sessions.filter((s) => s.records.some((r) => r.playerId === player.id));

  // Auto calculate BMI
  const heightM = player.heightCm / 100;
  const bmi = heightM > 0 ? (player.weightKg / (heightM * heightM)).toFixed(1) : '22.0';

  const tabs: { id: TabType; label: string; count?: number }[] = [
    { id: 'overview', label: '100-Pt Dev' },
    { id: 'batting', label: 'Batting', count: playerBattingAssessments.length },
    { id: 'bowling', label: 'Bowling & Flaws', count: playerPlans.length },
    { id: 'fielding_wk', label: 'Fielding & WK' },
    { id: 'fitness', label: 'Fitness & Tests', count: playerFitness.length },
    { id: 'targets', label: 'SMART Targets', count: playerTargets.filter((t) => t.status !== 'Completed').length },
    { id: 'matches', label: 'Matches', count: playerMatches.length },
    { id: 'media', label: 'Video Analysis', count: playerMedia.length },
    { id: 'attendance', label: 'Attendance' },
  ];

  return (
    <div className="space-y-4 pb-24 px-3 pt-3 max-w-5xl mx-auto">
      {/* Top navigation row */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>All Players</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onPrintReport(player.id)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-300 hover:text-emerald-400 hover:border-emerald-800 transition"
            title="Export / Print Player Development Dossier"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export Report</span>
          </button>

          {currentRole !== 'player' && (
            <button
              onClick={() => onOpenAiCoachForPlayer(player)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-bold shadow-md shadow-emerald-950 transition active:scale-95"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
              <span>AI Diagnosis</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Profile Header Card */}
      <div className="bg-gradient-to-br from-emerald-950/90 via-slate-900 to-slate-950 p-4 rounded-3xl border border-emerald-500/30 shadow-2xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 relative z-10">
          <div className="relative">
            <img
              src={player.photoUrl}
              alt={player.name}
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-amber-400 shadow-xl"
            />
            <span className="absolute -bottom-2 -right-2 px-2 py-0.5 rounded-full bg-slate-950 text-[10px] font-bold text-amber-400 border border-amber-500/40">
              {player.group}
            </span>
          </div>

          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-black text-white tracking-tight">{player.name}</h1>
              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
                ID: {player.id}
              </span>
            </div>

            <p className="text-xs text-emerald-300 font-semibold">
              {player.primaryRole} {player.secondaryRole ? `• ${player.secondaryRole}` : ''}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1 text-[11px] text-slate-300 pt-1">
              <div><span className="text-slate-500">Batting:</span> {player.battingStyle}</div>
              <div><span className="text-slate-500">Bowling:</span> {player.bowlingStyle}</div>
              <div><span className="text-slate-500">Age:</span> {player.age} yrs (DOB: {player.dob})</div>
              <div><span className="text-slate-500">Physical:</span> {player.heightCm}cm / {player.weightKg}kg (BMI {bmi})</div>
            </div>

            <div className="flex items-center gap-3 text-[11px] text-slate-400 pt-1 flex-wrap">
              <span className="flex items-center gap-1">
                <Phone className="w-3 h-3 text-emerald-400" /> {player.phone}
              </span>
              <span>•</span>
              <span>Guardian: {player.guardianName} ({player.guardianPhone})</span>
            </div>
          </div>

          {/* Development Score Badge */}
          <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-800 text-center sm:text-right min-w-[120px] self-stretch sm:self-auto flex flex-col justify-center">
            <div className="text-3xl font-black text-amber-400 tracking-tight leading-none">
              {player.overallRating}
            </div>
            <div className="text-[10px] uppercase tracking-wider font-bold text-slate-400 mt-1">
              Rating / 100
            </div>
            <div className={`mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full inline-block ${
              evaluation.level === 'Elite' ? 'bg-amber-400/20 text-amber-300' :
              evaluation.level === 'Performance' ? 'bg-emerald-400/20 text-emerald-300' :
              'bg-blue-400/20 text-blue-300'
            }`}>
              {evaluation.level} Level
            </div>
            {player.previousRating && (
              <div className="text-[10px] text-emerald-400 flex items-center justify-center sm:justify-end gap-0.5 mt-1">
                <TrendingUp className="w-3 h-3" />
                <span>+{player.overallRating - player.previousRating} pts progress</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs Navigation Bar (Horizontally scrollable on mobile) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none border-b border-slate-800 text-xs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-2 rounded-xl whitespace-nowrap font-bold text-xs transition flex items-center gap-1.5 ${
              activeTab === tab.id
                ? 'bg-emerald-500 text-slate-950 shadow-md'
                : 'bg-slate-900/60 text-slate-400 border border-slate-800 hover:text-white'
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && tab.count > 0 && (
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                activeTab === tab.id ? 'bg-slate-950 text-emerald-300' : 'bg-slate-800 text-slate-300'
              }`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB 1: 100-POINT DEVELOPMENT & OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          {/* 100-Point Formula Card */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-400" />
                  Official 100-Point Evaluation System
                </h3>
                <p className="text-[11px] text-slate-400">Head Coach Imran Fahad Standardized Matrix</p>
              </div>
              <div className="text-right">
                <span className="text-lg font-black text-white">{evaluation.totalScore}</span>
                <span className="text-xs text-slate-400 font-bold"> / 100</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                { label: 'Attendance & Punctuality', weight: evaluation.breakdown.attendance.weight, score: evaluation.breakdown.attendance.score, detail: `${evaluation.breakdown.attendance.actualPercentage}% attended` },
                { label: 'Warm-up & Fitness', weight: evaluation.breakdown.warmupFitness.weight, score: evaluation.breakdown.warmupFitness.score, detail: `Score: ${evaluation.breakdown.warmupFitness.actualRating}/100` },
                { label: 'Match Performance', weight: evaluation.breakdown.matchPerformance.weight, score: evaluation.breakdown.matchPerformance.score, detail: `Score: ${evaluation.breakdown.matchPerformance.actualRating}/100` },
                { label: 'Fielding & Attitude', weight: evaluation.breakdown.fieldingAttitude.weight, score: evaluation.breakdown.fieldingAttitude.score, detail: `Score: ${evaluation.breakdown.fieldingAttitude.actualRating}/100` },
                { label: 'Discipline & Conduct', weight: evaluation.breakdown.disciplineConduct.weight, score: evaluation.breakdown.disciplineConduct.score, detail: `Score: ${evaluation.breakdown.disciplineConduct.actualRating}/100` },
                { label: 'Academy Responsibilities', weight: evaluation.breakdown.academyResponsibilities.weight, score: evaluation.breakdown.academyResponsibilities.score, detail: `Score: ${evaluation.breakdown.academyResponsibilities.actualRating}/100` },
              ].map((item) => (
                <div key={item.label} className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1">
                  <div className="text-[10px] text-slate-400 truncate">{item.label} ({item.weight} pts)</div>
                  <div className="text-base font-black text-amber-400">{item.score} <span className="text-xs font-normal text-slate-500">pts</span></div>
                  <div className="text-[10px] text-emerald-400 font-semibold">{item.detail}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Technical Ratings Breakdown */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-emerald-400" />
              Core Competencies Breakdown
            </h3>
            <div className="space-y-2.5">
              {[
                { label: 'Batting Technique & Execution', val: player.battingRating, color: 'bg-emerald-500' },
                { label: 'Bowling Biomechanics & Control', val: player.bowlingRating, color: 'bg-blue-500' },
                { label: 'Fielding, Agility & Catching', val: player.fieldingRating, color: 'bg-amber-500' },
                { label: 'Physical Conditioning & Stamina', val: player.fitnessRating, color: 'bg-teal-500' },
                { label: 'Mental Skills & Tactical Discipline', val: player.mentalRating, color: 'bg-purple-500' },
                { label: 'Match Impact & Consistency', val: player.matchRating, color: 'bg-rose-500' },
              ].map((item) => (
                <div key={item.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300 font-medium">{item.label}</span>
                    <span className="text-white font-bold">{item.val} / 100</span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.val}%` }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Strengths & Weaknesses */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Player Strengths
              </h3>
              {player.strengths && player.strengths.length > 0 ? (
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {player.strengths.map((s, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0"></span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">No strengths documented yet.</p>
              )}
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                Developmental Weaknesses
              </h3>
              {player.weaknesses && player.weaknesses.length > 0 ? (
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {player.weaknesses.map((w, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 shrink-0"></span>
                      <span>{w}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">No weaknesses documented.</p>
              )}
            </div>
          </div>

          {/* Head Coach Notes */}
          {player.coachNotes && (
            <div className="bg-slate-900/90 border border-emerald-800/40 rounded-2xl p-4 shadow-lg space-y-1.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Head Coach Imran Fahad's Academy Notes
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed italic">
                "{player.coachNotes}"
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: BATTING MODULE */}
      {activeTab === 'batting' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Batting Technique Assessments ({playerBattingAssessments.length})
            </h3>
            {currentRole !== 'player' && (
              <button
                onClick={() => onOpenBattingAssessment(player.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Batting Assessment</span>
              </button>
            )}
          </div>

          {playerBattingAssessments.length === 0 ? (
            <div className="text-center py-10 border border-dashed border-slate-800 rounded-2xl p-6">
              <p className="text-xs text-slate-400">No batting assessments recorded for {player.name} yet.</p>
              {currentRole !== 'player' && (
                <button
                  onClick={() => onOpenBattingAssessment(player.id)}
                  className="mt-2 text-xs text-emerald-400 font-bold hover:underline"
                >
                  + Conduct Comprehensive Batting Assessment
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {playerBattingAssessments.map((assess) => (
                <div key={assess.id} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <div>
                      <span className="text-xs font-bold text-white">Assessment Date: {assess.date}</span>
                      <p className="text-[11px] text-slate-400">Coach: {assess.coachName}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-base font-black text-amber-400">{assess.overallBattingScore}/100</span>
                      <p className="text-[9px] text-slate-400">Batting Score</p>
                    </div>
                  </div>

                  {/* 24 Technical parameters grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    {[
                      { l: 'Stance', v: assess.stance },
                      { l: 'Grip', v: assess.grip },
                      { l: 'Head Position', v: assess.headPosition },
                      { l: 'Balance', v: assess.balance },
                      { l: 'Backlift', v: assess.backlift },
                      { l: 'Footwork', v: assess.footwork },
                      { l: 'Front-Foot Play', v: assess.frontFootPlay },
                      { l: 'Back-Foot Play', v: assess.backFootPlay },
                      { l: 'Drive', v: assess.drive },
                      { l: 'Cut', v: assess.cut },
                      { l: 'Pull', v: assess.pull },
                      { l: 'Hook', v: assess.hook },
                      { l: 'Sweep', v: assess.sweep },
                      { l: 'Defense', v: assess.defense },
                      { l: 'Running B/W Wickets', v: assess.runningBetweenWickets },
                      { l: 'Strike Rotation', v: assess.strikeRotation },
                      { l: 'Shot Selection', v: assess.shotSelection },
                      { l: 'Against Pace', v: assess.againstPace },
                      { l: 'Against Spin', v: assess.againstSpin },
                      { l: 'Short Ball Handling', v: assess.shortBallHandling },
                      { l: 'Swing Handling', v: assess.swingHandling },
                      { l: 'Spin Reading', v: assess.spinReading },
                      { l: 'Power Hitting', v: assess.powerHitting },
                      { l: 'Finishing Ability', v: assess.finishingAbility },
                    ].map((param) => (
                      <div key={param.l} className="p-2 rounded-xl bg-slate-950/60 border border-slate-850 flex items-center justify-between">
                        <span className="text-slate-400 text-[10px] truncate">{param.l}</span>
                        <span className="font-bold text-white text-[11px] ml-1">{param.v}/10</span>
                      </div>
                    ))}
                  </div>

                  {assess.identifiedProblems.length > 0 && (
                    <div className="p-2.5 rounded-xl bg-amber-950/20 border border-amber-900/40 text-xs text-amber-300">
                      <span className="font-bold">Identified Problems:</span> {assess.identifiedProblems.join(', ')}
                    </div>
                  )}

                  {assess.notes && (
                    <p className="text-xs text-slate-300 italic">Coach Notes: "{assess.notes}"</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: BOWLING & CORRECTION PLANS */}
      {activeTab === 'bowling' && (
        <div className="space-y-4">
          {/* Bowling Correction Plans Section */}
          <div className="bg-slate-900/90 border border-red-950/50 rounded-2xl p-4 shadow-lg space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-red-400 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                  Bowling Problem Detection & Correction Plans ({playerPlans.length})
                </h3>
                <p className="text-[11px] text-slate-400">Dedicated biomechanical flaw correction & drill milestones</p>
              </div>
              {currentRole !== 'player' && (
                <button
                  onClick={() => onOpenAddBowlingPlan(player.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-700 hover:bg-red-600 text-white text-xs font-bold shadow transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Correction Plan</span>
                </button>
              )}
            </div>

            {playerPlans.length === 0 ? (
              <div className="text-center py-6 border border-dashed border-slate-800 rounded-xl">
                <p className="text-xs text-slate-400">No active bowling flaws identified. Action is clean!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {playerPlans.map((plan) => (
                  <div key={plan.id} className="p-3.5 rounded-2xl bg-slate-950 border border-red-900/40 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-red-300">{plan.problem}</span>
                        <span className="text-[10px] px-2 py-0.2 rounded bg-red-900/40 text-red-300 font-bold border border-red-800/40">
                          {plan.severity} Severity
                        </span>
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                        plan.status === 'Completed' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
                      }`}>
                        {plan.status}
                      </span>
                    </div>

                    <div className="text-xs space-y-1">
                      <p className="text-slate-300"><span className="text-slate-500 font-semibold">Cause:</span> {plan.cause}</p>
                      <p className="text-emerald-300"><span className="text-slate-500 font-semibold">Correction:</span> {plan.correction}</p>
                      <p className="text-amber-300"><span className="text-slate-500 font-semibold">Recommended Drill:</span> {plan.recommendedDrill}</p>
                      <p className="text-slate-400"><span className="text-slate-500 font-semibold">Target:</span> {plan.target} (Deadline: {plan.deadline})</p>
                    </div>

                    {/* Progress Slider */}
                    <div className="pt-2 border-t border-slate-900 flex items-center gap-3">
                      <span className="text-[10px] text-slate-400 font-semibold">Progress:</span>
                      <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-red-500 rounded-full" style={{ width: `${plan.progress}%` }}></div>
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
                          className="text-[10px] px-2 py-1 rounded-lg bg-emerald-950 text-emerald-400 border border-emerald-800 font-bold hover:bg-emerald-900 transition"
                        >
                          Mark Resolved
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bowling Assessments history */}
          <div className="flex items-center justify-between pt-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Bowling Mechanics Assessments ({playerBowlingAssessments.length})
            </h3>
            {currentRole !== 'player' && (
              <button
                onClick={() => onOpenBowlingAssessment(player.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Bowling Assessment</span>
              </button>
            )}
          </div>

          {playerBowlingAssessments.map((assess) => (
            <div key={assess.id} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div>
                  <span className="text-xs font-bold text-white">Date: {assess.date}</span>
                  <p className="text-[11px] text-slate-400">Coach: {assess.coachName} • {assess.isSpinBowler ? 'Spin Specialist' : 'Pace Bowler'}</p>
                </div>
                <div className="text-right">
                  <span className="text-base font-black text-amber-400">{assess.overallBowlingScore}/100</span>
                  <p className="text-[9px] text-slate-400">Mechanics Score</p>
                </div>
              </div>

              {/* Parameters list */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {[
                  { l: 'Run-up Rhythm', v: assess.runUpRhythm },
                  { l: 'Approach Speed', v: assess.approachSpeed },
                  { l: 'Gather & Load', v: assess.loadingPosition },
                  { l: 'Front Arm Frame', v: assess.frontArm },
                  { l: 'Body Alignment', v: assess.bodyAlignment },
                  { l: 'Front Leg Brace', v: assess.frontLegStability },
                  { l: 'Release Point', v: assess.releasePoint },
                  { l: 'Follow-Through', v: assess.followThrough },
                  { l: 'Seam / Wrist', v: assess.seamPosition },
                  { l: 'Pace & Acceleration', v: assess.pace },
                  { l: 'Swing Movement', v: assess.swing },
                  { l: 'Line & Length Control', v: assess.accuracy },
                ].map((param) => (
                  <div key={param.l} className="p-2 rounded-xl bg-slate-950/60 border border-slate-850 flex items-center justify-between">
                    <span className="text-slate-400 text-[10px] truncate">{param.l}</span>
                    <span className="font-bold text-white text-[11px] ml-1">{param.v}/10</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: FIELDING & WICKETKEEPING */}
      {activeTab === 'fielding_wk' && (
        <div className="space-y-4">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Fielding Standards & Metrics
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {[
                { l: 'High Catching (Skier)', v: 9 },
                { l: 'Slip Cordon Reflexes', v: 9 },
                { l: 'Ground Pickup & Direct Hit', v: 9 },
                { l: 'Throwing Power & Velocity', v: 8 },
                { l: 'Agility & Diving', v: 9 },
                { l: 'Boundary Patrolling', v: 9 },
                { l: 'Inner-Circle Reaction', v: 9 },
                { l: 'Calling & Communication', v: 9 },
              ].map((item) => (
                <div key={item.l} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <span className="text-slate-400 text-[10px] truncate">{item.l}</span>
                  <span className="font-bold text-emerald-400 text-xs">{item.v}/10</span>
                </div>
              ))}
            </div>
          </div>

          {player.primaryRole.includes('Wicketkeeper') && (
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                Wicketkeeping Technical Metrics
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {[
                  { l: 'Stance Depth', v: 8 },
                  { l: 'Glove Technique & Softness', v: 8 },
                  { l: 'Take from Fast Pace', v: 8 },
                  { l: 'Take from Spin (Standing Up)', v: 9 },
                  { l: 'Stumping Speed & Removal', v: 9 },
                  { l: 'Lateral Foot Movement', v: 8 },
                  { l: 'Anticipation & Byes prevention', v: 8 },
                  { l: 'Communication with Bowler', v: 8 },
                ].map((item) => (
                  <div key={item.l} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                    <span className="text-slate-400 text-[10px] truncate">{item.l}</span>
                    <span className="font-bold text-amber-400 text-xs">{item.v}/10</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: FITNESS & TESTS */}
      {activeTab === 'fitness' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Conditioning & Physical Tests ({playerFitness.length})
            </h3>
            {currentRole !== 'player' && (
              <button
                onClick={() => onOpenAddFitness(player.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold shadow transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Log Fitness Test</span>
              </button>
            )}
          </div>

          {playerFitness.map((fit) => (
            <div key={fit.id} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div>
                  <span className="text-xs font-bold text-white">Test Date: {fit.date}</span>
                  <p className="text-[11px] text-slate-400">Weight: {fit.weightKg}kg • Height: {fit.heightCm}cm • BMI: {fit.bmi}</p>
                </div>
                <div className="text-right">
                  <span className="text-base font-black text-teal-400">{fit.overallFitnessScore}/100</span>
                  <p className="text-[9px] text-slate-400">Fitness Score</p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {[
                  { l: 'Yo-Yo Test Level', v: fit.yoYoTestLevel },
                  { l: 'Beep Test Level', v: fit.beepTestLevel },
                  { l: '20m Sprint', v: `${fit.sprint20mSec}s` },
                  { l: '40m Sprint', v: fit.sprint40mSec ? `${fit.sprint40mSec}s` : 'N/A' },
                  { l: '2km Endurance Run', v: fit.run2kmMinSec },
                  { l: 'Push-ups', v: `${fit.pushUpsCount} reps` },
                  { l: 'Vertical Jump', v: `${fit.verticalJumpCm} cm` },
                  { l: 'Plank Core Hold', v: `${fit.plankSec}s` },
                ].map((item) => (
                  <div key={item.l} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400 truncate">{item.l}</div>
                    <div className="font-black text-white text-sm mt-0.5">{item.v}</div>
                  </div>
                ))}
              </div>

              {fit.coachNotes && (
                <p className="text-xs text-slate-300 italic">Notes: "{fit.coachNotes}"</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* TAB 6: SMART TARGETS */}
      {activeTab === 'targets' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              SMART Targets Board ({playerTargets.length})
            </h3>
            {currentRole !== 'player' && (
              <button
                onClick={() => onOpenAddTarget(player.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Assign New Target</span>
              </button>
            )}
          </div>

          <div className="space-y-3">
            {playerTargets.map((target) => (
              <div key={target.id} className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold">
                      {target.category}
                    </span>
                    <span className="text-xs font-bold text-white">{target.objective}</span>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                    target.status === 'Completed' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
                  }`}>
                    {target.status}
                  </span>
                </div>

                <div className="text-xs space-y-1">
                  <p className="text-slate-300"><span className="text-slate-500 font-semibold">Identified Flaw:</span> {target.problem}</p>
                  <p className="text-emerald-300"><span className="text-slate-500 font-semibold">Assigned Drill:</span> {target.drillOrExercise}</p>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                    <span>Target: {target.targetValue}</span>
                    <span>Current: {target.currentValue}</span>
                    <span>Deadline: {target.deadline}</span>
                  </div>
                </div>

                {/* Progress */}
                <div className="pt-2 border-t border-slate-800 flex items-center gap-3">
                  <span className="text-[10px] text-slate-400 font-semibold">Progress:</span>
                  <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${target.progress}%` }}></div>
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
                      className="text-[10px] px-2 py-1 rounded-lg bg-emerald-950 text-emerald-400 border border-emerald-800 font-bold hover:bg-emerald-900 transition"
                    >
                      Mark Achieved
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: MATCH PERFORMANCE */}
      {activeTab === 'matches' && (() => {
        const career = cricketEngine.getPlayerCareerStats(player.id);
        const tournMatches = cricketEngine.getMatchesForPlayer(player.id);

        return (
          <div className="space-y-6">
            {/* Career Statistics Summary Card */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                    Official Cricket Career Statistics
                  </h3>
                </div>
                <span className="text-[11px] font-bold text-slate-400">
                  {career.batting.matches} Matches • {career.batting.innings} Innings
                </span>
              </div>

              {/* Batting Career */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
                  Batting Career
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2">
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">Runs</span>
                    <p className="text-base font-black text-white">{career.batting?.runs ?? 0}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">Average</span>
                    <p className="text-base font-black text-emerald-400">{(career.batting?.average ?? 0).toFixed(1)}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">SR</span>
                    <p className="text-base font-black text-white">{(career.batting?.strikeRate ?? 0).toFixed(1)}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">Highest</span>
                    <p className="text-base font-black text-white">{career.batting?.highestScore ?? 0}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">50s</span>
                    <p className="text-base font-black text-white">{career.batting?.fifties ?? 0}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">100s</span>
                    <p className="text-base font-black text-white">{career.batting?.hundreds ?? 0}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">4s</span>
                    <p className="text-base font-black text-white">{career.batting?.fours ?? 0}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">6s</span>
                    <p className="text-base font-black text-white">{career.batting?.sixes ?? 0}</p>
                  </div>
                </div>
              </div>

              {/* Bowling Career */}
              <div className="space-y-2 pt-2 border-t border-slate-800/60">
                <span className="text-[11px] font-bold text-sky-400 uppercase tracking-wider">
                  Bowling Career
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">Wickets</span>
                    <p className="text-base font-black text-sky-400">{career.bowling?.wickets ?? 0}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">Overs</span>
                    <p className="text-base font-black text-white">{career.bowling?.overs ?? 0}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">Econ</span>
                    <p className="text-base font-black text-white">{(career.bowling?.economy ?? 0).toFixed(2)}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">BBI</span>
                    <p className="text-base font-black text-white">{career.bowling?.bestBowling || '0/0'}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">Average</span>
                    <p className="text-base font-black text-white">{(career.bowling?.average ?? 0).toFixed(1)}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">Catches</span>
                    <p className="text-base font-black text-amber-400">{career.fielding?.catches ?? 0}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Match Performances & Scorecards ({playerMatches.length})
              </h3>
              {currentRole !== 'player' && (
                <button
                  onClick={() => onOpenAddMatch(player.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Log Match Record</span>
                </button>
              )}
            </div>

            <div className="space-y-3">
            {playerMatches.map((match) => (
              <div key={match.id} className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div>
                    <span className="text-xs font-bold text-white">vs {match.opponent}</span>
                    <p className="text-[11px] text-slate-400">{match.matchDate} • {match.matchType} • {match.venue}</p>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                    Result: {match.result}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  {/* Batting */}
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] font-bold text-emerald-400 uppercase">Batting</span>
                    <div className="text-base font-black text-white mt-0.5">{match.runs} <span className="text-xs text-slate-400">({match.ballsFaced} balls)</span></div>
                    <div className="text-[10px] text-slate-400">{match.fours}x4, {match.sixes}x6 • SR: {match.strikeRate}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{match.dismissal} (Pos #{match.battingPosition})</div>
                  </div>

                  {/* Bowling */}
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] font-bold text-blue-400 uppercase">Bowling</span>
                    <div className="text-base font-black text-white mt-0.5">{match.wickets} / {match.runsConceded}</div>
                    <div className="text-[10px] text-slate-400">{match.overs} overs • Econ: {match.economy}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{match.maidens} maidens • {match.dotBalls} dots</div>
                  </div>

                  {/* Fielding */}
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 col-span-2 sm:col-span-1">
                    <span className="text-[10px] font-bold text-amber-400 uppercase">Fielding</span>
                    <div className="text-base font-black text-white mt-0.5">{match.catches} <span className="text-xs text-slate-400">catches</span></div>
                    <div className="text-[10px] text-slate-400">{match.runOuts} run-outs • {match.stumpings} stumpings</div>
                  </div>
                </div>

                {match.coachReview && (
                  <p className="text-xs text-slate-300 italic pt-1 border-t border-slate-850">
                    Coach Review: "{match.coachReview}"
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
        );
      })()}

      {/* TAB 8: MEDIA & VIDEO ANALYSIS */}
      {activeTab === 'media' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Video & Photo Biomechanical Analysis ({playerMedia.length})
            </h3>
            {currentRole !== 'player' && (
              <button
                onClick={() => onOpenAddMedia(player.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Upload Media Clip</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {playerMedia.map((item) => (
              <div key={item.id} className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
                <div className="relative aspect-video bg-black flex items-center justify-center overflow-hidden">
                  <img src={item.url} alt={item.title} className="w-full h-full object-cover" />
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/70 backdrop-blur-md text-[10px] font-bold text-amber-300 border border-white/10">
                    {item.category}
                  </div>
                </div>
                <div className="p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-white">{item.title}</h4>
                    <span className="text-[10px] text-slate-400">{item.date}</span>
                  </div>
                  <p className="text-xs text-emerald-400 font-semibold bg-emerald-950/40 p-2 rounded-xl border border-emerald-900/40">
                    "{item.coachNotes}"
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 9: ATTENDANCE & DISCIPLINE */}
      {activeTab === 'attendance' && (
        <div className="space-y-4">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Attendance & Punctuality Records ({playerSessions.length} Sessions)
            </h3>
            <div className="space-y-2">
              {playerSessions.map((session) => {
                const rec = (session.records || []).find((r) => r.playerId === player.id);
                if (!rec) return null;
                return (
                  <div key={session.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">{session.date}</span>
                        <span className="text-[10px] text-slate-400">{session.startTime}-{session.endTime}</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">{session.sessionType}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">{session.objective}</p>
                      {rec.coachObservations && (
                        <p className="text-[11px] text-emerald-400 italic mt-0.5">Obs: "{rec.coachObservations}"</p>
                      )}
                    </div>
                    <div className="text-right">
                      <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                        rec.status === 'Present' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                      }`}>
                        {rec.status}
                      </span>
                      <p className="text-[9px] text-slate-400 mt-1">Effort: {rec.effortScore}/10</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
