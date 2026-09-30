import React, { useState } from 'react';
import {
  LayoutDashboard,
  Radio,
  Trophy,
  Building,
  Tv,
  Terminal,
  MoreHorizontal,
  Users,
  CalendarDays,
  Sparkles,
  Palette,
  X,
  Target,
  FileText,
  Activity,
  ChevronRight,
} from 'lucide-react';
import { UserAccount } from '../types';
import { canAccessBroadcast, canAccessAiCommand, canManageThemes } from '../utils/rbac';

export type NavTab =
  | 'dashboard'
  | 'workspace'
  | 'home'
  | 'matches'
  | 'live_match'
  | 'competitions'
  | 'tournaments'
  | 'boards'
  | 'board_dashboard'
  | 'broadcast'
  | 'broadcast_center'
  | 'ai_command'
  | 'ai_command_center'
  | 'players'
  | 'sessions'
  | 'plans'
  | 'ai_coach'
  | 'public_scoreboard';

export type MainTab = NavTab;

interface BottomNavProps {
  user: UserAccount | null;
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onOpenThemeManager?: () => void;
  flawsCount?: number;
  unreadCount?: number;
  pendingTargetsCount?: number;
  todaySessionsCount?: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  user,
  activeTab,
  onTabChange,
  onOpenThemeManager,
  todaySessionsCount = 0,
}) => {
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  const hasBroadcastAccess = canAccessBroadcast(user);
  const hasAiAccess = canAccessAiCommand(user);
  const hasThemeAccess = canManageThemes(user);

  // Active state matching
  const isHomeActive = activeTab === 'home' || activeTab === 'workspace' || activeTab === 'dashboard';
  const isMatchesActive = activeTab === 'matches' || activeTab === 'live_match';
  const isCompetitionsActive = activeTab === 'competitions' || activeTab === 'tournaments';
  const isBoardsActive = activeTab === 'boards' || activeTab === 'board_dashboard';
  const isBroadcastActive = activeTab === 'broadcast' || activeTab === 'broadcast_center';
  const isAiActive = activeTab === 'ai_command' || activeTab === 'ai_command_center';

  return (
    <>
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-slate-900/95 backdrop-blur-lg border-t border-emerald-950 px-2 py-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-2xl transition-all duration-200">
        <div className="max-w-lg mx-auto grid grid-cols-6 gap-1">
          {/* 1. Home */}
          <button
            onClick={() => onTabChange('workspace')}
            className={`flex flex-col items-center justify-center py-1 rounded-xl transition-all ${
              isHomeActive
                ? 'text-emerald-400 font-bold bg-emerald-950/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
            }`}
          >
            <LayoutDashboard className={`w-4 h-4 transition-transform ${isHomeActive ? 'scale-110 text-emerald-400' : ''}`} />
            <span className="text-[10px] mt-0.5 tracking-tight">Home</span>
            {isHomeActive && <div className="w-3 h-0.5 bg-emerald-400 rounded-full mt-0.5" />}
          </button>

          {/* 2. Matches */}
          <button
            onClick={() => onTabChange('live_match')}
            className={`relative flex flex-col items-center justify-center py-1 rounded-xl transition-all ${
              isMatchesActive
                ? 'text-red-400 font-bold bg-red-950/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
            }`}
          >
            <div className="relative">
              <Radio className={`w-4 h-4 transition-transform ${isMatchesActive ? 'scale-110 text-red-400' : ''}`} />
              <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-red-500 rounded-full animate-ping" />
            </div>
            <span className="text-[10px] mt-0.5 tracking-tight">Matches</span>
            {isMatchesActive && <div className="w-3 h-0.5 bg-red-400 rounded-full mt-0.5" />}
          </button>

          {/* 3. Competitions */}
          <button
            onClick={() => onTabChange('tournaments')}
            className={`flex flex-col items-center justify-center py-1 rounded-xl transition-all ${
              isCompetitionsActive
                ? 'text-amber-400 font-bold bg-amber-950/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
            }`}
          >
            <Trophy className={`w-4 h-4 transition-transform ${isCompetitionsActive ? 'scale-110 text-amber-400' : ''}`} />
            <span className="text-[10px] mt-0.5 tracking-tight">Leagues</span>
            {isCompetitionsActive && <div className="w-3 h-0.5 bg-amber-400 rounded-full mt-0.5" />}
          </button>

          {/* 4. Boards */}
          <button
            onClick={() => onTabChange('boards')}
            className={`flex flex-col items-center justify-center py-1 rounded-xl transition-all ${
              isBoardsActive
                ? 'text-emerald-400 font-bold bg-emerald-950/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
            }`}
          >
            <Building className={`w-4 h-4 transition-transform ${isBoardsActive ? 'scale-110 text-emerald-400' : ''}`} />
            <span className="text-[10px] mt-0.5 tracking-tight">Boards</span>
            {isBoardsActive && <div className="w-3 h-0.5 bg-emerald-400 rounded-full mt-0.5" />}
          </button>

          {/* 5. Broadcast (If authorized) OR AI Command */}
          {hasBroadcastAccess ? (
            <button
              onClick={() => onTabChange('broadcast_center')}
              className={`flex flex-col items-center justify-center py-1 rounded-xl transition-all ${
                isBroadcastActive
                  ? 'text-rose-400 font-bold bg-rose-950/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              <Tv className={`w-4 h-4 transition-transform ${isBroadcastActive ? 'scale-110 text-rose-400' : ''}`} />
              <span className="text-[10px] mt-0.5 tracking-tight">Broadcast</span>
              {isBroadcastActive && <div className="w-3 h-0.5 bg-rose-400 rounded-full mt-0.5" />}
            </button>
          ) : (
            <button
              onClick={() => onTabChange('ai_command_center')}
              className={`flex flex-col items-center justify-center py-1 rounded-xl transition-all ${
                isAiActive
                  ? 'text-cyan-400 font-bold bg-cyan-950/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              <Terminal className={`w-4 h-4 transition-transform ${isAiActive ? 'scale-110 text-cyan-400' : ''}`} />
              <span className="text-[10px] mt-0.5 tracking-tight">AI Bot</span>
              {isAiActive && <div className="w-3 h-0.5 bg-cyan-400 rounded-full mt-0.5" />}
            </button>
          )}

          {/* 6. More (Opens drawer with Academy, Themes, etc.) */}
          <button
            onClick={() => setIsMoreOpen(true)}
            className="flex flex-col items-center justify-center py-1 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 transition-all"
          >
            <MoreHorizontal className="w-4 h-4" />
            <span className="text-[10px] mt-0.5 tracking-tight">More</span>
          </button>
        </div>
      </nav>

      {/* Mobile "More" Drawer Sheet */}
      {isMoreOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150">
          <div
            className="fixed inset-0"
            onClick={() => setIsMoreOpen(false)}
          />

          <div className="relative w-full max-w-lg bg-slate-900 border-t border-slate-700 rounded-t-3xl shadow-2xl p-4 z-10 space-y-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <MoreHorizontal className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-white">More Modules &amp; Controls</h3>
              </div>
              <button
                onClick={() => setIsMoreOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              {/* AI Command Center (if not in primary 5) */}
              {hasBroadcastAccess && hasAiAccess && (
                <button
                  onClick={() => {
                    setIsMoreOpen(false);
                    onTabChange('ai_command_center');
                  }}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-800/80 hover:bg-cyan-950/40 border border-slate-700/60 text-left text-white"
                >
                  <Terminal className="w-4 h-4 text-cyan-400 shrink-0" />
                  <div>
                    <div className="font-semibold">AI Command</div>
                    <div className="text-[10px] text-slate-400">Natural language</div>
                  </div>
                </button>
              )}

              {/* Academy Players */}
              <button
                onClick={() => {
                  setIsMoreOpen(false);
                  onTabChange('players');
                }}
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-800/80 hover:bg-blue-950/40 border border-slate-700/60 text-left text-white"
              >
                <Users className="w-4 h-4 text-blue-400 shrink-0" />
                <div>
                  <div className="font-semibold">Academy Players</div>
                  <div className="text-[10px] text-slate-400">Rosters &amp; stats</div>
                </div>
              </button>

              {/* Practice Sessions */}
              <button
                onClick={() => {
                  setIsMoreOpen(false);
                  onTabChange('sessions');
                }}
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-800/80 hover:bg-emerald-950/40 border border-slate-700/60 text-left text-white"
              >
                <CalendarDays className="w-4 h-4 text-emerald-400 shrink-0" />
                <div>
                  <div className="font-semibold">Practice Sessions</div>
                  <div className="text-[10px] text-slate-400">{todaySessionsCount} scheduled</div>
                </div>
              </button>

              {/* Targets & Flaw Correction */}
              <button
                onClick={() => {
                  setIsMoreOpen(false);
                  onTabChange('plans');
                }}
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-800/80 hover:bg-amber-950/40 border border-slate-700/60 text-left text-white"
              >
                <Target className="w-4 h-4 text-amber-400 shrink-0" />
                <div>
                  <div className="font-semibold">Targets &amp; Plans</div>
                  <div className="text-[10px] text-slate-400">Coaching drills</div>
                </div>
              </button>

              {/* AI Biomechanical Coach */}
              <button
                onClick={() => {
                  setIsMoreOpen(false);
                  onTabChange('ai_coach');
                }}
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-800/80 hover:bg-purple-950/40 border border-slate-700/60 text-left text-white"
              >
                <Sparkles className="w-4 h-4 text-purple-400 shrink-0" />
                <div>
                  <div className="font-semibold">AI Coach</div>
                  <div className="text-[10px] text-slate-400">Technique drills</div>
                </div>
              </button>

              {/* Global Theme Manager (if Admin) */}
              {hasThemeAccess && onOpenThemeManager && (
                <button
                  onClick={() => {
                    setIsMoreOpen(false);
                    onOpenThemeManager();
                  }}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-800/80 hover:bg-purple-950/40 border border-slate-700/60 text-left text-white col-span-2"
                >
                  <Palette className="w-4 h-4 text-purple-400 shrink-0" />
                  <div>
                    <div className="font-semibold">Admin Theme Manager</div>
                    <div className="text-[10px] text-slate-400">Switch 6 global themes (Premium Dark, Clean Light, etc.)</div>
                  </div>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
