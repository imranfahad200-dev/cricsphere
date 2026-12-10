import React, { useEffect, useState } from 'react';
import { UserAccount, Player } from '../types';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { authService } from '../services/authService';
import { CricSphereLogo } from './CricSphereLogo';
import { GlobalCommandBar } from './common/GlobalCommandBar';
import { QuickCreateMenu } from './common/QuickCreateMenu';
import {
  LayoutDashboard,
  Radio,
  Trophy,
  Building,
  Tv,
  Terminal,
  MoreHorizontal,
  Bell,
  ChevronDown,
  Wifi,
  WifiOff,
  CheckCircle2,
  RefreshCw,
  LogIn,
  LogOut,
  Palette,
  Users,
  CalendarDays,
  Target,
  Sparkles,
  Award,
  ShieldCheck,
  ShieldAlert,
  CreditCard,
  Zap,
  ShoppingBag,
  SlidersHorizontal,
} from 'lucide-react';
import {
  canAccessAdminHub,
  canAccessAppFunctionsControl,
  canAccessBroadcast,
  canAccessAiCommand,
  canManageThemes,
  isAppAdmin,
} from '../utils/rbac';
import { appFunctionsService } from '../services/appFunctionsService';

interface NavbarProps {
  user: UserAccount | null;
  activeNav: string;
  onNavigate: (nav: string) => void;
  unreadNotificationsCount: number;
  onOpenAuth: (mode?: 'login' | 'signup') => void;
  onLogout: () => void;
  onOpenNotifications: () => void;
  onOpenSecurityCenter?: (initialTab?: 'overview' | 'factors' | 'sessions' | 'audit' | 'admin') => void;
  onOpenCheckout?: (productId?: string) => void;
  onOpenPurchases?: () => void;
  onOpenAdminPayments?: () => void;
  onOpenAdminAdvertising?: () => void;
  onOpenThemeManager?: () => void;
  onOpenBrandIdentity?: () => void;
  onSelectMatch: (matchId: string) => void;
  onSelectTournament: (tournamentId: string) => void;
  onSelectBoard: (boardId: string) => void;
  onSelectPlayer: (playerId: string) => void;
  onOpenCreateMatch?: () => void;
  onOpenCreateTournament?: () => void;
  onOpenCreateLeague?: () => void;
  onOpenRegisterTeam?: () => void;
  onOpenCreateBoard?: () => void;
  onOpenMoreDrawer?: () => void;
  onOpenAdminAccess?: () => void;
  syncStatus?: 'SYNCED' | 'SYNCING' | 'OFFLINE';
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  activeNav,
  onNavigate,
  unreadNotificationsCount,
  onOpenAuth,
  onLogout,
  onOpenNotifications,
  onOpenSecurityCenter,
  onOpenCheckout,
  onOpenPurchases,
  onOpenAdminPayments,
  onOpenAdminAdvertising,
  onOpenThemeManager,
  onOpenBrandIdentity,
  onSelectMatch,
  onSelectTournament,
  onSelectBoard,
  onSelectPlayer,
  onOpenCreateMatch,
  onOpenCreateTournament,
  onOpenCreateLeague,
  onOpenRegisterTeam,
  onOpenCreateBoard,
  onOpenMoreDrawer,
  onOpenAdminAccess,
  syncStatus = 'SYNCED',
}) => {
  const isOnline = useOnlineStatus();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [, setFnRevision] = useState(0);

  useEffect(() => {
    return appFunctionsService.subscribe(() => setFnRevision((v) => v + 1));
  }, []);

  const isTargetActive = (target: string) => appFunctionsService.isTargetEnabled(target).allowed;

  const hasBroadcastAccess = canAccessBroadcast(user) && isTargetActive('broadcast_center');
  const hasAiAccess = canAccessAiCommand(user) && isTargetActive('ai_command_center');
  const hasThemeAccess = canManageThemes(user) && isTargetActive('modal:themes');

  const getRoleBadge = () => {
    const role = user?.role || 'user';
    switch (role) {
      case 'super_admin':
        return { label: 'Super Admin', color: 'bg-rose-500/20 text-rose-300 border-rose-500/40' };
      case 'admin':
        return { label: 'App Admin', color: 'bg-amber-500/20 text-amber-300 border-amber-500/40' };
      case 'board_admin':
        return { label: 'Board Admin', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' };
      case 'scorer':
        return { label: 'Official Scorer', color: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' };
      case 'coach':
        return { label: 'Head Coach', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' };
      case 'player':
        return { label: 'Player', color: 'bg-blue-500/20 text-blue-300 border-blue-500/40' };
      default:
        return { label: 'Club Member', color: 'bg-slate-700 text-slate-300 border-slate-600' };
    }
  };

  const badge = getRoleBadge();

  return (
    <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-emerald-900/40 px-3 py-2 shadow-lg">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
        {/* Brand Logo & Name */}
        <div
          onClick={() => onNavigate('workspace')}
          className="flex items-center gap-2 cursor-pointer select-none shrink-0"
        >
          <CricSphereLogo size={36} variant="horizontal" showText={true} />
        </div>

        {/* Global Search / Command Bar & Quick Create */}
        <div className="flex-1 max-w-xs sm:max-w-sm md:max-w-md flex items-center gap-2">
          <GlobalCommandBar
            user={user}
            onSelectMatch={onSelectMatch}
            onSelectTournament={onSelectTournament}
            onSelectBoard={onSelectBoard}
            onSelectPlayer={onSelectPlayer}
            onOpenCreateMatch={onOpenCreateMatch}
            onOpenCreateTournament={onOpenCreateTournament}
            onOpenBroadcast={hasBroadcastAccess ? () => onNavigate('broadcast_center') : undefined}
            onOpenAiCommand={hasAiAccess ? () => onNavigate('ai_command_center') : undefined}
            onOpenThemeManager={hasThemeAccess ? onOpenThemeManager : undefined}
            className="w-full"
          />

          {onOpenCreateMatch && onOpenCreateTournament && (
            <QuickCreateMenu
              user={user}
              onOpenCreateMatch={onOpenCreateMatch}
              onOpenCreateTournament={onOpenCreateTournament}
              onOpenCreateLeague={onOpenCreateLeague || (() => {})}
              onOpenRegisterTeam={onOpenRegisterTeam || (() => {})}
              onOpenCreateBoard={onOpenCreateBoard}
              onOpenNewPlayer={() => onNavigate('players')}
            />
          )}
        </div>

        {/* Desktop Primary Navigation Links (Crickslab Order) */}
        <nav className="hidden lg:flex items-center gap-1 text-xs font-semibold">
          <button
            onClick={() => onNavigate('workspace')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeNav === 'workspace' || activeNav === 'home' || activeNav === 'dashboard'
                ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-500/40 font-bold'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5 text-cyan-400" />
            <span>Home</span>
          </button>

          {isTargetActive('matches') && (
            <button
              onClick={() => onNavigate('matches')}
              className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeNav === 'live_match' || activeNav === 'matches'
                  ? 'bg-rose-950/80 text-rose-300 border border-rose-500/40 font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Radio className="w-3.5 h-3.5 text-rose-400" />
              <span>Matches</span>
            </button>
          )}

          {isTargetActive('tournaments') && (
            <button
              onClick={() => onNavigate('competitions')}
              className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeNav === 'tournaments' || activeNav === 'competitions'
                  ? 'bg-amber-950/80 text-amber-300 border border-amber-500/40 font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>Leagues</span>
            </button>
          )}

          {isTargetActive('players') && (
            <button
              onClick={() => onNavigate('my_cricket')}
              className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeNav === 'my_cricket' || activeNav === 'players'
                  ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40 font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-emerald-400" />
              <span>My Cricket</span>
            </button>
          )}

          {isTargetActive('boards') && (
            <button
              onClick={() => onNavigate('boards')}
              className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeNav === 'boards' || activeNav === 'board_dashboard'
                  ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40 font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Building className="w-3.5 h-3.5 text-emerald-400" />
              <span>Clubs &amp; Boards</span>
            </button>
          )}

          {/* App Admin System: Strictly Authoritative App Admin Only */}
          {canAccessAdminHub(user) && (
            <button
              onClick={() => onNavigate('admin_hub')}
              className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeNav === 'admin_hub'
                  ? 'bg-emerald-950/90 text-emerald-300 border border-emerald-500/50 font-bold'
                  : 'text-amber-300 hover:text-amber-200 hover:bg-amber-950/40 border border-amber-500/30'
              }`}
              title="App Admin Control System"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              <span>App Admin</span>
            </button>
          )}

          {/* Broadcast Center: STRICTLY GUARDED. APP ADMIN ONLY BY DEFAULT */}
          {hasBroadcastAccess && (
            <button
              onClick={() => onNavigate('broadcast_center')}
              className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeNav === 'broadcast_center' || activeNav === 'broadcast'
                  ? 'bg-rose-950/80 text-rose-300 border border-rose-500/40 font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
              title="Broadcast Center & Live Overlay OBS Sources"
            >
              <Tv className="w-3.5 h-3.5 text-rose-400" />
              <span>Broadcast</span>
            </button>
          )}

          {/* AI Command Center: Permission-Controlled */}
          {hasAiAccess && (
            <button
              onClick={() => onNavigate('ai_command_center')}
              className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeNav === 'ai_command_center' || activeNav === 'ai_command'
                  ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-500/40 font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
              title="CricSphere AI Command Center"
            >
              <Terminal className="w-3.5 h-3.5 text-cyan-400" />
              <span>AI Command</span>
            </button>
          )}

          {/* Desktop "More" Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowMoreMenu(!showMoreMenu)}
              className={`px-2.5 py-1.5 rounded-xl transition flex items-center gap-1 text-slate-300 hover:text-white hover:bg-slate-800 ${
                showMoreMenu ? 'bg-slate-800 text-white' : ''
              }`}
            >
              <MoreHorizontal className="w-4 h-4" />
              <span>More</span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>

            {showMoreMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowMoreMenu(false)}
                />
                <div className="absolute right-0 mt-2 w-56 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-100 space-y-1">
                  <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Academy &amp; Coaching
                  </div>

                  {isTargetActive('players') && (
                    <button
                      onClick={() => {
                        setShowMoreMenu(false);
                        onNavigate('players');
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-slate-200 hover:bg-slate-800 flex items-center gap-2 transition"
                    >
                      <Users className="w-4 h-4 text-blue-400" />
                      <span>Academy Players</span>
                    </button>
                  )}

                  {isTargetActive('sessions') && (
                    <button
                      onClick={() => {
                        setShowMoreMenu(false);
                        onNavigate('sessions');
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-slate-200 hover:bg-slate-800 flex items-center gap-2 transition"
                    >
                      <CalendarDays className="w-4 h-4 text-emerald-400" />
                      <span>Training Sessions</span>
                    </button>
                  )}

                  {isTargetActive('plans') && (
                    <button
                      onClick={() => {
                        setShowMoreMenu(false);
                        onNavigate('plans');
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-slate-200 hover:bg-slate-800 flex items-center gap-2 transition"
                    >
                      <Target className="w-4 h-4 text-amber-400" />
                      <span>Targets &amp; Bowling Plans</span>
                    </button>
                  )}

                  {isTargetActive('ai_coach') && (
                    <button
                      onClick={() => {
                        setShowMoreMenu(false);
                        onNavigate('ai_coach');
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-slate-200 hover:bg-slate-800 flex items-center gap-2 transition"
                    >
                      <Sparkles className="w-4 h-4 text-cyan-400" />
                      <span>Coach Lab &amp; Analysis</span>
                    </button>
                  )}

                  {/* Live Ad Marketplace */}
                  {isTargetActive('advertising') && (
                    <button
                      onClick={() => {
                        setShowMoreMenu(false);
                        onNavigate('advertising');
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-amber-300 hover:bg-amber-950/40 flex items-center gap-2 transition"
                    >
                      <Radio className="w-4 h-4 text-amber-400" />
                      <span>Live Ad Marketplace</span>
                    </button>
                  )}

                  {/* App Functions Control Dashboard (App Admin Only) */}
                  {canAccessAppFunctionsControl(user) && (
                    <div className="pt-1.5 border-t border-slate-800 mt-1">
                      <button
                        onClick={() => {
                          setShowMoreMenu(false);
                          onNavigate('app_functions');
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-emerald-300 hover:bg-emerald-950/40 flex items-center gap-2 transition"
                      >
                        <SlidersHorizontal className="w-4 h-4 text-emerald-400" />
                        <span>App Functions Control</span>
                      </button>
                    </div>
                  )}

                  {/* Admin Advertising Control Center */}
                  {isAppAdmin(user) && onOpenAdminAdvertising && isTargetActive('advertising') && (
                    <button
                      onClick={() => {
                        setShowMoreMenu(false);
                        onOpenAdminAdvertising();
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-amber-300 hover:bg-amber-950/40 flex items-center gap-2 transition"
                    >
                      <ShieldCheck className="w-4 h-4 text-amber-400" />
                      <span>Admin Advertising Control Center</span>
                    </button>
                  )}

                  {/* Admin Theme Manager */}
                  {hasThemeAccess && onOpenThemeManager && (
                    <div className="pt-1.5 border-t border-slate-800 mt-1">
                      <button
                        onClick={() => {
                          setShowMoreMenu(false);
                          onOpenThemeManager();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-emerald-300 hover:bg-emerald-950/40 flex items-center gap-2 transition"
                      >
                        <Palette className="w-4 h-4 text-emerald-400" />
                        <span>Admin Theme Manager</span>
                      </button>
                    </div>
                  )}

                  {/* Brand Identity & Logo Showcase */}
                  {onOpenBrandIdentity && (
                    <div className="pt-1.5 border-t border-slate-800 mt-1">
                      <button
                        onClick={() => {
                          setShowMoreMenu(false);
                          onOpenBrandIdentity();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-cyan-300 hover:bg-cyan-950/40 flex items-center gap-2 transition"
                      >
                        <Award className="w-4 h-4 text-cyan-400" />
                        <span>Brand Identity &amp; Logo System</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </nav>

        {/* Right Section: Sync Badge, Notifications, User Profile */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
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
                <span>Syncing</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3 h-3" />
                <span>Synced</span>
              </>
            )}
          </div>

          {/* Upgrade / Pro Button */}
          {onOpenCheckout && isTargetActive('modal:payments') && (
            <button
              onClick={() => onOpenCheckout()}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-emerald-500/20 hover:from-amber-500/30 hover:to-emerald-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold transition shadow-sm"
              title="CricSphere Pro Plans & Checkout"
            >
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Upgrade</span>
            </button>
          )}

          {/* Notifications Button */}
          {isTargetActive('modal:notifications') && (
            <button
              onClick={onOpenNotifications}
              className="relative p-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 border border-slate-700 transition"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white rounded-full text-[9px] font-bold flex items-center justify-center ring-2 ring-slate-900">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>
          )}

          {/* User Profile / Auth State */}
          {user ? (
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition ${badge.color}`}
              >
                <div className="w-5 h-5 rounded-full bg-emerald-700 text-amber-300 flex items-center justify-center font-bold text-[10px]">
                  {user.name.split(' ').map((w) => w[0]).join('').substring(0, 2).toUpperCase()}
                </div>
                <span className="hidden sm:inline max-w-[90px] truncate">{user.name}</span>
                <ChevronDown className="w-3 h-3 opacity-70" />
              </button>

              {showUserMenu && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowUserMenu(false)}
                  />
                  <div className="absolute right-0 mt-2 w-64 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                    <div className="px-3 py-2 border-b border-slate-800 mb-1">
                      <div className="text-xs font-bold text-white truncate">{user.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold uppercase ${badge.color}`}>
                          {badge.label}
                        </span>
                        {user.broadcastPermission && user.broadcastPermission !== 'NONE' && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-950 text-rose-300 border border-rose-800 font-bold uppercase">
                            {user.broadcastPermission.replace('_', ' ')}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        onNavigate('workspace');
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-slate-200 hover:bg-slate-800 flex items-center gap-2 transition"
                    >
                      <LayoutDashboard className="w-4 h-4 text-emerald-400" />
                      <span>My Workspace &amp; Matches</span>
                    </button>

                    {onOpenSecurityCenter && (
                      <button
                        onClick={() => {
                          setShowUserMenu(false);
                          onOpenSecurityCenter('overview');
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-cyan-300 hover:bg-slate-800 flex items-center gap-2 transition"
                      >
                        <ShieldCheck className="w-4 h-4 text-cyan-400" />
                        <span>Security &amp; 2FA Protection</span>
                      </button>
                    )}

                    {onOpenPurchases && isTargetActive('modal:payments') && (
                      <button
                        onClick={() => {
                          setShowUserMenu(false);
                          onOpenPurchases();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-emerald-300 hover:bg-slate-800 flex items-center gap-2 transition"
                      >
                        <CreditCard className="w-4 h-4 text-emerald-400" />
                        <span>Payments &amp; Subscriptions</span>
                      </button>
                    )}

                    {canAccessAdminHub(user) && (
                      <button
                        onClick={() => {
                          setShowUserMenu(false);
                          onNavigate('admin_hub');
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-emerald-300 hover:bg-emerald-950/40 border border-emerald-500/40 flex items-center gap-2 transition my-1"
                      >
                        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>App Admin Control System</span>
                      </button>
                    )}

                    {isAppAdmin(user) && onOpenSecurityCenter && (
                      <button
                        onClick={() => {
                          setShowUserMenu(false);
                          onOpenSecurityCenter('admin');
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-black text-amber-300 hover:bg-amber-950/40 border border-amber-500/30 flex items-center gap-2 transition my-1"
                      >
                        <ShieldAlert className="w-4 h-4 text-amber-400" />
                        <span>App Admin Master RBAC</span>
                      </button>
                    )}

                    {onOpenAdminAccess && isAppAdmin(user) && (
                      <button
                        onClick={() => {
                          setShowUserMenu(false);
                          onOpenAdminAccess();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-emerald-300 hover:bg-emerald-950/40 border border-emerald-500/30 flex items-center gap-2 transition my-1"
                      >
                        <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>Add App Admin by Mobile</span>
                      </button>
                    )}

                    {isAppAdmin(user) && onOpenAdminPayments && isTargetActive('modal:payments') && (
                      <button
                        onClick={() => {
                          setShowUserMenu(false);
                          onOpenAdminPayments();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-black text-yellow-300 hover:bg-yellow-950/40 border border-yellow-500/30 flex items-center gap-2 transition my-1"
                      >
                        <CreditCard className="w-4 h-4 text-yellow-400" />
                        <span>Admin Payment Operations</span>
                      </button>
                    )}

                    {isAppAdmin(user) && onOpenAdminAdvertising && isTargetActive('advertising') && (
                      <button
                        onClick={() => {
                          setShowUserMenu(false);
                          onOpenAdminAdvertising();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-black text-amber-300 hover:bg-amber-950/40 border border-amber-500/30 flex items-center gap-2 transition my-1"
                      >
                        <Radio className="w-4 h-4 text-amber-400" />
                        <span>Admin Advertising Control</span>
                      </button>
                    )}

                    {hasThemeAccess && onOpenThemeManager && (
                      <button
                        onClick={() => {
                          setShowUserMenu(false);
                          onOpenThemeManager();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-purple-300 hover:bg-slate-800 flex items-center gap-2 transition"
                      >
                        <Palette className="w-4 h-4 text-purple-400" />
                        <span>Appearance &amp; Themes</span>
                      </button>
                    )}

                    {user.mobileBackendLink && (
                      <div className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-[10px] space-y-0.5 my-1">
                        <div className="text-slate-400 font-medium">Linked Mobile Endpoint</div>
                        <div className="font-mono text-cyan-300 truncate">{user.mobileBackendLink}</div>
                      </div>
                    )}

                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        onLogout();
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-red-400 hover:bg-red-950/40 flex items-center gap-2 transition mt-1 border-t border-slate-800 pt-2"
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
                onClick={() => onOpenAuth('login')}
                className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <LogIn className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline">Log In</span>
              </button>

              <button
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
