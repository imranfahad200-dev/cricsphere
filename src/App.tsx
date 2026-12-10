import React, { useState, useEffect } from 'react';
import { db } from './services/db';
import { AcademyState, UserRole, Player, UserAccount } from './types';
import { authService } from './services/authService';
import { syncService } from './services/syncService';
import { cricketEngine } from './services/cricketEngine';
import { boardService } from './services/boardService';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useAppTheme } from './hooks/useAppTheme';
import { themeService } from './services/themeService';

// UI Components
import { Navbar } from './components/Navbar';
import { BottomNav, NavTab } from './components/BottomNav';
import { DashboardView } from './components/DashboardView';
import { UserDashboardView } from './components/UserDashboardView';
import { HomeDashboardView } from './components/home/HomeDashboardView';
import { MatchesCenterView } from './components/matches/MatchesCenterView';
import { MyCricketView } from './components/mycricket/MyCricketView';
import { MoreDrawerModal } from './components/more/MoreDrawerModal';
import { PublicScoreboardView } from './components/PublicScoreboardView';
import { PlayerListView } from './components/PlayerListView';
import { PlayerDetailView } from './components/PlayerDetailView';
import { TrainingSessionsView } from './components/TrainingSessionsView';
import { PlansAndTargetsView } from './components/PlansAndTargetsView';
import { AiCoachView } from './components/AiCoachView';
import { LiveMatchBroadcast } from './components/LiveMatchBroadcast';
import { TournamentHubView } from './components/TournamentHubView';
import { CricketBoardsView } from './components/CricketBoardsView';
import { BoardDashboardView } from './components/BoardDashboardView';
import { AiCommandCenterView } from './components/ai/AiCommandCenterView';
import { BroadcastOverlayView } from './components/BroadcastOverlayView';
import { PublicBroadcastOverlay } from './components/broadcast/PublicBroadcastOverlay';
import { BroadcastCenterView } from './components/broadcast/BroadcastCenterView';
import { GroundScreenDisplay } from './components/broadcast/GroundScreenDisplay';
import { LiveAdMarketplaceView } from './components/advertising/LiveAdMarketplaceView';
import { AppFunctionsDashboardView } from './components/AppFunctionsDashboardView';
import { AppAdminHubView } from './components/admin/AppAdminHubView';
import { appFunctionsService } from './services/appFunctionsService';
import {
  canAccessAdminHub,
  canAccessFunctionTarget,
  canAccessSecurityCenter,
  canManageThemes,
  isAppAdmin,
} from './utils/rbac';

// Modals
import { AuthModal } from './components/AuthModal';
import { AuthPortal } from './components/auth/AuthPortal';
import { AdminAccessModal } from './components/auth/AdminAccessModal';
import { CrickslabStartupSplash } from './components/auth/CrickslabStartupSplash';
import { CreateMatchModal } from './components/CreateMatchModal';
import { CreateTournamentModal } from './components/CreateTournamentModal';
import { CreateLeagueModal } from './components/CreateLeagueModal';
import { RegisterTeamModal } from './components/RegisterTeamModal';
import { CreateBoardModal } from './components/CreateBoardModal';
import { NewPlayerModal } from './components/NewPlayerModal';
import { CreateSessionModal } from './components/CreateSessionModal';
import { BattingAssessmentModal } from './components/BattingAssessmentModal';
import { BowlingAssessmentModal } from './components/BowlingAssessmentModal';
import { BowlingCorrectionPlanModal } from './components/BowlingCorrectionPlanModal';
import { SmartTargetModal } from './components/SmartTargetModal';
import { LogMatchModal } from './components/LogMatchModal';
import { LogFitnessModal } from './components/LogFitnessModal';
import { MediaUploadModal } from './components/MediaUploadModal';
import { PlayerReportModal } from './components/PlayerReportModal';
import { NotificationsModal } from './components/NotificationsModal';
import { AdminThemeManagerModal } from './components/common/AdminThemeManagerModal';
import { BrandIdentityShowcaseModal } from './components/common/BrandIdentityShowcaseModal';
import { SecurityCenterModal } from './components/security/SecurityCenterModal';
import { CheckoutModal } from './components/payment/CheckoutModal';
import { UserPurchasesModal } from './components/payment/UserPurchasesModal';
import { AdminPaymentDashboardModal } from './components/payment/AdminPaymentDashboardModal';
import { AdminAdvertisingControlCenterModal } from './components/advertising/AdminAdvertisingControlCenterModal';

export default function App() {
  const { theme, settings } = useAppTheme();
  const [state, setState] = useState<AcademyState>(db.getState());
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => authService.getUser());
  const [syncStatus, setSyncStatus] = useState<'SYNCED' | 'SYNCING' | 'OFFLINE'>('SYNCED');

  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('matchId') || null;
    }
    return null;
  });

  const [selectedBoardId, setSelectedBoardId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('boardId') || null;
    }
    return null;
  });

  const [isSharedBoardMode, setIsSharedBoardMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return (
        params.get('view') === 'board_dashboard' &&
        Boolean(params.get('boardId')) &&
        (params.get('shareBoard') === 'true' || params.get('share') === 'true')
      );
    }
    return false;
  });

  const [broadcastToken] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const bToken = params.get('token') || params.get('broadcast_token');
      if (params.get('view') === 'broadcast_live' || (bToken && bToken.startsWith('cs_bcast_'))) {
        return bToken || '';
      }
      const pathMatch = window.location.pathname.match(/\/broadcast\/live\/([^/?#]+)/);
      if (pathMatch && pathMatch[1]) {
        return pathMatch[1];
      }
    }
    return null;
  });

  const [sharedScorerToken, setSharedScorerToken] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tok = params.get('scorerToken');
      const mId = params.get('matchId');
      if (tok && mId) {
        cricketEngine.setMatchScorerToken(mId, tok);
      }
      return tok || null;
    }
    return null;
  });

  const [currentView, setCurrentView] = useState<
    NavTab | 'player_detail' | 'tournaments' | 'public_scoreboard' | 'workspace' | 'boards' | 'board_dashboard' | 'ai_command_center' | 'broadcast_overlay' | 'broadcast_center' | 'app_functions' | 'admin_hub'
  >(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('view') === 'admin' || params.get('view') === 'admin_hub') {
        return 'admin_hub';
      }
      if (params.get('view') === 'app_functions' || params.get('view') === 'functions_control') {
        return 'app_functions';
      }
      if (params.get('view') === 'broadcast_center' || params.get('view') === 'broadcast') {
        return 'broadcast_center';
      }
      if (params.get('view') === 'broadcast_overlay' || params.get('overlay') === 'true') {
        return 'broadcast_overlay';
      }
      if (params.get('scorerToken') && params.get('matchId')) {
        return 'live_match';
      }
      if (params.get('public') === 'true') {
        return 'public_scoreboard';
      }
      if (params.get('view') === 'ai' || params.get('view') === 'ai_command_center') {
        return 'ai_command_center';
      }
      if (params.get('view') === 'live_match') {
        return 'live_match';
      }
      if (params.get('view') === 'workspace') {
        return 'workspace';
      }
      if (params.get('view') === 'tournaments') {
        return 'tournaments';
      }
      if (params.get('view') === 'boards') {
        return 'boards';
      }
      if (params.get('view') === 'board_dashboard') {
        return 'board_dashboard';
      }
      if (params.get('view') === 'advertising' || params.get('view') === 'ads') {
        return 'advertising';
      }
    }
    return 'workspace';
  });

  const [, setAppFunctionsRevision] = useState(0);

  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [previousView, setPreviousView] = useState<string>('workspace');

  // Online & PWA Install hooks
  const isOnline = useOnlineStatus();
  const { isInstallable, promptInstall } = usePWAInstall();

  // Auth & Creation Modals
  const [authChecked, setAuthChecked] = useState(false);
  const [minSplashDone, setMinSplashDone] = useState(false);
  const [showStartupSplash, setShowStartupSplash] = useState(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (
      params.get('view') === 'ground_screen' ||
      params.get('ground_screen') === 'true' ||
      (params.get('view') === 'board_dashboard' &&
        Boolean(params.get('boardId')) &&
        (params.get('shareBoard') === 'true' || params.get('share') === 'true'))
    ) {
      return false;
    }
    return true;
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>('login');
  const [isAdminAccessModalOpen, setIsAdminAccessModalOpen] = useState(false);
  const [isCreateMatchModalOpen, setIsCreateMatchModalOpen] = useState(false);
  const [isCreateTournamentModalOpen, setIsCreateTournamentModalOpen] = useState(false);
  const [isCreateLeagueModalOpen, setIsCreateLeagueModalOpen] = useState(false);
  const [isRegisterTeamModalOpen, setIsRegisterTeamModalOpen] = useState(false);
  const [isCreateBoardModalOpen, setIsCreateBoardModalOpen] = useState(false);
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  const [isBrandIdentityModalOpen, setIsBrandIdentityModalOpen] = useState(false);
  const [isMoreDrawerOpen, setIsMoreDrawerOpen] = useState(false);
  const [isSecurityCenterOpen, setIsSecurityCenterOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('view') === 'security' || params.get('view') === 'security_center';
    }
    return false;
  });
  const [securityCenterTab, setSecurityCenterTab] = useState<'overview' | 'factors' | 'sessions' | 'audit' | 'admin'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab');
      if (tab === 'admin' || tab === 'audit' || tab === 'sessions' || tab === 'factors') return tab;
    }
    return 'overview';
  });

  // Payment & Checkout States
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('view') === 'checkout' || params.get('checkout') === 'true';
    }
    return false;
  });
  const [checkoutProductId, setCheckoutProductId] = useState<string | undefined>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('product') || params.get('plan') || undefined;
    }
    return undefined;
  });
  const [isUserPurchasesModalOpen, setIsUserPurchasesModalOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('view') === 'purchases' || params.get('view') === 'billing';
    }
    return false;
  });
  const [isAdminPaymentModalOpen, setIsAdminPaymentModalOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('view') === 'admin_payments' || params.get('view') === 'revenue';
    }
    return false;
  });
  const [isAdminAdvertisingModalOpen, setIsAdminAdvertisingModalOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('view') === 'admin_advertising' || params.get('view') === 'ad_admin';
    }
    return false;
  });

  // Parameterized modals
  const [isNewPlayerModalOpen, setIsNewPlayerModalOpen] = useState(false);
  const [isCreateSessionModalOpen, setIsCreateSessionModalOpen] = useState(false);
  const [isNotificationsModalOpen, setIsNotificationsModalOpen] = useState(false);
  const [modalPlayerId, setModalPlayerId] = useState<string>('');
  const [isBattingModalOpen, setIsBattingModalOpen] = useState(false);
  const [isBowlingModalOpen, setIsBowlingModalOpen] = useState(false);
  const [isBowlingPlanModalOpen, setIsBowlingPlanModalOpen] = useState(false);
  const [isSmartTargetModalOpen, setIsSmartTargetModalOpen] = useState(false);
  const [isLogMatchModalOpen, setIsLogMatchModalOpen] = useState(false);
  const [isLogFitnessModalOpen, setIsLogFitnessModalOpen] = useState(false);
  const [isMediaModalOpen, setIsMediaModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  // AI Coach state
  const [aiCoachProblem, setAiCoachProblem] = useState('');
  const [aiCoachTargetPlayer, setAiCoachTargetPlayer] = useState<Player | undefined>(undefined);

  // Persistent Auth Initialization
  useEffect(() => {
    const unsubAuth = authService.subscribe((u) => {
      setCurrentUser(u);
    });

    const splashTimer = setTimeout(() => {
      setMinSplashDone(true);
    }, 950);

    authService
      .fetchCurrentUser()
      .catch(() => {})
      .finally(() => {
        setAuthChecked(true);
      });

    const unsubDb = db.subscribe((newState) => {
      setState(newState);
    });

    const unsubFunctions = appFunctionsService.subscribe(() => {
      setAppFunctionsRevision((rev) => rev + 1);
    });

    // Hydrate persisted Function Control & Global Theme immediately on app launch (even before login)
    appFunctionsService.fetchFunctions().catch(() => {});
    themeService.fetchServerConfig().catch(() => {});
    const stopFunctionsAutoSync = appFunctionsService.startAutoSync(15000);

    const syncGlobalSettings = () => {
      appFunctionsService.fetchFunctions().catch(() => {});
      themeService.fetchServerConfig().catch(() => {});
      if (authService.isAuthenticated()) {
        authService.reportPresence(false).catch(() => {});
      }
    };

    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        syncGlobalSettings();
      }
    };

    window.addEventListener('focus', syncGlobalSettings);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearTimeout(splashTimer);
      stopFunctionsAutoSync();
      window.removeEventListener('focus', syncGlobalSettings);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      unsubAuth();
      unsubDb();
      unsubFunctions();
    };
  }, []);

  // Cloud Sync, User Account Workspace Hydration & Module Registry sync strictly after user is authenticated
  useEffect(() => {
    if (!currentUser) return;

    authService.reportPresence(true).catch(() => {});

    setSyncStatus('SYNCING');
    cricketEngine
      .syncForAuthenticatedUser(currentUser)
      .then(() => syncService.processQueue())
      .then(() => {
        setSyncStatus('SYNCED');
      })
      .catch(() => {
        setSyncStatus('OFFLINE');
      });

    appFunctionsService.fetchFunctions().catch(() => {});
    themeService.fetchServerConfig().catch(() => {});
  }, [currentUser?.id, currentUser?.localMobile, isOnline]);

  const handleOpenAuth = (mode: 'login' | 'signup' = 'login') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const handleLogout = async () => {
    cricketEngine.resetWorkspaceOnLogout();
    await authService.logout();
    setCurrentUser(null);
    // Keep persisted Function Control & Global Theme active & freshly synced after logout
    appFunctionsService.fetchFunctions().catch(() => {});
    themeService.fetchServerConfig().catch(() => {});
  };

  // Quick navigation helpers
  const handleSelectPlayer = (playerId: string) => {
    setPreviousView(currentView);
    setSelectedPlayerId(playerId);
    setCurrentView('player_detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAiCoachWithContext = (prob: string, player?: Player) => {
    setAiCoachProblem(prob);
    setAiCoachTargetPlayer(player);
    setCurrentView('ai_coach');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Robust universal player resolution across Academy DB, Board Registry, and Authoritative Engine
  const resolvePlayer = (id: string | null): Player | undefined => {
    if (!id) return undefined;
    // 1. Academy players state
    const fromAcademy = (state.players || []).find((p) => p.id === id);
    if (fromAcademy) return fromAcademy;

    // 2. Board Service registered players
    const fromBoardService = boardService.getPlayerById(id);
    if (fromBoardService) return fromBoardService;

    // 3. Authoritative Cricket Engine player
    const fromEngine = cricketEngine.getAuthoritativePlayer(id);
    if (fromEngine) return fromEngine;

    // 4. All Board players array
    const fromAllBoards = boardService.getAllPlayers().find((p) => p.id === id);
    if (fromAllBoards) return fromAllBoards;

    // 5. Case-insensitive or registration number fallback
    const cleanId = id.trim().toLowerCase();
    const fallbackMatch =
      (state.players || []).find((p) => p.id.toLowerCase() === cleanId) ||
      boardService.getAllPlayers().find(
        (p) => p.id.toLowerCase() === cleanId || (p.registrationNumber && p.registrationNumber.toLowerCase() === cleanId)
      );
    if (fallbackMatch) return fallbackMatch;

    // 6. Name match fallback
    const byName =
      (state.players || []).find((p) => p.name?.toLowerCase() === cleanId) ||
      boardService.getAllPlayers().find((p) => p.name?.toLowerCase() === cleanId);
    if (byName) return byName;

    return undefined;
  };

  const selectedPlayer = resolvePlayer(selectedPlayerId);

  // Live Scoring Immersive Mode coordination
  const [isLiveScoringActive, setIsLiveScoringActive] = useState(false);
  const isImmersiveScoringMode = currentView === 'live_match' && isLiveScoringActive;

  // Dynamic bottom nav badge counts
  const activeFlawsCount = (state.bowlingPlans || []).filter((p) => p.status !== 'Completed').length;

  // Public Read-Only Broadcast Overlay (OBS / vMix Token Source Only)
  if (broadcastToken !== null) {
    return <PublicBroadcastOverlay token={broadcastToken} />;
  }

  // Isolated Single-Board Shared View (bypasses login wall & hides global navigation/other boards)
  if (isSharedBoardMode && selectedBoardId) {
    const boardFeatureCheck = appFunctionsService.isTargetEnabled('board_dashboard');
    return (
      <div className={`min-h-screen min-h-[100dvh] bg-slate-950 text-slate-100 font-sans app-dynamic-theme-root ${theme?.rootClass || 'theme-emerald-turf'}`}>
        <main className="max-w-6xl mx-auto px-3.5 py-5">
          {!boardFeatureCheck.allowed ? (
            <div className="p-8 text-center bg-slate-900 border border-slate-800 rounded-3xl">
              <h2 className="text-lg font-bold text-white mb-1">Shared Cricket Board Unavailable</h2>
              <p className="text-xs text-slate-400">{boardFeatureCheck.record?.disabledReason || 'This board module is currently disabled.'}</p>
            </div>
          ) : (
            <BoardDashboardView
              boardId={selectedBoardId}
              user={currentUser}
              isSharedView={true}
              onBack={() => {}}
              onExitSharedView={
                isAppAdmin(currentUser)
                  ? () => {
                      setIsSharedBoardMode(false);
                      setCurrentView('boards');
                      if (typeof window !== 'undefined') {
                        window.history.replaceState({}, '', window.location.pathname);
                      }
                    }
                  : undefined
              }
              onSelectTeam={undefined}
              onSelectPlayer={undefined}
              onOpenScoring={undefined}
              onOpenPublicScorecard={undefined}
            />
          )}
        </main>
      </div>
    );
  }

  // Colorful Crickslab-style startup splash on initial launch while checking session
  if (!authChecked || (showStartupSplash && !minSplashDone)) {
    return (
      <CrickslabStartupSplash
        onSkip={() => {
          setMinSplashDone(true);
          setShowStartupSplash(false);
        }}
      />
    );
  }

  if (!currentUser) {
    return (
      <AuthPortal
        isGate
        initialMode={authModalMode}
        coScorerInviteMatchId={sharedScorerToken && selectedMatchId ? selectedMatchId : undefined}
        onSuccess={(user) => {
          setCurrentUser(user);
        }}
      />
    );
  }

  // Standalone Stadium Ground Screen Display
  const isGroundScreenStandalone =
    typeof window !== 'undefined' &&
    (new URLSearchParams(window.location.search).get('view') === 'ground_screen' ||
      new URLSearchParams(window.location.search).get('ground_screen') === 'true');

  if (isGroundScreenStandalone) {
    return <GroundScreenDisplay matchId={selectedMatchId || undefined} isStandalone />;
  }

  if (currentView === 'broadcast_overlay') {
    return (
      <BroadcastOverlayView
        matchId={selectedMatchId || undefined}
        onBack={() => {
          setCurrentView('live_match');
        }}
      />
    );
  }

  return (
    <div className={`${isImmersiveScoringMode ? 'h-dvh max-h-dvh overflow-hidden' : 'min-h-screen min-h-[100dvh]'} bg-slate-950 text-slate-100 flex flex-col font-sans app-dynamic-theme-root ${theme?.rootClass || 'theme-emerald-turf'}`}>
      {/* Staged App Mutation Banner (App Admin Only) */}
      {!isImmersiveScoringMode && isAppAdmin(currentUser) && settings?.stagedMutation && (
        <div className="bg-gradient-to-r from-amber-950/95 via-slate-900 to-amber-950/95 border-b border-amber-500/50 px-4 py-2 text-xs flex items-center justify-between gap-3 text-amber-200 z-40 shadow-lg">
          <div className="flex items-center gap-2.5 truncate">
            <span className="truncate">
              <strong>AI Mutation Staged:</strong> {settings.stagedMutation.title} (Level 2 Approval Required)
            </span>
          </div>
          <button
            onClick={() => {
              setCurrentView('ai_command_center');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] transition shrink-0 shadow"
          >
            Review & Authorize
          </button>
        </div>
      )}

      {/* Top Navbar */}
      {!isImmersiveScoringMode && (
        <Navbar
          user={currentUser}
          activeNav={currentView}
          onNavigate={(nav) => {
            setCurrentView(nav as any);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          unreadNotificationsCount={(state.notifications || []).filter((n) => !n.isRead).length}
          onOpenAuth={handleOpenAuth}
          onLogout={handleLogout}
          onOpenNotifications={() => setIsNotificationsModalOpen(true)}
          onOpenSecurityCenter={(tab) => {
            setSecurityCenterTab(tab || 'overview');
            setIsSecurityCenterOpen(true);
          }}
          onOpenCheckout={(productId) => {
            setCheckoutProductId(productId);
            setIsCheckoutModalOpen(true);
          }}
          onOpenPurchases={() => setIsUserPurchasesModalOpen(true)}
          onOpenAdminPayments={() => setIsAdminPaymentModalOpen(true)}
          onOpenAdminAdvertising={() => setIsAdminAdvertisingModalOpen(true)}
          onOpenThemeManager={() => setIsThemeModalOpen(true)}
          onOpenBrandIdentity={() => setIsBrandIdentityModalOpen(true)}
          onSelectMatch={(mId) => {
            setSelectedMatchId(mId);
            setCurrentView('live_match');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onSelectTournament={(_tournId) => {
            setCurrentView('tournaments');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onSelectBoard={(bId) => {
            setSelectedBoardId(bId);
            setCurrentView('board_dashboard');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onSelectPlayer={(pId) => {
            setPreviousView(currentView);
            setSelectedPlayerId(pId);
            setCurrentView('player_detail');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenCreateMatch={() => {
            if (!currentUser) {
              handleOpenAuth('login');
            } else {
              setIsCreateMatchModalOpen(true);
            }
          }}
          onOpenCreateTournament={() => {
            if (!currentUser) {
              handleOpenAuth('login');
            } else {
              setIsCreateTournamentModalOpen(true);
            }
          }}
          onOpenCreateLeague={() => {
            if (!currentUser) {
              handleOpenAuth('login');
            } else {
              setIsCreateLeagueModalOpen(true);
            }
          }}
          onOpenRegisterTeam={() => {
            if (!currentUser) {
              handleOpenAuth('login');
            } else {
              setIsRegisterTeamModalOpen(true);
            }
          }}
          onOpenCreateBoard={
            isAppAdmin(currentUser)
              ? () => {
                  setIsCreateBoardModalOpen(true);
                }
              : undefined
          }
          onOpenMoreDrawer={() => setIsMoreDrawerOpen(true)}
          onOpenAdminAccess={
            isAppAdmin(currentUser)
              ? () => setIsAdminAccessModalOpen(true)
              : undefined
          }
          syncStatus={!isOnline ? 'OFFLINE' : syncStatus}
        />
      )}

      {/* Main View Area */}
      <main className={`flex-1 ${isImmersiveScoringMode ? 'h-dvh max-h-dvh overflow-hidden w-full p-0' : 'overflow-x-hidden min-h-0 has-bottom-nav-offset'}`}>
        {(() => {
          const availability = appFunctionsService.isTargetEnabled(currentView);
          const roleAccess = canAccessFunctionTarget(currentUser, currentView);

          if (!availability.allowed && currentView !== 'app_functions') {
            const isDeleted = availability.status === 'DELETED';
            return (
              <div className="max-w-lg mx-auto my-14 p-6 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-4">
                <h2 className="text-lg font-bold text-white">
                  {isDeleted ? 'Function Removed' : 'Function Temporarily Disabled'}
                </h2>
                <p className="text-sm text-slate-300" dir="rtl">
                  {isDeleted
                    ? 'یہ فنکشن ایپ ایڈمن کی جانب سے حذف کر دیا گیا ہے اور فی الحال دستیاب نہیں ہے۔'
                    : 'یہ فنکشن فی الحال ایپ ایڈمن کی جانب سے عارضی طور پر بند ہے، براہ کرم بعد میں دوبارہ کوشش کریں۔'}
                </p>
                {availability.record?.disabledReason && !isDeleted && (
                  <p className="text-xs text-amber-300">
                    Reason: {availability.record.disabledReason}
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  {isAppAdmin(currentUser) && (
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentView('app_functions');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition"
                    >
                      Open App Functions Control
                    </button>
                  )}
                  {currentView !== 'workspace' && (
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentView('workspace');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="px-4 py-2 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-200 font-semibold text-xs transition"
                    >
                      Return to Home
                    </button>
                  )}
                </div>
              </div>
            );
          }

          if (!roleAccess.allowed) {
            return (
              <div className="max-w-lg mx-auto my-14 p-6 rounded-2xl bg-slate-900 border border-amber-500/35 text-center space-y-4 shadow-xl">
                <h2 className="text-lg font-bold text-white">
                  {roleAccess.requiresAdmin
                    ? 'App Administrator Access Only'
                    : 'Authorized Sign In Required'}
                </h2>
                <p className="text-xs text-slate-300">{roleAccess.reasonEn}</p>
                <p className="text-sm text-amber-200" dir="rtl">
                  {roleAccess.reasonUr}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  {!currentUser && (
                    <button
                      type="button"
                      onClick={() => handleOpenAuth('login')}
                      className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition"
                    >
                      Sign In · لاگ اِن کریں
                    </button>
                  )}
                  {currentView !== 'workspace' && (
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentView('workspace');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="px-4 py-2 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-200 font-semibold text-xs transition"
                    >
                      Return to Home
                    </button>
                  )}
                </div>
              </div>
            );
          }

          return null;
        })()}

        {/* VIEW 1: HOME COMMAND CENTER (Good Morning greeting, Live Now, Quick Actions, Upcoming & Recent) */}
        {appFunctionsService.isTargetEnabled(currentView).allowed && (currentView === 'home' || currentView === 'workspace' || currentView === 'dashboard') && (
          <HomeDashboardView
            user={currentUser}
            onOpenCreateMatch={() => {
              if (!currentUser) {
                handleOpenAuth('login');
              } else {
                setIsCreateMatchModalOpen(true);
              }
            }}
            onOpenCreateTournament={() => {
              if (!currentUser) {
                handleOpenAuth('login');
              } else {
                setIsCreateTournamentModalOpen(true);
              }
            }}
            onOpenCreateLeague={() => {
              if (!currentUser) {
                handleOpenAuth('login');
              } else {
                setIsCreateLeagueModalOpen(true);
              }
            }}
            onOpenRegisterTeam={() => {
              if (!currentUser) {
                handleOpenAuth('login');
              } else {
                setIsRegisterTeamModalOpen(true);
              }
            }}
            onScoreMatch={(mId) => {
              setSelectedMatchId(mId);
              setCurrentView('live_match');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onViewPublicScoreboard={(mId) => {
              setSelectedMatchId(mId);
              setCurrentView('public_scoreboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateToMatches={() => {
              setCurrentView('matches');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateToCompetitions={() => {
              setCurrentView('competitions');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateToMyCricket={() => {
              setCurrentView('my_cricket');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateToBoards={() => {
              setCurrentView('boards');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectTournament={(_tournId) => {
              setCurrentView('competitions');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectBoard={(bId) => {
              setSelectedBoardId(bId);
              setCurrentView('board_dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectPlayer={handleSelectPlayer}
            onNavigateToAiCommand={() => {
              setCurrentView('ai_command_center');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateToAppFunctions={() => {
              setCurrentView('app_functions');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateToPlayers={() => {
              setCurrentView('players');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateToSessions={() => {
              setCurrentView('sessions');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateToPlans={() => {
              setCurrentView('plans');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateToAiCoach={() => {
              setCurrentView('ai_coach');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateToAdvertising={() => {
              setCurrentView('advertising');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateToBroadcast={() => {
              setCurrentView('broadcast_center');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenSecurityCenter={() => {
              setSecurityCenterTab('overview');
              setIsSecurityCenterOpen(true);
            }}
            onOpenThemeManager={() => setIsThemeModalOpen(true)}
            onOpenPayments={() => setIsUserPurchasesModalOpen(true)}
            onOpenAdminAccess={
              isAppAdmin(currentUser)
                ? () => setIsAdminAccessModalOpen(true)
                : undefined
            }
            onNavigateToAdminHub={
              canAccessAdminHub(currentUser)
                ? () => {
                    setCurrentView('admin_hub');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                : undefined
            }
          />
        )}

        {/* VIEW 0A: UNIFIED APP ADMIN CONTROL SYSTEM (Strictly App Admin Only) */}
        {currentView === 'admin_hub' && canAccessAdminHub(currentUser) && (
          <AppAdminHubView
            user={currentUser}
            onBackHome={() => {
              setCurrentView('workspace');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onRequireAuth={() => handleOpenAuth('login')}
            onOpenTarget={(target) => {
              if (target === 'modal:register_team') {
                setIsRegisterTeamModalOpen(true);
              } else if (target === 'modal:payments') {
                setIsUserPurchasesModalOpen(true);
              } else if (target === 'modal:notifications') {
                setIsNotificationsModalOpen(true);
              } else if (target === 'modal:themes') {
                setIsThemeModalOpen(true);
              } else if (target === 'modal:security') {
                setSecurityCenterTab('overview');
                setIsSecurityCenterOpen(true);
              } else {
                setCurrentView(target as any);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            onOpenAdminPayments={() => setIsAdminPaymentModalOpen(true)}
            onOpenAdminAdvertising={() => setIsAdminAdvertisingModalOpen(true)}
            onOpenThemeManager={() => setIsThemeModalOpen(true)}
            onOpenBroadcastCenter={() => {
              setCurrentView('broadcast_center');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenAiCommandCenter={() => {
              setCurrentView('ai_command_center');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenSecurityCenter={(tab) => {
              setSecurityCenterTab(tab || 'admin');
              setIsSecurityCenterOpen(true);
            }}
          />
        )}

        {/* VIEW 0: APP FUNCTIONS ORDERED CONTROL DASHBOARD (App Admin Only) */}
        {currentView === 'app_functions' && canAccessFunctionTarget(currentUser, 'app_functions').allowed && (
          <AppFunctionsDashboardView
            user={currentUser}
            onBackHome={() => {
              setCurrentView('workspace');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onRequireAuth={() => handleOpenAuth('login')}
            onOpenTarget={(target) => {
              if (target === 'modal:register_team') {
                setIsRegisterTeamModalOpen(true);
              } else if (target === 'modal:payments') {
                setIsUserPurchasesModalOpen(true);
              } else if (target === 'modal:notifications') {
                setIsNotificationsModalOpen(true);
              } else if (target === 'modal:themes') {
                setIsThemeModalOpen(true);
              } else if (target === 'modal:security') {
                setSecurityCenterTab('overview');
                setIsSecurityCenterOpen(true);
              } else {
                setCurrentView(target as any);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          />
        )}

        {/* VIEW 1B: MATCHES CENTER (Live Now, Upcoming, My Matches, Completed) */}
        {appFunctionsService.isTargetEnabled('matches').allowed && currentView === 'matches' && (
          <MatchesCenterView
            user={currentUser}
            selectedMatchId={selectedMatchId}
            onOpenCreateMatch={() => {
              if (!currentUser) {
                handleOpenAuth('login');
              } else {
                setIsCreateMatchModalOpen(true);
              }
            }}
            onScoreMatch={(mId) => {
              setSelectedMatchId(mId);
              setCurrentView('live_match');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onViewPublicScoreboard={(mId) => {
              setSelectedMatchId(mId);
              setCurrentView('public_scoreboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {/* VIEW 1C: MY CRICKET (Personalized Hub: Matches, Tournaments, Leagues, Teams, Player Profile & Academy) */}
        {appFunctionsService.isTargetEnabled('my_cricket').allowed && currentView === 'my_cricket' && (
          <MyCricketView
            user={currentUser}
            onOpenCreateMatch={() => {
              if (!currentUser) {
                handleOpenAuth('login');
              } else {
                setIsCreateMatchModalOpen(true);
              }
            }}
            onOpenCreateTournament={() => {
              if (!currentUser) {
                handleOpenAuth('login');
              } else {
                setIsCreateTournamentModalOpen(true);
              }
            }}
            onOpenCreateLeague={() => {
              if (!currentUser) {
                handleOpenAuth('login');
              } else {
                setIsCreateLeagueModalOpen(true);
              }
            }}
            onOpenRegisterTeam={() => {
              if (!currentUser) {
                handleOpenAuth('login');
              } else {
                setIsRegisterTeamModalOpen(true);
              }
            }}
            onScoreMatch={(mId) => {
              setSelectedMatchId(mId);
              setCurrentView('live_match');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onViewPublicScoreboard={(mId) => {
              setSelectedMatchId(mId);
              setCurrentView('public_scoreboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectTournament={(_tournId) => {
              setCurrentView('competitions');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectPlayer={(pId) => {
              setPreviousView(currentView);
              setSelectedPlayerId(pId);
              setCurrentView('player_detail');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenAuth={handleOpenAuth}
            onOpenAiCoach={() => {
              setCurrentView('ai_coach');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {/* VIEW 2: PUBLIC BROADCAST SCOREBOARD (Clean viewer with zero admin clutter) */}
        {appFunctionsService.isTargetEnabled('public_scoreboard').allowed && currentView === 'public_scoreboard' && selectedMatchId && (
          <div className="max-w-5xl mx-auto px-3.5 py-5">
            <PublicScoreboardView
              matchId={selectedMatchId}
              onBack={() => {
                setCurrentView('workspace');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenScoring={() => {
                setCurrentView('live_match');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenAdvertising={(mId) => {
                if (mId) setSelectedMatchId(mId);
                setCurrentView('advertising');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              canScore={!!currentUser}
            />
          </div>
        )}

        {/* VIEW 3: LIVE MATCH SCORING ENGINE (Preserved CricketMatchEngine ball-by-ball console) */}
        {appFunctionsService.isTargetEnabled('live_match').allowed && currentView === 'live_match' && (
          <LiveMatchBroadcast
            matchId={selectedMatchId || undefined}
            scorerToken={sharedScorerToken || undefined}
            isPublicView={false}
            currentRole={currentUser?.role || 'user'}
            onScoringModeChange={setIsLiveScoringActive}
            onOpenAdvertising={(mId) => {
              if (mId) setSelectedMatchId(mId);
              setCurrentView('advertising');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBackToDashboard={() => {
              setIsLiveScoringActive(false);
              setSharedScorerToken(null);
              if (typeof window !== 'undefined' && window.location.search.includes('scorerToken')) {
                window.history.replaceState({}, '', window.location.pathname);
              }
              setCurrentView('workspace');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBackToBoard={(bId) => {
              setIsLiveScoringActive(false);
              setSelectedBoardId(bId);
              setCurrentView('board_dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenTournamentHub={() => {
              setIsLiveScoringActive(false);
              setCurrentView('tournaments');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {/* VIEW 3B: AI COMMAND CENTER (App Admin Only) */}
        {appFunctionsService.isTargetEnabled('ai_command_center').allowed &&
          canAccessFunctionTarget(currentUser, 'ai_command_center').allowed &&
          currentView === 'ai_command_center' && (
          <AiCommandCenterView
            user={currentUser}
            onBackToDashboard={() => {
              setCurrentView('workspace');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenLiveScoring={(mId) => {
              if (mId) setSelectedMatchId(mId);
              setCurrentView('live_match');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenTournaments={() => {
              setCurrentView('tournaments');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenBroadcastCenter={(mId) => {
              if (mId) setSelectedMatchId(mId);
              setCurrentView('broadcast_center');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenBoards={(bId) => {
              if (bId) {
                setSelectedBoardId(bId);
                setCurrentView('board_dashboard');
              } else {
                setCurrentView('boards');
              }
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onRequireAuth={() => handleOpenAuth('login')}
            onOpenSecurityCenter={(tab) => {
              setSecurityCenterTab(tab || 'admin');
              setIsSecurityCenterOpen(true);
            }}
            onOpenAdminPayments={() => setIsAdminPaymentModalOpen(true)}
            onOpenAdminAdvertising={() => setIsAdminAdvertisingModalOpen(true)}
            onOpenThemeManager={() => setIsThemeModalOpen(true)}
          />
        )}

        {/* VIEW 4: TOURNAMENTS, LEAGUES & POINTS TABLE */}
        {appFunctionsService.isTargetEnabled('tournaments').allowed && (currentView === 'tournaments' || currentView === 'competitions') && (
          <div className="max-w-6xl mx-auto px-3 py-4">
            <TournamentHubView
              currentRole={currentUser?.role || 'user'}
              onOpenLiveScoring={(mId) => {
                setSelectedMatchId(mId);
                setCurrentView('live_match');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenPublicMatch={(mId) => {
                setSelectedMatchId(mId);
                setCurrentView('public_scoreboard');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </div>
        )}

        {/* VIEW 4B: CRICKET BOARDS LIST */}
        {appFunctionsService.isTargetEnabled('boards').allowed && currentView === 'boards' && (
          <div className="max-w-6xl mx-auto px-3.5 py-5">
            <CricketBoardsView
              user={currentUser}
              onSelectBoard={(bId) => {
                setSelectedBoardId(bId);
                setCurrentView('board_dashboard');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onCreateBoardClick={() => {
                if (!currentUser) {
                  handleOpenAuth('login');
                } else if (isAppAdmin(currentUser)) {
                  setIsCreateBoardModalOpen(true);
                }
              }}
            />
          </div>
        )}

        {/* VIEW 4C: CRICKET BOARD DASHBOARD */}
        {appFunctionsService.isTargetEnabled('board_dashboard').allowed && currentView === 'board_dashboard' && selectedBoardId && (
          <div className="max-w-6xl mx-auto px-3.5 py-5">
            <BoardDashboardView
              boardId={selectedBoardId}
              user={currentUser}
              onBack={() => {
                setCurrentView('boards');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onSelectTeam={(teamId) => {
                // Team squad drilldown within board dashboard
              }}
              onSelectPlayer={handleSelectPlayer}
              onOpenScoring={(matchId) => {
                setSelectedMatchId(matchId);
                setCurrentView('live_match');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenPublicScorecard={(matchId) => {
                setSelectedMatchId(matchId);
                setCurrentView('public_scoreboard');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </div>
        )}

        {/* VIEW: BROADCAST CENTER (Role Restricted) */}
        {appFunctionsService.isTargetEnabled('broadcast_center').allowed &&
          canAccessFunctionTarget(currentUser, 'broadcast_center').allowed &&
          currentView === 'broadcast_center' && (
          <BroadcastCenterView
            user={currentUser}
            initialMatchId={selectedMatchId || undefined}
            onSelectMatch={(mId) => setSelectedMatchId(mId)}
          />
        )}

        {/* VIEW: LIVE ADVERTISING CREATIVE MARKETPLACE */}
        {appFunctionsService.isTargetEnabled('advertising').allowed && currentView === 'advertising' && (
          <LiveAdMarketplaceView
            initialMatchId={selectedMatchId || undefined}
            onBack={() => {
              if (selectedMatchId) {
                setCurrentView('public_scoreboard');
              } else {
                setCurrentView('workspace');
              }
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            currentUser={currentUser}
            onOpenCheckout={(productId) => {
              setCheckoutProductId(productId);
              setIsCheckoutModalOpen(true);
            }}
          />
        )}

        {/* VIEW 5: ACADEMY PLAYERS */}
        {appFunctionsService.isTargetEnabled('players').allowed && currentView === 'players' && (
          <PlayerListView
            players={state.players}
            currentRole={currentUser?.role || 'player'}
            canManagePlayers={isAppAdmin(currentUser)}
            onSelectPlayer={handleSelectPlayer}
            onAddPlayer={() => {
              if (isAppAdmin(currentUser)) setIsNewPlayerModalOpen(true);
            }}
          />
        )}

        {/* VIEW 6: PLAYER DETAIL */}
        {appFunctionsService.isTargetEnabled('player_detail').allowed && currentView === 'player_detail' && (
          selectedPlayer ? (
            <PlayerDetailView
              player={selectedPlayer}
              state={state}
              currentRole={currentUser?.role || 'player'}
              canManagePlayers={isAppAdmin(currentUser)}
              onBack={() => {
                if (previousView && previousView !== 'player_detail') {
                  setCurrentView(previousView as any);
                } else {
                  setCurrentView('workspace');
                }
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenAiCoachForPlayer={(p) =>
                handleOpenAiCoachWithContext(
                  p.weaknesses?.[0] || 'Technique evaluation and target drills',
                  p
                )
              }
              onOpenBattingAssessment={(pid) => {
                if (!isAppAdmin(currentUser)) return;
                setModalPlayerId(pid);
                setIsBattingModalOpen(true);
              }}
              onOpenBowlingAssessment={(pid) => {
                if (!isAppAdmin(currentUser)) return;
                setModalPlayerId(pid);
                setIsBowlingModalOpen(true);
              }}
              onOpenAddTarget={(pid) => {
                if (!isAppAdmin(currentUser)) return;
                setModalPlayerId(pid);
                setIsSmartTargetModalOpen(true);
              }}
              onOpenAddBowlingPlan={(pid) => {
                if (!isAppAdmin(currentUser)) return;
                setModalPlayerId(pid);
                setIsBowlingPlanModalOpen(true);
              }}
              onOpenAddFitness={(pid) => {
                if (!isAppAdmin(currentUser)) return;
                setModalPlayerId(pid);
                setIsLogFitnessModalOpen(true);
              }}
              onOpenAddMatch={(pid) => {
                if (!isAppAdmin(currentUser)) return;
                setModalPlayerId(pid);
                setIsLogMatchModalOpen(true);
              }}
              onOpenAddMedia={(pid) => {
                if (!isAppAdmin(currentUser)) return;
                setModalPlayerId(pid);
                setIsMediaModalOpen(true);
              }}
              onPrintReport={(pid) => {
                setModalPlayerId(pid);
                setIsReportModalOpen(true);
              }}
            />
          ) : (
            <div className="max-w-md mx-auto my-14 p-6 rounded-3xl bg-slate-900 border border-slate-800 text-center space-y-4 shadow-2xl">
              <div className="w-14 h-14 rounded-2xl bg-slate-800 border border-slate-700 text-slate-400 flex items-center justify-center mx-auto text-xl font-bold">
                👤
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Player Profile Not Found</h3>
                <p className="text-xs text-slate-400 mt-1">
                  The requested player profile ({selectedPlayerId || 'unknown'}) could not be located in the current verified registry.
                </p>
              </div>
              <button
                onClick={() => {
                  setCurrentView('workspace');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition shadow-lg shadow-emerald-950"
              >
                Return to Home
              </button>
            </div>
          )
        )}

        {/* VIEW 7: TRAINING SESSIONS */}
        {appFunctionsService.isTargetEnabled('sessions').allowed && currentView === 'sessions' && (
          <TrainingSessionsView
            sessions={state.sessions}
            players={state.players}
            currentRole={currentUser?.role || 'player'}
            onOpenCreateSession={() => setIsCreateSessionModalOpen(true)}
            onSelectPlayer={handleSelectPlayer}
          />
        )}

        {/* VIEW 8: TARGETS & BOWLING PLANS */}
        {appFunctionsService.isTargetEnabled('plans').allowed && currentView === 'plans' && (
          <PlansAndTargetsView
            targets={state.targets}
            bowlingPlans={state.bowlingPlans}
            players={state.players}
            currentRole={currentUser?.role || 'player'}
            onOpenAddTarget={() => {
              setModalPlayerId(state.players[0]?.id || '');
              setIsSmartTargetModalOpen(true);
            }}
            onOpenAddBowlingPlan={() => {
              setModalPlayerId(state.players[0]?.id || '');
              setIsBowlingPlanModalOpen(true);
            }}
            onSelectPlayer={handleSelectPlayer}
          />
        )}

        {/* VIEW 9: AI COACH */}
        {appFunctionsService.isTargetEnabled('ai_coach').allowed && currentView === 'ai_coach' && (
          <AiCoachView
            players={state.players}
            selectedPlayer={aiCoachTargetPlayer}
            initialProblem={aiCoachProblem}
            onPlanCreated={() => {
              setCurrentView('plans');
            }}
          />
        )}
      </main>

      {/* Mobile Floating PWA Install Prompt if available */}
      {isInstallable && !isImmersiveScoringMode && (
        <div
          className="fixed left-4 right-4 z-40 bg-gradient-to-r from-emerald-600 to-teal-600 text-white p-3 rounded-2xl shadow-2xl flex items-center justify-between"
          style={{
            bottom: 'calc(var(--bottom-nav-height, 64px) + env(safe-area-inset-bottom, 0px) + 12px)',
          }}
        >
          <div className="text-xs">
            <span className="font-black block">Install CricSphere</span>
            <span className="text-[10px] text-emerald-100">Add to your Home Screen for offline scoring &amp; cricket management</span>
          </div>
          <button
            onClick={promptInstall}
            className="px-3 py-1.5 rounded-xl bg-slate-950 text-emerald-300 font-bold text-xs shadow"
          >
            Install
          </button>
        </div>
      )}

      {/* Bottom Mobile Tab Bar */}
      {!isImmersiveScoringMode && (
        <BottomNav
          user={currentUser}
          activeTab={
            currentView === 'player_detail'
              ? 'my_cricket'
              : currentView === 'public_scoreboard'
              ? 'matches'
              : (currentView as NavTab)
          }
          onTabChange={(tab) => {
            setCurrentView(tab as any);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenThemeManager={() => setIsThemeModalOpen(true)}
          onOpenBrandIdentity={() => setIsBrandIdentityModalOpen(true)}
          onOpenNotifications={() => setIsNotificationsModalOpen(true)}
          unreadCount={(state.notifications || []).filter((n) => !n.isRead).length}
          flawsCount={activeFlawsCount}
        />
      )}

      {/* MODALS */}
      {/* Real Auth Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        initialMode={authModalMode}
        onSuccess={(user) => {
          setCurrentUser(user);
        }}
      />

      {/* App Admin Access / Add Mobile Admin Modal (Strictly App Admin Only) */}
      <AdminAccessModal
        isOpen={isAdminAccessModalOpen && isAppAdmin(currentUser)}
        onClose={() => setIsAdminAccessModalOpen(false)}
        currentUser={currentUser}
        onSuccess={(user) => {
          setCurrentUser(user);
        }}
      />

      {/* Match Creation Modal */}
      <CreateMatchModal
        isOpen={isCreateMatchModalOpen && appFunctionsService.isTargetEnabled('live_match').allowed}
        onClose={() => setIsCreateMatchModalOpen(false)}
        onMatchCreated={(match) => {
          setSelectedMatchId(match.id);
          setCurrentView('live_match');
        }}
      />

      {/* Tournament Creation Modal */}
      <CreateTournamentModal
        isOpen={isCreateTournamentModalOpen && appFunctionsService.isTargetEnabled('tournaments').allowed}
        onClose={() => setIsCreateTournamentModalOpen(false)}
        onTournamentCreated={() => {
          setCurrentView('tournaments');
        }}
      />

      {/* League Creation Modal */}
      <CreateLeagueModal
        isOpen={isCreateLeagueModalOpen && appFunctionsService.isTargetEnabled('tournaments').allowed}
        onClose={() => setIsCreateLeagueModalOpen(false)}
        onLeagueCreated={() => {
          setCurrentView('workspace');
        }}
      />

      {/* Team Registration Modal */}
      <RegisterTeamModal
        isOpen={isRegisterTeamModalOpen && appFunctionsService.isTargetEnabled('modal:register_team').allowed}
        onClose={() => setIsRegisterTeamModalOpen(false)}
        onTeamRegistered={() => {
          setCurrentView('workspace');
        }}
      />

      {/* Existing Training & Assessment Modals (Player Mutations Strictly App Admin Only) */}
      {isNewPlayerModalOpen && isAppAdmin(currentUser) && appFunctionsService.isTargetEnabled('players').allowed && (
        <NewPlayerModal
          user={currentUser}
          onClose={() => setIsNewPlayerModalOpen(false)}
          onPlayerCreated={(p) => {
            setSelectedPlayerId(p.id);
            setCurrentView('player_detail');
          }}
        />
      )}

      {isCreateSessionModalOpen && appFunctionsService.isTargetEnabled('sessions').allowed && (
        <CreateSessionModal
          players={state.players}
          onClose={() => setIsCreateSessionModalOpen(false)}
        />
      )}

      {isNotificationsModalOpen && appFunctionsService.isTargetEnabled('modal:notifications').allowed && (
        <NotificationsModal
          notifications={state.notifications}
          onClose={() => setIsNotificationsModalOpen(false)}
          onNavigateToPlayer={(pid) => handleSelectPlayer(pid)}
        />
      )}

      {isBattingModalOpen && isAppAdmin(currentUser) && (
        <BattingAssessmentModal
          players={state.players}
          preSelectedPlayerId={modalPlayerId}
          onClose={() => setIsBattingModalOpen(false)}
          onOpenAiCoachWithProblem={(prob, p) => {
            setIsBattingModalOpen(false);
            handleOpenAiCoachWithContext(prob, p);
          }}
        />
      )}

      {isBowlingModalOpen && isAppAdmin(currentUser) && (
        <BowlingAssessmentModal
          players={state.players}
          preSelectedPlayerId={modalPlayerId}
          onClose={() => setIsBowlingModalOpen(false)}
          onOpenAiCoachWithProblem={(prob, p) => {
            setIsBowlingModalOpen(false);
            handleOpenAiCoachWithContext(prob, p);
          }}
          onOpenAddCorrectionPlan={(prob, pid) => {
            setIsBowlingModalOpen(false);
            setModalPlayerId(pid);
            setIsBowlingPlanModalOpen(true);
          }}
        />
      )}

      {isBowlingPlanModalOpen && isAppAdmin(currentUser) && (
        <BowlingCorrectionPlanModal
          players={state.players}
          preSelectedPlayerId={modalPlayerId}
          onClose={() => setIsBowlingPlanModalOpen(false)}
        />
      )}

      {isSmartTargetModalOpen && isAppAdmin(currentUser) && (
        <SmartTargetModal
          players={state.players}
          preSelectedPlayerId={modalPlayerId}
          onClose={() => setIsSmartTargetModalOpen(false)}
        />
      )}

      {isLogMatchModalOpen && isAppAdmin(currentUser) && (
        <LogMatchModal
          players={state.players}
          preSelectedPlayerId={modalPlayerId}
          onClose={() => setIsLogMatchModalOpen(false)}
        />
      )}

      {isLogFitnessModalOpen && isAppAdmin(currentUser) && (
        <LogFitnessModal
          players={state.players}
          preSelectedPlayerId={modalPlayerId}
          onClose={() => setIsLogFitnessModalOpen(false)}
        />
      )}

      {isMediaModalOpen && isAppAdmin(currentUser) && (
        <MediaUploadModal
          players={state.players}
          preSelectedPlayerId={modalPlayerId}
          onClose={() => setIsMediaModalOpen(false)}
        />
      )}

      {isReportModalOpen && (
        <PlayerReportModal
          playerId={modalPlayerId}
          state={state}
          onClose={() => setIsReportModalOpen(false)}
        />
      )}

      {isCreateBoardModalOpen && isAppAdmin(currentUser) && appFunctionsService.isTargetEnabled('boards').allowed && (
        <CreateBoardModal
          isOpen={isCreateBoardModalOpen}
          onClose={() => setIsCreateBoardModalOpen(false)}
          user={currentUser}
          onBoardCreated={(newBoard) => {
            setSelectedBoardId(newBoard.id);
            setCurrentView('board_dashboard');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {/* Global Theme Manager Modal (App Admin Only) */}
      <AdminThemeManagerModal
        user={currentUser}
        isOpen={
          isThemeModalOpen &&
          canManageThemes(currentUser) &&
          appFunctionsService.isTargetEnabled('modal:themes').allowed
        }
        onClose={() => setIsThemeModalOpen(false)}
      />

      {/* Brand Identity Specification & Logo Showcase */}
      <BrandIdentityShowcaseModal
        isOpen={isBrandIdentityModalOpen}
        onClose={() => setIsBrandIdentityModalOpen(false)}
      />

      {/* More Platform Options & Utilities Drawer */}
      <MoreDrawerModal
        isOpen={isMoreDrawerOpen}
        onClose={() => setIsMoreDrawerOpen(false)}
        user={currentUser}
        onOpenAuth={handleOpenAuth}
        onLogout={handleLogout}
        onOpenNotifications={() => setIsNotificationsModalOpen(true)}
        onOpenSecurityCenter={(tab) => {
          setSecurityCenterTab(tab || 'overview');
          setIsSecurityCenterOpen(true);
        }}
        onOpenCheckout={(productId) => {
          setCheckoutProductId(productId);
          setIsCheckoutModalOpen(true);
        }}
        onOpenPurchases={() => setIsUserPurchasesModalOpen(true)}
        onOpenAdminPayments={() => setIsAdminPaymentModalOpen(true)}
        onOpenThemeManager={() => setIsThemeModalOpen(true)}
        onOpenBrandIdentity={() => setIsBrandIdentityModalOpen(true)}
        onNavigateToAiCommand={() => {
          setCurrentView('ai_command_center');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateToBroadcast={() => {
          setCurrentView('broadcast_center');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateToBoards={() => {
          setCurrentView('boards');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateToAdvertising={() => {
          setCurrentView('advertising');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateToAdminAdvertising={() => setIsAdminAdvertisingModalOpen(true)}
        onNavigateToAppFunctions={() => {
          setCurrentView('app_functions');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateToAdminHub={
          canAccessAdminHub(currentUser)
            ? () => {
                setCurrentView('admin_hub');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            : undefined
        }
        onOpenAdminAccess={
          isAppAdmin(currentUser)
            ? () => setIsAdminAccessModalOpen(true)
            : undefined
        }
      />

      {/* CricSphere Central Security Center & App Admin Master Modal */}
      <SecurityCenterModal
        isOpen={isSecurityCenterOpen && canAccessSecurityCenter(currentUser)}
        onClose={() => setIsSecurityCenterOpen(false)}
        currentUser={currentUser}
        initialTab={securityCenterTab}
      />

      {/* CricSphere Direct Checkout Modal (Part 3) */}
      <CheckoutModal
        isOpen={isCheckoutModalOpen && appFunctionsService.isTargetEnabled('modal:payments').allowed}
        onClose={() => setIsCheckoutModalOpen(false)}
        currentUser={currentUser}
        preSelectedProductId={checkoutProductId}
        onOpenAuth={(mode) => handleOpenAuth(mode)}
        onSuccess={() => {
          // Re-fetch user session and state
          authService.validateSession().catch(() => {});
        }}
      />

      {/* User Purchases, Subscriptions & Invoices Modal */}
      <UserPurchasesModal
        isOpen={isUserPurchasesModalOpen && appFunctionsService.isTargetEnabled('modal:payments').allowed}
        onClose={() => setIsUserPurchasesModalOpen(false)}
        currentUser={currentUser}
        onOpenCheckout={() => {
          setIsUserPurchasesModalOpen(false);
          setIsCheckoutModalOpen(true);
        }}
      />

      {/* App Admin Payment Operations & Revenue Dashboard */}
      <AdminPaymentDashboardModal
        isOpen={
          isAdminPaymentModalOpen &&
          isAppAdmin(currentUser) &&
          appFunctionsService.isTargetEnabled('modal:payments').allowed
        }
        onClose={() => setIsAdminPaymentModalOpen(false)}
        currentUser={currentUser}
      />

      {/* App Admin Advertising Control Center Modal */}
      <AdminAdvertisingControlCenterModal
        isOpen={
          isAdminAdvertisingModalOpen &&
          isAppAdmin(currentUser) &&
          appFunctionsService.isTargetEnabled('advertising').allowed
        }
        onClose={() => setIsAdminAdvertisingModalOpen(false)}
        currentUser={currentUser}
      />
    </div>
  );
}
