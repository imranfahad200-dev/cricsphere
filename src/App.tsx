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
import { X, MessageCircle } from 'lucide-react';

// UI Components
import { Navbar } from './components/Navbar';
import { BottomNav, NavTab } from './components/BottomNav';
import { DashboardView } from './components/DashboardView';
import { UserDashboardView } from './components/UserDashboardView';
import { HomeDashboardView } from './components/home/HomeDashboardView';
import { MatchesCenterView } from './components/matches/MatchesCenterView';
import { MyCricketView } from './components/mycricket/MyCricketView';
import { MoreDrawerModal } from './components/more/MoreDrawerModal';
import { ShareAppModal } from './components/ShareAppModal';
import { referralService } from './services/referralService';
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
import { Architecture3DView } from './components/architecture/Architecture3DView';
import { LinkedClubsView } from './components/linked/LinkedClubsView';
import { appFunctionsService } from './services/appFunctionsService';
import { telemetryService } from './services/telemetryService';
import { trafficTracker } from './services/trafficTracker';
import {
  canAccessAdminHub,
  canAccessFunctionTarget,
  canAccessSecurityCenter,
  canManageThemes,
  isAppAdmin,
} from './utils/rbac';
import { Back3DButton } from './components/common/Back3DButton';
import { AppHelpChatbot } from './components/common/AppHelpChatbot';
import { AppUpdatesBeacon } from './components/common/AppUpdatesBeacon';
import {
  ViewHistorySnapshot,
  pushViewHistory,
  popViewHistory,
} from './utils/navigationHistory';

// Modals & Auth
import { AuthPortal } from './components/auth/AuthPortal';
import { AuthModal } from './components/AuthModal';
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
import { BroadcastAccessModal } from './components/broadcast/BroadcastAccessModal';
import { AdminBroadcastAccessModal } from './components/admin/AdminBroadcastAccessModal';
import { AdminAdvertisingControlCenterModal } from './components/advertising/AdminAdvertisingControlCenterModal';
import { broadcastAccessService } from './services/broadcastAccessService';
import { dailyEngagementService } from './services/dailyEngagementService';
import type { BroadcastFeatureKey } from './types/broadcastAccess';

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

  const [isSharedMatchMode, setIsSharedMatchMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return (
        Boolean(params.get('matchId')) &&
        !params.get('scorerToken') &&
        (params.get('view') === 'public_scoreboard' || params.get('public') === 'true')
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
    NavTab | 'player_detail' | 'tournaments' | 'public_scoreboard' | 'workspace' | 'boards' | 'board_dashboard' | 'ai_command_center' | 'broadcast_overlay' | 'broadcast_center' | 'app_functions' | 'admin_hub' | 'architecture_3d' | 'linked_clubs'
  >(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('view') === 'architecture_3d' || params.get('view') === 'architecture') {
        return 'architecture_3d';
      }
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
      if (params.get('view') === 'linked_clubs') {
        return 'linked_clubs';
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
  const [viewHistory, setViewHistory] = useState<ViewHistorySnapshot[]>([]);

  // Online & PWA Install hooks
  const isOnline = useOnlineStatus();
  const { isInstallable, promptInstall } = usePWAInstall();
  const [installPromptDismissed, setInstallPromptDismissed] = useState(false);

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
        (params.get('shareBoard') === 'true' || params.get('share') === 'true')) ||
      (Boolean(params.get('matchId')) &&
        !params.get('scorerToken') &&
        (params.get('view') === 'public_scoreboard' || params.get('public') === 'true'))
    ) {
      return false;
    }
    return true;
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>('login');
  const [inlineAdminPasscode, setInlineAdminPasscode] = useState('');
  const [inlineAdminError, setInlineAdminError] = useState<string | null>(null);
  const [inlineAdminLoading, setInlineAdminLoading] = useState(false);
  const [isAdminAccessModalOpen, setIsAdminAccessModalOpen] = useState(false);
  const [isCreateMatchModalOpen, setIsCreateMatchModalOpen] = useState(false);
  const [isCreateTournamentModalOpen, setIsCreateTournamentModalOpen] = useState(false);
  const [isCreateLeagueModalOpen, setIsCreateLeagueModalOpen] = useState(false);
  const [isRegisterTeamModalOpen, setIsRegisterTeamModalOpen] = useState(false);
  const [isCreateBoardModalOpen, setIsCreateBoardModalOpen] = useState(false);
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  const [isBrandIdentityModalOpen, setIsBrandIdentityModalOpen] = useState(false);
  const [isShareAppModalOpen, setIsShareAppModalOpen] = useState(false);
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

  // Broadcast Access & Wallet Payment States
  const [isBroadcastAccessOpen, setIsBroadcastAccessOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const view = params.get('view');
      return (
        view === 'broadcast_access' ||
        view === 'wallet' ||
        view === 'checkout' ||
        view === 'purchases' ||
        view === 'billing' ||
        params.get('checkout') === 'true'
      );
    }
    return false;
  });
  const [broadcastAccessTab, setBroadcastAccessTab] = useState<'buy' | 'status' | 'referral'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const view = params.get('view');
      if (view === 'purchases' || view === 'billing') return 'status';
      if (params.get('tab') === 'referral') return 'referral';
      if (params.get('tab') === 'status') return 'status';
    }
    return 'buy';
  });
  const [broadcastInitialFeature, setBroadcastInitialFeature] = useState<BroadcastFeatureKey | undefined>(undefined);
  const openBroadcastAccess = (tab: 'buy' | 'status' | 'referral' = 'buy') => {
    setBroadcastAccessTab(tab);
    setIsBroadcastAccessOpen(true);
  };
  const [isAdminPaymentModalOpen, setIsAdminPaymentModalOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('view') === 'admin_payments' || params.get('view') === 'revenue' || params.get('view') === 'admin_broadcast_access';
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
  const [manualUpdatesOpenTrigger, setManualUpdatesOpenTrigger] = useState(0);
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

  // Google Maps Platform quota state (Case A Demo Key)
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  useEffect(() => {
    const handleQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  const gmpQuotaBanner = gmpQuotaExceeded ? (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
      <span>
        Google Maps Platform quota reached. If you are the app owner, visit{' '}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="underline font-semibold text-amber-950 hover:text-amber-800"
        >
          maps developer site
        </a>{' '}
        for instructions to update your account.
      </span>
    </div>
  ) : null;

  // Persistent Auth Initialization
  useEffect(() => {
    referralService.captureIncomingRefFromUrl();

    const unsubAuth = authService.subscribe((u) => {
      setCurrentUser(u);
      if (u?.id) {
        referralService.claimPendingReferralForUser(u.id).catch(() => {});
        if (!u.offlineSession || Boolean(authService.getToken())) {
          broadcastAccessService.ensureLoaded(u.id, 0).catch(() => {});
          boardService.fetchMyAppointments().catch(() => {});
        }
      } else {
        broadcastAccessService.clearCache();
      }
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

    const unsubSync = syncService.subscribe((nextStatus) => {
      if (nextStatus === 'OFFLINE') {
        setSyncStatus('OFFLINE');
      } else if (nextStatus === 'SYNCING') {
        setSyncStatus('SYNCING');
      } else if (nextStatus === 'SYNCED') {
        setSyncStatus('SYNCED');
      }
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
        if (typeof navigator !== 'undefined' && navigator.onLine) {
          void syncService.processQueue();
          void dailyEngagementService.runDailyDigestCheck();
        }
      }
    };

    // Keep signed-in presence accurate for the Admin real-time Online Users counter
    const presenceInterval = setInterval(() => {
      if (
        typeof document !== 'undefined' &&
        document.visibilityState === 'visible' &&
        authService.isAuthenticated()
      ) {
        authService.reportPresence(false).catch(() => {});
      }
    }, 60_000);

    // Check once per day for engaging highlight (never duplicates or spams)
    const dailyDigestTimer = setTimeout(() => {
      if (typeof navigator !== 'undefined' && navigator.onLine) {
        void dailyEngagementService.runDailyDigestCheck();
      }
    }, 5_000);

    // Route taps on background mobile push notifications to the target view/player/match
    const handleNotificationDeepLink = (payload: {
      targetView?: string;
      playerId?: string | null;
      matchId?: string | null;
    }) => {
      if (payload.playerId) {
        handleSelectPlayer(payload.playerId);
        return;
      }
      if (payload.matchId) {
        navigateTo('live_match', { matchId: payload.matchId });
        return;
      }
      if (payload.targetView) {
        navigateTo(payload.targetView as any);
      }
    };

    try {
      const sp = new URLSearchParams(window.location.search);
      const notifyView = sp.get('notifyView');
      const notifyPlayerId = sp.get('playerId');
      const notifyMatchId = sp.get('matchId');
      if (notifyView || notifyPlayerId || notifyMatchId) {
        handleNotificationDeepLink({
          targetView: notifyView || undefined,
          playerId: notifyPlayerId,
          matchId: notifyMatchId,
        });
        sp.delete('notifyView');
        sp.delete('playerId');
        sp.delete('matchId');
        const nextSearch = sp.toString();
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`
        );
      }
    } catch {
      // ignore URL parsing errors
    }

    const handleSwMessage = (event: MessageEvent) => {
      const data = event?.data;
      if (data?.type === 'CRICSPHERE_NOTIFICATION_NAVIGATE') {
        handleNotificationDeepLink(data);
      }
    };
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
    }

    window.addEventListener('focus', syncGlobalSettings);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearTimeout(splashTimer);
      clearTimeout(dailyDigestTimer);
      clearInterval(presenceInterval);
      stopFunctionsAutoSync();
      window.removeEventListener('focus', syncGlobalSettings);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
      unsubAuth();
      unsubDb();
      unsubFunctions();
      unsubSync();
    };
  }, []);

  // Cloud Sync, User Account Workspace Hydration & Auto-Upload on Online Reconnect
  useEffect(() => {
    if (!isOnline) {
      setSyncStatus('OFFLINE');
      return;
    }

    setSyncStatus('SYNCING');

    const runReconnectUpload = async () => {
      try {
        if (currentUser?.offlinePendingSync) {
          await authService.syncPendingOfflineProfile();
        } else if (currentUser) {
          await authService.validateSession();
        }

        const activeUser = authService.getUser() || currentUser;
        if (activeUser) {
          authService.reportPresence(true).catch(() => {});
          await cricketEngine.syncForAuthenticatedUser(activeUser);
        }

        await syncService.processQueue();
        await db.syncWithServer();
        await db.fetchRemoteLiveMatch();
        await boardService.syncWithServer();

        setSyncStatus(syncService.getPendingCount() > 0 ? 'SYNCING' : 'SYNCED');
      } catch {
        setSyncStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'OFFLINE' : 'SYNCED');
      }
    };

    void runReconnectUpload();
    appFunctionsService.fetchFunctions().catch(() => {});
    themeService.fetchServerConfig().catch(() => {});
  }, [currentUser?.id, currentUser?.localMobile, currentUser?.offlinePendingSync, isOnline]);

  const handleInlineAdminUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setInlineAdminError(null);
    if (!inlineAdminPasscode) {
      setInlineAdminError('Enter App Admin passcode.');
      return;
    }
    setInlineAdminLoading(true);
    try {
      const res = await authService.unlockAppAdmin(inlineAdminPasscode);
      setCurrentUser(res.user);
      setInlineAdminPasscode('');
    } catch (err: any) {
      setInlineAdminError(err?.message || 'Invalid App Admin passcode.');
    } finally {
      setInlineAdminLoading(false);
    }
  };

  const handleLogout = async () => {
    await authService.logout();
    broadcastAccessService.clearCache();
    cricketEngine.resetWorkspaceOnLogout();
    setCurrentUser(null);
    // Keep persisted Function Control & Global Theme active & freshly synced
    appFunctionsService.fetchFunctions().catch(() => {});
    themeService.fetchServerConfig().catch(() => {});
  };

  // Universal view navigation & back-stack handlers
  const navigateTo = (
    nextView:
      | NavTab
      | 'player_detail'
      | 'tournaments'
      | 'public_scoreboard'
      | 'workspace'
      | 'boards'
      | 'board_dashboard'
      | 'ai_command_center'
      | 'broadcast_overlay'
      | 'broadcast_center'
      | 'app_functions'
      | 'admin_hub'
      | 'architecture_3d'
      | 'linked_clubs',
    opts?: {
      matchId?: string | null;
      boardId?: string | null;
      playerId?: string | null;
      scrollTop?: boolean;
    }
  ) => {
    telemetryService.trackEvent(nextView, 'view');
    const currentSnapshot: ViewHistorySnapshot = {
      view: currentView,
      matchId: selectedMatchId,
      boardId: selectedBoardId,
      playerId: selectedPlayerId,
    };
    const nextMatchId = opts?.matchId !== undefined ? opts.matchId : selectedMatchId;
    const nextBoardId = opts?.boardId !== undefined ? opts.boardId : selectedBoardId;
    const nextPlayerId = opts?.playerId !== undefined ? opts.playerId : selectedPlayerId;

    setPreviousView(currentView);
    setViewHistory((prev) =>
      pushViewHistory(prev, currentSnapshot, {
        view: nextView,
        matchId: nextMatchId,
        boardId: nextBoardId,
        playerId: nextPlayerId,
      })
    );

    if (opts?.matchId !== undefined) setSelectedMatchId(opts.matchId);
    if (opts?.boardId !== undefined) setSelectedBoardId(opts.boardId);
    if (opts?.playerId !== undefined) setSelectedPlayerId(opts.playerId);

    setCurrentView(nextView);
    if (opts?.scrollTop !== false && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    telemetryService.trackEvent(currentView, 'view');
    const stopTraffic = trafficTracker.start(currentView);
    return () => {
      stopTraffic();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void trafficTracker.sendPing(currentView, true);
  }, [currentView]);

  useEffect(() => {
    void trafficTracker.sendPing(currentView, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  const goBack = () => {
    const currentSnapshot: ViewHistorySnapshot = {
      view: currentView,
      matchId: selectedMatchId,
      boardId: selectedBoardId,
      playerId: selectedPlayerId,
    };

    const { target, remainingHistory } = popViewHistory(viewHistory, currentSnapshot);
    setViewHistory(remainingHistory);

    if (currentView === 'live_match') {
      setIsLiveScoringActive(false);
      setSharedScorerToken(null);
      if (typeof window !== 'undefined' && window.location.search.includes('scorerToken')) {
        window.history.replaceState({}, '', window.location.pathname);
      }
    }

    if (target.matchId !== undefined) setSelectedMatchId(target.matchId);
    if (target.boardId !== undefined) setSelectedBoardId(target.boardId);
    if (target.playerId !== undefined) setSelectedPlayerId(target.playerId);

    setCurrentView(target.view as any);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Quick navigation helpers
  const handleSelectPlayer = (playerId: string) => {
    navigateTo('player_detail', { playerId });
  };

  const handleOpenAiCoachWithContext = (prob: string, player?: Player) => {
    setAiCoachProblem(prob);
    setAiCoachTargetPlayer(player);
    navigateTo('ai_coach');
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
      <div className={`min-h-screen min-h-[100dvh] font-sans app-dynamic-theme-root ${theme?.rootClass || 'theme-obsidian-arena'}`}>
        {gmpQuotaBanner}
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

  // Standalone Public Shared Match Scorecard View (bypasses login wall so shared links open immediately)
  if (isSharedMatchMode && selectedMatchId) {
    const publicScoreboardCheck = appFunctionsService.isTargetEnabled('public_scoreboard');
    return (
      <div className={`min-h-screen min-h-[100dvh] font-sans app-dynamic-theme-root ${theme?.rootClass || 'theme-obsidian-arena'}`}>
        <main className="max-w-5xl mx-auto px-3.5 py-5">
          {!publicScoreboardCheck.allowed ? (
            <div className="p-8 text-center bg-slate-900 border border-slate-800 rounded-3xl">
              <h2 className="text-lg font-bold text-white mb-1">Shared Match Scorecard Unavailable</h2>
              <p className="text-xs text-slate-400">
                {publicScoreboardCheck.record?.disabledReason || 'Match scorecards are currently unavailable.'}
              </p>
            </div>
          ) : (
            <PublicScoreboardView
              matchId={selectedMatchId}
              onBack={() => {
                setIsSharedMatchMode(false);
                if (typeof window !== 'undefined') {
                  window.history.replaceState({}, '', window.location.pathname);
                }
                setCurrentView('workspace');
              }}
              onOpenScoring={
                currentUser
                  ? () => {
                      setIsSharedMatchMode(false);
                      setCurrentView('live_match');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  : undefined
              }
              onOpenAdvertising={
                isAppAdmin(currentUser)
                  ? (mId) => {
                      setIsSharedMatchMode(false);
                      if (mId) setSelectedMatchId(mId);
                      setCurrentView('advertising');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  : undefined
              }
              canScore={true}
            />
          )}
        </main>
      </div>
    );
  }

  // Colorful Crickslab-style startup splash on initial launch while preparing workspace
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
        onBack={goBack}
      />
    );
  }

  // Dedicated Sign-Up / Login Gate (Mobile Number or Gmail only for returning users; Password for App Admin)
  if (!currentUser) {
    return (
      <AuthPortal
        isGate={true}
        initialMode={authService.getLastKnownContact() ? 'login' : 'signup'}
        coScorerInviteMatchId={sharedScorerToken && selectedMatchId ? selectedMatchId : undefined}
        onSuccess={(user) => {
          setCurrentUser(user);
        }}
      />
    );
  }

  return (
    <div className={`${isImmersiveScoringMode ? 'h-dvh max-h-dvh overflow-hidden' : 'min-h-screen min-h-[100dvh]'} flex flex-col font-sans app-dynamic-theme-root ${theme?.rootClass || 'theme-obsidian-arena'}`}>
      {gmpQuotaBanner}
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
              navigateTo('ai_command_center');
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
            navigateTo(nav as any);
          }}
          unreadNotificationsCount={(state.notifications || []).filter((n) => !n.isRead).length}
          onOpenAuth={(mode) => {
            setAuthModalMode(mode || 'login');
            setIsAuthModalOpen(true);
          }}
          onLogout={handleLogout}
          onOpenNotifications={() => setIsNotificationsModalOpen(true)}
          onOpenSecurityCenter={(tab) => {
            setSecurityCenterTab(tab || 'overview');
            setIsSecurityCenterOpen(true);
          }}
          onOpenCheckout={() => openBroadcastAccess('buy')}
          onOpenPurchases={() => openBroadcastAccess('status')}
          onOpenAdminPayments={() => setIsAdminPaymentModalOpen(true)}
          onOpenAdminAdvertising={() => setIsAdminAdvertisingModalOpen(true)}
          onOpenThemeManager={() => setIsThemeModalOpen(true)}
          onOpenBrandIdentity={() => setIsBrandIdentityModalOpen(true)}
          onSelectMatch={(mId) => {
            navigateTo('live_match', { matchId: mId });
          }}
          onSelectTournament={(_tournId) => {
            navigateTo('tournaments');
          }}
          onSelectBoard={(bId) => {
            navigateTo('board_dashboard', { boardId: bId });
          }}
          onSelectPlayer={handleSelectPlayer}
          onOpenCreateMatch={() => setIsCreateMatchModalOpen(true)}
          onOpenCreateTournament={() => setIsCreateTournamentModalOpen(true)}
          onOpenCreateLeague={() => setIsCreateLeagueModalOpen(true)}
          onOpenRegisterTeam={() => setIsRegisterTeamModalOpen(true)}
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
          onOpenWhatsNew={() => setManualUpdatesOpenTrigger((c) => c + 1)}
          onOpenShareApp={() => setIsShareAppModalOpen(true)}
          syncStatus={!isOnline ? 'OFFLINE' : syncStatus}
        />
      )}

      {/* Main View Area */}
      <main className={`flex-1 min-w-0 ${isImmersiveScoringMode ? 'h-dvh max-h-dvh overflow-hidden w-full p-0' : 'overflow-x-clip min-h-0 has-bottom-nav-offset'}`}>
        {isInstallable && !installPromptDismissed && !isImmersiveScoringMode && (
          <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-3">
            <div className="bg-gradient-to-r from-emerald-600/95 to-teal-700/95 border border-emerald-400/30 text-white px-3.5 py-2.5 rounded-2xl shadow-lg flex flex-wrap items-center justify-between gap-2.5">
              <div className="text-xs min-w-0 flex-1">
                <span className="font-bold block">Install CricSphere</span>
                <span className="text-[11px] text-emerald-100 block truncate">
                  Add to Home Screen for offline scoring &amp; instant access
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsShareAppModalOpen(true)}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold text-xs flex items-center gap-1.5 transition"
                  title="Share install link on WhatsApp"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Share</span>
                </button>
                <button
                  type="button"
                  onClick={promptInstall}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-slate-950 text-emerald-300 font-bold text-xs shadow hover:bg-slate-900 transition"
                >
                  Install
                </button>
                <button
                  type="button"
                  onClick={() => setInstallPromptDismissed(true)}
                  aria-label="Dismiss install prompt"
                  className="min-h-[36px] min-w-[36px] rounded-xl bg-slate-950/30 hover:bg-slate-950/50 text-white flex items-center justify-center transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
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
                <p className="text-sm text-slate-300">
                  {isDeleted
                    ? 'This feature has been removed by the App Administrator and is no longer available.'
                    : 'This feature is temporarily disabled by the App Administrator. Please try again later.'}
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
                      onClick={() => navigateTo('app_functions')}
                      className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition"
                    >
                      Open App Functions Control
                    </button>
                  )}
                  {currentView !== 'workspace' && (
                    <Back3DButton onClick={goBack} label="Go Back" />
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
                    : 'Administrator Permission Required'}
                </h2>
                <p className="text-sm text-slate-300">{roleAccess.reasonEn}</p>
                {roleAccess.requiresAdmin && !isAppAdmin(currentUser) && authService.isKnownAdminDevice() && (
                  <form onSubmit={handleInlineAdminUnlock} className="max-w-xs mx-auto space-y-2.5 pt-1">
                    {inlineAdminError && (
                      <div className="px-3 py-1.5 rounded-lg bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200">
                        {inlineAdminError}
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <input
                        type="password"
                        value={inlineAdminPasscode}
                        onChange={(e) => setInlineAdminPasscode(e.target.value)}
                        placeholder="Enter App Admin passcode"
                        className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                      />
                      <button
                        type="submit"
                        disabled={inlineAdminLoading}
                        className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-bold text-xs transition shrink-0"
                      >
                        {inlineAdminLoading ? '...' : 'Unlock'}
                      </button>
                    </div>
                  </form>
                )}
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  {currentView !== 'workspace' && (
                    <Back3DButton onClick={goBack} label="Go Back" />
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
            onOpenCreateMatch={() => setIsCreateMatchModalOpen(true)}
            onOpenCreateTournament={() => setIsCreateTournamentModalOpen(true)}
            onOpenCreateLeague={() => setIsCreateLeagueModalOpen(true)}
            onOpenRegisterTeam={() => setIsRegisterTeamModalOpen(true)}
            onScoreMatch={(mId) => navigateTo('live_match', { matchId: mId })}
            onViewPublicScoreboard={(mId) => navigateTo('public_scoreboard', { matchId: mId })}
            onNavigateToMatches={() => navigateTo('matches')}
            onNavigateToCompetitions={() => navigateTo('competitions')}
            onNavigateToMyCricket={() => navigateTo('my_cricket')}
            onNavigateToBoards={() => navigateTo('boards')}
            onNavigateToLinkedClubs={() => navigateTo('linked_clubs')}
            onSelectTournament={(_tournId) => navigateTo('competitions')}
            onSelectBoard={(bId) => navigateTo('board_dashboard', { boardId: bId })}
            onSelectPlayer={handleSelectPlayer}
            onNavigateToAiCommand={() => navigateTo('ai_command_center')}
            onNavigateToAppFunctions={() => navigateTo('app_functions')}
            onNavigateToPlayers={() => navigateTo('players')}
            onNavigateToSessions={() => navigateTo('sessions')}
            onNavigateToPlans={() => navigateTo('plans')}
            onNavigateToAiCoach={() => navigateTo('ai_coach')}
            onNavigateToAdvertising={
              isAppAdmin(currentUser) ? () => navigateTo('advertising') : undefined
            }
            onNavigateToBroadcast={() => navigateTo('broadcast_center')}
            onOpenSecurityCenter={() => {
              setSecurityCenterTab('overview');
              setIsSecurityCenterOpen(true);
            }}
            onOpenThemeManager={() => setIsThemeModalOpen(true)}
            onOpenPayments={() => openBroadcastAccess('buy')}
            onOpenAdminAccess={
              isAppAdmin(currentUser)
                ? () => setIsAdminAccessModalOpen(true)
                : undefined
            }
            onNavigateToAdminHub={
              canAccessAdminHub(currentUser)
                ? () => navigateTo('admin_hub')
                : undefined
            }
            onNavigateToArchitecture3D={
              canAccessAdminHub(currentUser)
                ? () => navigateTo('architecture_3d')
                : undefined
            }
          />
        )}

        {/* VIEW 0A: UNIFIED APP ADMIN CONTROL SYSTEM (Strictly App Admin Only) */}
        {currentView === 'admin_hub' && canAccessAdminHub(currentUser) && (
          <AppAdminHubView
            user={currentUser}
            onBackHome={goBack}
            onRequireAuth={() => {
              setAuthModalMode('login');
              setIsAuthModalOpen(true);
            }}
            onOpenTarget={(target) => {
              if (target === 'modal:register_team') {
                setIsRegisterTeamModalOpen(true);
              } else if (target === 'modal:payments') {
                openBroadcastAccess('buy');
              } else if (target === 'modal:notifications') {
                setIsNotificationsModalOpen(true);
              } else if (target === 'modal:themes') {
                setIsThemeModalOpen(true);
              } else if (target === 'modal:security') {
                setSecurityCenterTab('overview');
                setIsSecurityCenterOpen(true);
              } else {
                navigateTo(target as any);
              }
            }}
            onOpenAdminPayments={() => setIsAdminPaymentModalOpen(true)}
            onOpenAdminAdvertising={() => setIsAdminAdvertisingModalOpen(true)}
            onOpenThemeManager={() => setIsThemeModalOpen(true)}
            onOpenBroadcastCenter={() => navigateTo('broadcast_center')}
            onOpenAiCommandCenter={() => navigateTo('ai_command_center')}
            onOpenArchitecture3D={() => navigateTo('architecture_3d')}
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
            onBackHome={goBack}
            onRequireAuth={() => {
              setAuthModalMode('login');
              setIsAuthModalOpen(true);
            }}
            onOpenTarget={(target) => {
              if (target === 'modal:register_team') {
                setIsRegisterTeamModalOpen(true);
              } else if (target === 'modal:payments') {
                openBroadcastAccess('buy');
              } else if (target === 'modal:notifications') {
                setIsNotificationsModalOpen(true);
              } else if (target === 'modal:themes') {
                setIsThemeModalOpen(true);
              } else if (target === 'modal:security') {
                setSecurityCenterTab('overview');
                setIsSecurityCenterOpen(true);
              } else {
                navigateTo(target as any);
              }
            }}
          />
        )}

        {/* VIEW 0B: INTERACTIVE 3D APP ARCHITECTURE & REAL-TIME WORKFLOW DIAGNOSTICS (App Admin Only) */}
        {currentView === 'architecture_3d' && canAccessFunctionTarget(currentUser, 'architecture_3d').allowed && (
          <Architecture3DView
            user={currentUser}
            onBack={goBack}
            onRequireAuth={() => {
              setAuthModalMode('login');
              setIsAuthModalOpen(true);
            }}
            onOpenTarget={(target) => {
              if (target === 'modal:register_team') {
                setIsRegisterTeamModalOpen(true);
              } else if (target === 'modal:payments') {
                openBroadcastAccess('buy');
              } else if (target === 'modal:notifications') {
                setIsNotificationsModalOpen(true);
              } else if (target === 'modal:themes') {
                setIsThemeModalOpen(true);
              } else if (target === 'modal:security') {
                setSecurityCenterTab('overview');
                setIsSecurityCenterOpen(true);
              } else {
                navigateTo(target as any);
              }
            }}
          />
        )}

        {/* VIEW 1B: MATCHES CENTER (Live Now, Upcoming, My Matches, Completed) */}
        {appFunctionsService.isTargetEnabled('matches').allowed && currentView === 'matches' && (
          <MatchesCenterView
            user={currentUser}
            selectedMatchId={selectedMatchId}
            onBack={goBack}
            onOpenCreateMatch={() => setIsCreateMatchModalOpen(true)}
            onScoreMatch={(mId) => navigateTo('live_match', { matchId: mId })}
            onViewPublicScoreboard={(mId) => navigateTo('public_scoreboard', { matchId: mId })}
          />
        )}

        {/* VIEW 1C: MY CRICKET (Personalized Hub: Matches, Tournaments, Leagues, Teams, Player Profile & Academy) */}
        {appFunctionsService.isTargetEnabled('my_cricket').allowed && currentView === 'my_cricket' && (
          <MyCricketView
            user={currentUser}
            onBack={goBack}
            onOpenCreateMatch={() => setIsCreateMatchModalOpen(true)}
            onOpenCreateTournament={() => setIsCreateTournamentModalOpen(true)}
            onOpenCreateLeague={() => setIsCreateLeagueModalOpen(true)}
            onOpenRegisterTeam={() => setIsRegisterTeamModalOpen(true)}
            onScoreMatch={(mId) => navigateTo('live_match', { matchId: mId })}
            onViewPublicScoreboard={(mId) => navigateTo('public_scoreboard', { matchId: mId })}
            onSelectTournament={(_tournId) => navigateTo('competitions')}
            onSelectPlayer={handleSelectPlayer}
            onSelectBoard={(bId) => navigateTo('board_dashboard', { boardId: bId })}
            onOpenAuth={(mode) => {
              setAuthModalMode(mode || 'login');
              setIsAuthModalOpen(true);
            }}
            onOpenAiCoach={() => navigateTo('ai_coach')}
            onOpenShareApp={() => setIsShareAppModalOpen(true)}
            onOpenBroadcastCenter={() => {
              setBroadcastInitialFeature('obs_link_only');
              navigateTo('broadcast_center');
            }}
          />
        )}

        {/* VIEW 2: PUBLIC BROADCAST SCOREBOARD (Clean viewer with zero admin clutter) */}
        {appFunctionsService.isTargetEnabled('public_scoreboard').allowed && currentView === 'public_scoreboard' && selectedMatchId && (
          <div className="max-w-5xl mx-auto px-3.5 py-5">
            <PublicScoreboardView
              matchId={selectedMatchId}
              onBack={goBack}
              onOpenScoring={() => navigateTo('live_match')}
              onOpenAdvertising={
                isAppAdmin(currentUser)
                  ? (mId) => navigateTo('advertising', { matchId: mId || selectedMatchId })
                  : undefined
              }
              canScore={true}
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
            onOpenAdvertising={
              isAppAdmin(currentUser)
                ? (mId) => navigateTo('advertising', { matchId: mId || selectedMatchId })
                : undefined
            }
            onBackToDashboard={goBack}
            onBackToBoard={(bId) => {
              setIsLiveScoringActive(false);
              navigateTo('board_dashboard', { boardId: bId });
            }}
            onOpenTournamentHub={() => {
              setIsLiveScoringActive(false);
              navigateTo('tournaments');
            }}
          />
        )}

        {/* VIEW 3B: AI COMMAND CENTER (App Admin Only) */}
        {appFunctionsService.isTargetEnabled('ai_command_center').allowed &&
          canAccessFunctionTarget(currentUser, 'ai_command_center').allowed &&
          currentView === 'ai_command_center' && (
          <AiCommandCenterView
            user={currentUser}
            onBackToDashboard={goBack}
            onOpenLiveScoring={(mId) => navigateTo('live_match', { matchId: mId ?? selectedMatchId })}
            onOpenTournaments={() => navigateTo('tournaments')}
            onOpenBroadcastCenter={(mId) => navigateTo('broadcast_center', { matchId: mId ?? selectedMatchId })}
            onOpenBoards={(bId) => {
              if (bId) {
                navigateTo('board_dashboard', { boardId: bId });
              } else {
                navigateTo('boards');
              }
            }}
            onRequireAuth={() => {
              setAuthModalMode('login');
              setIsAuthModalOpen(true);
            }}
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
              onBack={goBack}
              onOpenLiveScoring={(mId) => navigateTo('live_match', { matchId: mId })}
              onOpenPublicMatch={(mId) => navigateTo('public_scoreboard', { matchId: mId })}
            />
          </div>
        )}

        {/* VIEW 4B: CRICKET BOARDS LIST */}
        {appFunctionsService.isTargetEnabled('boards').allowed && currentView === 'boards' && (
          <div className="max-w-6xl mx-auto px-3.5 py-5">
            <CricketBoardsView
              user={currentUser}
              onBack={goBack}
              onSelectBoard={(bId) => navigateTo('board_dashboard', { boardId: bId })}
              onCreateBoardClick={() => {
                if (isAppAdmin(currentUser)) {
                  setIsCreateBoardModalOpen(true);
                }
              }}
            />
          </div>
        )}

        {/* VIEW 4B2: LINKED CLUBS (REAL-TIME SOURCE-ONLY READ-ONLY MIRRORS) */}
        {appFunctionsService.isTargetEnabled('linked_clubs').allowed && currentView === 'linked_clubs' && (
          <LinkedClubsView
            user={currentUser}
            onBack={goBack}
          />
        )}

        {/* VIEW 4C: CRICKET BOARD DASHBOARD */}
        {appFunctionsService.isTargetEnabled('board_dashboard').allowed && currentView === 'board_dashboard' && selectedBoardId && (
          <div className="max-w-6xl mx-auto px-3.5 py-5">
            <BoardDashboardView
              boardId={selectedBoardId}
              user={currentUser}
              onBack={goBack}
              onSelectTeam={(_teamId) => {
                // Team squad drilldown within board dashboard
              }}
              onSelectPlayer={handleSelectPlayer}
              onOpenScoring={(matchId) => navigateTo('live_match', { matchId })}
              onOpenPublicScorecard={(matchId) => navigateTo('public_scoreboard', { matchId })}
            />
          </div>
        )}

        {/* VIEW: BROADCAST CENTER (Paid / Admin Grant / Referral Pass) */}
        {appFunctionsService.isTargetEnabled('broadcast_center').allowed &&
          currentView === 'broadcast_center' && (
          <BroadcastCenterView
            user={currentUser}
            initialMatchId={selectedMatchId || undefined}
            initialFeature={broadcastInitialFeature}
            onSelectMatch={(mId) => setSelectedMatchId(mId)}
            onBack={goBack}
            onOpenBroadcastAccess={(tab) => openBroadcastAccess(tab || 'buy')}
            onOpenAdminBroadcastAccess={
              isAppAdmin(currentUser) ? () => setIsAdminPaymentModalOpen(true) : undefined
            }
          />
        )}

        {/* VIEW: LIVE ADVERTISING CREATIVE MARKETPLACE (App Admin Only) */}
        {appFunctionsService.isTargetEnabled('advertising').allowed &&
          canAccessFunctionTarget(currentUser, 'advertising').allowed &&
          isAppAdmin(currentUser) &&
          currentView === 'advertising' && (
          <LiveAdMarketplaceView
            initialMatchId={selectedMatchId || undefined}
            onBack={goBack}
            currentUser={currentUser}
            onOpenCheckout={() => openBroadcastAccess('buy')}
          />
        )}

        {/* VIEW 5: ACADEMY PLAYERS */}
        {appFunctionsService.isTargetEnabled('players').allowed && currentView === 'players' && (
          <PlayerListView
            players={state.players}
            currentRole={currentUser?.role || 'player'}
            canManagePlayers={isAppAdmin(currentUser)}
            onBack={goBack}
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
              onBack={goBack}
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
              <div className="flex justify-center">
                <Back3DButton onClick={goBack} label="Go Back" />
              </div>
            </div>
          )
        )}

        {/* VIEW 7: TRAINING SESSIONS */}
        {appFunctionsService.isTargetEnabled('sessions').allowed && currentView === 'sessions' && (
          <TrainingSessionsView
            sessions={state.sessions}
            players={state.players}
            currentRole={currentUser?.role || 'player'}
            onBack={goBack}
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
            onBack={goBack}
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
            onBack={goBack}
            onPlanCreated={() => navigateTo('plans')}
          />
        )}
      </main>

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
          onTabChange={(tab) => navigateTo(tab as any)}
          onOpenThemeManager={() => setIsThemeModalOpen(true)}
          onOpenBrandIdentity={() => setIsBrandIdentityModalOpen(true)}
          onOpenNotifications={() => setIsNotificationsModalOpen(true)}
          onOpenWhatsNew={() => setManualUpdatesOpenTrigger((c) => c + 1)}
          onOpenShareApp={() => setIsShareAppModalOpen(true)}
          unreadCount={(state.notifications || []).filter((n) => !n.isRead).length}
          flawsCount={activeFlawsCount}
        />
      )}

      {/* MODALS */}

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
        onMatchCreated={(match) => navigateTo('live_match', { matchId: match.id })}
      />

      {/* Tournament Creation Modal */}
      <CreateTournamentModal
        isOpen={isCreateTournamentModalOpen && appFunctionsService.isTargetEnabled('tournaments').allowed}
        onClose={() => setIsCreateTournamentModalOpen(false)}
        onTournamentCreated={() => navigateTo('tournaments')}
      />

      {/* League Creation Modal */}
      <CreateLeagueModal
        isOpen={isCreateLeagueModalOpen && appFunctionsService.isTargetEnabled('tournaments').allowed}
        onClose={() => setIsCreateLeagueModalOpen(false)}
        onLeagueCreated={() => navigateTo('workspace')}
      />

      {/* Team Registration Modal */}
      <RegisterTeamModal
        isOpen={isRegisterTeamModalOpen && appFunctionsService.isTargetEnabled('modal:register_team').allowed}
        onClose={() => setIsRegisterTeamModalOpen(false)}
        onTeamRegistered={() => navigateTo('workspace')}
      />

      {/* Existing Training & Assessment Modals (Player Mutations Strictly App Admin Only) */}
      {isNewPlayerModalOpen && isAppAdmin(currentUser) && appFunctionsService.isTargetEnabled('players').allowed && (
        <NewPlayerModal
          user={currentUser}
          onClose={() => setIsNewPlayerModalOpen(false)}
          onPlayerCreated={(p) => navigateTo('player_detail', { playerId: p.id })}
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
          onNavigate={(view, opts) => {
            if (opts?.matchId) {
              navigateTo('live_match', { matchId: opts.matchId });
            } else {
              navigateTo(view as any);
            }
          }}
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
          onBoardCreated={(newBoard) => navigateTo('board_dashboard', { boardId: newBoard.id })}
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

      {/* Share App Install Link on WhatsApp Modal */}
      <ShareAppModal
        isOpen={isShareAppModalOpen}
        onClose={() => setIsShareAppModalOpen(false)}
      />

      {/* More Platform Options & Utilities Drawer */}
      <MoreDrawerModal
        isOpen={isMoreDrawerOpen}
        onClose={() => setIsMoreDrawerOpen(false)}
        user={currentUser}
        onOpenAuth={(mode) => {
          setAuthModalMode(mode || 'login');
          setIsAuthModalOpen(true);
        }}
        onLogout={handleLogout}
        onOpenNotifications={() => setIsNotificationsModalOpen(true)}
        onOpenSecurityCenter={(tab) => {
          setSecurityCenterTab(tab || 'overview');
          setIsSecurityCenterOpen(true);
        }}
        onOpenCheckout={() => openBroadcastAccess('buy')}
        onOpenPurchases={() => openBroadcastAccess('status')}
        onOpenAdminPayments={() => setIsAdminPaymentModalOpen(true)}
        onOpenThemeManager={() => setIsThemeModalOpen(true)}
        onOpenBrandIdentity={() => setIsBrandIdentityModalOpen(true)}
        onNavigateToAiCommand={() => navigateTo('ai_command_center')}
        onNavigateToBroadcast={() => navigateTo('broadcast_center')}
        onNavigateToBoards={() => navigateTo('boards')}
        onNavigateToLinkedClubs={() => navigateTo('linked_clubs')}
        onNavigateToAdvertising={
          isAppAdmin(currentUser) ? () => navigateTo('advertising') : undefined
        }
        onNavigateToAdminAdvertising={
          isAppAdmin(currentUser) ? () => setIsAdminAdvertisingModalOpen(true) : undefined
        }
        onNavigateToAppFunctions={() => navigateTo('app_functions')}
        onNavigateToAdminHub={
          canAccessAdminHub(currentUser)
            ? () => navigateTo('admin_hub')
            : undefined
        }
        onNavigateToArchitecture3D={
          canAccessAdminHub(currentUser)
            ? () => navigateTo('architecture_3d')
            : undefined
        }
        onOpenAdminAccess={
          isAppAdmin(currentUser)
            ? () => setIsAdminAccessModalOpen(true)
            : undefined
        }
        onOpenWhatsNew={() => setManualUpdatesOpenTrigger((c) => c + 1)}
        onOpenShareApp={() => setIsShareAppModalOpen(true)}
      />

      {/* CricSphere Central Security Center & App Admin Master Modal */}
      <SecurityCenterModal
        isOpen={isSecurityCenterOpen && canAccessSecurityCenter(currentUser)}
        onClose={() => setIsSecurityCenterOpen(false)}
        currentUser={currentUser}
        initialTab={securityCenterTab}
      />

      {/* Broadcast Access, Wallet Payment & Referral Rewards Modal */}
      <BroadcastAccessModal
        isOpen={isBroadcastAccessOpen}
        onClose={() => setIsBroadcastAccessOpen(false)}
        currentUser={currentUser}
        initialTab={broadcastAccessTab}
        onOpenAuth={(mode) => {
          setIsBroadcastAccessOpen(false);
          setAuthModalMode(mode);
          setIsAuthModalOpen(true);
        }}
        onOpenShareApp={() => {
          setIsBroadcastAccessOpen(false);
          setIsShareAppModalOpen(true);
        }}
        onOpenBroadcastCenter={(featureKey) => {
          setIsBroadcastAccessOpen(false);
          setBroadcastInitialFeature(featureKey);
          navigateTo('broadcast_center');
        }}
        onAccessUpdated={() => {
          authService.validateSession().catch(() => {});
          if (currentUser?.id) {
            broadcastAccessService.fetchMyAccess().catch(() => {});
          }
        }}
      />

      {/* App Admin Broadcast Access, Wallet Confirmation & Pricing Control */}
      <AdminBroadcastAccessModal
        isOpen={isAdminPaymentModalOpen && isAppAdmin(currentUser)}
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

      {/* Account Switch / Sign-In Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        initialMode={authModalMode}
        onSuccess={(user) => {
          setCurrentUser(user);
          setIsAuthModalOpen(false);
        }}
      />

      {/* Bilingual Urdu & English In-App Help Chatbot Corner Popup (hidden on scoring engine) */}
      <AppHelpChatbot
        activeView={currentView}
        user={currentUser}
        isOnline={isOnline}
        isImmersiveScoringMode={isImmersiveScoringMode || currentView === 'live_match'}
      />

      {/* Colorful Auto-Hiding New Feature & Real-Time Updates Beacon */}
      <AppUpdatesBeacon
        user={currentUser}
        isImmersiveScoringMode={isImmersiveScoringMode || currentView === 'live_match'}
        manualOpenTrigger={manualUpdatesOpenTrigger}
        onNavigateToFeature={(entry) => {
          navigateTo(entry.viewTarget as any, {
            boardId: entry.boardId ?? undefined,
            matchId: entry.matchId ?? undefined,
          });
        }}
      />
    </div>
  );
}
