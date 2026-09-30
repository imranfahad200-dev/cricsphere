import React, { useState } from 'react';
import { UserRole, Player, UserAccount } from '../types';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { CricSphereLogo } from './CricSphereLogo';
import {
  Shield,
  Sparkles,
  Bell,
  Smartphone,
  UserCheck,
  ChevronDown,
  Wifi,
  WifiOff,
  CheckCircle2,
  Radio,
  Trophy,
  LogIn,
  LogOut,
  User,
  LayoutDashboard,
  RefreshCw,
  Building,
  Terminal,
} from 'lucide-react';

interface NavbarProps {
  user: UserAccount | null;
  currentRole?: UserRole;
  selectedPlayerId?: string;
  players?: Player[];
  unreadNotificationsCount: number;
  onOpenAuth: (mode?: 'login' | 'signup') => void;
  onLogout: () => void;
  onOpenDashboard: () => void;
  onOpenBoards?: () => void;
  onOpenAiCoach?: () => void;
  onOpenAiCommandCenter?: () => void;
  onOpenLiveMatch?: () => void;
  onOpenTournaments?: () => void;
  onOpenBroadcastCenter?: () => void;
  onOpenNotifications: () => void;
  onOpenAndroidGuide?: () => void;
  syncStatus?: 'SYNCED' | 'SYNCING' | 'OFFLINE';
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  selectedPlayerId,
  players = [],
  unreadNotificationsCount,
  onOpenAuth,
  onLogout,
  onOpenDashboard,
  onOpenBoards,
  onOpenAiCoach,
  onOpenAiCommandCenter,
  onOpenLiveMatch,
  onOpenTournaments,
  onOpenBroadcastCenter,
  onOpenNotifications,
  onOpenAndroidGuide,
  syncStatus = 'SYNCED',
}) => {
  const isOnline = useOnlineStatus();
  const [showUserMenu, setShowUserMenu] = useState(false);

  const getRoleBadge = () => {
    const role = user?.role || 'coach';
    switch (role) {
      case 'admin':
        return { label: 'Academy Director', color: 'bg-amber-500/20 text-amber-300 border-amber-500/40' };
      case 'coach':
        return { label: 'Head Coach', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' };
      case 'player':
        return { label: 'Player', color: 'bg-blue-500/20 text-blue-300 border-blue-500/40' };
      default:
        return { label: 'Member', color: 'bg-slate-700 text-slate-300 border-slate-600' };
    }
  };

  const badge = getRoleBadge();

  return (
    <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-emerald-900/40 px-3.5 py-2.5 shadow-lg">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
        {/* Brand & Monogram */}
        <div
          onClick={onOpenDashboard}
          className="flex items-center gap-2.5 cursor-pointer select-none"
        >
          <CricSphereLogo size={40} />
          <div className="flex flex-col justify-center">
            <h1 className="text-sm sm:text-base font-black tracking-wider text-slate-100 font-sans uppercase flex items-center leading-none">
              CRIC<span className="text-emerald-400">SPHERE</span>
            </h1>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Cloud Sync Status */}
          <div
            className={`hidden sm:flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium border ${
              !isOnline || syncStatus === 'OFFLINE'
                ? 'bg-amber-950/60 text-amber-400 border-amber-800/40 animate-pulse'
                : syncStatus === 'SYNCING'
                ? 'bg-blue-950/60 text-blue-400 border-blue-800/40'
                : 'bg-emerald-950/60 text-emerald-400 border-emerald-800/40'
            }`}
            title="Cloud & Offline Sync Engine"
          >
            {!isOnline ? (
              <>
                <WifiOff className="w-3 h-3" />
                <span>Offline</span>
              </>
            ) : syncStatus === 'SYNCING' ? (
              <>
                <RefreshCw className="w-3 h-3 animate-spin" />
                <span>Syncing...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3 h-3" />
                <span>Cloud Synced</span>
              </>
            )}
          </div>

          {/* Quick Hub Buttons */}
          <button
            onClick={onOpenDashboard}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition"
            title="My Matches & Tournaments Workspace"
          >
            <LayoutDashboard className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden md:inline">Workspace</span>
          </button>

          {onOpenBoards && (
            <button
              onClick={onOpenBoards}
              className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold flex items-center gap-1.5 transition"
              title="Cricket Boards & Affiliations"
            >
              <Building className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden md:inline">Cricket Boards</span>
            </button>
          )}

          {onOpenTournaments && (
            <button
              onClick={onOpenTournaments}
              className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center gap-1.5 transition"
              title="Tournaments & Points Table"
            >
              <Trophy className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Tournaments</span>
            </button>
          )}

          {onOpenLiveMatch && (
            <button
              onClick={onOpenLiveMatch}
              className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30 text-xs font-semibold flex items-center gap-1.5 transition"
              title="Live Match Center"
            >
              <Radio className="w-3.5 h-3.5 text-red-400 animate-pulse" />
              <span className="hidden md:inline">Live Center</span>
            </button>
          )}

          {onOpenAiCommandCenter && (
            <button
              onClick={onOpenAiCommandCenter}
              className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 text-xs font-bold flex items-center gap-1.5 transition shadow-sm"
              title="CricSphere AI Command Center & Autonomous Agents"
            >
              <Terminal className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden md:inline">AI Agents</span>
            </button>
          )}

          {onOpenBroadcastCenter && (
            <button
              onClick={onOpenBroadcastCenter}
              className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/40 text-xs font-bold flex items-center gap-1.5 transition shadow-sm"
              title="Broadcast Center & Live Overlay OBS Sources"
            >
              <Radio className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
              <span className="hidden md:inline">Broadcast</span>
            </button>
          )}

          {/* Notifications */}
          <button
            id="btn-notifications"
            onClick={onOpenNotifications}
            className="relative p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white rounded-full text-[9px] font-bold flex items-center justify-center ring-2 ring-slate-900">
                {unreadNotificationsCount}
              </span>
            )}
          </button>

          {/* REAL USER AUTHENTICATION DROPDOWN / SIGN IN */}
          {user ? (
            <div className="relative">
              <button
                id="btn-user-profile-menu"
                onClick={() => setShowUserMenu(!showUserMenu)}
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition ${badge.color}`}
              >
                <div className="w-5 h-5 rounded-full bg-emerald-700 text-amber-300 flex items-center justify-center font-bold text-[10px]">
                  {user.name.split(' ').map((w) => w[0]).join('').substring(0, 2).toUpperCase()}
                </div>
                <span className="hidden sm:inline max-w-[110px] truncate">{user.name}</span>
                <ChevronDown className="w-3 h-3 opacity-70" />
              </button>

              {showUserMenu && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowUserMenu(false)}
                  />
                  <div className="absolute right-0 mt-2 w-64 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                    <div className="px-3 py-2 border-b border-slate-800 mb-1">
                      <div className="text-xs font-bold text-white truncate">{user.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold uppercase ${badge.color}`}>
                          {badge.label}
                        </span>
                        <span className="text-[10px] text-slate-500 truncate max-w-[120px]">
                          {user.organization || 'Coach'}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        onOpenDashboard();
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-slate-200 hover:bg-slate-800 flex items-center gap-2 transition"
                    >
                      <LayoutDashboard className="w-4 h-4 text-emerald-400" />
                      <span>My Matches & Tournaments</span>
                    </button>

                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        onLogout();
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-red-400 hover:bg-red-950/40 flex items-center gap-2 transition mt-1 border-t border-slate-800 pt-2"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                id="btn-login"
                onClick={() => onOpenAuth('login')}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <LogIn className="w-3.5 h-3.5 text-emerald-400" />
                <span>Log In</span>
              </button>

              <button
                id="btn-signup"
                onClick={() => onOpenAuth('signup')}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md transition"
              >
                Sign Up
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
