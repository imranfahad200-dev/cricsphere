import React, { useState, useEffect } from 'react';
import { CricketBoard, UserAccount } from '../types';
import { boardService } from '../services/boardService';
import { isAppAdmin } from '../utils/rbac';
import { CreateBoardModal } from './CreateBoardModal';
import {
  Building,
  Shield,
  Plus,
  Search,
  MapPin,
  Users,
  ChevronRight,
  Globe,
  Award,
  Phone,
  Mail,
  Filter,
} from 'lucide-react';

interface CricketBoardsViewProps {
  user: UserAccount | null;
  onSelectBoard: (boardId: string) => void;
  onCreateBoardClick?: () => void;
}

export const CricketBoardsView: React.FC<CricketBoardsViewProps> = ({
  user,
  onSelectBoard,
}) => {
  const [boards, setBoards] = useState<CricketBoard[]>(() => boardService.getAllBoards());
  const [activeTab, setActiveTab] = useState<'my' | 'all'>('my');
  const [searchQuery, setSearchQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('ALL');
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  useEffect(() => {
    const unsub = boardService.subscribe(() => {
      setBoards(boardService.getAllBoards());
    });
    return unsub;
  }, []);

  const myBoards = boards.filter((b) => {
    if (!user) return true;
    return (
      b.ownerId === user.id ||
      b.createdBy === user.id ||
      b.ownerId === 'user-imran' ||
      user.role === 'admin' ||
      isAppAdmin(user)
    );
  });

  const displayedBoards = (activeTab === 'my' ? myBoards : boards).filter((b) => {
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
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 border border-emerald-500/30 p-6 sm:p-8 shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-3">
              <Building className="w-3.5 h-3.5" />
              <span>Cricket Boards & Governing Authorities</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Cricket Boards Management
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed">
              Affiliate cricket associations, regional governing bodies, club registrations, and official player licensing.
            </p>
          </div>

          <button
            onClick={() => setIsCreateOpen(true)}
            className="px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all shrink-0"
          >
            <Plus className="w-5 h-5" />
            <span>Establish Board</span>
          </button>
        </div>
      </div>

      {/* Navigation Controls: My Boards vs All Boards & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900 p-4 rounded-2xl border border-slate-800">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('my')}
            className={`px-4 py-2 rounded-xl text-xs font-black tracking-wider transition-all ${
              activeTab === 'my'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            My Boards ({myBoards.length})
          </button>
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 rounded-xl text-xs font-black tracking-wider transition-all ${
              activeTab === 'all'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            All Cricket Boards ({boards.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search */}
          <div className="relative min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search board, city, reg..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-750 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Country filter */}
          {allCountries.length > 1 && (
            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="px-3 py-1.5 bg-slate-950 border border-slate-750 rounded-xl text-xs text-slate-300 focus:outline-none focus:border-emerald-500"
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
            Establish a regional or district Cricket Board to register affiliated teams, manage player rosters, and sanction competitions.
          </p>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="px-5 py-2.5 bg-emerald-500 text-slate-950 font-black text-xs rounded-xl shadow-md"
          >
            + Establish Cricket Board
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {displayedBoards.map((board) => {
            const boardTeams = boardService.getTeamsByBoardId(board.id);
            const activeTeams = boardTeams.filter((t) => t.status === 'ACTIVE');
            const boardPlayers = boardService.getPlayersByBoardId(board.id);

            return (
              <div
                key={board.id}
                onClick={() => onSelectBoard(board.id)}
                className="bg-slate-900 border border-slate-800 hover:border-emerald-500/50 rounded-3xl p-6 transition-all cursor-pointer group shadow-lg flex flex-col justify-between"
              >
                <div>
                  {/* Top Bar */}
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div className="flex items-center gap-3.5">
                      <img
                        src={board.logo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200&auto=format&fit=crop&q=80'}
                        alt={board.name}
                        className="w-14 h-14 rounded-2xl object-cover border border-emerald-500/30 group-hover:scale-105 transition-transform"
                      />
                      <div>
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                            {board.registrationNumber}
                          </span>
                          <span
                            className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${
                              board.status === 'ACTIVE'
                                ? 'text-emerald-400 bg-emerald-500/15'
                                : 'text-rose-400 bg-rose-500/15'
                            }`}
                          >
                            {board.status}
                          </span>
                        </div>
                        <h3 className="text-lg font-black text-white group-hover:text-emerald-300 transition-colors leading-snug">
                          {board.name}
                        </h3>
                        <span className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                          {board.city}, {board.region} • {board.country}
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

                  {/* Quick Info Badges */}
                  <div className="grid grid-cols-3 gap-2 bg-slate-950/70 p-3 rounded-2xl border border-slate-850 text-center">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Teams</span>
                      <strong className="text-sm font-black text-white">{boardTeams.length}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Active</span>
                      <strong className="text-sm font-black text-emerald-400">{activeTeams.length}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Players</span>
                      <strong className="text-sm font-black text-teal-300">{boardPlayers.length}</strong>
                    </div>
                  </div>
                </div>

                {/* Bottom Row */}
                <div className="pt-4 mt-4 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <div className="text-slate-400">
                    Administrator: <strong className="text-slate-200">{board.contactPerson}</strong>
                  </div>
                  <div className="flex items-center gap-1 text-emerald-400 font-bold group-hover:translate-x-1 transition-transform">
                    <span>Board Dashboard</span>
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal to Create Board */}
      {isCreateOpen && (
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
