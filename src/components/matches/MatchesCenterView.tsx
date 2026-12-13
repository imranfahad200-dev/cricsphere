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
} from 'lucide-react';
import { Back3DButton } from '../common/Back3DButton';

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

  const refreshMatches = () => {
    setMatches(cricketEngine.getMatches());
  };

  useEffect(() => {
    refreshMatches();
    const unsub = cricketEngine.subscribe(refreshMatches);
    return () => unsub();
  }, []);

  const handleCopyLink = (mId: string) => {
    const url = `${window.location.origin}${window.location.pathname}?view=live_match&matchId=${mId}&public=true`;
    navigator.clipboard.writeText(url);
    setCopiedId(mId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Filter logic
  const filteredMatches = matches.filter((m) => {
    const isLive = m.status === 'Live' || m.status === 'Innings Break' || m.status === 'Toss';
    const isUpcoming = m.status === 'Fixture';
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
      if (!matchName.includes(q) && !venue.includes(q)) return false;
    }

    return true;
  });

  const liveCount = matches.filter((m) => m.status === 'Live' || m.status === 'Innings Break' || m.status === 'Toss').length;
  const upcomingCount = matches.filter((m) => m.status === 'Fixture').length;
  const completedCount = matches.filter((m) => m.status === 'Completed' || m.status === 'Abandoned').length;
  const myMatchesCount = user
    ? matches.filter((m) => m.createdBy === user.id || m.ownerId === user.id || (m as any).scorerId === user.id).length
    : 0;

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-5 space-y-5 sm:space-y-6">
      {/* Top Header & Fast Match Creation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          {onBack && <Back3DButton onClick={onBack} label="Back" />}
          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <Radio className="w-5 h-5 sm:w-6 sm:h-6 text-red-500 shrink-0" />
              <span className="truncate">Match Center</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Real-time live cricket fixtures, scoring consoles, and international scorecards
            </p>
          </div>
        </div>

        <button
          onClick={onOpenCreateMatch}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition flex items-center gap-2 shadow-lg shadow-cyan-500/20 self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Start / Create Match</span>
        </button>
      </div>

      {/* Primary Category Filter Tabs (Section 5) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none max-w-full pb-0.5 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('live')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'live'
                ? 'bg-red-950/80 text-red-300 border border-red-500/50 font-bold'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Radio className="w-3.5 h-3.5 text-red-400 shrink-0" />
            <span>Live Now</span>
            {liveCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-red-500 text-white font-mono">
                {liveCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('upcoming')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'upcoming'
                ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-500/50 font-bold'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Calendar className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span>Upcoming ({upcomingCount})</span>
          </button>

          <button
            onClick={() => setActiveTab('my_matches')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'my_matches'
                ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/50 font-bold'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>My Matches ({myMatchesCount})</span>
          </button>

          <button
            onClick={() => setActiveTab('completed')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'completed'
                ? 'bg-slate-800 text-white font-bold border border-slate-600'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Completed ({completedCount})</span>
          </button>
        </div>

        {/* Search & Format Chips */}
        <div className="flex items-center gap-2 w-full lg:w-auto">
          <div className="relative flex-1 min-w-0 sm:w-48">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search match / ground..."
              className="w-full min-h-[36px] bg-slate-900 border border-slate-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <select
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value)}
            className="min-h-[36px] bg-slate-900 border border-slate-700 text-slate-300 text-xs rounded-xl px-2.5 py-1.5 focus:outline-none focus:border-cyan-500 shrink-0"
          >
            <option value="ALL">All Formats</option>
            <option value="T20">T20</option>
            <option value="ODI">ODI</option>
            <option value="TEST">Test</option>
            <option value="100-BALL">100-Ball</option>
          </select>
        </div>
      </div>

      {/* Match Cards Grid */}
      {filteredMatches.length === 0 ? (
        <div className="text-center py-16 border border-dashed border-slate-800 rounded-2xl space-y-3">
          <Radio className="w-10 h-10 text-slate-600 mx-auto" />
          <div className="text-sm font-bold text-slate-300">No matches found in this view</div>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try adjusting your search criteria or create a new live match to begin scoring.
          </p>
          <button
            onClick={onOpenCreateMatch}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold text-xs transition inline-flex items-center gap-2 mt-2"
          >
            <Plus className="w-4 h-4" /> Create New Match
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredMatches.map((m) => {
            const inn1 = m.innings1 || (m as any).innings?.[0];
            const inn2 = m.innings2 || (m as any).innings?.[1];
            const isLive = m.status === 'Live' || m.status === 'Innings Break' || m.status === 'Toss';
            const isCompleted = m.status === 'Completed' || m.status === 'Abandoned';
            const resultSummary = m.result?.summaryText || (m as any).resultSummary;

            return (
              <div
                key={m.id}
                className={`rounded-2xl p-4 sm:p-5 border transition flex flex-col justify-between space-y-4 shadow-xl ${
                  isLive
                    ? 'bg-gradient-to-br from-slate-900 via-slate-900 to-red-950/20 border-red-500/40 ring-1 ring-red-500/20'
                    : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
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

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleCopyLink(m.id)}
                      className="min-h-[38px] min-w-[38px] p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition flex items-center justify-center"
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
    </div>
  );
};
