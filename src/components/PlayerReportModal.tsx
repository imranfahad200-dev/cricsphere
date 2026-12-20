import React from 'react';
import { Player, AcademyState } from '../types';
import { db } from '../services/db';
import { Printer, X, Award, CheckCircle, ShieldCheck } from 'lucide-react';
import { CricSphereLogo } from './CricSphereLogo';
import { PlayerAvatar } from './common/PlayerAvatar';

interface PlayerReportModalProps {
  playerId: string;
  state: AcademyState;
  onClose: () => void;
}

export const PlayerReportModal: React.FC<PlayerReportModalProps> = ({
  playerId,
  state,
  onClose,
}) => {
  const player = (state?.players || []).find((p) => p.id === playerId);
  if (!player) return null;

  const evalResult = db.calculatePlayer100PointScore(player.id);
  const targets = (state?.targets || []).filter((t) => t.playerId === player.id);
  const bowlingPlans = (state?.bowlingPlans || []).filter((p) => p.playerId === player.id);
  const latestFitness = (state?.fitnessRecords || []).filter((f) => f.playerId === player.id)[0];
  const recentMatches = (state?.matches || []).filter((m) => m.playerId === player.id).slice(0, 3);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl shadow-2xl p-4 sm:p-6 my-6 max-h-[92vh] flex flex-col text-slate-100">
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 print:hidden">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h3 className="text-sm font-black text-white">Official Player Development Dossier</h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save as PDF</span>
            </button>
            <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div id="printable-report" className="overflow-y-auto space-y-4 my-2 text-xs pr-1">
          {/* Academy Header */}
          <div className="flex items-center justify-between border-b-2 border-emerald-500 pb-3">
            <div className="flex items-center gap-3">
              <CricSphereLogo size={44} />
              <div>
                <h1 className="text-base font-black text-white tracking-wide uppercase">
                  CRIC<span className="text-emerald-400">SPHERE</span> ATHLETE DOSSIER
                </h1>
                <p className="text-[11px] text-emerald-400 font-bold">
                  High Performance Cricket Platform & Analytics Dossier
                </p>
                <p className="text-[9px] text-slate-400">Certified Digital Match & Training Records</p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-400 block">Report Generated</span>
              <span className="text-xs font-bold text-white">{new Date().toLocaleDateString()}</span>
            </div>
          </div>

          {/* Player Identity Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-950 p-3 rounded-2xl border border-slate-800">
            <div className="sm:col-span-1 flex items-center justify-center sm:justify-start">
              <PlayerAvatar
                src={player.photoUrl}
                name={player.name}
                className="w-20 h-20 rounded-xl border border-amber-400"
                textClassName="text-2xl"
              />
            </div>
            <div className="sm:col-span-3 space-y-1">
              <div className="flex items-center justify-between flex-wrap">
                <h2 className="text-base font-black text-white">{player.name}</h2>
                <span className="text-xs font-black text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-full border border-amber-400/30">
                  Rating: {player.overallRating}/100 ({evalResult.level})
                </span>
              </div>
              <p className="text-xs text-emerald-400 font-semibold">
                {player.primaryRole} {player.secondaryRole ? `• ${player.secondaryRole}` : ''} ({player.group})
              </p>
              <div className="grid grid-cols-2 gap-x-2 text-[11px] text-slate-300 pt-1">
                <div><span className="text-slate-500">Batting:</span> {player.battingStyle}</div>
                <div><span className="text-slate-500">Bowling:</span> {player.bowlingStyle}</div>
                <div><span className="text-slate-500">Age:</span> {player.age} yrs (DOB: {player.dob})</div>
                <div><span className="text-slate-500">Biometrics:</span> {player.heightCm}cm / {player.weightKg}kg</div>
              </div>
            </div>
          </div>

          {/* 100-Point Formula Breakdown */}
          <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-400" />
              CRICSPHERE 100-Point Evaluation Matrix
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div className="p-2 rounded-xl bg-slate-900 border border-slate-850">
                <span className="text-[10px] text-slate-400 block">Attendance & Punctuality (20)</span>
                <span className="text-sm font-black text-amber-400">{evalResult.breakdown.attendance.score} pts</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-900 border border-slate-850">
                <span className="text-[10px] text-slate-400 block">Warm-up & Fitness (15)</span>
                <span className="text-sm font-black text-amber-400">{evalResult.breakdown.warmupFitness.score} pts</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-900 border border-slate-850">
                <span className="text-[10px] text-slate-400 block">Match Performance (25)</span>
                <span className="text-sm font-black text-amber-400">{evalResult.breakdown.matchPerformance.score} pts</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-900 border border-slate-850">
                <span className="text-[10px] text-slate-400 block">Fielding & Attitude (15)</span>
                <span className="text-sm font-black text-amber-400">{evalResult.breakdown.fieldingAttitude.score} pts</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-900 border border-slate-850">
                <span className="text-[10px] text-slate-400 block">Discipline & Conduct (10)</span>
                <span className="text-sm font-black text-amber-400">{evalResult.breakdown.disciplineConduct.score} pts</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-900 border border-slate-850">
                <span className="text-[10px] text-slate-400 block">Academy Responsibility (15)</span>
                <span className="text-sm font-black text-amber-400">{evalResult.breakdown.academyResponsibilities.score} pts</span>
              </div>
            </div>
          </div>

          {/* Active Flaw Corrections & Targets */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-1.5">
              <h4 className="text-xs font-bold text-red-400 uppercase tracking-wider">
                Active Biomechanical Flaw Corrections
              </h4>
              {bowlingPlans.length === 0 ? (
                <p className="text-[11px] text-slate-500">No active bowling flaws flagged.</p>
              ) : (
                bowlingPlans.map((bp) => (
                  <div key={bp.id} className="text-[11px] border-b border-slate-900 pb-1">
                    <p className="font-bold text-white">{bp.problem} ({bp.severity})</p>
                    <p className="text-emerald-400 text-[10px]">Correction: {bp.correction}</p>
                    <p className="text-slate-400 text-[10px]">Progress: {bp.progress}%</p>
                  </div>
                ))
              )}
            </div>

            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-1.5">
              <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                Current SMART Development Targets
              </h4>
              {targets.length === 0 ? (
                <p className="text-[11px] text-slate-500">No active targets.</p>
              ) : (
                targets.slice(0, 3).map((t) => (
                  <div key={t.id} className="text-[11px] border-b border-slate-900 pb-1">
                    <p className="font-bold text-white">{t.objective}</p>
                    <p className="text-slate-400 text-[10px]">Drill: {t.drillOrExercise}</p>
                    <p className="text-amber-400 text-[10px]">Target: {t.targetValue} ({t.progress}%)</p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Fitness Benchmarks */}
          {latestFitness && (
            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-1">
              <h4 className="text-xs font-bold text-teal-400 uppercase tracking-wider">
                Fitness Benchmarks ({latestFitness.date})
              </h4>
              <div className="grid grid-cols-4 gap-2 text-[10px] text-slate-300">
                <div>Yo-Yo: <b className="text-white">{latestFitness.yoYoTestLevel}</b></div>
                <div>20m Sprint: <b className="text-white">{latestFitness.sprint20mSec}s</b></div>
                <div>2km Run: <b className="text-white">{latestFitness.run2kmMinSec}</b></div>
                <div>Pushups: <b className="text-white">{latestFitness.pushUpsCount}</b></div>
              </div>
            </div>
          )}

          {/* Coach Official Remarks & Technical Endorsement */}
          <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                CRICSPHERE Master Technical Evaluation Remarks:
              </span>
              <p className="text-xs text-slate-200 italic mt-1">
                "{player.coachNotes || 'Demonstrates exceptional dedication and technical promise in academy sessions. Recommended for tournament representation.'}"
              </p>
            </div>

            <div className="flex items-end justify-between pt-4 border-t border-slate-900">
              <div>
                <span className="text-[10px] text-slate-500 uppercase block">Academy Seal:</span>
                <span className="text-xs font-bold text-emerald-400">CRICSPHERE HIGH-PERFORMANCE COACHING</span>
              </div>
              <div className="text-right">
                <div className="font-serif italic text-sm text-cyan-300">CRICSPHERE Technical Panel</div>
                <div className="text-[9px] text-slate-400 border-t border-slate-800 pt-0.5">Certified Coaching Directorate</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
