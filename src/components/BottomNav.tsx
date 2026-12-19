import React, { useState, useRef, useEffect } from 'react';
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
  Flame,
  Palette,
  X,
  Target,
  FileText,
  Activity,
  ChevronRight,
  Shield,
  Bell,
  Award,
  SlidersHorizontal,
  ShieldCheck,
  Cpu,
  Link2,
} from 'lucide-react';
import { UserAccount } from '../types';
import {
  canAccessAdminHub,
  canAccessAppFunctionsControl,
  canAccessBroadcast,
  canAccessAiCommand,
  canManageThemes,
} from '../utils/rbac';
import { appFunctionsService } from '../services/appFunctionsService';
import { useSmartTabsVisibility } from '../hooks/useSmartTabsVisibility';

export type NavTab =
  | 'dashboard'
  | 'workspace'
  | 'home'
  | 'matches'
  | 'live_match'
  | 'competitions'
  | 'tournaments'
  | 'my_cricket'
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
  | 'public_scoreboard'
  | 'advertising'
  | 'app_functions'
  | 'admin_hub'
  | 'architecture_3d'
  | 'linked_clubs';

export type MainTab = NavTab;

interface BottomNavProps {
  user: UserAccount | null;
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onOpenThemeManager?: () => void;
  onOpenBrandIdentity?: () => void;
  onOpenNotifications?: () => void;
  onOpenWhatsNew?: () => void;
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
  onOpenBrandIdentity,
  onOpenNotifications,
  onOpenWhatsNew,
  unreadCount = 0,
}) => {
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [, setFnRevision] = useState(0);
  const navRef = useRef<HTMLElement>(null);

  const isHomeRoute = activeTab === 'home' || activeTab === 'workspace' || activeTab === 'dashboard';
  const smartTabs = useSmartTabsVisibility({
    forceAwake: isMoreOpen,
    idleDelayMs: 3200,
    bottomEdgeWakePx: 0,
  });

  useEffect(() => {
    return appFunctionsService.subscribe(() => setFnRevision((v) => v + 1));
  }, []);

  const isTargetActive = (t: string) => appFunctionsService.isTargetEnabled(t).allowed;

  const hasBroadcastAccess = canAccessBroadcast(user) && isTargetActive('broadcast_center');
  const hasAiAccess = canAccessAiCommand(user) && isTargetActive('ai_command_center');
  const hasThemeAccess = canManageThemes(user) && isTargetActive('modal:themes');

  // Dynamic Height Measurement & Global Offset System (ResizeObserver + safe-area)
  useEffect(() => {
    const navEl = navRef.current;
    if (!navEl) return;

    const syncHeight = () => {
      // On desktop breakpoint (lg: 1024px+) the bottom nav is hidden
      if (window.innerWidth >= 1024 || navEl.offsetParent === null) {
        document.documentElement.style.setProperty('--bottom-nav-height', '0px');
        document.documentElement.style.setProperty('--bottom-content-offset', '0px');
        return;
      }

      const rect = navEl.getBoundingClientRect();
      const height = Math.round(rect.height || navEl.offsetHeight || 64);
      if (height > 0) {
        document.documentElement.style.setProperty('--bottom-nav-height', `${height}px`);
        document.documentElement.style.setProperty(
          '--bottom-content-offset',
          `calc(${height}px + 16px)`
        );
      }
    };

    // Initial sync
    syncHeight();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const height = Math.round(entry.borderBoxSize?.[0]?.blockSize || entry.contentRect.height);
          if (height > 0 && window.innerWidth < 1024) {
            document.documentElement.style.setProperty('--bottom-nav-height', `${height}px`);
            document.documentElement.style.setProperty(
              '--bottom-content-offset',
              `calc(${height}px + 16px)`
            );
          }
        }
      });
      ro.observe(navEl);
    }

    // Modern mobile visualViewport & virtual keyboard handling
    const vv = window.visualViewport;
    const handleVisualViewportResize = () => {
      if (!vv) return;
      // If viewport shrank noticeably, virtual keyboard is open
      const isKb = vv.height < window.innerHeight * 0.78;
      setIsKeyboardOpen(isKb);
      if (isKb) {
        document.documentElement.style.setProperty('--bottom-nav-height', '0px');
        document.documentElement.style.setProperty('--bottom-content-offset', '0px');
      } else {
        syncHeight();
      }
    };

    // Smoothly scroll active text input into view without obscuring
    const handleFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        if (window.innerWidth < 1024) {
          setIsKeyboardOpen(true);
          document.documentElement.style.setProperty('--bottom-nav-height', '0px');
          document.documentElement.style.setProperty('--bottom-content-offset', '0px');
        }
        setTimeout(() => {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 250);
      }
    };

    const handleFocusOut = () => {
      if (window.innerWidth < 1024) {
        setIsKeyboardOpen(false);
        setTimeout(syncHeight, 200);
      }
    };

    window.addEventListener('resize', syncHeight);
    window.addEventListener('orientationchange', syncHeight);
    window.addEventListener('focusin', handleFocusIn);
    window.addEventListener('focusout', handleFocusOut);
    vv?.addEventListener('resize', handleVisualViewportResize);

    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', syncHeight);
      window.removeEventListener('orientationchange', syncHeight);
      window.removeEventListener('focusin', handleFocusIn);
      window.removeEventListener('focusout', handleFocusOut);
      vv?.removeEventListener('resize', handleVisualViewportResize);
      document.documentElement.style.setProperty('--bottom-nav-height', '0px');
      document.documentElement.style.setProperty('--bottom-content-offset', '0px');
    };
  }, []);

  // Active state matching
  const isHomeActive = activeTab === 'home' || activeTab === 'workspace' || activeTab === 'dashboard';
  const isMatchesActive = activeTab === 'matches' || activeTab === 'live_match';
  const isCompetitionsActive = activeTab === 'competitions' || activeTab === 'tournaments';
  const isMyCricketActive = activeTab === 'my_cricket' || activeTab === 'players';

  return (
    <>
      <nav
        ref={navRef}
        {...smartTabs.interactionProps}
        aria-label="Primary bottom navigation"
        className={`lg:hidden fixed bottom-0 left-0 right-0 z-40 px-2 py-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] transition-all duration-300 ease-out ${
          isKeyboardOpen
            ? 'translate-y-full opacity-0 pointer-events-none'
            : smartTabs.isVisible
            ? 'translate-y-0 opacity-100 bg-slate-950/88 backdrop-blur-xl border-t border-white/20 shadow-[0_-10px_28px_rgba(2,6,23,0.65)]'
            : isHomeRoute
            ? 'translate-y-0 opacity-45 hover:opacity-100 bg-slate-950/25 backdrop-blur-md border-t border-white/10 shadow-none'
            : 'translate-y-0 opacity-65 hover:opacity-100 bg-slate-950/45 backdrop-blur-md border-t border-white/12 shadow-none'
        }`}
      >
        <div className="max-w-lg mx-auto grid grid-cols-5 gap-1">
          {/* 1. Home */}
          <button
            type="button"
            onClick={() => onTabChange('home')}
            className={`min-h-[48px] min-w-0 flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all ${
              !isTargetActive('home')
                ? 'opacity-40 text-slate-600'
                : isHomeActive
                ? 'text-slate-950 font-extrabold bg-gradient-to-b from-cyan-300 to-sky-400 shadow-[0_4px_14px_rgba(34,211,238,0.35)]'
                : 'text-slate-200 hover:text-white hover:bg-white/10'
            }`}
          >
            <LayoutDashboard className={`w-4 h-4 shrink-0 transition-transform ${isHomeActive && isTargetActive('home') ? 'scale-110 text-slate-950' : 'text-cyan-400'}`} />
            <span className={`text-[10px] leading-tight mt-0.5 tracking-tight whitespace-nowrap truncate max-w-full ${!isTargetActive('home') ? 'line-through' : ''}`}>Home</span>
          </button>

          {/* 2. Matches */}
          <button
            type="button"
            onClick={() => onTabChange('matches')}
            className={`relative min-h-[48px] min-w-0 flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all ${
              !isTargetActive('matches')
                ? 'opacity-40 text-slate-600'
                : isMatchesActive
                ? 'text-white font-extrabold bg-gradient-to-b from-rose-500 to-orange-500 shadow-[0_4px_14px_rgba(244,63,94,0.38)]'
                : 'text-slate-200 hover:text-white hover:bg-white/10'
            }`}
          >
            <Radio className={`w-4 h-4 shrink-0 transition-transform ${isMatchesActive && isTargetActive('matches') ? 'scale-110 text-white' : 'text-rose-400'}`} />
            <span className={`text-[10px] leading-tight mt-0.5 tracking-tight whitespace-nowrap truncate max-w-full ${!isTargetActive('matches') ? 'line-through' : ''}`}>Matches</span>
          </button>

          {/* 3. Competitions */}
          <button
            type="button"
            onClick={() => onTabChange('competitions')}
            className={`min-h-[48px] min-w-0 flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all ${
              !isTargetActive('tournaments')
                ? 'opacity-40 text-slate-600'
                : isCompetitionsActive
                ? 'text-slate-950 font-extrabold bg-gradient-to-b from-amber-300 to-yellow-400 shadow-[0_4px_14px_rgba(245,158,11,0.38)]'
                : 'text-slate-200 hover:text-white hover:bg-white/10'
            }`}
          >
            <Trophy className={`w-4 h-4 shrink-0 transition-transform ${isCompetitionsActive && isTargetActive('tournaments') ? 'scale-110 text-slate-950' : 'text-amber-400'}`} />
            <span className={`text-[10px] leading-tight mt-0.5 tracking-tight whitespace-nowrap truncate max-w-full ${!isTargetActive('tournaments') ? 'line-through' : ''}`}>Leagues</span>
          </button>

          {/* 4. My Cricket */}
          <button
            type="button"
            onClick={() => onTabChange('my_cricket')}
            className={`min-h-[48px] min-w-0 flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all ${
              !isTargetActive('players')
                ? 'opacity-40 text-slate-600'
                : isMyCricketActive
                ? 'text-slate-950 font-extrabold bg-gradient-to-b from-emerald-300 to-teal-400 shadow-[0_4px_14px_rgba(16,185,129,0.38)]'
                : 'text-slate-200 hover:text-white hover:bg-white/10'
            }`}
          >
            <Users className={`w-4 h-4 shrink-0 transition-transform ${isMyCricketActive && isTargetActive('players') ? 'scale-110 text-slate-950' : 'text-emerald-400'}`} />
            <span className={`text-[10px] leading-tight mt-0.5 tracking-tight whitespace-nowrap truncate max-w-full ${!isTargetActive('players') ? 'line-through' : ''}`}>My Cricket</span>
          </button>

          {/* 5. More */}
          <button
            type="button"
            onClick={() => setIsMoreOpen(true)}
            className={`relative min-h-[48px] min-w-0 flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all ${
              isMoreOpen
                ? 'text-slate-950 font-extrabold bg-white shadow-md'
                : 'text-slate-200 hover:text-white hover:bg-white/10'
            }`}
          >
            <div className="relative">
              <MoreHorizontal className="w-4 h-4 shrink-0" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-amber-400 rounded-full" />
              )}
            </div>
            <span className="text-[10px] leading-tight mt-0.5 tracking-tight whitespace-nowrap">More</span>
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

          <div className="relative w-full max-w-lg max-h-[82dvh] overflow-y-auto cs-panel border-t border-white/15 rounded-t-3xl shadow-2xl px-4 pt-3 z-10 space-y-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <div className="w-10 h-1 bg-slate-600 rounded-full mx-auto" />
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-400 to-indigo-400 text-slate-950 flex items-center justify-center font-bold shrink-0">
                  +
                </div>
                <h3 className="text-sm font-bold text-white truncate">More Modules &amp; Controls</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsMoreOpen(false)}
                aria-label="Close drawer"
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 gap-2.5 text-xs">
              {/* Cricket Boards */}
              {isTargetActive('boards') && (
                <button
                  onClick={() => {
                    setIsMoreOpen(false);
                    onTabChange('boards');
                  }}
                  className="p-3 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-left space-y-1 transition"
                >
                  <Building className="w-4 h-4 text-emerald-400" />
                  <div className="font-bold text-white">Cricket Boards</div>
                  <div className="text-[10px] text-slate-400">Governance &amp; Affiliations</div>
                </button>
              )}

              {/* Linked Clubs */}
              {isTargetActive('linked_clubs') && (
                <button
                  onClick={() => {
                    setIsMoreOpen(false);
                    onTabChange('linked_clubs');
                  }}
                  className="p-3 rounded-2xl bg-cyan-950/45 hover:bg-cyan-900/50 border border-cyan-500/35 text-left space-y-1 transition"
                >
                  <Link2 className="w-4 h-4 text-cyan-400" />
                  <div className="font-bold text-cyan-200">Linked Clubs</div>
                  <div className="text-[10px] text-slate-400">Real-Time Club Mirrors</div>
                </button>
              )}

              {/* Live Advertising Marketplace */}
              {isTargetActive('advertising') && (
                <button
                  onClick={() => {
                    setIsMoreOpen(false);
                    onTabChange('advertising');
                  }}
                  className="p-3 rounded-2xl bg-gradient-to-br from-amber-950/40 via-emerald-950/40 to-slate-900 hover:bg-slate-800 border border-amber-500/30 text-left space-y-1 transition"
                >
                  <Radio className="w-4 h-4 text-amber-400" />
                  <div className="font-bold text-amber-300">Sponsor &amp; Ad Hub</div>
                  <div className="text-[10px] text-slate-400">Showcase your business live on screen</div>
                </button>
              )}

              {/* Training Sessions */}
              {isTargetActive('sessions') && (
                <button
                  onClick={() => {
                    setIsMoreOpen(false);
                    onTabChange('sessions');
                  }}
                  className="p-3 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-left space-y-1 transition"
                >
                  <CalendarDays className="w-4 h-4 text-emerald-400" />
                  <div className="font-bold text-white">Training Sessions</div>
                  <div className="text-[10px] text-slate-400">Drills &amp; Nets Schedule</div>
                </button>
              )}

              {/* Targets & Bowling Plans */}
              {isTargetActive('plans') && (
                <button
                  onClick={() => {
                    setIsMoreOpen(false);
                    onTabChange('plans');
                  }}
                  className="p-3 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-left space-y-1 transition"
                >
                  <Target className="w-4 h-4 text-cyan-400" />
                  <div className="font-bold text-white">Plans &amp; Targets</div>
                  <div className="text-[10px] text-slate-400">Skill Goals &amp; Metrics</div>
                </button>
              )}

              {/* Unified App Admin Control System (App Admin Only) */}
              {canAccessAdminHub(user) && (
                <button
                  onClick={() => {
                    setIsMoreOpen(false);
                    onTabChange('admin_hub');
                  }}
                  className="p-3 rounded-2xl bg-emerald-950/50 hover:bg-emerald-900/50 border border-emerald-500/45 text-left space-y-1 transition col-span-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      <span className="font-bold text-emerald-200">App Admin Control System</span>
                    </div>
                    <span className="text-[10px] text-emerald-300">
                      Unified Admin Suite
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400">
                    All App Admin controls in one organized place (Functions, Users, Payments, Themes, Security)
                  </div>
                </button>
              )}

              {/* App Functions Control Dashboard (App Admin Only) */}
              {canAccessAppFunctionsControl(user) && (
                <button
                  onClick={() => {
                    setIsMoreOpen(false);
                    onTabChange('app_functions');
                  }}
                  className="p-3 rounded-2xl bg-emerald-950/40 hover:bg-emerald-950/60 border border-emerald-500/40 text-left space-y-1 transition col-span-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <SlidersHorizontal className="w-4 h-4 text-emerald-400" />
                      <span className="font-bold text-emerald-200">App Functions Control</span>
                    </div>
                    <span className="text-[10px] text-emerald-300">
                      Order · Toggle · Remove
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400">
                    View all ordered app functions, temporarily disable or delete modules
                  </div>
                </button>
              )}

              {/* 3D App Architecture & Workflow Telemetry (App Admin Only) */}
              {canAccessAdminHub(user) && (
                <button
                  onClick={() => {
                    setIsMoreOpen(false);
                    onTabChange('architecture_3d');
                  }}
                  className="p-3 rounded-2xl bg-sky-950/45 hover:bg-sky-900/50 border border-sky-500/40 text-left space-y-1 transition col-span-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Cpu className="w-4 h-4 text-sky-400" />
                      <span className="font-bold text-sky-200">3D App Architecture</span>
                    </div>
                    <span className="text-[10px] text-sky-300">
                      Live Telemetry &amp; Health
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Inspect live workflow traffic, bottlenecks, and weak functions in 3D
                  </div>
                </button>
              )}

              {/* Theme Manager */}
              {hasThemeAccess && onOpenThemeManager && (
                <button
                  onClick={() => {
                    setIsMoreOpen(false);
                    onOpenThemeManager();
                  }}
                  className="p-3 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-emerald-500/30 text-left space-y-1 transition"
                >
                  <Palette className="w-4 h-4 text-emerald-400" />
                  <div className="font-bold text-emerald-300">Theme Manager</div>
                  <div className="text-[10px] text-slate-400">Stadium Colors &amp; Palettes</div>
                </button>
              )}

              {/* Brand Identity Specs */}
              {onOpenBrandIdentity && (
                <button
                  onClick={() => {
                    setIsMoreOpen(false);
                    onOpenBrandIdentity();
                  }}
                  className="p-3 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-cyan-500/30 text-left space-y-1 transition"
                >
                  <Award className="w-4 h-4 text-cyan-400" />
                  <div className="font-bold text-cyan-300">Brand Identity</div>
                  <div className="text-[10px] text-slate-400">Logo System &amp; Graphics</div>
                </button>
              )}

              {/* Notifications */}
              {onOpenNotifications && (
                <button
                  onClick={() => {
                    setIsMoreOpen(false);
                    onOpenNotifications();
                  }}
                  className="p-3 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-left space-y-1 transition"
                >
                  <Bell className="w-4 h-4 text-amber-400" />
                  <div className="font-bold text-white">Notifications</div>
                  <div className="text-[10px] text-slate-400">Alerts &amp; Match Updates</div>
                </button>
              )}

              {/* What's New & Updates */}
              {onOpenWhatsNew && (
                <button
                  onClick={() => {
                    setIsMoreOpen(false);
                    onOpenWhatsNew();
                  }}
                  className="p-3 rounded-2xl bg-gradient-to-br from-amber-950/50 via-rose-950/40 to-indigo-950/50 hover:from-amber-900/50 border border-amber-400/40 text-left space-y-1 transition"
                >
                  <Flame className="w-4 h-4 text-amber-300" />
                  <div className="font-bold text-amber-200">What&apos;s New</div>
                  <div className="text-[10px] text-slate-300">Hourly &amp; Daily Updates</div>
                </button>
              )}

              {/* Broadcast Center: STRICTLY GUARDED. APP ADMIN ONLY BY DEFAULT */}
              {hasBroadcastAccess && (
                <button
                  onClick={() => {
                    setIsMoreOpen(false);
                    onTabChange('broadcast_center');
                  }}
                  className="p-3 rounded-2xl bg-rose-950/40 hover:bg-rose-950/60 border border-rose-500/40 text-left space-y-1 transition col-span-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Tv className="w-4 h-4 text-rose-400" />
                      <span className="font-bold text-rose-200">Broadcast Center (Admin Only)</span>
                    </div>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500 text-white font-mono font-bold">
                      OBS / vMix
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400">Scorebugs, lower-thirds &amp; hardware feeds</div>
                </button>
              )}

              {/* AI Command Center */}
              {hasAiAccess && (
                <button
                  onClick={() => {
                    setIsMoreOpen(false);
                    onTabChange('ai_command_center');
                  }}
                  className="p-3 rounded-2xl bg-cyan-950/40 hover:bg-cyan-950/60 border border-cyan-500/40 text-left space-y-1 transition col-span-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Terminal className="w-4 h-4 text-cyan-400" />
                      <span className="font-bold text-cyan-200">AI Command Center</span>
                    </div>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500 text-slate-950 font-mono font-bold">
                      15 Operations
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400">Multi-Model OS, QA verification &amp; scheduling</div>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
