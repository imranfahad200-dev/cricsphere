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
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-start sm:items-center gap-3">
          {onBack && <Back3DButton onClick={onBack} label="Back" />}
          <div>
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              Training & Practice Sessions
              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">
                {sessions.length}
              </span>
            </h2>
            <p className="text-xs text-slate-400">Schedule, objectives, player attendance and performance feedback</p>
          </div>
        </div>

        {currentRole !== 'player' && (
          <button
            onClick={onOpenCreateSession}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-950 transition active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden xs:inline">New Session</span>
          </button>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-2 text-xs">
        {[
          { id: 'all', label: 'All Sessions' },
          { id: 'today', label: "Today's Practices" },
          { id: 'upcoming', label: 'Upcoming Schedule' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setActiveFilter(f.id as any)}
            className={`px-3 py-1.5 rounded-xl font-semibold transition ${
              activeFilter === f.id
                ? 'bg-emerald-500 text-slate-950 shadow'
                : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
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
              className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-lg transition"
            >
              {/* Session Top Summary */}
              <div
                onClick={() => setExpandedSessionId(isExpanded ? null : session.id)}
                className="p-4 cursor-pointer hover:bg-slate-850/50 transition flex items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-white flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                      {session.date}
                    </span>
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-500" />
                      {session.startTime} - {session.endTime}
                    </span>
                    <span className="text-[10px] px-2 py-0.2 rounded-full bg-emerald-500/10 text-emerald-400 font-semibold border border-emerald-500/20">
                      {session.group}
                    </span>
                    <span className="text-[10px] px-2 py-0.2 rounded-full bg-slate-800 text-slate-300 font-medium">
                      {session.sessionType}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-white truncate">{session.objective}</h3>
                  <p className="text-[11px] text-slate-400 truncate">
                    Coach: <span className="text-slate-200">{session.coachName}</span> • Attendance:{' '}
                    <span className="text-emerald-400 font-bold">{presentCount}</span> / {groupPlayers.length || session.records.length} Present
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button className="p-1 rounded-lg bg-slate-800 text-slate-400">
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Expanded Roster & Attendance Taker */}
              {isExpanded && (
                <div className="border-t border-slate-800 p-4 bg-slate-950/70 space-y-4">
                  {session.notes && (
                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300">
                      <span className="text-slate-500 font-bold">Session Drills & Plan:</span> {session.notes}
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
