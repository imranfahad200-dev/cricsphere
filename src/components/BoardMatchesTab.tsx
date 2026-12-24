import React, { useState } from 'react';
import { CricketMatch, CricketBoard, BoardCompetition } from '../types';
import {
  Calendar,
  Clock,
  MapPin,
  Play,
  FileText,
  Radio,
  CheckCircle,
  Plus,
  Search,
  Filter,
  Shield,
  Trophy,
  Activity,
  ArrowRight,
  Pencil,
  Trash2,
  Share2,
  Lock,
} from 'lucide-react';
import { authService } from '../services/authService';
import { canDeleteMatch, canManageMatch, cricketEngine, isMatchCompleted } from '../services/cricketEngine';
import { EditMatchModal } from './matches/EditMatchModal';
import { ShareMatchModal } from './ShareMatchModal';

interface BoardMatchesTabProps {
  matches: CricketMatch[];
  board: CricketBoard;
  competitions: BoardCompetition[];
  isAuthorizedAdmin?: boolean;
  canManageMatches?: boolean;
  canScoreMatches?: boolean;
  onOpenScoring?: (matchId: string) => void;
  onOpenScorecard?: (match: CricketMatch) => void;
  onScheduleMatch: () => void;
}

export const BoardMatchesTab: React.FC<BoardMatchesTabProps> = ({
  matches,
  board,
  competitions,
  isAuthorizedAdmin = false,
  canManageMatches = false,
  canScoreMatches,
  onOpenScoring,
  onOpenScorecard,
  onScheduleMatch,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'LIVE' | 'FIXTURE' | 'COMPLETED'>('ALL');
  const [compFilter, setCompFilter] = useState<string>('ALL');
  const [ballTypeFilter, setBallTypeFilter] = useState<'ALL' | 'HARD_BALL' | 'TAPE_BALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingMatch, setEditingMatch] = useState<CricketMatch | null>(null);
  const [sharingMatch, setSharingMatch] = useState<CricketMatch | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const currentUser = authService.getUser();
  const canScheduleOrScore = isAuthorizedAdmin || canManageMatches;
  const allowScoring = isAuthorizedAdmin || (canScoreMatches ?? canManageMatches);
  const canRemoveMatch = isAuthorizedAdmin && canDeleteMatch(currentUser);

  const handleDelete = (match: CricketMatch) => {
    try {
      cricketEngine.deleteMatch(match.id, currentUser);
      setConfirmDeleteId(null);
      setFeedback('Match deleted successfully.');
      window.setTimeout(() => setFeedback(null), 3000);
    } catch (err: any) {
      setConfirmDeleteId(null);
      setFeedback(err?.message || 'Unable to delete match.');
      window.setTimeout(() => setFeedback(null), 3500);
    }
  };

  const filteredMatches = matches.filter((m) => {
    if (statusFilter === 'LIVE' && m.status !== 'Live' && m.status !== 'Innings Break') return false;
    if (statusFilter === 'FIXTURE' && m.status !== 'Fixture') return false;
    if (statusFilter === 'COMPLETED' && m.status !== 'Completed') return false;

    if (compFilter !== 'ALL' && m.competitionId !== compFilter) return false;
    if (ballTypeFilter !== 'ALL' && m.ballType !== ballTypeFilter) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchText = `${m.teamA.teamName} ${m.teamB.teamName} ${m.venue || ''} ${m.competitionName || ''}`.toLowerCase();
      if (!matchText.includes(q)) return false;
    }

    return true;
  });

  const liveMatchesCount = matches.filter((m) => m.status === 'Live' || m.status === 'Innings Break').length;
  const fixtureCount = matches.filter((m) => m.status === 'Fixture').length;
  const completedCount = matches.filter((m) => m.status === 'Completed').length;

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Control Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Status Pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                statusFilter === 'ALL'
                  ? 'bg-emerald-500 text-slate-950 font-black'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              All Matches ({matches.length})
            </button>

            <button
              onClick={() => setStatusFilter('LIVE')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                statusFilter === 'LIVE'
                  ? 'bg-rose-500 text-white font-black'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <Radio className={`w-3 h-3 ${liveMatchesCount > 0 ? 'animate-pulse text-rose-300' : ''}`} />
              <span>Live Now ({liveMatchesCount})</span>
            </button>

            <button
              onClick={() => setStatusFilter('FIXTURE')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                statusFilter === 'FIXTURE'
                  ? 'bg-sky-500 text-slate-950 font-black'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              Scheduled Fixtures ({fixtureCount})
            </button>

            <button
              onClick={() => setStatusFilter('COMPLETED')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                statusFilter === 'COMPLETED'
                  ? 'bg-emerald-600 text-white font-black'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              Completed ({completedCount})
            </button>
          </div>

          {/* Schedule Match Button (App Admin & Appointed Board Officials) */}
          {canScheduleOrScore && (
            <button
              onClick={onScheduleMatch}
              className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-md hover:from-emerald-400 hover:to-teal-400 transition transform active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Schedule Board Match</span>
            </button>
          )}
        </div>

        {/* Secondary Filters & Search */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-800/80">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search team, venue, competition..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <select
              value={compFilter}
              onChange={(e) => setCompFilter(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="ALL">All Competitions</option>
              {competitions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.format})
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={ballTypeFilter}
              onChange={(e) => setBallTypeFilter(e.target.value as any)}
              className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="ALL">All Ball Types</option>
              <option value="HARD_BALL">Hard-ball (Leather)</option>
              <option value="TAPE_BALL">Tape-ball</option>
            </select>
          </div>
        </div>
      </div>

      {feedback && (
        <div className="px-4 py-2.5 rounded-xl bg-slate-900 border border-cyan-400/35 text-xs font-bold text-cyan-200">
          {feedback}
        </div>
      )}

      {/* Matches List */}
      {filteredMatches.length === 0 ? (
        <div className="p-12 text-center bg-slate-900/60 border border-slate-800 rounded-3xl space-y-3">
          <Calendar className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">No Matches Found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            {matches.length === 0
              ? 'No matches have been scheduled under this Board yet. Click below to create your first match fixture.'
              : 'No matches match your active filter criteria.'}
          </p>
          {canScheduleOrScore && (
            <button
              onClick={onScheduleMatch}
              className="mt-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl text-xs font-black inline-flex items-center gap-1.5 shadow"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Board Match Now</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredMatches.map((m) => {
            const isLive = m.status === 'Live' || m.status === 'Innings Break';
            const isCompleted = m.status === 'Completed';
            const isFixture = m.status === 'Fixture';

            return (
              <div
                key={m.id}
                className={`rounded-2xl border transition-all p-5 flex flex-col justify-between space-y-4 bg-slate-900 ${
                  isLive
                    ? 'border-rose-500/50 shadow-lg shadow-rose-500/10'
                    : isCompleted
                    ? 'border-slate-800 hover:border-slate-700'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                {/* Match Header Badges */}
                <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                        isLive
                          ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center gap-1'
                          : isCompleted
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                      }`}
                    >
                      {isLive && <Radio className="w-2.5 h-2.5 animate-pulse" />}
                      {m.status}
                    </span>

                    <span className="text-[11px] font-bold text-slate-300 truncate max-w-[150px]">
                      {m.competitionName || m.tournamentName}
                    </span>

                    <span className="text-[10px] font-mono text-slate-500">
                      Match #{m.matchNumber}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Ball type tag */}
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                        m.ballType === 'TAPE_BALL'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      }`}
                    >
                      {m.ballType === 'TAPE_BALL' ? 'Tape Ball' : 'Hard Ball'}
                    </span>

                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                      {m.totalOvers} Overs
                    </span>
                  </div>
                </div>

                {/* Teams & Scores Comparison */}
                <div className="space-y-3">
                  {/* Team A */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-xs text-white shrink-0 overflow-hidden">
                        {m.teamA.teamLogo ? (
                          <img src={m.teamA.teamLogo} alt="" className="w-full h-full object-cover" />
                        ) : (
                          m.teamA.teamName.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div>
                        <p className="font-black text-sm text-white">{m.teamA.teamName}</p>
                        {m.toss && m.toss.winnerTeamId === m.teamA.teamId && (
                          <span className="text-[10px] text-amber-400 font-semibold">
                            Toss: elected to {m.toss.decision.toLowerCase()}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right">
                      {m.innings1.battingTeamId === m.teamA.teamId ? (
                        <div>
                          <span className="text-base font-black text-white font-mono">
                            {m.innings1.totalRuns}/{m.innings1.wickets}
                          </span>
                          <span className="text-xs text-slate-400 font-mono block">
                            ({m.innings1.oversBowled} ov)
                          </span>
                        </div>
                      ) : m.innings2 && m.innings2.battingTeamId === m.teamA.teamId ? (
                        <div>
                          <span className="text-base font-black text-white font-mono">
                            {m.innings2.totalRuns}/{m.innings2.wickets}
                          </span>
                          <span className="text-xs text-slate-400 font-mono block">
                            ({m.innings2.oversBowled} ov)
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs font-mono text-slate-500">Yet to bat</span>
                      )}
                    </div>
                  </div>

                  {/* Team B */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-xs text-white shrink-0 overflow-hidden">
                        {m.teamB.teamLogo ? (
                          <img src={m.teamB.teamLogo} alt="" className="w-full h-full object-cover" />
                        ) : (
                          m.teamB.teamName.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div>
                        <p className="font-black text-sm text-white">{m.teamB.teamName}</p>
                        {m.toss && m.toss.winnerTeamId === m.teamB.teamId && (
                          <span className="text-[10px] text-amber-400 font-semibold">
                            Toss: elected to {m.toss.decision.toLowerCase()}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right">
                      {m.innings1.battingTeamId === m.teamB.teamId ? (
                        <div>
                          <span className="text-base font-black text-white font-mono">
                            {m.innings1.totalRuns}/{m.innings1.wickets}
                          </span>
                          <span className="text-xs text-slate-400 font-mono block">
                            ({m.innings1.oversBowled} ov)
                          </span>
                        </div>
                      ) : m.innings2 && m.innings2.battingTeamId === m.teamB.teamId ? (
                        <div>
                          <span className="text-base font-black text-white font-mono">
                            {m.innings2.totalRuns}/{m.innings2.wickets}
                          </span>
                          <span className="text-xs text-slate-400 font-mono block">
                            ({m.innings2.oversBowled} ov)
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs font-mono text-slate-500">Yet to bat</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Match Details & Result */}
                <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80 space-y-1 text-xs">
                  {isCompleted && m.result ? (
                    <p className="font-bold text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{m.result.summaryText}</span>
                    </p>
                  ) : isLive ? (
                    <p className="font-bold text-rose-300 flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5 shrink-0 animate-pulse text-rose-400" />
                      <span>{m.statusNote || 'Match in progress'}</span>
                    </p>
                  ) : (
                    <p className="text-slate-400 flex items-center gap-1.5 font-medium">
                      <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span>
                        {m.scheduledDate} • {m.scheduledTime || 'TBD'}
                      </span>
                    </p>
                  )}

                  <p className="text-[11px] text-slate-400 flex items-center gap-1.5 truncate">
                    <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span>{m.venue || 'Board Ground'}</span>
                    {m.city && <span>• {m.city}</span>}
                  </p>
                </div>

                {/* Action Buttons */}
                {(() => {
                  const lockedForCaller = isMatchCompleted(m) && !isAuthorizedAdmin;
                  const canScoreOrEdit =
                    !lockedForCaller &&
                    (allowScoring || canManageMatch(m, currentUser, allowScoring));
                  return (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/60">
                      {/* Start Scoring / Live Console (App Admin or Board Official / Owner — locked after completion for non-admins) */}
                      {canScoreOrEdit && onOpenScoring && (
                        <button
                          onClick={() => onOpenScoring(m.id)}
                          className="flex-1 min-w-[130px] py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow transition"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>{isFixture ? 'Start Scoring' : 'Score Match'}</span>
                        </button>
                      )}

                      {/* Share Scorer Link (App Admin or Board Official / Owner — locked after completion for non-admins) */}
                      {canScoreOrEdit && (
                        <button
                          type="button"
                          onClick={() => setSharingMatch(m)}
                          className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 font-bold text-xs flex items-center justify-center gap-1.5 transition"
                          title="Share Scoring Link with anyone to score this match"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Share Scorer</span>
                        </button>
                      )}

                      {/* View Scorecard */}
                      {onOpenScorecard && (
                        <button
                          onClick={() => onOpenScorecard(m)}
                          className={`px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 border border-slate-700 transition ${
                            !(canScoreOrEdit && onOpenScoring) ? 'flex-1' : ''
                          }`}
                          title="View Official Scorecard"
                        >
                          <FileText className="w-3.5 h-3.5 text-slate-400" />
                          <span>Scorecard</span>
                        </button>
                      )}

                      {/* Completed Lock Badge for non-admins */}
                      {lockedForCaller && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-[10px] font-bold text-slate-400">
                          <Lock className="w-3 h-3 text-emerald-400" />
                          <span>Admin Locked</span>
                        </span>
                      )}

                      {/* Edit & Admin-Only Delete */}
                      {canRemoveMatch && confirmDeleteId === m.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDelete(m)}
                            className="px-2.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-[11px] transition whitespace-nowrap"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[11px] transition whitespace-nowrap"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          {canScoreOrEdit && (
                            <button
                              type="button"
                              onClick={() => setEditingMatch(m)}
                              className="px-2.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 font-bold text-xs flex items-center gap-1 transition"
                              title="Edit Match"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                          )}
                          {canRemoveMatch && (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(m.id)}
                              className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-300 transition"
                              title="Delete Match (App Admin Only)"
                              aria-label="Delete Match"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            );
          })}
        </div>
      )}

      <EditMatchModal
        match={editingMatch}
        user={currentUser}
        onClose={() => setEditingMatch(null)}
        onSaved={() => {
          setFeedback('Match updated successfully.');
          window.setTimeout(() => setFeedback(null), 3000);
        }}
      />

      {sharingMatch && (
        <ShareMatchModal
          match={sharingMatch}
          isOpen={Boolean(sharingMatch)}
          initialTab="co_scorer"
          isBoardOfficial={canManageMatches}
          onClose={() => setSharingMatch(null)}
        />
      )}
    </div>
  );
};
