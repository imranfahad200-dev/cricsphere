import React, { useState, useEffect } from 'react';
import { CricketMatch, UserAccount } from '../../types';
import { cricketEngine } from '../../services/cricketEngine';
import {
  Radio,
  Calendar,
  CheckCircle2,
  Users,
  Play,
  Share2,
  ExternalLink,
  Plus,
  Search,
  Filter,
  Eye,
  Award,
  Clock,
  MapPin,
  ChevronRight,
  TrendingUp,
  Pencil,
  Trash2,
} from 'lucide-react';
import { Back3DButton } from '../common/Back3DButton';
import { EditMatchModal } from './EditMatchModal';
import {
  canDeleteMatch,
  canManageMatch,
  isAppAdminMatchUser,
  isMatchActivelyLive,
} from '../../services/cricketEngine';

interface MatchesCenterViewProps {
  user: UserAccount | null;
  selectedMatchId?: string | null;
  onOpenCreateMatch: () => void;
  onScoreMatch: (matchId: string) => void;
  onViewPublicScoreboard: (matchId: string) => void;
  onBack?: () => void;
}

export type MatchFilterTab = 'live' | 'upcoming' | 'my_matches' | 'completed';

export const MatchesCenterView: React.FC<MatchesCenterViewProps> = ({
  user,
  onOpenCreateMatch,
  onScoreMatch,
  onViewPublicScoreboard,
  onBack,
}) => {
  const [activeTab, setActiveTab] = useState<MatchFilterTab>('live');
  const [formatFilter, setFormatFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [matches, setMatches] = useState<CricketMatch[]>(() => cricketEngine.getMatches());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingMatch, setEditingMatch] = useState<CricketMatch | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const showFeedback = (type: 'ok' | 'err', text: string) => {
    setActionFeedback({ type, text });
    window.setTimeout(() => {
      setActionFeedback((prev) => (prev?.text === text ? null : prev));
    }, 3200);
  };

  const handleDeleteMatch = (match: CricketMatch) => {
    try {
      cricketEngine.deleteMatch(match.id, user);
      setConfirmDeleteId(null);
      refreshMatches();
      showFeedback('ok', 'Match deleted successfully.');
    } catch (err: any) {
      setConfirmDeleteId(null);
      showFeedback('err', err?.message || 'Unable to delete match.');
    }
  };

  const refreshMatches = () => {
    setMatches(cricketEngine.getMatches());
  };

  useEffect(() => {
    refreshMatches();
    cricketEngine.refreshMatchesFromServer().catch(() => {});
    const unsub = cricketEngine.subscribe(refreshMatches);
    const syncMatches = () => {
      if (document.visibilityState === 'visible') {
        cricketEngine.refreshMatchesFromServer().catch(() => {});
      }
    };
    window.addEventListener('focus', syncMatches);
    document.addEventListener('visibilitychange', syncMatches);
    const interval = window.setInterval(syncMatches, 8000);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', syncMatches);
      document.removeEventListener('visibilitychange', syncMatches);
      unsub();
    };
  }, []);

  const handleCopyLink = (mId: string) => {
    const url = `${window.location.origin}${window.location.pathname}?view=live_match&matchId=${mId}&public=true`;
    navigator.clipboard.writeText(url);
    setCopiedId(mId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Filter logic
  const filteredMatches = matches.filter((m) => {
    const isLive = isMatchActivelyLive(m);
    const isUpcoming = m.status === 'Fixture' && !isLive;
    const isCompleted = m.status === 'Completed' || m.status === 'Abandoned';
    const isScorer = ((m as any).scorerId === user?.id) || m.createdBy === user?.id || m.ownerId === user?.id;

    // 1. Tab filter
    if (activeTab === 'live') {
      if (!isLive) return false;
    } else if (activeTab === 'upcoming') {
      if (!isUpcoming) return false;
    } else if (activeTab === 'completed') {
      if (!isCompleted) return false;
    } else if (activeTab === 'my_matches') {
      if (!user) return false;
      if (!isScorer) return false;
    }

    // 2. Format filter
    if (formatFilter !== 'ALL') {
      if ((m.format || '').toUpperCase() !== formatFilter.toUpperCase()) return false;
    }

    // 3. Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = `${m.teamA?.teamName || (m.teamA as any)?.name || ''} vs ${m.teamB?.teamName || (m.teamB as any)?.name || ''}`.toLowerCase();
      const venue = (m.venue || '').toLowerCase();
      const ownerName = (m.ownerName || '').toLowerCase();
      const ownerMobile = (m.ownerMobile || '').toLowerCase();
      if (
        !matchName.includes(q) &&
        !venue.includes(q) &&
        !ownerName.includes(q) &&
        !ownerMobile.includes(q)
      ) {
        return false;
      }
    }

    return true;
  });

  const liveCount = matches.filter((m) => isMatchActivelyLive(m)).length;
  const upcomingCount = matches.filter((m) => m.status === 'Fixture' && !isMatchActivelyLive(m)).length;
  const completedCount = matches.filter((m) => m.status === 'Completed' || m.status === 'Abandoned').length;
  const myMatchesCount = user
    ? matches.filter((m) => m.createdBy === user.id || m.ownerId === user.id || (m as any).scorerId === user.id).length
    : 0;

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-5 space-y-5 sm:space-y-6">
      {/* Studio Broadcast Header & Fast Match Creation */}
      <div className="rounded-3xl bg-gradient-to-r from-[#09142B] via-[#12193C] to-[#230E24] border border-rose-400/30 p-5 sm:p-6 shadow-[0_20px_54px_rgba(2,6,23,0.65)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          {onBack && <Back3DButton onClick={onBack} label="Back" />}
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center shrink-0">
                <Radio className="w-5 h-5 text-rose-400" />
              </span>
              <span className="truncate">Match Center</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Real-time live cricket fixtures, scoring consoles, and international scorecards
            </p>
          </div>
        </div>

        <button
          onClick={onOpenCreateMatch}
          className="min-h-[42px] px-4 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 text-slate-950 font-extrabold text-xs sm:text-sm transition flex items-center gap-2 shadow-[0_4px_18px_rgba(16,185,129,0.35)] self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Start / Create Match</span>
        </button>
      </div>

      {/* Primary Category Filter Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 cs-panel border border-white/12 p-3 rounded-2xl">
        <div className="flex items-center gap-1 cs-tab-rail p-1 rounded-xl overflow-x-auto scrollbar-none max-w-full text-xs font-bold">
          <button
            onClick={() => setActiveTab('live')}
            className={`min-h-[36px] px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'live'
                ? 'bg-gradient-to-r from-rose-500 to-orange-400 text-white font-extrabold shadow-[0_2px_14px_rgba(244,63,94,0.38)]'
                : 'text-slate-200 hover:text-white hover:bg-white/10'
            }`}
          >
            <Radio className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'live' ? 'text-white' : 'text-rose-400'}`} />
            <span>Live Now</span>
            {liveCount > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono tabular-nums ${
                  activeTab === 'live' ? 'bg-slate-950/30 text-white' : 'bg-rose-500 text-white'
                }`}
              >
                {liveCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('upcoming')}
            className={`min-h-[36px] px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'upcoming'
                ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 font-extrabold shadow-[0_2px_14px_rgba(34,211,238,0.35)]'
                : 'text-slate-200 hover:text-white hover:bg-white/10'
            }`}
          >
            <Calendar className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'upcoming' ? 'text-slate-950' : 'text-cyan-400'}`} />
            <span>Upcoming ({upcomingCount})</span>
          </button>

          <button
            onClick={() => setActiveTab('my_matches')}
            className={`min-h-[36px] px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'my_matches'
                ? 'bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950 font-extrabold shadow-[0_2px_14px_rgba(16,185,129,0.35)]'
                : 'text-slate-200 hover:text-white hover:bg-white/10'
            }`}
          >
            <Users className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'my_matches' ? 'text-slate-950' : 'text-emerald-400'}`} />
            <span>My Matches ({myMatchesCount})</span>
          </button>

          <button
            onClick={() => setActiveTab('completed')}
            className={`min-h-[36px] px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'completed'
                ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-extrabold shadow-[0_2px_14px_rgba(245,158,11,0.35)]'
                : 'text-slate-200 hover:text-white hover:bg-white/10'
            }`}
          >
            <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'completed' ? 'text-slate-950' : 'text-amber-400'}`} />
            <span>Completed ({completedCount})</span>
          </button>
        </div>

        {/* Search & Format Controls */}
        <div className="flex items-center gap-2 w-full lg:w-auto">
          <div className="relative flex-1 min-w-0 sm:w-48">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search match / ground..."
              className="w-full min-h-[38px] bg-[#060B19] border border-white/15 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <select
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value)}
            className="min-h-[38px] bg-[#060B19] border border-white/15 text-slate-100 text-xs font-semibold rounded-xl px-3 py-1.5 focus:outline-none focus:border-cyan-400 shrink-0"
          >
            <option value="ALL">All Formats</option>
            <option value="T20">T20</option>
            <option value="ODI">ODI</option>
            <option value="TEST">Test</option>
            <option value="100-BALL">100-Ball</option>
          </select>
        </div>
      </div>

      {/* Action Feedback Toast */}
      {actionFeedback && (
        <div
          className={`px-4 py-2.5 rounded-2xl border text-xs font-bold ${
            actionFeedback.type === 'ok'
              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
              : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
          }`}
        >
          {actionFeedback.text}
        </div>
      )}

      {/* Match Cards Grid */}
      {filteredMatches.length === 0 ? (
        <div className="text-center py-16 cs-panel border border-dashed border-white/15 rounded-3xl space-y-3">
          <Radio className="w-10 h-10 text-slate-400 mx-auto" />
          <div className="text-sm font-bold text-white">No matches found in this view</div>
          <p className="text-xs text-slate-300 max-w-sm mx-auto">
            Try adjusting your search criteria or create a new live match to begin scoring.
          </p>
          <button
            onClick={onOpenCreateMatch}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 font-extrabold text-xs transition inline-flex items-center gap-2 mt-2 shadow"
          >
            <Plus className="w-4 h-4" /> Create New Match
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredMatches.map((m) => {
            const inn1 = m.innings1 || (m as any).innings?.[0];
            const inn2 = m.innings2 || (m as any).innings?.[1];
            const isLive = isMatchActivelyLive(m);
            const isCompleted = m.status === 'Completed' || m.status === 'Abandoned';
            const resultSummary = m.result?.summaryText || (m as any).resultSummary;

            return (
              <div
                key={m.id}
                className={`rounded-3xl p-4 sm:p-5 border transition-all flex flex-col justify-between space-y-4 shadow-[0_18px_44px_rgba(2,6,23,0.55)] ${
                  isLive
                    ? 'bg-gradient-to-br from-[#0F1830] via-[#0B1325] to-[#230E24] border-rose-400/45'
                    : 'cs-panel border-white/12 hover:border-cyan-400/40'
                }`}
              >
                {/* Card Header: Format & Status */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="px-2 py-0.5 rounded-md font-bold bg-slate-800 text-slate-300 border border-slate-700 text-[10px] uppercase shrink-0">
                      {m.format || 'T20'}
                    </span>
                    <span className="text-slate-400 flex items-center gap-1 font-mono text-[11px] min-w-0 truncate">
                      <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                      <span className="truncate">{m.venue || 'Stadium'}</span>
                    </span>
                    {(m.ownerName || (isAppAdminMatchUser(user) && m.ownerMobile)) && (
                      <span className="text-[10px] font-semibold text-cyan-300/90 truncate max-w-[200px] hidden sm:inline">
                        · {m.ownerName || 'User'}
                        {isAppAdminMatchUser(user) && m.ownerMobile ? ` (${m.ownerMobile})` : ''}
                      </span>
                    )}
                  </div>

                  {isLive ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/20 text-red-300 border border-red-500/40 flex items-center gap-1 shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                      LIVE
                    </span>
                  ) : isCompleted ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shrink-0">
                      COMPLETED
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shrink-0">
                      SCHEDULED
                    </span>
                  )}
                </div>

                {/* Score Section */}
                <div className="space-y-2.5 py-1">
                  {/* Team A */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="w-6 h-6 rounded-full bg-slate-800 text-slate-200 font-bold text-xs flex items-center justify-center border border-slate-700 shrink-0">
                        {(m.teamA?.teamName || (m.teamA as any)?.name || 'A')?.[0]}
                      </div>
                      <span className="font-bold text-sm text-white truncate">{m.teamA?.teamName || (m.teamA as any)?.name || 'Team A'}</span>
                    </div>
                    <span className="font-mono font-bold text-sm text-amber-300 tabular-nums shrink-0">
                      {inn1 ? `${inn1.totalRuns}/${inn1.wickets}` : 'Yet to bat'}
                      {inn1 && <span className="text-[11px] text-slate-400 font-normal ml-1">({inn1.oversBowled || '0.0'})</span>}
                    </span>
                  </div>

                  {/* Team B */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="w-6 h-6 rounded-full bg-slate-800 text-slate-200 font-bold text-xs flex items-center justify-center border border-slate-700 shrink-0">
                        {(m.teamB?.teamName || (m.teamB as any)?.name || 'B')?.[0]}
                      </div>
                      <span className="font-bold text-sm text-white truncate">{m.teamB?.teamName || (m.teamB as any)?.name || 'Team B'}</span>
                    </div>
                    <span className="font-mono font-bold text-sm text-amber-300 tabular-nums shrink-0">
                      {inn2 ? `${inn2.totalRuns}/${inn2.wickets}` : 'Yet to bat'}
                      {inn2 && <span className="text-[11px] text-slate-400 font-normal ml-1">({inn2.oversBowled || '0.0'})</span>}
                    </span>
                  </div>

                  {/* Match Situation / Result */}
                  <div className="text-[11px] text-slate-400 bg-slate-950/60 p-2 rounded-xl border border-slate-800/80 font-medium">
                    {resultSummary ? (
                      <span className="text-emerald-400 font-semibold">{resultSummary}</span>
                    ) : isLive ? (
                      <span className="text-cyan-300">
                        {m.toss ? `${m.toss.winnerTeamName || 'Toss winner'} chose to ${m.toss.decision}` : 'Match in progress'}
                      </span>
                    ) : (
                      <span>Fixture scheduled for {m.date ? new Date(m.date).toLocaleDateString() : 'Upcoming'}</span>
                    )}
                  </div>
                </div>

                {/* Card Action Footer (Section 6) */}
                <div className="flex flex-wrap items-center justify-between pt-2.5 border-t border-slate-800 text-xs gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => onScoreMatch(m.id)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl font-bold transition flex items-center gap-1.5 shadow whitespace-nowrap ${
                        isLive
                          ? 'bg-red-600 hover:bg-red-500 text-white'
                          : 'bg-cyan-600 hover:bg-cyan-500 text-white'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{isCompleted ? 'Match Workspace' : 'Scoring Console'}</span>
                    </button>

                    <button
                      onClick={() => onViewPublicScoreboard(m.id)}
                      className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition text-[11px] whitespace-nowrap"
                    >
                      Scorecard
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {canManageMatch(m, user) && (
                      confirmDeleteId === m.id && canDeleteMatch(user) ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDeleteMatch(m)}
                            className="min-h-[36px] px-2.5 py-1 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-[11px] transition whitespace-nowrap"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[36px] px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-[11px] transition whitespace-nowrap"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setEditingMatch(m)}
                            className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 hover:text-white font-bold text-[11px] transition flex items-center gap-1 whitespace-nowrap"
                            title="Update Match"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          {canDeleteMatch(user) && (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(m.id)}
                              className="min-h-[36px] min-w-[36px] p-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-300 hover:text-rose-100 transition flex items-center justify-center"
                              title="Delete Match (App Admin Only)"
                              aria-label="Delete Match"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      )
                    )}
                    <button
                      onClick={() => handleCopyLink(m.id)}
                      className="min-h-[36px] min-w-[36px] p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition flex items-center justify-center"
                      title="Copy Public Share Link"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                    {copiedId === m.id && (
                      <span className="text-[10px] text-emerald-400 font-bold">Copied!</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <EditMatchModal
        match={editingMatch}
        user={user}
        onClose={() => setEditingMatch(null)}
        onSaved={() => {
          refreshMatches();
          showFeedback('ok', 'Match updated successfully.');
        }}
      />
    </div>
  );
};
