import React, { useState, useEffect } from 'react';
import { CricketBoard, UserAccount } from '../types';
import { boardService, BoardReachSummary } from '../services/boardService';
import { isAppAdmin } from '../utils/rbac';
import { CreateBoardModal } from './CreateBoardModal';
import { ShareBoardModal } from './ShareBoardModal';
import {
  Building,
  Plus,
  Search,
  MapPin,
  ChevronRight,
  Eye,
  Lock,
  Share2,
} from 'lucide-react';
import { Back3DButton } from './common/Back3DButton';

interface CricketBoardsViewProps {
  user: UserAccount | null;
  onSelectBoard: (boardId: string) => void;
  onCreateBoardClick?: () => void;
  onBack?: () => void;
}

export const CricketBoardsView: React.FC<CricketBoardsViewProps> = ({
  user,
  onSelectBoard,
  onBack,
}) => {
  const isUserAppAdmin = isAppAdmin(user);
  const [boards, setBoards] = useState<CricketBoard[]>(() => boardService.getAllBoards());
  const [reachSummaries, setReachSummaries] = useState<Record<string, BoardReachSummary>>({});
  const [activeTab, setActiveTab] = useState<'active' | 'all'>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('ALL');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [sharingBoard, setSharingBoard] = useState<CricketBoard | null>(null);

  useEffect(() => {
    const unsub = boardService.subscribe(() => {
      setBoards(boardService.getAllBoards());
    });
    boardService.fetchAllBoardsReachSummary().then((summaries) => {
      setReachSummaries(summaries);
    });
    return unsub;
  }, []);

  const activeBoards = boards.filter((b) => b.status === 'ACTIVE');

  const baseList = isUserAppAdmin ? (activeTab === 'active' ? activeBoards : boards) : activeBoards;

  const displayedBoards = baseList.filter((b) => {
    if (countryFilter !== 'ALL' && b.country !== countryFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        b.name.toLowerCase().includes(q) ||
        b.city.toLowerCase().includes(q) ||
        b.region.toLowerCase().includes(q) ||
        b.registrationNumber.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const allCountries = Array.from(new Set(boards.map((b) => b.country)));

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-12 animate-in fade-in duration-200">
      {onBack && (
        <div className="flex items-center">
          <Back3DButton onClick={onBack} label="Back" />
        </div>
      )}
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 border border-emerald-500/30 p-5 sm:p-8 shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-3">
              <Building className="w-3.5 h-3.5 shrink-0" />
              <span>Cricket Boards & Governing Authorities</span>
            </div>
            <h1 className="text-xl sm:text-3xl font-black text-white tracking-tight">
              {isUserAppAdmin ? 'Cricket Boards Management' : 'Official Cricket Boards'}
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed">
              {isUserAppAdmin
                ? 'App Admin Governance: manage affiliated cricket boards, team registrations, official players, and competitions.'
                : 'Browse official cricket boards, sanctioned teams, registered players, schedules, and points standings.'}
            </p>
          </div>

          {isUserAppAdmin ? (
            <button
              onClick={() => setIsCreateOpen(true)}
              className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all shrink-0 self-start md:self-auto"
            >
              <Plus className="w-5 h-5" />
              <span>Establish Board</span>
            </button>
          ) : (
            <div className="px-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 flex items-center gap-2 shrink-0 self-start md:self-auto">
              <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <div className="font-bold text-white">View-Only Access</div>
                <div className="text-[11px] text-slate-400">Controlled by App Admin</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Navigation Controls & Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-900 p-3.5 sm:p-4 rounded-2xl border border-slate-800">
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none max-w-full">
          <button
            onClick={() => setActiveTab('active')}
            className={`min-h-[38px] px-4 py-2 rounded-xl text-xs font-black tracking-wider transition-all whitespace-nowrap shrink-0 ${
              activeTab === 'active'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            Active Boards ({activeBoards.length})
          </button>
          {isUserAppAdmin && (
            <button
              onClick={() => setActiveTab('all')}
              className={`min-h-[38px] px-4 py-2 rounded-xl text-xs font-black tracking-wider transition-all whitespace-nowrap shrink-0 ${
                activeTab === 'all'
                  ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              All Cricket Boards ({boards.length})
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          {/* Search */}
          <div className="relative flex-1 min-w-0 sm:w-52">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search board, city, reg..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[36px] pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-750 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Country filter */}
          {allCountries.length > 1 && (
            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="min-h-[36px] px-3 py-1.5 bg-slate-950 border border-slate-750 rounded-xl text-xs text-slate-300 focus:outline-none focus:border-emerald-500 shrink-0"
            >
              <option value="ALL">All Countries</option>
              {allCountries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Boards Grid */}
      {displayedBoards.length === 0 ? (
        <div className="p-12 text-center bg-slate-900 border border-slate-800 rounded-3xl space-y-4">
          <Building className="w-12 h-12 text-slate-500 mx-auto" />
          <h3 className="text-lg font-bold text-white">No Cricket Boards Found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            {isUserAppAdmin
              ? 'Establish a regional or district Cricket Board to register affiliated teams, manage player rosters, and sanction competitions.'
              : 'No active Cricket Boards matched your search criteria.'}
          </p>
          {isUserAppAdmin && (
            <button
              onClick={() => setIsCreateOpen(true)}
              className="px-5 py-2.5 bg-emerald-500 text-slate-950 font-black text-xs rounded-xl shadow-md"
            >
              + Establish Cricket Board
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {displayedBoards.map((board) => {
            const boardTeams = boardService.getTeamsByBoardId(board.id);
            const activeTeams = boardTeams.filter((t) => t.status === 'ACTIVE');
            const boardPlayers = boardService.getPlayersByBoardId(board.id);
            const reach = reachSummaries[board.id];

            return (
              <div
                key={board.id}
                onClick={() => onSelectBoard(board.id)}
                className="bg-slate-900 border border-slate-800 hover:border-emerald-500/50 rounded-3xl p-4 sm:p-6 transition-all cursor-pointer group shadow-lg flex flex-col justify-between min-w-0"
              >
                <div className="min-w-0">
                  {/* Top Bar */}
                  <div className="flex items-start justify-between gap-3 sm:gap-4 mb-4">
                    <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
                      <img
                        src={board.logo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200&auto=format&fit=crop&q=80'}
                        alt={board.name}
                        className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover border border-emerald-500/30 group-hover:scale-105 transition-transform shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-0.5">
                          <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 truncate max-w-full">
                            {board.registrationNumber}
                          </span>
                          <span
                            className={`text-[10px] font-black px-2 py-0.5 rounded uppercase shrink-0 ${
                              board.status === 'ACTIVE'
                                ? 'text-emerald-400 bg-emerald-500/15'
                                : 'text-rose-400 bg-rose-500/15'
                            }`}
                          >
                            {board.status}
                          </span>
                        </div>
                        <h3 className="text-base sm:text-lg font-black text-white group-hover:text-emerald-300 transition-colors leading-snug truncate">
                          {board.name}
                        </h3>
                        <span className="text-xs text-slate-400 flex items-center gap-1 mt-0.5 min-w-0">
                          <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span className="truncate">{board.city}, {board.region} • {board.country}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Description */}
                  {board.description && (
                    <p className="text-xs text-slate-400 line-clamp-2 mb-4 leading-relaxed">
                      {board.description}
                    </p>
                  )}

                  {/* Quick Info Stats */}
                  <div className="grid grid-cols-3 gap-2 bg-slate-950/70 p-3 rounded-2xl border border-slate-850 text-center">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Teams</span>
                      <strong className="text-sm font-black text-white font-mono tabular-nums">{boardTeams.length}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Active</span>
                      <strong className="text-sm font-black text-emerald-400 font-mono tabular-nums">{activeTeams.length}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Players</span>
                      <strong className="text-sm font-black text-teal-300 font-mono tabular-nums">{boardPlayers.length}</strong>
                    </div>
                  </div>
                </div>

                {/* Bottom Row */}
                <div className="pt-4 mt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-slate-400 min-w-0">
                    <span className="truncate">
                      Admin: <strong className="text-slate-200">{board.contactPerson}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono tabular-nums text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
                      <Eye className="w-3 h-3 shrink-0" />
                      {(reach?.totalViews ?? 0).toLocaleString()} views · {(reach?.uniqueViewers ?? 0).toLocaleString()} viewers
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSharingBoard(board);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-750 border border-slate-700 hover:border-emerald-500/40 text-slate-200 hover:text-emerald-300 font-bold text-[11px] flex items-center gap-1.5 transition-colors"
                      title="Share Cricket Board"
                    >
                      <Share2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Share</span>
                    </button>
                    <div className="flex items-center gap-1 text-emerald-400 font-bold group-hover:translate-x-1 transition-transform">
                      <span>{isUserAppAdmin ? 'Manage Board' : 'View Board'}</span>
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Share Single Board Modal (Available to all users) */}
      {sharingBoard && (
        <ShareBoardModal
          isOpen={Boolean(sharingBoard)}
          onClose={() => setSharingBoard(null)}
          board={sharingBoard}
          user={user}
        />
      )}

      {/* Modal to Create Board (App Admin Only) */}
      {isCreateOpen && isUserAppAdmin && (
        <CreateBoardModal
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
          user={user}
          onBoardCreated={(newBoard) => {
            setBoards(boardService.getAllBoards());
            onSelectBoard(newBoard.id);
          }}
        />
      )}
    </div>
  );
};

