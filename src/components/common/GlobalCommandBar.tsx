import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Command,
  Radio,
  Trophy,
  Building,
  Users,
  User,
  Plus,
  Tv,
  Terminal,
  Palette,
  X,
  ArrowRight,
  Shield,
} from 'lucide-react';
import { UserAccount, Player } from '../../types';
import { cricketEngine } from '../../services/cricketEngine';
import { boardService } from '../../services/boardService';
import { db } from '../../services/db';
import { canAccessBroadcast, canAccessAiCommand, canManageThemes } from '../../utils/rbac';
import { useBroadcastAccess } from '../../hooks/useBroadcastAccess';

interface GlobalCommandBarProps {
  user: UserAccount | null;
  onSelectMatch: (matchId: string) => void;
  onSelectTournament: (tournamentId: string) => void;
  onSelectBoard: (boardId: string) => void;
  onSelectPlayer: (playerId: string) => void;
  onOpenCreateMatch?: () => void;
  onOpenCreateTournament?: () => void;
  onOpenBroadcast?: () => void;
  onOpenAiCommand?: () => void;
  onOpenThemeManager?: () => void;
  className?: string;
}

export const GlobalCommandBar: React.FC<GlobalCommandBarProps> = ({
  user,
  onSelectMatch,
  onSelectTournament,
  onSelectBoard,
  onSelectPlayer,
  onOpenCreateMatch,
  onOpenCreateTournament,
  onOpenBroadcast,
  onOpenAiCommand,
  onOpenThemeManager,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut Ctrl+K / Cmd+K to open
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  const matches = cricketEngine.getMatches();
  const tournaments = cricketEngine.getTournaments();
  const boards = boardService.getAllBoards();
  const teams = cricketEngine.getTeams();

  // Unified directory of both Board registered players and Academy players
  const allPlayers: Player[] = (() => {
    const map = new Map<string, Player>();
    boardService.getAllPlayers().forEach((p) => {
      if (p && p.id) map.set(p.id, p);
    });
    (db.getState().players || []).forEach((p) => {
      if (p && p.id && !map.has(p.id)) map.set(p.id, p);
    });
    return Array.from(map.values());
  })();

  const cleanQuery = query.trim().toLowerCase();

  // Search results filtered by RBAC
  const filteredMatches = cleanQuery
    ? matches
        .filter((m) => {
          const matchTitle = (m.matchTitle || `${m.teamA?.teamName} vs ${m.teamB?.teamName}`).toLowerCase();
          const venue = (m.venue || '').toLowerCase();
          return matchTitle.includes(cleanQuery) || venue.includes(cleanQuery);
        })
        .slice(0, 4)
    : [];

  const filteredTournaments = cleanQuery
    ? tournaments
        .filter((t) => (t.name || '').toLowerCase().includes(cleanQuery))
        .slice(0, 3)
    : [];

  const filteredBoards = cleanQuery
    ? boards
        .filter(
          (b) =>
            (b.name || '').toLowerCase().includes(cleanQuery) ||
            (b.region || '').toLowerCase().includes(cleanQuery) ||
            (b.city || '').toLowerCase().includes(cleanQuery) ||
            (b.country || '').toLowerCase().includes(cleanQuery)
        )
        .slice(0, 3)
    : [];

  const filteredPlayers = cleanQuery
    ? allPlayers
        .filter((p) => {
          const name = (p.name || '').toLowerCase();
          const regNo = (p.registrationNumber || '').toLowerCase();
          const pId = (p.id || '').toLowerCase();
          const role = (p.primaryRole || '').toLowerCase();
          const father = (p.fatherName || p.guardianName || '').toLowerCase();
          const team = p.teamId ? (boardService.getTeamById(p.teamId)?.name || '').toLowerCase() : '';
          return (
            name.includes(cleanQuery) ||
            regNo.includes(cleanQuery) ||
            pId.includes(cleanQuery) ||
            role.includes(cleanQuery) ||
            father.includes(cleanQuery) ||
            team.includes(cleanQuery)
          );
        })
        .slice(0, 6)
    : [];

  const hasResults =
    filteredMatches.length > 0 ||
    filteredTournaments.length > 0 ||
    filteredBoards.length > 0 ||
    filteredPlayers.length > 0;

  const broadcastAccess = useBroadcastAccess(user);
  const hasBroadcastAccess = canAccessBroadcast(user) || broadcastAccess.hasActiveAccess;
  const hasAiAccess = canAccessAiCommand(user);
  const hasThemeAccess = canManageThemes(user);

  return (
    <>
      {/* Compact Trigger Button in Top Nav */}
      <button
        onClick={() => setIsOpen(true)}
        className={`min-h-[38px] flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/70 text-slate-400 hover:text-slate-200 text-xs transition shadow-sm shrink-0 ${className}`}
        title="Search matches, tournaments, boards, players (Ctrl+K)"
      >
        <Search className="w-3.5 h-3.5 text-emerald-400" />
        <span className="hidden sm:inline text-[11px]">Search CricSphere...</span>
        <kbd className="hidden md:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] text-slate-400 font-mono">
          <Command className="w-2.5 h-2.5" /> K
        </kbd>
      </button>

      {/* Modal Overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-14 sm:pt-20 px-3 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150">
          <div
            className="fixed inset-0"
            onClick={() => setIsOpen(false)}
          />

          <div className="relative w-full max-w-2xl bg-slate-900 border border-emerald-500/30 rounded-2xl shadow-2xl overflow-hidden z-10 flex flex-col max-h-[80vh]">
            {/* Input Header */}
            <div className="flex items-center gap-3 p-3.5 border-b border-slate-800 bg-slate-950/60">
              <Search className="w-5 h-5 text-emerald-400 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search matches, tournaments, boards, players, or quick actions..."
                className="w-full bg-transparent border-none text-white text-sm focus:outline-none placeholder:text-slate-500"
              />
              {query && (
                <button
                  onClick={() => setQuery('')}
                  className="p-1 rounded-lg text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <kbd className="text-[10px] px-2 py-1 rounded bg-slate-800 border border-slate-700 text-slate-400 font-mono shrink-0">
                ESC
              </kbd>
            </div>

            {/* Results / Suggestions Container */}
            <div className="overflow-y-auto p-3 space-y-4">
              {/* Quick Actions Shortcuts */}
              {!cleanQuery && (
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 mb-1.5">
                    Quick Actions
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {onOpenCreateMatch && (
                      <button
                        onClick={() => {
                          setIsOpen(false);
                          onOpenCreateMatch();
                        }}
                        className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-800/60 hover:bg-emerald-950/40 hover:border-emerald-500/40 border border-slate-800 text-left text-xs transition"
                      >
                        <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                          <Plus className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-semibold text-white">Create Match</div>
                          <div className="text-[10px] text-slate-400">Configure squad, toss & live scoring</div>
                        </div>
                      </button>
                    )}

                    {onOpenCreateTournament && (
                      <button
                        onClick={() => {
                          setIsOpen(false);
                          onOpenCreateTournament();
                        }}
                        className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-800/60 hover:bg-amber-950/40 hover:border-amber-500/40 border border-slate-800 text-left text-xs transition"
                      >
                        <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                          <Trophy className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-semibold text-white">Create Tournament</div>
                          <div className="text-[10px] text-slate-400">Formulas 1-3, pools & brackets</div>
                        </div>
                      </button>
                    )}

                    {hasBroadcastAccess && onOpenBroadcast && (
                      <button
                        onClick={() => {
                          setIsOpen(false);
                          onOpenBroadcast();
                        }}
                        className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-800/60 hover:bg-rose-950/40 hover:border-rose-500/40 border border-slate-800 text-left text-xs transition"
                      >
                        <div className="w-7 h-7 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                          <Tv className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-semibold text-white">Live Broadcast Suite</div>
                          <div className="text-[10px] text-slate-400">OBS/vMix graphics director</div>
                        </div>
                      </button>
                    )}

                    {hasAiAccess && onOpenAiCommand && (
                      <button
                        onClick={() => {
                          setIsOpen(false);
                          onOpenAiCommand();
                        }}
                        className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-800/60 hover:bg-cyan-950/40 hover:border-cyan-500/40 border border-slate-800 text-left text-xs transition"
                      >
                        <div className="w-7 h-7 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0">
                          <Terminal className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-semibold text-white">AI Command Center</div>
                          <div className="text-[10px] text-slate-400">Natural language cricket assistant</div>
                        </div>
                      </button>
                    )}

                    {hasThemeAccess && onOpenThemeManager && (
                      <button
                        onClick={() => {
                          setIsOpen(false);
                          onOpenThemeManager();
                        }}
                        className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-800/60 hover:bg-purple-950/40 hover:border-purple-500/40 border border-slate-800 text-left text-xs transition sm:col-span-2"
                      >
                        <div className="w-7 h-7 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
                          <Palette className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-semibold text-white">Admin Theme Manager</div>
                          <div className="text-[10px] text-slate-400">Switch 6 global themes (Premium Dark, Clean Light, etc.)</div>
                        </div>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Dynamic Matches Results */}
              {filteredMatches.length > 0 && (
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 mb-1.5 flex items-center gap-1.5">
                    <Radio className="w-3 h-3 text-red-400" /> Matches
                  </div>
                  <div className="space-y-1">
                    {filteredMatches.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => {
                          setIsOpen(false);
                          onSelectMatch(m.id);
                        }}
                        className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-slate-800 border border-transparent hover:border-slate-700 text-left text-xs transition"
                      >
                        <div className="flex items-center gap-2">
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                            m.status === 'Live' ? 'bg-red-950 text-red-400 border border-red-800' : 'bg-slate-800 text-slate-300'
                          }`}>
                            {m.status || 'Match'}
                          </span>
                          <span className="font-semibold text-white">
                            {m.matchTitle || `${m.teamA?.teamName} vs ${m.teamB?.teamName}`}
                          </span>
                          {m.venue && (
                            <span className="text-[11px] text-slate-500 hidden sm:inline">• {m.venue}</span>
                          )}
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Dynamic Tournaments Results */}
              {filteredTournaments.length > 0 && (
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 mb-1.5 flex items-center gap-1.5">
                    <Trophy className="w-3 h-3 text-amber-400" /> Competitions
                  </div>
                  <div className="space-y-1">
                    {filteredTournaments.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => {
                          setIsOpen(false);
                          onSelectTournament(t.id);
                        }}
                        className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-slate-800 border border-transparent hover:border-slate-700 text-left text-xs transition"
                      >
                        <div className="flex items-center gap-2">
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-950 text-amber-400 border border-amber-800">
                            Tournament
                          </span>
                          <span className="font-semibold text-white">{t.name}</span>
                          {t.format && (
                            <span className="text-[10px] text-slate-400 hidden sm:inline">({t.format})</span>
                          )}
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Dynamic Boards Results */}
              {filteredBoards.length > 0 && (
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 mb-1.5 flex items-center gap-1.5">
                    <Building className="w-3 h-3 text-emerald-400" /> Cricket Boards
                  </div>
                  <div className="space-y-1">
                    {filteredBoards.map((b) => (
                      <button
                        key={b.id}
                        onClick={() => {
                          setIsOpen(false);
                          onSelectBoard(b.id);
                        }}
                        className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-slate-800 border border-transparent hover:border-slate-700 text-left text-xs transition"
                      >
                        <div className="flex items-center gap-2">
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-950 text-emerald-400 border border-emerald-800">
                            Board
                          </span>
                          <span className="font-semibold text-white">{b.name}</span>
                          <span className="text-[11px] text-slate-500 hidden sm:inline">
                            • {b.city ? `${b.city}, ` : ''}{b.region || b.country}
                          </span>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Dynamic Players Results */}
              {filteredPlayers.length > 0 && (
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 mb-1.5 flex items-center gap-1.5">
                    <User className="w-3 h-3 text-blue-400" /> Players ({filteredPlayers.length})
                  </div>
                  <div className="space-y-1">
                    {filteredPlayers.map((p) => {
                      const pTeam = p.teamId ? boardService.getTeamById(p.teamId) : undefined;
                      return (
                        <button
                          key={p.id}
                          onClick={() => {
                            setIsOpen(false);
                            onSelectPlayer(p.id);
                          }}
                          className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-slate-800 border border-transparent hover:border-slate-700 text-left text-xs transition group"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {p.photoUrl ? (
                              <img
                                src={p.photoUrl}
                                alt={p.name}
                                className="w-7 h-7 rounded-full object-cover border border-emerald-500/40 shrink-0"
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                                }}
                              />
                            ) : (
                              <div className="w-7 h-7 rounded-full bg-blue-900/60 text-blue-300 font-bold text-[10px] flex items-center justify-center shrink-0 border border-blue-700/40">
                                {p.name.charAt(0)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-semibold text-white group-hover:text-emerald-300 transition truncate">
                                  {p.name}
                                </span>
                                {p.registrationNumber && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800/60 font-mono font-semibold">
                                    {p.registrationNumber}
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate flex items-center gap-1.5 flex-wrap">
                                <span>{p.primaryRole || 'Player'}</span>
                                {pTeam && (
                                  <>
                                    <span>•</span>
                                    <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
                                      <Shield className="w-2.5 h-2.5 shrink-0" />
                                      {pTeam.name}
                                    </span>
                                  </>
                                )}
                                <span>•</span>
                                <span className="font-mono text-[9px] text-slate-400">ID: {p.id}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[10px] text-emerald-400 font-semibold opacity-0 group-hover:opacity-100 transition hidden sm:inline">
                              View Profile & Stats
                            </span>
                            <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-emerald-400 transition" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {cleanQuery && !hasResults && (
                <div className="py-8 text-center text-slate-400 text-xs">
                  No matching matches, tournaments, boards, or players found for &quot;{query}&quot;.
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-2.5 border-t border-slate-800 bg-slate-950/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>RBAC-Protected Search</span>
              <span>Use ↑↓ to navigate, ESC to close</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
