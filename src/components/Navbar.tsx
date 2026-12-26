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
  Cpu,
  Link2,
  Flame,
  MessageCircle,
  Share2,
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
import { useSmartTabsVisibility } from '../hooks/useSmartTabsVisibility';
import { useBroadcastAccess } from '../hooks/useBroadcastAccess';
import {
  BoardOfficialBadges,
  useUserBoardOfficialAppointments,
} from './common/BoardOfficialBadges';
import { AdminOnlineUsersTab } from './common/AdminOnlineUsersTab';

interface NavbarProps {
  user: UserAccount | null;
  activeNav: string;
  onNavigate: (nav: string) => void;
  unreadNotificationsCount: number;
  onOpenAuth?: (mode?: 'login' | 'signup') => void;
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
  onOpenWhatsNew?: () => void;
  onOpenShareApp?: () => void;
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
  onOpenWhatsNew,
  onOpenShareApp,
  syncStatus = 'SYNCED',
}) => {
  const isOnline = useOnlineStatus();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [, setFnRevision] = useState(0);

  const isHomeRoute = activeNav === 'home' || activeNav === 'workspace' || activeNav === 'dashboard';
  const smartHeader = useSmartTabsVisibility({
    forceAwake: showMoreMenu || showUserMenu,
    idleDelayMs: 3200,
    topEdgeWakePx: 96,
  });

  useEffect(() => {
    return appFunctionsService.subscribe(() => setFnRevision((v) => v + 1));
  }, []);

  const isTargetActive = (target: string) => appFunctionsService.isTargetEnabled(target).allowed;

  const broadcastAccess = useBroadcastAccess(user);
  const hasBroadcastAccess =
    (canAccessBroadcast(user) || broadcastAccess.hasActiveAccess) &&
    isTargetActive('broadcast_center');
  const hasAiAccess = canAccessAiCommand(user) && isTargetActive('ai_command_center');
  const hasThemeAccess = canManageThemes(user) && isTargetActive('modal:themes');
  const officialAppointments = useUserBoardOfficialAppointments(user);
  const isBoardOfficial = officialAppointments.length > 0;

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
    <header
      {...smartHeader.interactionProps}
      className={`sticky top-0 z-40 px-3 sm:px-5 py-2 transition-all duration-300 ease-out border-b backdrop-blur-xl ${
        smartHeader.isVisible
          ? 'cs-nav-surface opacity-100 shadow-[0_6px_22px_rgba(2,6,23,0.14)]'
          : isHomeRoute
          ? 'cs-nav-surface-idle opacity-75 hover:opacity-100 focus-within:opacity-100 shadow-none'
          : 'cs-nav-surface opacity-90 hover:opacity-100 shadow-[0_2px_10px_rgba(2,6,23,0.08)]'
      }`}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4 min-w-0">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('workspace')}
          className="flex items-center cursor-pointer select-none shrink-0 min-h-[40px] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          aria-label="Go to CricSphere Home"
        >
          <span className="sm:hidden">
            <CricSphereLogo size={32} variant="icon" showText={false} />
          </span>
          <span className="hidden sm:inline-flex">
            <CricSphereLogo size={34} variant="horizontal" showText={true} />
          </span>
        </button>

        {/* Zone 2: Smart 5 Main Tabs (Desktop) — always crisp & high-contrast in every theme */}
        <nav
          aria-label="Main navigation"
          className="hidden lg:flex items-center gap-1 p-1 cs-tab-rail text-xs font-semibold min-w-0"
        >
          <button
            type="button"
            onClick={() => onNavigate('workspace')}
            className={`min-h-[36px] px-3.5 py-1.5 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              activeNav === 'workspace' || activeNav === 'home' || activeNav === 'dashboard'
                ? 'cs-nav-tab-active'
                : 'cs-nav-tab'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5 shrink-0" />
            <span>Home</span>
          </button>

          {isTargetActive('matches') && (
            <button
              type="button"
              onClick={() => onNavigate('matches')}
              className={`min-h-[36px] px-3.5 py-1.5 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeNav === 'live_match' || activeNav === 'matches'
                  ? 'cs-nav-tab-active'
                  : 'cs-nav-tab'
              }`}
            >
              <Radio className="w-3.5 h-3.5 shrink-0" />
              <span>Matches</span>
            </button>
          )}

          {isTargetActive('tournaments') && (
            <button
              type="button"
              onClick={() => onNavigate('competitions')}
              className={`min-h-[36px] px-3.5 py-1.5 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeNav === 'tournaments' || activeNav === 'competitions'
                  ? 'cs-nav-tab-active'
                  : 'cs-nav-tab'
              }`}
            >
              <Trophy className="w-3.5 h-3.5 shrink-0" />
              <span>Leagues</span>
            </button>
          )}

          {isTargetActive('players') && (
            <button
              type="button"
              onClick={() => onNavigate('my_cricket')}
              className={`min-h-[36px] px-3.5 py-1.5 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeNav === 'my_cricket' || activeNav === 'players'
                  ? 'cs-nav-tab-active'
                  : 'cs-nav-tab'
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>My Cricket</span>
            </button>
          )}

          {isTargetActive('boards') && (
            <button
              type="button"
              onClick={() => onNavigate('boards')}
              className={`min-h-[36px] px-3.5 py-1.5 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeNav === 'boards' || activeNav === 'board_dashboard'
                  ? 'cs-nav-tab-active'
                  : 'cs-nav-tab'
              }`}
            >
              <Building className="w-3.5 h-3.5 shrink-0" />
              <span>Boards</span>
            </button>
          )}

          {/* Desktop "More" Dropdown (Secondary, Admin, Broadcast, Academy) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowMoreMenu(!showMoreMenu)}
              className={`min-h-[36px] px-3 py-1.5 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                showMoreMenu ||
                activeNav === 'admin_hub' ||
                activeNav === 'broadcast_center' ||
                activeNav === 'ai_command_center' ||
                activeNav === 'sessions' ||
                activeNav === 'plans' ||
                activeNav === 'ai_coach' ||
                activeNav === 'advertising' ||
                activeNav === 'app_functions' ||
                activeNav === 'architecture_3d' ||
                activeNav === 'linked_clubs'
                  ? 'cs-nav-tab-active'
                  : 'cs-nav-tab'
              }`}
            >
              <MoreHorizontal className="w-4 h-4 shrink-0" />
              <span>More</span>
              <ChevronDown className="w-3 h-3 opacity-70 shrink-0" />
            </button>

            {showMoreMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowMoreMenu(false)}
                />
                <div className="absolute right-0 mt-2 w-64 max-h-[75vh] overflow-y-auto cs-panel border border-white/15 rounded-2xl shadow-[0_24px_60px_rgba(2,6,23,0.85)] p-2 z-50 animate-in fade-in zoom-in-95 duration-100 space-y-1">
                  <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Clubs &amp; Academy
                  </div>

                  {isTargetActive('linked_clubs') && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreMenu(false);
                        onNavigate('linked_clubs');
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-cyan-300 hover:bg-cyan-950/40 flex items-center gap-2 transition"
                    >
                      <Link2 className="w-4 h-4 text-cyan-400" />
                      <span>Linked Clubs (Live Mirror)</span>
                    </button>
                  )}

                  {isTargetActive('players') && (
                    <button
                      type="button"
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
                      type="button"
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
                      type="button"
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
                      type="button"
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

                  {isAppAdmin(user) && isTargetActive('advertising') && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreMenu(false);
                        onNavigate('advertising');
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-amber-300 hover:bg-amber-950/40 flex items-center gap-2 transition"
                    >
                      <Radio className="w-4 h-4 text-amber-400" />
                      <span>Sponsor &amp; Ad Hub</span>
                    </button>
                  )}

                  {canAccessAdminHub(user) && (
                    <div className="pt-1.5 border-t border-slate-800 mt-1 space-y-1">
                      <div className="px-3 py-1 text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
                        Admin &amp; Studio
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setShowMoreMenu(false);
                          onNavigate('admin_hub');
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-emerald-300 hover:bg-emerald-950/40 flex items-center gap-2 transition"
                      >
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        <span>App Admin Control System</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowMoreMenu(false);
                          onNavigate('architecture_3d');
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-sky-300 hover:bg-sky-950/40 flex items-center gap-2 transition"
                      >
                        <Cpu className="w-4 h-4 text-sky-400" />
                        <span>3D Architecture &amp; Diagnostics</span>
                      </button>
                    </div>
                  )}

                  {hasBroadcastAccess && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreMenu(false);
                        onNavigate('broadcast_center');
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-rose-300 hover:bg-rose-950/40 flex items-center gap-2 transition"
                    >
                      <Tv className="w-4 h-4 text-rose-400" />
                      <span>{broadcastAccess.isObsLinkOnly ? 'Match OBS Link' : 'Broadcast Center'}</span>
                    </button>
                  )}

                  {hasAiAccess && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreMenu(false);
                        onNavigate('ai_command_center');
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-cyan-300 hover:bg-cyan-950/40 flex items-center gap-2 transition"
                    >
                      <Terminal className="w-4 h-4 text-cyan-400" />
                      <span>AI Command Center</span>
                    </button>
                  )}

                  {canAccessAppFunctionsControl(user) && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreMenu(false);
                        onNavigate('app_functions');
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-emerald-300 hover:bg-emerald-950/40 flex items-center gap-2 transition"
                    >
                      <SlidersHorizontal className="w-4 h-4 text-emerald-400" />
                      <span>App Functions Control</span>
                    </button>
                  )}

                  {isAppAdmin(user) && onOpenAdminAdvertising && isTargetActive('advertising') && (
                    <button
                      type="button"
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

                  {hasThemeAccess && onOpenThemeManager && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreMenu(false);
                        onOpenThemeManager();
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-emerald-300 hover:bg-emerald-950/40 flex items-center gap-2 transition"
                    >
                      <Palette className="w-4 h-4 text-emerald-400" />
                      <span>Admin Theme Manager</span>
                    </button>
                  )}

                  {onOpenShareApp && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreMenu(false);
                        onOpenShareApp();
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-emerald-300 hover:bg-emerald-950/40 flex items-center gap-2 transition"
                    >
                      <MessageCircle className="w-4 h-4 text-emerald-400" />
                      <span>Share App (WhatsApp Link)</span>
                    </button>
                  )}

                  {onOpenWhatsNew && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreMenu(false);
                        onOpenWhatsNew();
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-amber-300 hover:bg-amber-950/40 flex items-center gap-2 transition"
                    >
                      <Flame className="w-4 h-4 text-amber-400" />
                      <span>What&apos;s New &amp; Updates (1h / 24h)</span>
                    </button>
                  )}

                  {onOpenBrandIdentity && (
                    <div className="pt-1.5 border-t border-slate-800 mt-1">
                      <button
                        type="button"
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

        {/* Zone 3: Search, Quick Create, Status & Account */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 min-w-0">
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
            className="min-h-[38px] shrink-0"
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

          {/* Sync Status (Compact icon on mobile, pill on xl+) */}
          <div
            className={`hidden md:flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-medium border shrink-0 ${
              !isOnline || syncStatus === 'OFFLINE'
                ? 'bg-amber-950/60 text-amber-400 border-amber-800/40'
                : syncStatus === 'SYNCING'
                ? 'bg-blue-950/60 text-blue-400 border-blue-800/40'
                : 'bg-emerald-950/60 text-emerald-400 border-emerald-800/40'
            }`}
            title="Cloud & Offline Sync Engine"
          >
            {!isOnline ? (
              <>
                <WifiOff className="w-3 h-3 shrink-0" />
                <span className="hidden xl:inline">Offline</span>
              </>
            ) : syncStatus === 'SYNCING' ? (
              <>
                <RefreshCw className="w-3 h-3 animate-spin shrink-0" />
                <span className="hidden xl:inline">Syncing</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3 h-3 shrink-0" />
                <span className="hidden xl:inline">Synced</span>
              </>
            )}
          </div>

          {/* Broadcast Access / Wallet Button */}
          {onOpenCheckout && isTargetActive('modal:payments') && (
            <button
              type="button"
              onClick={() => onOpenCheckout()}
              className="hidden sm:flex min-h-[38px] items-center gap-1 px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-emerald-500/20 hover:from-amber-500/30 hover:to-emerald-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold transition shadow-sm whitespace-nowrap shrink-0"
              title="Broadcast Access & Wallet (JazzCash / SadaPay / Easypaisa)"
            >
              <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="hidden xl:inline">Broadcast Pass</span>
            </button>
          )}

          {/* Share App on WhatsApp Button */}
          {onOpenShareApp && (
            <button
              type="button"
              onClick={onOpenShareApp}
              className="hidden sm:flex min-h-[38px] items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/40 text-xs font-bold transition shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
              title="Share App Install Link on WhatsApp"
              aria-label="Share App on WhatsApp"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden xl:inline">Share App</span>
            </button>
          )}

          {/* Admin-Only Real-Time Online Users Tab */}
          <AdminOnlineUsersTab
            user={user}
            onOpenAdminHub={canAccessAdminHub(user) ? () => onNavigate('admin_hub') : undefined}
          />

          {/* Notifications Button */}
          {isTargetActive('modal:notifications') && (
            <button
              type="button"
              onClick={onOpenNotifications}
              className="relative min-h-[38px] min-w-[38px] p-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 border border-slate-700 flex items-center justify-center transition shrink-0"
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white rounded-full text-[9px] font-bold flex items-center justify-center ring-2 ring-slate-900">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>
          )}

          {/* User Profile & Account Switcher */}
          {user ? (
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setShowUserMenu(!showUserMenu)}
                className={`min-h-[38px] flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition whitespace-nowrap ${badge.color}`}
              >
                <div className="relative w-5 h-5 rounded-full bg-emerald-700 text-amber-300 flex items-center justify-center font-bold text-[10px] shrink-0">
                  {user.name.split(' ').map((w) => w[0]).join('').substring(0, 2).toUpperCase()}
                  {isBoardOfficial && (
                    <span
                      className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-400 border border-slate-950"
                      title={`${officialAppointments[0].roleLabel} • ${officialAppointments[0].boardName}`}
                    />
                  )}
                </div>
                <span className="hidden sm:inline max-w-[84px] truncate">{user.name}</span>
                <ChevronDown className="w-3 h-3 opacity-70 shrink-0" />
              </button>

              {showUserMenu && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowUserMenu(false)}
                  />
                  <div className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-24px)] max-h-[78dvh] overflow-y-auto cs-panel border border-white/15 rounded-2xl shadow-[0_24px_60px_rgba(2,6,23,0.85)] p-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                    <div className="px-3 py-2 border-b border-slate-800 mb-1">
                      <div className="text-xs font-bold text-white truncate">{user.name}</div>
                      {(user.localMobile || user.phone) && (
                        <div className="text-[11px] font-mono text-cyan-300 truncate">{user.localMobile || user.phone}</div>
                      )}
                      {user.email && !user.email.endsWith('@member.cricsphere.local') && !user.email.endsWith('@cricsphere.phone') && (
                        <div className="text-[11px] text-emerald-300 truncate">{user.email}</div>
                      )}
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold uppercase ${badge.color}`}>
                          {badge.label}
                        </span>
                        {user.broadcastPermission && user.broadcastPermission !== 'NONE' && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-950 text-rose-300 border border-rose-800 font-bold uppercase">
                            {user.broadcastPermission.replace('_', ' ')}
                          </span>
                        )}
                      </div>
                      <BoardOfficialBadges
                        user={user}
                        variant="compact"
                        className="mt-2"
                        onSelectBoard={(bId) => {
                          setShowUserMenu(false);
                          onSelectBoard(bId);
                        }}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setShowUserMenu(false);
                        onNavigate('workspace');
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-slate-200 hover:bg-slate-800 flex items-center gap-2 transition"
                    >
                      <LayoutDashboard className="w-4 h-4 text-emerald-400" />
                      <span>My Workspace &amp; Matches</span>
                    </button>

                    {onOpenSecurityCenter && isAppAdmin(user) && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowUserMenu(false);
                          onOpenSecurityCenter('overview');
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-cyan-300 hover:bg-slate-800 flex items-center gap-2 transition"
                      >
                        <ShieldCheck className="w-4 h-4 text-cyan-400" />
                        <span>Security &amp; Shield Protection</span>
                      </button>
                    )}

                    {onOpenPurchases && isTargetActive('modal:payments') && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowUserMenu(false);
                          onOpenPurchases();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-emerald-300 hover:bg-slate-800 flex items-center gap-2 transition"
                      >
                        <CreditCard className="w-4 h-4 text-emerald-400" />
                        <span>My Broadcast Access &amp; Wallet</span>
                      </button>
                    )}

                    {canAccessAdminHub(user) && (
                      <button
                        type="button"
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
                        type="button"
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
                        type="button"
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
                        type="button"
                        onClick={() => {
                          setShowUserMenu(false);
                          onOpenAdminPayments();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-black text-yellow-300 hover:bg-yellow-950/40 border border-yellow-500/30 flex items-center gap-2 transition my-1"
                      >
                        <CreditCard className="w-4 h-4 text-yellow-400" />
                        <span>Broadcast Access &amp; Wallets</span>
                      </button>
                    )}

                    {isAppAdmin(user) && onOpenAdminAdvertising && isTargetActive('advertising') && (
                      <button
                        type="button"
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
                        type="button"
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

                    {user.gmailBackendLink && (
                      <div className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-[10px] space-y-0.5 my-1">
                        <div className="text-slate-400 font-medium">Linked Gmail Endpoint</div>
                        <div className="font-mono text-emerald-300 truncate">{user.gmailBackendLink}</div>
                      </div>
                    )}

                    {onOpenShareApp && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowUserMenu(false);
                          onOpenShareApp();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-emerald-300 hover:bg-emerald-950/40 flex items-center gap-2 transition my-1"
                      >
                        <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>Share App on WhatsApp</span>
                      </button>
                    )}

                    {onOpenAuth && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowUserMenu(false);
                          onOpenAuth('login');
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-cyan-300 hover:bg-cyan-950/40 flex items-center gap-2 transition mt-1 border-t border-slate-800 pt-2"
                      >
                        <LogIn className="w-4 h-4 text-cyan-400" />
                        <span>Switch Account</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setShowUserMenu(false);
                        onLogout();
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-red-400 hover:bg-red-950/40 flex items-center gap-2 transition mt-1"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>{isAppAdmin(user) ? 'Sign Out Admin' : 'Sign Out'}</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            onOpenAuth && (
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span>Sign In</span>
              </button>
            )
          )}
        </div>
      </div>
    </header>
  );
};
