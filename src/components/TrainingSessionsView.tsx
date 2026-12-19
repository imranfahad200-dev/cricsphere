import React, { useState } from 'react';
import { TrainingSession, SessionType, PlayerGroup, Player, UserRole, AttendanceStatus } from '../types';
import { db } from '../services/db';
import {
  Calendar,
  Clock,
  Users,
  Plus,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock3,
  ChevronDown,
  ChevronUp,
  Award,
  Sparkles,
  X,
  Check,
} from 'lucide-react';
import { Back3DButton } from './common/Back3DButton';

interface TrainingSessionsViewProps {
  sessions: TrainingSession[];
  players: Player[];
  currentRole: UserRole;
  onOpenCreateSession: () => void;
  onSelectPlayer: (playerId: string) => void;
  onBack?: () => void;
}

export const TrainingSessionsView: React.FC<TrainingSessionsViewProps> = ({
  sessions,
  players,
  currentRole,
  onOpenCreateSession,
  onSelectPlayer,
  onBack,
}) => {
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(sessions[0]?.id || null);
  const [activeFilter, setActiveFilter] = useState<'all' | 'today' | 'upcoming'>('all');

  const todayStr = new Date().toISOString().split('T')[0];

  const filteredSessions = sessions.filter((s) => {
    if (activeFilter === 'today') return s.date === todayStr;
    if (activeFilter === 'upcoming') return s.date >= todayStr;
    return true;
  });

  const handleUpdateStatus = (sessionId: string, playerId: string, newStatus: AttendanceStatus) => {
    const session = (sessions || []).find((s) => s.id === sessionId);
    if (!session) return;

    const sessionRecords = session.records || [];
    const existingRec = sessionRecords.find((r) => r.playerId === playerId);
    let updatedRecords;
    if (existingRec) {
      updatedRecords = sessionRecords.map((r) =>
        r.playerId === playerId ? { ...r, status: newStatus } : r
      );
    } else {
      updatedRecords = [
        ...sessionRecords,
        {
          playerId,
          status: newStatus,
          performanceScore: 8,
          effortScore: 8,
          disciplineScore: 9,
          coachObservations: '',
        },
      ];
    }
    db.updateSession(sessionId, { records: updatedRecords });
  };

  const handleUpdateScore = (
    sessionId: string,
    playerId: string,
    field: 'performanceScore' | 'effortScore' | 'disciplineScore',
    val: number
  ) => {
    const session = (sessions || []).find((s) => s.id === sessionId);
    if (!session) return;
    const updatedRecords = (session.records || []).map((r) =>
      r.playerId === playerId ? { ...r, [field]: val } : r
    );
    db.updateSession(sessionId, { records: updatedRecords });
  };

  const handleUpdateObservation = (sessionId: string, playerId: string, obs: string) => {
    const session = (sessions || []).find((s) => s.id === sessionId);
    if (!session) return;
    const updatedRecords = (session.records || []).map((r) =>
      r.playerId === playerId ? { ...r, coachObservations: obs } : r
    );
    db.updateSession(sessionId, { records: updatedRecords });
  };

  return (
    <div className="space-y-4 pb-4 px-3 pt-3 max-w-5xl mx-auto">
      {/* Header bar */}
      <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-[#09142B] via-[#0F1F40] to-[#0A2530] border border-cyan-400/30 shadow-[0_18px_46px_rgba(2,6,23,0.6)] flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-start sm:items-center gap-3">
          {onBack && <Back3DButton onClick={onBack} label="Back" />}
          <div>
            <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              Training &amp; Practice Sessions
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-400/20 text-cyan-300 font-bold border border-cyan-400/35 tabular-nums">
                {sessions.length}
              </span>
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">Schedule, objectives, player attendance and performance feedback</p>
          </div>
        </div>

        {currentRole !== 'player' && (
          <button
            onClick={onOpenCreateSession}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 hover:from-emerald-300 hover:to-teal-200 text-slate-950 text-xs font-black shadow-lg shadow-emerald-500/20 transition active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden xs:inline">New Session</span>
          </button>
        )}
      </div>

      {/* Filter tabs */}
      <div className="cs-tab-rail p-1 rounded-xl inline-flex items-center gap-1.5 text-xs">
        {[
          { id: 'all', label: 'All Sessions' },
          { id: 'today', label: "Today's Practices" },
          { id: 'upcoming', label: 'Upcoming Schedule' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setActiveFilter(f.id as any)}
            className={`px-3.5 py-1.5 rounded-lg font-extrabold transition ${
              activeFilter === f.id
                ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'text-slate-100/90 hover:text-white hover:bg-white/10'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Sessions List */}
      <div className="space-y-3">
        {filteredSessions.map((session) => {
          const isExpanded = expandedSessionId === session.id;
          const groupPlayers = players.filter((p) => p.group === session.group);
          const presentCount = session.records.filter((r) => r.status === 'Present').length;

          return (
            <div
              key={session.id}
              className="cs-panel border border-white/12 rounded-2xl overflow-hidden shadow-lg transition"
            >
              {/* Session Top Summary */}
              <div
                onClick={() => setExpandedSessionId(isExpanded ? null : session.id)}
                className="p-4 cursor-pointer hover:bg-white/5 transition flex items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-white flex items-center gap-1 tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-cyan-300" />
                      {session.date}
                    </span>
                    <span className="text-xs text-slate-300 flex items-center gap-1 tabular-nums">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {session.startTime} - {session.endTime}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-400/15 text-emerald-300 font-bold border border-emerald-400/30">
                      {session.group}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-white/10 text-slate-200 font-semibold border border-white/10">
                      {session.sessionType}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-white truncate">{session.objective}</h3>
                  <p className="text-[11px] text-slate-300 truncate">
                    Coach: <span className="text-white font-semibold">{session.coachName}</span> • Attendance:{' '}
                    <span className="text-emerald-300 font-bold tabular-nums">{presentCount}</span> / {groupPlayers.length || session.records.length} Present
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button className="p-1.5 rounded-lg bg-white/10 text-slate-200 border border-white/10">
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Expanded Roster & Attendance Taker */}
              {isExpanded && (
                <div className="border-t border-white/10 p-4 bg-[#050A17]/85 space-y-4">
                  {session.notes && (
                    <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-200">
                      <span className="text-cyan-300 font-bold">Session Drills &amp; Plan:</span> {session.notes}
                    </div>
                  )}

                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                      <Users className="w-4 h-4" />
                      Player Roster & Attendance Tracker
                    </h4>

                    {/* Players in this group */}
                    {(groupPlayers.length > 0 ? groupPlayers : (players || []).slice(0, 3)).map((player) => {
                      const record = (session.records || []).find((r) => r.playerId === player.id) || {
                        status: 'Present' as AttendanceStatus,
                        performanceScore: 8,
                        effortScore: 8,
                        disciplineScore: 9,
                        coachObservations: '',
                      };

                      return (
                        <div
                          key={player.id}
                          className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5"
                        >
                          {/* Row 1: Player info & Status selector */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div
                              onClick={() => onSelectPlayer(player.id)}
                              className="flex items-center gap-2.5 cursor-pointer hover:opacity-80 transition"
                            >
                              <img
                                src={player.photoUrl}
                                alt={player.name}
                                className="w-9 h-9 rounded-xl object-cover border border-slate-700"
                              />
                              <div>
                                <span className="text-xs font-bold text-white hover:underline">{player.name}</span>
                                <p className="text-[10px] text-slate-400">{player.primaryRole}</p>
                              </div>
                            </div>

                            {/* Attendance Status Buttons */}
                            <div className="flex items-center gap-1 text-xs">
                              {(['Present', 'Late', 'Absent', 'Excused'] as AttendanceStatus[]).map((st) => (
                                <button
                                  key={st}
                                  onClick={() => handleUpdateStatus(session.id, player.id, st)}
                                  disabled={currentRole === 'player'}
                                  className={`px-2 py-1 rounded-lg text-[10px] font-bold transition ${
                                    record.status === st
                                      ? st === 'Present'
                                        ? 'bg-emerald-500 text-slate-950 font-black'
                                        : st === 'Late'
                                        ? 'bg-amber-500 text-slate-950 font-black'
                                        : st === 'Absent'
                                        ? 'bg-red-500 text-white font-black'
                                        : 'bg-blue-500 text-white font-black'
                                      : 'bg-slate-800 text-slate-400 hover:text-white'
                                  }`}
                                >
                                  {st}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Row 2: Performance, Effort, Discipline scores (Coach only) */}
                          {currentRole !== 'player' && (
                            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-850 text-xs">
                              <div>
                                <span className="text-[10px] text-slate-400 block mb-0.5">
                                  Performance: <b className="text-emerald-400">{record.performanceScore}/10</b>
                                </span>
                                <input
                                  type="range"
                                  min="1"
                                  max="10"
                                  value={record.performanceScore}
                                  onChange={(e) =>
                                    handleUpdateScore(session.id, player.id, 'performanceScore', Number(e.target.value))
                                  }
                                  className="w-full h-1.5 bg-slate-800 accent-emerald-500 rounded-lg cursor-pointer"
                                />
                              </div>

                              <div>
                                <span className="text-[10px] text-slate-400 block mb-0.5">
                                  Effort: <b className="text-blue-400">{record.effortScore}/10</b>
                                </span>
                                <input
                                  type="range"
                                  min="1"
                                  max="10"
                                  value={record.effortScore}
                                  onChange={(e) =>
                                    handleUpdateScore(session.id, player.id, 'effortScore', Number(e.target.value))
                                  }
                                  className="w-full h-1.5 bg-slate-800 accent-blue-500 rounded-lg cursor-pointer"
                                />
                              </div>

                              <div>
                                <span className="text-[10px] text-slate-400 block mb-0.5">
                                  Discipline: <b className="text-amber-400">{record.disciplineScore}/10</b>
                                </span>
                                <input
                                  type="range"
                                  min="1"
                                  max="10"
                                  value={record.disciplineScore}
                                  onChange={(e) =>
                                    handleUpdateScore(session.id, player.id, 'disciplineScore', Number(e.target.value))
                                  }
                                  className="w-full h-1.5 bg-slate-800 accent-amber-500 rounded-lg cursor-pointer"
                                />
                              </div>
                            </div>
                          )}

                          {/* Row 3: Coach Observation */}
                          {currentRole !== 'player' ? (
                            <div>
                              <input
                                type="text"
                                placeholder="Coach observation / technical feedback for this session..."
                                value={record.coachObservations || ''}
                                onChange={(e) =>
                                  handleUpdateObservation(session.id, player.id, e.target.value)
                                }
                                className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                          ) : (
                            record.coachObservations && (
                              <p className="text-[11px] text-emerald-400 italic">
                                Coach Observation: "{record.coachObservations}"
                              </p>
                            )
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
