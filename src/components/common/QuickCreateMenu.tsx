import React, { useState, useRef, useEffect } from 'react';
import { Plus, Play, Trophy, Layers, Users, Building, UserPlus, ChevronDown } from 'lucide-react';
import { UserAccount } from '../../types';
import { appFunctionsService } from '../../services/appFunctionsService';
import { canManageBoards, canManageBoardPlayers } from '../../utils/rbac';

interface QuickCreateMenuProps {
  user: UserAccount | null;
  onOpenCreateMatch: () => void;
  onOpenCreateTournament: () => void;
  onOpenCreateLeague: () => void;
  onOpenRegisterTeam: () => void;
  onOpenCreateBoard?: () => void;
  onOpenNewPlayer?: () => void;
  className?: string;
}

export const QuickCreateMenu: React.FC<QuickCreateMenuProps> = ({
  user,
  onOpenCreateMatch,
  onOpenCreateTournament,
  onOpenCreateLeague,
  onOpenRegisterTeam,
  onOpenCreateBoard,
  onOpenNewPlayer,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [, setFnRevision] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsub = appFunctionsService.subscribe(() => setFnRevision((v) => v + 1));
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      unsub();
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const isBoardAdmin = canManageBoards(user);
  const canEnrollPlayers = canManageBoardPlayers(user);
  const isTargetActive = (t: string) => appFunctionsService.isTargetEnabled(t).allowed;

  return (
    <div className={`relative inline-block ${className}`} ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition flex items-center gap-1.5 shadow-md shadow-cyan-500/20 active:scale-95 shrink-0"
        title="Quick Create Action"
      >
        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
        <span className="hidden sm:inline">CREATE</span>
        <ChevronDown className="w-3 h-3 opacity-70" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 max-w-[calc(100vw-24px)] max-h-[75dvh] overflow-y-auto bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100 space-y-1">
          <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Quick Actions
          </div>

          {isTargetActive('live_match') && (
            <button
              onClick={() => {
                setIsOpen(false);
                onOpenCreateMatch();
              }}
              className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 transition"
            >
              <div className="p-1 rounded-lg bg-red-500/20 text-red-400">
                <Play className="w-3.5 h-3.5 fill-current" />
              </div>
              <div>
                <div className="text-white">Start / Create Match</div>
                <div className="text-[10px] text-slate-400 font-normal">Live ball-by-ball score</div>
              </div>
            </button>
          )}

          {isTargetActive('tournaments') && (
            <button
              onClick={() => {
                setIsOpen(false);
                onOpenCreateTournament();
              }}
              className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 transition"
            >
              <div className="p-1 rounded-lg bg-amber-500/20 text-amber-400">
                <Trophy className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-white">Create Tournament</div>
                <div className="text-[10px] text-slate-400 font-normal">Pools &amp; NRR tables</div>
              </div>
            </button>
          )}

          {isTargetActive('tournaments') && (
            <button
              onClick={() => {
                setIsOpen(false);
                onOpenCreateLeague();
              }}
              className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 transition"
            >
              <div className="p-1 rounded-lg bg-blue-500/20 text-blue-400">
                <Layers className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-white">Create League</div>
                <div className="text-[10px] text-slate-400 font-normal">Season fixtures</div>
              </div>
            </button>
          )}

          {isTargetActive('modal:register_team') && (
            <button
              onClick={() => {
                setIsOpen(false);
                onOpenRegisterTeam();
              }}
              className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 transition"
            >
              <div className="p-1 rounded-lg bg-emerald-500/20 text-emerald-400">
                <Users className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-white">Register Team</div>
                <div className="text-[10px] text-slate-400 font-normal">Squad roster</div>
              </div>
            </button>
          )}

          {isBoardAdmin && onOpenCreateBoard && isTargetActive('boards') && (
            <button
              onClick={() => {
                setIsOpen(false);
                onOpenCreateBoard();
              }}
              className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 transition border-t border-slate-800"
            >
              <div className="p-1 rounded-lg bg-purple-500/20 text-purple-400">
                <Building className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-white">Charter Board</div>
                <div className="text-[10px] text-slate-400 font-normal">District / Zone board</div>
              </div>
            </button>
          )}

          {canEnrollPlayers && onOpenNewPlayer && isTargetActive('players') && (
            <button
              onClick={() => {
                setIsOpen(false);
                onOpenNewPlayer();
              }}
              className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 transition"
            >
              <div className="p-1 rounded-lg bg-cyan-500/20 text-cyan-400">
                <UserPlus className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-white">Register Player</div>
                <div className="text-[10px] text-slate-400 font-normal">Academy trainee profile</div>
              </div>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
