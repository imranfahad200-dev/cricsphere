import React, { useState, useEffect } from 'react';
import {
  CricketMatch,
  UserAccount,
  BroadcastLifecycle,
  BroadcastMatchState,
  BroadcastEvent,
} from '../../types';
import { cricketEngine } from '../../services/cricketEngine';
import { broadcastService } from '../../services/broadcastService';
import { PublicBroadcastOverlay } from './PublicBroadcastOverlay';
import { AutopilotPanel } from './AutopilotPanel';
import { TemplatesStudio } from './TemplatesStudio';
import { SponsorsManager } from './SponsorsManager';
import { OperatorOverrideDeck } from './OperatorOverrideDeck';
import { SocialAutomationPanel } from './SocialAutomationPanel';
import { GroundScreenDisplay } from './GroundScreenDisplay';
import { BroadcastHealthAndAuditPanel } from './BroadcastHealthAndAuditPanel';
import { AutoLiveGraphicsStudio } from './AutoLiveGraphicsStudio';
import { GraphicsDesignerStudio } from './GraphicsDesignerStudio';
import { CricSphereGraphicsStudio } from './CricSphereGraphicsStudio';
import {
  INTERNATIONAL_TICKER_DESIGNS,
  TICKER_PLAY_STYLES,
  SCORE_NUMBER_STYLES,
} from '../../services/internationalTickerRegistry';
import {
  BROADCAST_PACKAGES,
  resolveBroadcastPackage,
} from '../../services/broadcastPackageRegistry';
import {
  Radio,
  Tv,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  PowerOff,
  Shield,
  Settings,
  Sparkles,
  Activity,
  Layers,
  Palette,
  Eye,
  Sliders,
  AlertTriangle,
  Zap,
  Monitor,
  Video,
  Wand2,
  Lock,
  Wallet,
  Gift,
  Clock,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import { Back3DButton } from '../common/Back3DButton';
import { broadcastAccessService } from '../../services/broadcastAccessService';
import {
  BROADCAST_FEATURE_LABELS,
  type BroadcastFeatureKey,
  type UserBroadcastAccessSummary,
} from '../../types/broadcastAccess';
import { isAppAdmin } from '../../utils/rbac';

type PrimaryHub = 'console' | 'graphics' | 'automation' | 'system';
type GraphicsSubTab = 'templates' | 'graphics_library' | 'designer';
type AutomationSubTab = 'autopilot' | 'tournament_rules' | 'sponsors' | 'social';
type SystemSubTab = 'ground_screen' | 'overlay' | 'health_audit' | 'event_bus';

const HUB_FEATURE_MAP: Record<PrimaryHub, BroadcastFeatureKey[]> = {
  console: ['live_overlay', 'obs_link_only'],
  graphics: ['graphics_library', 'graphics_designer'],
  automation: ['autopilot_ads'],
  system: ['screens_health'],
};

const FULL_STUDIO_FEATURES: BroadcastFeatureKey[] = [
  'live_overlay',
  'graphics_library',
  'graphics_designer',
  'autopilot_ads',
  'screens_health',
];

function formatRemainingTime(ms: number | null): string {
  if (ms === null) return 'Permanent';
  if (ms <= 0) return 'Expired';
  const days = Math.floor(ms / 86400000);
  const hours = Math.floor((ms % 86400000) / 3600000);
  if (days > 0) return `${days}d ${hours}h left`;
  const mins = Math.max(1, Math.floor((ms % 3600000) / 60000));
  return hours > 0 ? `${hours}h left` : `${mins}m left`;
}

interface BroadcastCenterViewProps {
  user: UserAccount | null;
  initialMatchId?: string;
  initialFeature?: BroadcastFeatureKey;
  onSelectMatch?: (matchId: string) => void;
  onBack?: () => void;
  onOpenBroadcastAccess?: (tab?: 'buy' | 'status' | 'referral') => void;
  onOpenAdminBroadcastAccess?: () => void;
}

export const BroadcastCenterView: React.FC<BroadcastCenterViewProps> = ({
  user,
  initialMatchId,
  initialFeature,
  onBack,
  onOpenBroadcastAccess,
  onOpenAdminBroadcastAccess,
}) => {
  const [matches, setMatches] = useState<CricketMatch[]>(() => cricketEngine.getMatches());
  const [selectedMatchId, setSelectedMatchId] = useState<string>(() => {
    if (initialMatchId && cricketEngine.getMatch(initialMatchId)) {
      return initialMatchId;
    }
    const liveMatch = cricketEngine.getMatches().find((m) => m.status === 'Live');
    if (liveMatch) return liveMatch.id;
    return cricketEngine.getMatches()[0]?.id || '';
  });

  const [activeHub, setActiveHub] = useState<PrimaryHub>('console');
  const [graphicsSubTab, setGraphicsSubTab] = useState<GraphicsSubTab>('graphics_library');
  const [automationSubTab, setAutomationSubTab] = useState<AutomationSubTab>('autopilot');
  const [systemSubTab, setSystemSubTab] = useState<SystemSubTab>('ground_screen');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'LIVE' | 'FIXTURE' | 'COMPLETED'>('ALL');
  const [copied, setCopied] = useState<boolean>(false);
  const [previewTheme, setPreviewTheme] = useState<'transparent' | 'dark_broadcast' | 'chroma_green'>('dark_broadcast');
  const [showRegenModal, setShowRegenModal] = useState<boolean>(false);
  const [showRevokeModal, setShowRevokeModal] = useState<boolean>(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const [access, setAccess] = useState<UserBroadcastAccessSummary | null>(null);
  const [loadingAccess, setLoadingAccess] = useState<boolean>(Boolean(user));
  const [matchQuotaError, setMatchQuotaError] = useState<string | null>(null);
  const [clockTick, setClockTick] = useState<number>(() => Date.now());
  const consumedMatchIdsRef = React.useRef<Set<string>>(new Set());

  const userIsAdmin = Boolean(isAppAdmin(user) || access?.isAdmin);
  const activeNonExpiredFeatures = React.useMemo(() => {
    if (userIsAdmin) {
      return ['obs_link_only', 'live_overlay', 'graphics_library', 'graphics_designer', 'autopilot_ads', 'screens_health'] as BroadcastFeatureKey[];
    }
    if (!access || !access.hasAnyAccess) return [];
    const set = new Set<BroadcastFeatureKey>();
    for (const g of access.activeGrants || []) {
      if (g.status !== 'ACTIVE') continue;
      if (g.expiresAt) {
        const expMs = new Date(g.expiresAt).getTime();
        if (!Number.isFinite(expMs) || expMs <= clockTick) continue;
      }
      for (const f of g.allowedFeatures || []) {
        set.add(f);
      }
    }
    return Array.from(set);
  }, [access, userIsAdmin, clockTick]);

  const hasAnyActiveFeature = userIsAdmin || activeNonExpiredFeatures.length > 0;
  const hasFeature = (key: BroadcastFeatureKey): boolean => {
    if (userIsAdmin) return true;
    return activeNonExpiredFeatures.includes(key);
  };
  const hasHubAccess = (hubId: PrimaryHub): boolean => {
    if (userIsAdmin) return true;
    return HUB_FEATURE_MAP[hubId].some((f) => hasFeature(f));
  };

  const isObsLinkOnlyMode =
    !userIsAdmin && activeNonExpiredFeatures.length === 1 && activeNonExpiredFeatures[0] === 'obs_link_only';
  const hasFullStudioAccess =
    userIsAdmin || FULL_STUDIO_FEATURES.every((k) => activeNonExpiredFeatures.includes(k));
  const showLinkOnlyConsole = !hasFeature('live_overlay') && hasFeature('obs_link_only');

  const selectedMatch = matches.find((m) => m.id === selectedMatchId) || null;
  const isAuthorized = selectedMatch
    ? userIsAdmin ||
      ((hasFeature('live_overlay') || hasFeature('obs_link_only')) &&
        (broadcastService.canManageBroadcast(selectedMatch, user) || hasAnyActiveFeature))
    : false;

  const [broadcastState, setBroadcastState] = useState<BroadcastMatchState | null>(() =>
    selectedMatchId ? broadcastService.getBroadcastState(selectedMatchId) : null
  );

  const [eventHistory, setEventHistory] = useState<BroadcastEvent[]>(() =>
    selectedMatchId ? broadcastService.getEventHistory(selectedMatchId) : []
  );

  // Jump directly to requested approved feature when opened from "My Access"
  useEffect(() => {
    if (!initialFeature) return;
    if (initialFeature === 'live_overlay' || initialFeature === 'obs_link_only') setActiveHub('console');
    else if (initialFeature === 'graphics_library') {
      setActiveHub('graphics');
      setGraphicsSubTab('graphics_library');
    } else if (initialFeature === 'graphics_designer') {
      setActiveHub('graphics');
      setGraphicsSubTab('designer');
    } else if (initialFeature === 'autopilot_ads') setActiveHub('automation');
    else if (initialFeature === 'screens_health') setActiveHub('system');
  }, [initialFeature]);

  // Live expiry ticker (every 15 seconds) so UI locks immediately when approved time ends
  useEffect(() => {
    if (userIsAdmin || !access?.hasAnyAccess) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setClockTick(now);
      const anyJustExpired = (access.activeGrants || []).some((g) => {
        if (g.status !== 'ACTIVE' || !g.expiresAt) return false;
        const expMs = new Date(g.expiresAt).getTime();
        return Number.isFinite(expMs) && expMs <= now;
      });
      if (anyJustExpired && user?.id) {
        broadcastAccessService.fetchMyAccess().catch(() => {});
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, [userIsAdmin, access, user?.id]);

  useEffect(() => {
    let active = true;
    const loadAccess = async () => {
      if (!user) {
        if (active) {
          setAccess(null);
          setLoadingAccess(false);
          setMatchQuotaError(null);
        }
        return;
      }
      const cached = broadcastAccessService.getCachedAccess(user.id);
      if (cached && active) {
        setAccess(cached);
        setLoadingAccess(false);
      } else {
        setLoadingAccess(true);
      }
      try {
        const summary = await broadcastAccessService.fetchMyAccess();
        if (active) {
          if (summary) {
            setAccess(summary);
          } else if (!cached) {
            setAccess(null);
          }
          setMatchQuotaError(null);
        }
      } catch {
        if (active && !cached) {
          setAccess(null);
        }
      } finally {
        if (active) setLoadingAccess(false);
      }
    };
    loadAccess();
    // Subscribe to cache updates only (no recursive fetchMyAccess!)
    const unsub = broadcastAccessService.subscribe(() => {
      if (!active) return;
      const latest = user?.id ? broadcastAccessService.getCachedAccess(user.id) : null;
      setAccess(latest);
      setClockTick(Date.now());
    });
    return () => {
      active = false;
      unsub();
    };
  }, [user?.id, user?.offlineSession]);

  // Auto-select first unlocked hub when limited access loads
  useEffect(() => {
    if (!access || access.isAdmin || !access.hasAnyAccess) return;
    if (!hasHubAccess(activeHub)) {
      const firstAllowed = (['console', 'graphics', 'automation', 'system'] as PrimaryHub[]).find((h) =>
        hasHubAccess(h)
      );
      if (firstAllowed) setActiveHub(firstAllowed);
    }
    if (activeHub === 'graphics') {
      if (graphicsSubTab === 'designer' && !hasFeature('graphics_designer') && hasFeature('graphics_library')) {
        setGraphicsSubTab('graphics_library');
      } else if (
        (graphicsSubTab === 'graphics_library' || graphicsSubTab === 'templates') &&
        !hasFeature('graphics_library') &&
        hasFeature('graphics_designer')
      ) {
        setGraphicsSubTab('designer');
      }
    }
  }, [access]);

  // Enforce match quota for capped passes (wallet/admin/referral)
  useEffect(() => {
    if (!user || !access || access.isAdmin || !access.hasAnyAccess) return;
    if (!selectedMatchId) return;
    if (access.remainingMatches === null) {
      setMatchQuotaError(null);
      return;
    }
    if (consumedMatchIdsRef.current.has(selectedMatchId)) return;
    if (access.activeGrants.some((g) => g.usedMatchIds.includes(selectedMatchId))) {
      consumedMatchIdsRef.current.add(selectedMatchId);
      setMatchQuotaError(null);
      return;
    }
    if (access.remainingMatches <= 0) {
      setMatchQuotaError('Match limit reached for your current Broadcast Pass. Please renew or upgrade to operate more matches.');
      return;
    }
    let cancelled = false;
    consumedMatchIdsRef.current.add(selectedMatchId);
    broadcastAccessService
      .consumeMatch(selectedMatchId)
      .then((res) => {
        if (cancelled) return;
        if (!res.allowed) {
          consumedMatchIdsRef.current.delete(selectedMatchId);
          setMatchQuotaError(res.reason || 'Match limit reached. Please renew your Broadcast Pass.');
          return;
        }
        setAccess((prev) =>
          prev ? { ...prev, remainingMatches: res.remainingMatches } : prev
        );
        setMatchQuotaError(null);
      })
      .catch((err: any) => {
        consumedMatchIdsRef.current.delete(selectedMatchId);
        if (!cancelled) {
          setMatchQuotaError(err?.message || 'Match limit reached. Please renew your Broadcast Pass.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedMatchId, user?.id, access?.remainingMatches, access?.hasAnyAccess]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('broadcast-mode');
      document.body.classList.remove('broadcast-mode');
      if (document.body.style.overflow === 'hidden') {
        document.body.style.overflow = '';
      }
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowRegenModal(false);
        setShowRevokeModal(false);
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 't' || e.key === 'T') {
        setPreviewTheme((prev) =>
          prev === 'dark_broadcast'
            ? 'transparent'
            : prev === 'transparent'
            ? 'chroma_green'
            : 'dark_broadcast'
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const unsubscribeEngine = cricketEngine.subscribe(() => {
      const next = cricketEngine.getMatches();
      setMatches(next);
      setSelectedMatchId((prev) => {
        if (prev && next.some((m) => m.id === prev)) return prev;
        const live = next.find((m) => m.status === 'Live');
        return live?.id || next[0]?.id || '';
      });
    });
    return () => unsubscribeEngine();
  }, []);

  useEffect(() => {
    if (!selectedMatchId) {
      setBroadcastState(null);
      setEventHistory([]);
      return;
    }

    setBroadcastState(broadcastService.getBroadcastState(selectedMatchId));
    setEventHistory(broadcastService.getEventHistory(selectedMatchId));

    const unsubscribeState = broadcastService.subscribeToMatch(selectedMatchId, (state) => {
      setBroadcastState(state);
    });

    const unsubscribeEvents = broadcastService.subscribeToEvents(selectedMatchId, () => {
      setEventHistory(broadcastService.getEventHistory(selectedMatchId));
    });

    return () => {
      unsubscribeState();
      unsubscribeEvents();
    };
  }, [selectedMatchId]);

  const showNotification = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 3500);
  };

  const handleEnsureToken = () => {
    if (!selectedMatch) return;
    try {
      broadcastService.generateToken(selectedMatch.id);
      showNotification('Broadcast Overlay URL generated successfully.');
    } catch (e: any) {
      showNotification(e.message || 'Error generating token');
    }
  };

  const handleRegenerateToken = () => {
    if (!selectedMatch) return;
    try {
      broadcastService.regenerateToken(selectedMatch.id);
      setShowRegenModal(false);
      showNotification('Secure token regenerated. Previous URLs invalidated.');
    } catch (e: any) {
      showNotification(e.message || 'Error regenerating token');
    }
  };

  const handleRevokeToken = () => {
    if (!selectedMatch) return;
    try {
      broadcastService.revokeToken(selectedMatch.id);
      setShowRevokeModal(false);
      showNotification('Broadcast overlay revoked and taken offline.');
    } catch (e: any) {
      showNotification(e.message || 'Error revoking token');
    }
  };

  const handleToggleEnable = () => {
    if (!selectedMatch) return;
    try {
      const currentEnabled = selectedMatch.broadcastOverlay?.enabled ?? false;
      broadcastService.updateConfig(selectedMatch.id, { enabled: !currentEnabled });
      showNotification(`Broadcast feed ${!currentEnabled ? 'enabled' : 'disabled'}.`);
    } catch (e: any) {
      showNotification(e.message || 'Not authorized to update broadcast feed.');
    }
  };

  const handleUpdateLifecycle = (status: BroadcastLifecycle) => {
    if (!selectedMatch) return;
    try {
      broadcastService.setLifecycleStatus(selectedMatch.id, status);
      showNotification(`Broadcast state updated to ${status}`);
    } catch (e: any) {
      showNotification(e.message || 'Not authorized to change broadcast state.');
    }
  };

  const handleCopyUrl = () => {
    if (!selectedMatch?.broadcastOverlay?.token) return;
    const token = selectedMatch.broadcastOverlay.token;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const fullUrl = `${origin}/?view=broadcast_live&token=${token}`;
    navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
    showNotification('OBS / vMix Overlay URL copied!');
  };

  const handleCopyCustomUrl = (url: string, label: string) => {
    navigator.clipboard.writeText(url);
    showNotification(`${label} copied!`);
  };

  const overlayConfig = selectedMatch?.broadcastOverlay;
  const filteredMatches = matches.filter((m) => {
    if (filterStatus === 'ALL') return true;
    if (filterStatus === 'LIVE') return m.status === 'Live';
    if (filterStatus === 'FIXTURE') return m.status === 'Fixture' || m.status === 'Toss';
    if (filterStatus === 'COMPLETED') return m.status === 'Completed';
    return true;
  });

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const overlayFullUrl = overlayConfig?.token
    ? `${origin}/?view=broadcast_live&token=${overlayConfig.token}`
    : '';

  const hubs: {
    id: PrimaryHub;
    label: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
  }[] = [
    {
      id: 'console',
      label: 'Live Air',
      subtitle: 'Monitor, URL & deck',
      icon: Radio,
      accent: 'from-rose-600 to-orange-500',
    },
    {
      id: 'graphics',
      label: 'Design & Graphics',
      subtitle: 'Templates & designer',
      icon: Palette,
      accent: 'from-cyan-500 to-blue-600',
    },
    {
      id: 'automation',
      label: 'Automation & Ads',
      subtitle: 'Autopilot, sponsors & social',
      icon: Wand2,
      accent: 'from-emerald-500 to-teal-600',
    },
    {
      id: 'system',
      label: 'Screens & Health',
      subtitle: 'Jumbotron, defaults & logs',
      icon: Sliders,
      accent: 'from-indigo-500 to-violet-600',
    },
  ];

  const lifecycleOptions: { id: BroadcastLifecycle; label: string }[] = [
    { id: 'DRAFT', label: 'Draft' },
    { id: 'READY', label: 'Ready' },
    { id: 'LIVE', label: 'Live' },
    { id: 'PAUSED', label: 'Paused' },
    { id: 'COMPLETED', label: 'Done' },
    { id: 'ARCHIVED', label: 'Archive' },
  ];

  return (
    <div className="min-h-full bg-[var(--cs-bg)] text-[var(--cs-text)] p-3 sm:p-5 pb-10 font-sans transition-colors duration-200">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* TOAST NOTIFICATION */}
        {actionNotice && (
          <div className="px-4 py-2.5 bg-indigo-500/15 border border-indigo-400/45 text-[var(--cs-text)] rounded-xl text-xs font-semibold flex items-center justify-between shadow-lg backdrop-blur-md">
            <span>{actionNotice}</span>
            <button onClick={() => setActionNotice(null)} className="text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)] px-1">
              ✕
            </button>
          </div>
        )}

        {/* STUDIO COMMAND HEADER */}
        <header className="relative overflow-hidden cs-panel border p-4 shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {onBack && <Back3DButton onClick={onBack} label="Back" size="sm" />}
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 via-orange-500 to-amber-400 flex items-center justify-center text-white shadow-lg shadow-rose-500/25 shrink-0">
                <Radio className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-black text-[var(--cs-text)] tracking-tight truncate">
                    {isObsLinkOnlyMode ? 'Match OBS Live Link' : 'Broadcast Center'}
                  </h1>
                  {overlayConfig?.enabled && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-[10px] font-black uppercase tracking-wider shrink-0">
                      Feed On
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[var(--cs-text-muted)] truncate">
                  {isObsLinkOnlyMode
                    ? 'Generate & copy your live match OBS / vMix URL (graphics studio not included)'
                    : 'Unified control room · Live overlays, design, automation & screens'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center cs-tab-rail p-0.5 text-[11px]">
                {(['ALL', 'LIVE', 'FIXTURE', 'COMPLETED'] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => setFilterStatus(st)}
                    className={`px-2.5 py-1 rounded-lg font-bold transition ${
                      filterStatus === st
                        ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-ink)] shadow-sm'
                        : 'text-[var(--cs-text-muted)] hover:text-[var(--cs-text)]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <select
                value={selectedMatchId}
                onChange={(e) => setSelectedMatchId(e.target.value)}
                className="px-3 py-1.5 bg-[var(--cs-surface-inset)] border border-[var(--cs-border-strong)] rounded-xl text-xs font-semibold text-[var(--cs-text)] focus:outline-none focus:border-[var(--cs-accent)] max-w-[240px]"
              >
                {filteredMatches.length === 0 ? (
                  <option value="">No matches available</option>
                ) : (
                  filteredMatches.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.status === 'Live' ? '● LIVE · ' : ''}
                      {m.teamA.shortName || m.teamA.teamName} vs {m.teamB.shortName || m.teamB.teamName} ({m.format})
                    </option>
                  ))
                )}
              </select>

              {userIsAdmin && onOpenAdminBroadcastAccess && (
                <button
                  onClick={onOpenAdminBroadcastAccess}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 transition shrink-0"
                  title="Manage Broadcaster Grants, Pricing & Wallets"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Manage Access</span>
                </button>
              )}

              {!userIsAdmin && onOpenBroadcastAccess && (
                <button
                  onClick={() => onOpenBroadcastAccess(access?.hasAnyAccess ? 'status' : 'buy')}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition shrink-0"
                  title="View or Renew Broadcast Pass"
                >
                  <Wallet className="w-3.5 h-3.5" />
                  <span>{access?.hasAnyAccess ? 'My Pass' : 'Unlock'}</span>
                </button>
              )}

              {overlayConfig?.token && (hasFeature('live_overlay') || hasFeature('obs_link_only')) && (
                <button
                  onClick={handleCopyUrl}
                  className="px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-bold flex items-center gap-1.5 transition shrink-0"
                  title="Copy OBS / vMix Overlay URL"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'OBS URL'}</span>
                </button>
              )}
            </div>
          </div>

          {/* ACTIVE PASS SUMMARY STRIP (for non-admin granted/paid/referral broadcasters) */}
          {!userIsAdmin && hasAnyActiveFeature && access && (
            <div className="mt-3 pt-2.5 border-t border-[var(--cs-border)] flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-bold">
                  <ShieldCheck className="w-3 h-3" />
                  {hasFullStudioAccess
                    ? 'Full Broadcast Pass'
                    : isObsLinkOnlyMode
                    ? 'OBS Live Link Only'
                    : `Approved Features (${activeNonExpiredFeatures.length})`}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--cs-surface-inset)] border border-[var(--cs-border)] text-[var(--cs-text-secondary)] font-semibold tabular-nums">
                  <Clock className="w-3 h-3 text-cyan-400" />
                  {formatRemainingTime(
                    access.latestExpiresAt
                      ? Math.max(0, new Date(access.latestExpiresAt).getTime() - clockTick)
                      : null
                  )}
                </span>
                {access.remainingMatches !== null && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/35 text-amber-300 font-semibold">
                    {access.remainingMatches} match{access.remainingMatches === 1 ? '' : 'es'} left
                  </span>
                )}
              </div>
              {onOpenBroadcastAccess && (
                <button
                  onClick={() => onOpenBroadcastAccess('buy')}
                  className="text-cyan-300 hover:underline font-bold"
                >
                  {hasFullStudioAccess ? 'Renew →' : isObsLinkOnlyMode ? 'Need Graphics? Upgrade →' : '+ Add More / Renew →'}
                </button>
              )}
            </div>
          )}

          {/* CONTROL RAIL: Hidden in OBS Link Only mode; admins see all hubs; approved users see ONLY their approved hubs until expiry */}
          {!isObsLinkOnlyMode && (() => {
            const visibleHubs =
              userIsAdmin || !hasAnyActiveFeature
                ? hubs
                : hubs.filter((hub) => hasHubAccess(hub.id));
            const gridColsClass =
              visibleHubs.length <= 1
                ? 'grid-cols-1 sm:max-w-xs'
                : visibleHubs.length === 2
                ? 'grid-cols-2 sm:max-w-xl'
                : visibleHubs.length === 3
                ? 'grid-cols-2 lg:grid-cols-3'
                : 'grid-cols-2 lg:grid-cols-4';
            return (
              <nav
                aria-label="Broadcast Center hubs"
                className={`grid ${gridColsClass} gap-2 mt-4 pt-3 border-t border-[var(--cs-border)]`}
              >
                {visibleHubs.map((hub) => {
                  const Icon = hub.icon;
                  const isActive = activeHub === hub.id;
                  return (
                    <button
                      key={hub.id}
                      onClick={() => setActiveHub(hub.id)}
                      className={`group flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all ${
                        isActive
                          ? 'bg-[var(--cs-surface-2)] border-[var(--cs-accent)] shadow-md'
                          : 'bg-[var(--cs-surface-inset)] border-[var(--cs-border)] hover:border-[var(--cs-border-strong)] hover:bg-[var(--cs-surface-2)]'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition ${
                          isActive
                            ? `bg-gradient-to-br ${hub.accent} text-white shadow-md`
                            : 'bg-[var(--cs-surface)] border border-[var(--cs-border)] text-[var(--cs-text-secondary)] group-hover:text-[var(--cs-text)]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className={`text-xs font-black truncate ${isActive ? 'text-[var(--cs-text)]' : 'text-[var(--cs-text-secondary)]'}`}>
                          {hub.label}
                        </div>
                        <div className="text-[10px] text-[var(--cs-text-muted)] truncate hidden sm:block">
                          {hub.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </nav>
            );
          })()}
        </header>

        {/* LOADING ACCESS */}
        {loadingAccess && !userIsAdmin && (
          <div className="p-12 cs-panel border flex flex-col items-center justify-center gap-2 text-[var(--cs-text-muted)]">
            <Loader2 className="w-6 h-6 animate-spin text-cyan-400" />
            <span className="text-xs font-semibold">Checking Broadcast access...</span>
          </div>
        )}

        {/* PAID / PERMISSION / REFERRAL ACCESS GATE */}
        {!loadingAccess && !userIsAdmin && (!user || !hasAnyActiveFeature) && (
          <section className="cs-panel border border-amber-500/35 p-6 sm:p-8 space-y-6">
            {(access?.hasExpiredGrant || (access?.activeGrants?.length ?? 0) > 0) && (
              <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Your previous Broadcast Pass has expired. Please renew via Wallet payment or earn a new referral pass to continue broadcasting.</span>
              </div>
            )}

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-amber-400 text-xs font-black uppercase tracking-wider">
                  <Lock className="w-3.5 h-3.5" /> Broadcast Center Locked
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-[var(--cs-text)] tracking-tight">
                  Unlock Professional Live Cricket Broadcast
                </h2>
                <p className="text-xs sm:text-sm text-[var(--cs-text-muted)] max-w-2xl">
                  Choose a full Broadcast bundle or only the features you need. Access activates immediately after Admin confirmation and expires cleanly when your pass ends.
                </p>
              </div>
              {onOpenBroadcastAccess && (
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    onClick={() => onOpenBroadcastAccess('buy')}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs flex items-center gap-2 shadow-lg transition"
                  >
                    <Wallet className="w-4 h-4" />
                    <span>Unlock via Wallet</span>
                  </button>
                  <button
                    onClick={() => onOpenBroadcastAccess('referral')}
                    className="px-4 py-2.5 rounded-xl bg-[var(--cs-surface-inset)] hover:bg-[var(--cs-surface-2)] border border-[var(--cs-border-strong)] text-[var(--cs-text)] font-bold text-xs flex items-center gap-2 transition"
                  >
                    <Gift className="w-4 h-4 text-amber-400" />
                    <span>Free via Referrals</span>
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-[var(--cs-surface-inset)] border border-[var(--cs-border)] space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 text-xs font-black">
                  <Wallet className="w-4 h-4" /> Online Wallet Payment
                </div>
                <p className="text-xs text-[var(--cs-text-secondary)]">
                  Pay via <strong className="text-[var(--cs-text)]">JazzCash</strong>, <strong className="text-[var(--cs-text)]">SadaPay</strong>, or <strong className="text-[var(--cs-text)]">Easypaisa</strong>. Submit your Transaction ID (TID) and get access after Admin confirmation.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[var(--cs-surface-inset)] border border-[var(--cs-border)] space-y-2">
                <div className="flex items-center gap-2 text-cyan-400 text-xs font-black">
                  <ShieldCheck className="w-4 h-4" /> Admin Broadcaster Grant
                </div>
                <p className="text-xs text-[var(--cs-text-secondary)]">
                  App Admin can assign your account full Broadcast access or selected limited features directly without payment.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[var(--cs-surface-inset)] border border-[var(--cs-border)] space-y-2">
                <div className="flex items-center gap-2 text-amber-400 text-xs font-black">
                  <Gift className="w-4 h-4" /> Free Referral Pass
                </div>
                {access?.referralProgress?.enabled ? (
                  <div className="space-y-2">
                    <p className="text-xs text-[var(--cs-text-secondary)]">
                      Invite <strong className="text-[var(--cs-text)]">{access.referralProgress.requiredReferrals}</strong> new users via your share link to unlock <strong className="text-[var(--cs-text)]">{access.referralProgress.rewardLabel}</strong> ({access.referralProgress.rewardMaxMatches} matches, {access.referralProgress.rewardDurationDays} days).
                    </p>
                    <div className="h-2 rounded-full bg-[var(--cs-surface)] overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(
                              ((access.referralProgress.joinedCount % access.referralProgress.requiredReferrals) /
                                Math.max(1, access.referralProgress.requiredReferrals)) *
                                100
                            )
                          )}%`,
                        }}
                      />
                    </div>
                    <div className="text-[11px] font-bold text-[var(--cs-text-muted)]">
                      {access.referralProgress.joinedCount} joined · next reward at {access.referralProgress.nextMilestoneAt}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[var(--cs-text-secondary)]">
                    Share your app link with friends to earn limited Broadcast passes automatically when rewards are active.
                  </p>
                )}
              </div>
            </div>

            {access && access.paymentRequests.some((r) => r.status === 'PENDING') && (
              <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-500/35 text-xs text-cyan-200 flex items-center justify-between gap-2">
                <span>
                  You have {access.paymentRequests.filter((r) => r.status === 'PENDING').length} pending wallet payment request(s) awaiting Admin confirmation.
                </span>
                {onOpenBroadcastAccess && (
                  <button
                    onClick={() => onOpenBroadcastAccess('status')}
                    className="font-bold text-cyan-300 hover:underline shrink-0"
                  >
                    View Status →
                  </button>
                )}
              </div>
            )}
          </section>
        )}

        {/* MATCH QUOTA EXHAUSTED BANNER */}
        {!loadingAccess && !userIsAdmin && hasAnyActiveFeature && matchQuotaError && (
          <div className="p-5 cs-panel border border-rose-500/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-rose-200">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-black text-rose-300">Match Limit Reached</div>
                <p className="mt-0.5">{matchQuotaError}</p>
              </div>
            </div>
            {onOpenBroadcastAccess && (
              <button
                onClick={() => onOpenBroadcastAccess('buy')}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shrink-0"
              >
                Renew / Upgrade Pass
              </button>
            )}
          </div>
        )}

        {/* LOCKED HUB NOTICE FOR LIMITED PASS */}
        {!loadingAccess && hasAnyActiveFeature && !matchQuotaError && !hasHubAccess(activeHub) && (
          <div className="p-10 text-center cs-panel border border-dashed border-amber-500/40 space-y-3">
            <Lock className="w-9 h-9 text-amber-400 mx-auto" />
            <div className="text-sm font-black text-[var(--cs-text)]">
              This section is not included in your current Broadcast Pass
            </div>
            <p className="text-xs text-[var(--cs-text-muted)] max-w-md mx-auto">
              Required feature:{' '}
              {HUB_FEATURE_MAP[activeHub].map((k) => BROADCAST_FEATURE_LABELS[k].label).join(' or ')}.
            </p>
            {onOpenBroadcastAccess && (
              <button
                onClick={() => onOpenBroadcastAccess('buy')}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs inline-flex items-center gap-1.5"
              >
                <Wallet className="w-3.5 h-3.5" /> Unlock Feature
              </button>
            )}
          </div>
        )}

        {/* EMPTY MATCH STATE */}
        {!loadingAccess && hasAnyActiveFeature && !matchQuotaError && hasHubAccess(activeHub) && !selectedMatch && activeHub !== 'graphics' && (
          <div className="p-12 text-center cs-panel border border-dashed border-[var(--cs-border-strong)] space-y-2">
            <Tv className="w-9 h-9 text-[var(--cs-text-muted)] mx-auto" />
            <div className="text-sm font-bold text-[var(--cs-text)]">No Active Match Selected</div>
            <p className="text-xs text-[var(--cs-text-muted)]">
              Create or start a match first, then select it above to operate the broadcast room.
            </p>
          </div>
        )}

        {/* ==================== HUB 1A: MATCH OBS LIVE LINK ONLY MODE (NO GRAPHICS) ==================== */}
        {!loadingAccess && hasAnyActiveFeature && !matchQuotaError && showLinkOnlyConsole && activeHub === 'console' && selectedMatch && (
          <section className="cs-panel border border-cyan-500/35 p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[var(--cs-border)]">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-cyan-300 text-xs font-black uppercase tracking-wider">
                  <Radio className="w-3.5 h-3.5" /> Match OBS Live Link Only
                </div>
                <h2 className="text-base sm:text-lg font-black text-[var(--cs-text)]">
                  {selectedMatch.teamA.teamName} vs {selectedMatch.teamB.teamName}
                </h2>
                <p className="text-xs text-[var(--cs-text-muted)]">
                  Generate and copy your live OBS / vMix match link. Custom graphics, ticker studio, and ads are not included in this pass.
                </p>
              </div>
              {overlayConfig && (
                <span
                  className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider ${
                    overlayConfig.enabled
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/35'
                      : 'bg-rose-500/15 text-rose-400 border border-rose-500/35'
                  }`}
                >
                  {overlayConfig.enabled ? 'Online' : 'Offline'}
                </span>
              )}
            </div>

            {overlayConfig?.token ? (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[var(--cs-text-secondary)] flex items-center justify-between">
                    <span>OBS / vMix Browser Source URL</span>
                    <span className="text-[11px] text-cyan-400 font-mono">1080p</span>
                  </label>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={overlayFullUrl}
                      className="flex-1 px-3.5 py-2.5 bg-[var(--cs-surface-inset)] border border-[var(--cs-border-strong)] rounded-xl text-xs font-mono text-cyan-300 select-all truncate"
                    />
                    <button
                      onClick={handleCopyUrl}
                      className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 transition"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Copied!' : 'Copy OBS URL'}</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() =>
                      handleCopyCustomUrl(
                        `${origin}/?broadcast_token=${overlayConfig.token}&res=720p`,
                        '720p URL'
                      )
                    }
                    className="px-3 py-1.5 bg-[var(--cs-surface-inset)] hover:bg-[var(--cs-surface-2)] text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)] rounded-lg text-xs font-bold flex items-center gap-1.5 border border-[var(--cs-border)] transition"
                  >
                    <Monitor className="w-3.5 h-3.5 text-emerald-400" /> Copy 720p
                  </button>
                  <button
                    onClick={() =>
                      handleCopyCustomUrl(
                        `${origin}/?broadcast_token=${overlayConfig.token}&res=vertical`,
                        '9:16 Vertical URL'
                      )
                    }
                    className="px-3 py-1.5 bg-[var(--cs-surface-inset)] hover:bg-[var(--cs-surface-2)] text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)] rounded-lg text-xs font-bold flex items-center gap-1.5 border border-[var(--cs-border)] transition"
                  >
                    <Video className="w-3.5 h-3.5 text-pink-400" /> Copy 9:16 Vertical
                  </button>
                  <button
                    onClick={() =>
                      handleCopyCustomUrl(
                        `${origin}/api/broadcast/${overlayConfig.token}/data`,
                        'JSON Feed URL'
                      )
                    }
                    className="px-3 py-1.5 bg-[var(--cs-surface-inset)] hover:bg-[var(--cs-surface-2)] text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)] rounded-lg text-xs font-bold flex items-center gap-1.5 border border-[var(--cs-border)] transition"
                  >
                    <Activity className="w-3.5 h-3.5 text-amber-400" /> Copy JSON Feed
                  </button>
                  <button
                    onClick={() =>
                      handleCopyCustomUrl(
                        `${origin}/api/broadcast/${overlayConfig.token}/xml`,
                        'XML vMix URL'
                      )
                    }
                    className="px-3 py-1.5 bg-[var(--cs-surface-inset)] hover:bg-[var(--cs-surface-2)] text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)] rounded-lg text-xs font-bold flex items-center gap-1.5 border border-[var(--cs-border)] transition"
                  >
                    <Layers className="w-3.5 h-3.5 text-violet-400" /> Copy XML Feed
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--cs-border)]">
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={overlayFullUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 bg-[var(--cs-surface-inset)] hover:bg-[var(--cs-surface-2)] border border-[var(--cs-border)] text-[var(--cs-text)] rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-cyan-400" /> Open Feed
                    </a>
                    {isAuthorized && (
                      <button
                        onClick={handleToggleEnable}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                          overlayConfig.enabled
                            ? 'bg-rose-500/15 text-rose-400 border border-rose-500/40 hover:bg-rose-500/25'
                            : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/40 hover:bg-emerald-500/25'
                        }`}
                      >
                        <PowerOff className="w-3.5 h-3.5" />
                        <span>{overlayConfig.enabled ? 'Disable Link' : 'Enable Link'}</span>
                      </button>
                    )}
                  </div>
                  {onOpenBroadcastAccess && (
                    <button
                      onClick={() => onOpenBroadcastAccess('buy')}
                      className="text-xs font-bold text-amber-300 hover:underline"
                    >
                      Need graphics studio? Upgrade →
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-8 bg-[var(--cs-surface-inset)] border border-dashed border-[var(--cs-border-strong)] rounded-xl text-center space-y-3">
                <p className="text-xs text-[var(--cs-text-secondary)]">
                  No OBS live link has been generated for this match yet.
                </p>
                {isAuthorized && (
                  <button
                    onClick={handleEnsureToken}
                    className="px-5 py-2.5 cs-btn-primary text-xs font-bold shadow-md inline-flex items-center gap-2"
                  >
                    <Radio className="w-4 h-4" />
                    Generate OBS Live Link
                  </button>
                )}
              </div>
            )}
          </section>
        )}

        {/* ==================== HUB 1: LIVE AIR ==================== */}
        {!loadingAccess && hasAnyActiveFeature && !matchQuotaError && hasFeature('live_overlay') && activeHub === 'console' && selectedMatch && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              {/* 16:9 LIVE MONITOR */}
              <div className="lg:col-span-7 p-3.5 cs-panel border flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs font-extrabold text-[var(--cs-text)]">Program Monitor</span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-bold text-emerald-400">
                      Live Sync
                    </span>
                  </div>

                  <div className="flex items-center gap-0.5 cs-tab-rail p-0.5 text-[11px]">
                    {[
                      { id: 'dark_broadcast', label: 'Dark' },
                      { id: 'transparent', label: 'OBS Alpha' },
                      { id: 'chroma_green', label: 'Chroma' },
                    ].map((mode) => (
                      <button
                        key={mode.id}
                        onClick={() => setPreviewTheme(mode.id as any)}
                        className={`px-2.5 py-1 rounded-md font-bold transition ${
                          previewTheme === mode.id
                            ? mode.id === 'chroma_green'
                              ? 'bg-[#00FF00] text-slate-950'
                              : 'bg-[var(--cs-accent)] text-[var(--cs-accent-ink)]'
                            : 'text-[var(--cs-text-muted)] hover:text-[var(--cs-text)]'
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div
                  data-theme-lock="dark"
                  className={`relative w-full aspect-video rounded-xl border border-[var(--cs-border)] overflow-hidden shadow-inner transition-colors duration-200 ${
                    previewTheme === 'chroma_green'
                      ? 'bg-[#00FF00]'
                      : previewTheme === 'transparent'
                      ? 'bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px] bg-slate-950/90'
                      : 'bg-slate-950'
                  }`}
                >
                  {overlayConfig?.token ? (
                    <PublicBroadcastOverlay
                      token={overlayConfig.token}
                      forcedTheme={previewTheme}
                      isEmbedded={true}
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-xs space-y-2">
                      <Tv className="w-8 h-8 text-slate-600" />
                      <p>Generate an overlay URL on the right to start live preview</p>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-bold text-[var(--cs-text-muted)] mr-1 flex items-center gap-1">
                      <Monitor className="w-3.5 h-3.5 text-cyan-400" /> Layout:
                    </span>
                    {[
                      { id: 'lower_third', label: 'Standard' },
                      { id: 'compact_bug', label: 'Compact' },
                      { id: 'top_bar', label: 'Top Bar' },
                      { id: 'minimal_clean', label: 'Minimal' },
                      { id: 'premium_golden', label: 'Premium' },
                      { id: 'vertical_safe', label: 'Vertical' },
                    ].map((st) => (
                      <button
                        key={st.id}
                        disabled={!isAuthorized}
                        onClick={() => {
                          const updated = broadcastService.updateConfig(selectedMatch.id, {
                            layoutStyle: st.id as any,
                          });
                          if (updated) showNotification(`Layout switched to ${st.label}`);
                        }}
                        className={`px-2 py-1 rounded-lg font-bold transition ${
                          overlayConfig?.layoutStyle === st.id
                            ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-ink)]'
                            : 'bg-[var(--cs-surface-inset)] text-[var(--cs-text-secondary)] border border-[var(--cs-border)] hover:text-[var(--cs-text)]'
                        } ${!isAuthorized ? 'opacity-60 cursor-not-allowed' : ''}`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                  <span className="text-[10px] text-[var(--cs-text-muted)] hidden sm:inline">
                    <kbd className="px-1 py-0.5 rounded bg-[var(--cs-surface-inset)] border border-[var(--cs-border)] text-[var(--cs-text)] font-mono">T</kbd> canvas
                  </span>
                </div>

                {/* COMPLETE BROADCAST PACKAGES (6 DISTINCT ORGANIZED SUITES) */}
                <div className="pt-2.5 border-t border-[var(--cs-border)] space-y-2 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black uppercase tracking-wider text-[10px] text-[var(--cs-text)] flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-[var(--cs-accent)]" />
                      Broadcast Packages (6 Complete Suites)
                    </span>
                    <span className="text-[10px] font-bold text-[var(--cs-text-muted)]">
                      Active: {resolveBroadcastPackage(overlayConfig).code} · {resolveBroadcastPackage(overlayConfig).shortName}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {BROADCAST_PACKAGES.map((pkg) => {
                      const activePkg = resolveBroadcastPackage(overlayConfig).id === pkg.id;
                      return (
                        <button
                          key={pkg.id}
                          type="button"
                          disabled={!isAuthorized}
                          onClick={() => {
                            broadcastService.updateConfig(selectedMatch.id, {
                              broadcastPackageId: pkg.id,
                              tickerDesignId: pkg.tickerDesignId,
                              tickerPlayStyle: pkg.tickerPlayStyle,
                              scoreNumberStyle: pkg.scoreNumberStyle,
                              autoLogoColors: pkg.autoLogoColors,
                            });
                            showNotification(`Package switched: ${pkg.code} · ${pkg.name}`);
                          }}
                          className={`group rounded-xl border p-2 text-left transition-all ${
                            activePkg
                              ? 'border-[var(--cs-accent)] bg-[var(--cs-surface-2)] ring-1 ring-[var(--cs-accent)]/40 shadow-sm'
                              : 'border-[var(--cs-border)] bg-[var(--cs-surface-inset)] hover:border-[var(--cs-border-strong)]'
                          } ${!isAuthorized ? 'opacity-60 cursor-not-allowed' : ''}`}
                        >
                          <div
                            className="h-5 w-full rounded-md px-1.5 mb-1.5 flex items-center justify-between border border-white/15 overflow-hidden"
                            style={{
                              background: pkg.swatch.bg,
                              clipPath: pkg.scorecardStyle.clipPath,
                            }}
                          >
                            <span
                              className="text-[8px] font-black tracking-widest uppercase"
                              style={{ color: pkg.swatch.text }}
                            >
                              {pkg.code}
                            </span>
                            <div className="flex items-center gap-1">
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ background: pkg.swatch.accent }}
                              />
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ background: pkg.swatch.accentAlt }}
                              />
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-black text-[var(--cs-text)] truncate">
                              {pkg.shortName}
                            </span>
                            {activePkg && (
                              <Check className="w-3 h-3 text-[var(--cs-accent)] shrink-0" />
                            )}
                          </div>
                          <div className="text-[9px] text-[var(--cs-text-muted)] truncate mt-0.5">
                            {pkg.motionLabel} · {pkg.voiceTone}
                          </div>
                          <div className="text-[9px] text-[var(--cs-text-secondary)] truncate">
                            {pkg.copy.fourHeadline} · {pkg.copy.wicketHeadline}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* INTERNATIONAL TICKER STRIP & PLAY-STYLE SWITCHER */}
                <div className="pt-2.5 border-t border-[var(--cs-border)] space-y-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-bold text-[var(--cs-text-muted)] mr-0.5">Strip:</span>
                    {INTERNATIONAL_TICKER_DESIGNS.map((d) => {
                      const active = (overlayConfig?.tickerDesignId || 'world_cup_apex') === d.id;
                      return (
                        <button
                          key={d.id}
                          disabled={!isAuthorized}
                          onClick={() => {
                            broadcastService.updateConfig(selectedMatch.id, {
                              tickerDesignId: d.id,
                              tickerPlayStyle: d.defaultPlayStyle,
                            });
                            showNotification(`Ticker switched to ${d.name}`);
                          }}
                          className={`px-2 py-1 rounded-lg font-bold flex items-center gap-1.5 border transition ${
                            active
                              ? 'border-[var(--cs-accent)] bg-[var(--cs-surface-2)] text-[var(--cs-text)] shadow-sm'
                              : 'border-[var(--cs-border)] bg-[var(--cs-surface-inset)] text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)]'
                          } ${!isAuthorized ? 'opacity-60 cursor-not-allowed' : ''}`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/30"
                            style={{ background: d.palette.accent }}
                          />
                          <span>{d.name.split(' ')[0]}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-bold text-[var(--cs-text-muted)] mr-0.5">Play:</span>
                    {TICKER_PLAY_STYLES.map((st) => {
                      const active =
                        (overlayConfig?.tickerPlayStyle || 'kinetic_slice') === st.id;
                      return (
                        <button
                          key={st.id}
                          disabled={!isAuthorized}
                          onClick={() => {
                            broadcastService.updateConfig(selectedMatch.id, {
                              tickerPlayStyle: st.id,
                            });
                            showNotification(`Play style set to ${st.label}`);
                          }}
                          className={`px-2 py-0.5 rounded-md font-bold transition ${
                            active
                              ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-ink)]'
                              : 'bg-[var(--cs-surface-inset)] text-[var(--cs-text-secondary)] border border-[var(--cs-border)] hover:text-[var(--cs-text)]'
                          } ${!isAuthorized ? 'opacity-60 cursor-not-allowed' : ''}`}
                        >
                          {st.shortLabel}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-bold text-[var(--cs-text-muted)] mr-0.5">Score:</span>
                    {SCORE_NUMBER_STYLES.map((ns) => {
                      const active =
                        (overlayConfig?.scoreNumberStyle || 'frosted_glass') === ns.id;
                      return (
                        <button
                          key={ns.id}
                          disabled={!isAuthorized}
                          onClick={() => {
                            broadcastService.updateConfig(selectedMatch.id, {
                              scoreNumberStyle: ns.id,
                            });
                            showNotification(`Score numbers set to ${ns.label}`);
                          }}
                          className={`px-2 py-0.5 rounded-md font-bold transition ${
                            active
                              ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-ink)]'
                              : 'bg-[var(--cs-surface-inset)] text-[var(--cs-text-secondary)] border border-[var(--cs-border)] hover:text-[var(--cs-text)]'
                          } ${!isAuthorized ? 'opacity-60 cursor-not-allowed' : ''}`}
                        >
                          {ns.shortLabel}
                        </button>
                      );
                    })}
                    <button
                      disabled={!isAuthorized}
                      onClick={() => {
                        const next = overlayConfig?.autoLogoColors === false;
                        broadcastService.updateConfig(selectedMatch.id, {
                          autoLogoColors: next,
                        });
                        showNotification(`Auto Team Logo Colors ${next ? 'enabled' : 'disabled'}`);
                      }}
                      className={`ml-auto px-2 py-0.5 rounded-md font-bold border transition ${
                        overlayConfig?.autoLogoColors !== false
                          ? 'bg-emerald-600 text-white border-emerald-500'
                          : 'bg-[var(--cs-surface-inset)] text-[var(--cs-text-secondary)] border-[var(--cs-border)]'
                      } ${!isAuthorized ? 'opacity-60 cursor-not-allowed' : ''}`}
                    >
                      Logo Colors {overlayConfig?.autoLogoColors !== false ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>
              </div>

              {/* STREAM FEED, STATE & SECURITY CARD */}
              <div className="lg:col-span-5 p-4 cs-panel border flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--cs-border)]">
                    <div className="flex items-center gap-2 text-xs font-bold text-[var(--cs-text)]">
                      <Shield className={`w-4 h-4 ${isAuthorized ? 'text-emerald-400' : 'text-amber-400'}`} />
                      <span>{isAuthorized ? 'Producer Control' : 'Read-Only'}</span>
                    </div>
                    {overlayConfig && (
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${
                          overlayConfig.enabled
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/35'
                            : 'bg-rose-500/15 text-rose-400 border border-rose-500/35'
                        }`}
                      >
                        {overlayConfig.enabled ? 'Online' : 'Offline'}
                      </span>
                    )}
                  </div>

                  {overlayConfig?.token ? (
                    <div className="space-y-2.5">
                      <label className="text-[11px] font-bold text-[var(--cs-text-secondary)] flex items-center justify-between">
                        <span>OBS / vMix Source URL</span>
                        <span className="text-[10px] text-cyan-400 font-mono">1080p</span>
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          readOnly
                          value={overlayFullUrl}
                          className="w-full px-3 py-2 bg-[var(--cs-surface-inset)] border border-[var(--cs-border)] rounded-xl text-xs font-mono text-cyan-400 select-all truncate"
                        />
                        <button
                          onClick={handleCopyUrl}
                          className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition"
                        >
                          {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copied ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <button
                          onClick={() =>
                            handleCopyCustomUrl(
                              `${origin}/?broadcast_token=${overlayConfig.token}&res=720p`,
                              '720p URL'
                            )
                          }
                          className="px-2.5 py-1 bg-[var(--cs-surface-inset)] hover:bg-[var(--cs-surface-2)] text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)] rounded-lg text-[10px] font-bold flex items-center gap-1 border border-[var(--cs-border)] transition"
                        >
                          <Monitor className="w-3 h-3 text-emerald-400" /> 720p
                        </button>
                        <button
                          onClick={() =>
                            handleCopyCustomUrl(
                              `${origin}/?broadcast_token=${overlayConfig.token}&res=vertical`,
                              '9:16 Vertical URL'
                            )
                          }
                          className="px-2.5 py-1 bg-[var(--cs-surface-inset)] hover:bg-[var(--cs-surface-2)] text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)] rounded-lg text-[10px] font-bold flex items-center gap-1 border border-[var(--cs-border)] transition"
                        >
                          <Video className="w-3 h-3 text-pink-400" /> 9:16
                        </button>
                        <button
                          onClick={() =>
                            handleCopyCustomUrl(
                              `${origin}/api/broadcast/${overlayConfig.token}/data`,
                              'JSON Feed URL'
                            )
                          }
                          className="px-2.5 py-1 bg-[var(--cs-surface-inset)] hover:bg-[var(--cs-surface-2)] text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)] rounded-lg text-[10px] font-bold flex items-center gap-1 border border-[var(--cs-border)] transition"
                        >
                          <Activity className="w-3 h-3 text-amber-400" /> JSON
                        </button>
                        <button
                          onClick={() =>
                            handleCopyCustomUrl(
                              `${origin}/api/broadcast/${overlayConfig.token}/xml`,
                              'XML vMix URL'
                            )
                          }
                          className="px-2.5 py-1 bg-[var(--cs-surface-inset)] hover:bg-[var(--cs-surface-2)] text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)] rounded-lg text-[10px] font-bold flex items-center gap-1 border border-[var(--cs-border)] transition"
                        >
                          <Layers className="w-3 h-3 text-violet-400" /> XML
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-5 bg-[var(--cs-surface-inset)] border border-dashed border-[var(--cs-border-strong)] rounded-xl text-center space-y-2.5">
                      <p className="text-xs text-[var(--cs-text-secondary)]">No overlay URL created for this match yet.</p>
                      {isAuthorized && (
                        <button
                          onClick={handleEnsureToken}
                          className="px-4 py-2 cs-btn-primary text-xs shadow-md"
                        >
                          Generate Overlay URL
                        </button>
                      )}
                    </div>
                  )}

                  <div className="space-y-1.5 pt-2 border-t border-[var(--cs-border)]">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--cs-text-muted)]">
                      Broadcast State
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1">
                      {lifecycleOptions.map((st) => (
                        <button
                          key={st.id}
                          disabled={!isAuthorized}
                          onClick={() => handleUpdateLifecycle(st.id)}
                          className={`py-1.5 rounded-lg text-[10px] font-black transition border ${
                            overlayConfig?.lifecycleStatus === st.id
                              ? st.id === 'LIVE'
                                ? 'bg-rose-600 text-white border-rose-500'
                                : 'bg-[var(--cs-accent)] text-[var(--cs-accent-ink)] border-[var(--cs-accent)]'
                              : 'bg-[var(--cs-surface-inset)] text-[var(--cs-text-secondary)] border-[var(--cs-border)] hover:text-[var(--cs-text)]'
                          } ${!isAuthorized ? 'opacity-60 cursor-not-allowed' : ''}`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {overlayConfig?.token && (
                  <div className="space-y-2 pt-3 border-t border-[var(--cs-border)]">
                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={overlayFullUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-2 bg-[var(--cs-surface-inset)] hover:bg-[var(--cs-surface-2)] border border-[var(--cs-border)] text-[var(--cs-text)] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-cyan-400" /> Open Feed
                      </a>

                      {isAuthorized && (
                        <button
                          onClick={handleToggleEnable}
                          className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                            overlayConfig.enabled
                              ? 'bg-rose-500/15 text-rose-400 border border-rose-500/40 hover:bg-rose-500/25'
                              : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/40 hover:bg-emerald-500/25'
                          }`}
                        >
                          <PowerOff className="w-3.5 h-3.5" />
                          <span>{overlayConfig.enabled ? 'Disable' : 'Enable'}</span>
                        </button>
                      )}
                    </div>

                    {isAuthorized && (
                      <div className="flex items-center justify-between text-[11px] pt-1">
                        <button
                          onClick={() => setShowRegenModal(true)}
                          className="text-amber-400 hover:underline font-semibold flex items-center gap-1"
                        >
                          <RefreshCw className="w-3 h-3" /> Rotate Token
                        </button>
                        <button
                          onClick={() => setShowRevokeModal(true)}
                          className="text-rose-400 hover:underline font-semibold flex items-center gap-1"
                        >
                          <PowerOff className="w-3 h-3" /> Revoke URL
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* ON-AIR GRAPHICS & QUEUE DECK */}
            <div className="p-4 cs-panel border space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-400" />
                  <h2 className="text-xs font-black text-[var(--cs-text)] uppercase tracking-wider">
                    On-Air Graphics &amp; Queue Deck
                  </h2>
                </div>
                <span className="text-[10px] text-[var(--cs-text-muted)] font-mono">Manual Override</span>
              </div>

              <OperatorOverrideDeck
                matchId={selectedMatch.id}
                matchState={broadcastState}
                onNotify={showNotification}
              />
            </div>
          </div>
        )}

        {/* ==================== HUB 2: DESIGN & GRAPHICS ==================== */}
        {!loadingAccess && hasAnyActiveFeature && !matchQuotaError && hasHubAccess('graphics') && activeHub === 'graphics' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5 p-1 cs-tab-rail w-fit">
              {[
                { id: 'graphics_library', label: 'Ticker Strips (6)', req: 'graphics_library' as BroadcastFeatureKey },
                { id: 'templates', label: 'Templates', req: 'graphics_library' as BroadcastFeatureKey },
                { id: 'designer', label: 'Designer', req: 'graphics_designer' as BroadcastFeatureKey },
              ]
                .filter((sub) => userIsAdmin || hasFeature(sub.req))
                .map((sub) => (
                  <button
                    key={sub.id}
                    onClick={() => setGraphicsSubTab(sub.id as GraphicsSubTab)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                      graphicsSubTab === sub.id
                        ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-ink)] shadow-sm'
                        : 'text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)]'
                    }`}
                  >
                    <span>{sub.label}</span>
                  </button>
                ))}
            </div>

            {graphicsSubTab === 'templates' && !hasFeature('graphics_library') && (
              <div className="p-8 text-center cs-panel border border-dashed border-amber-500/35 space-y-2">
                <Lock className="w-7 h-7 text-amber-400 mx-auto" />
                <div className="text-xs font-bold text-[var(--cs-text)]">Pro Graphics Library is locked on your pass.</div>
                {onOpenBroadcastAccess && (
                  <button onClick={() => onOpenBroadcastAccess('buy')} className="px-3.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs">
                    Unlock Graphics Library
                  </button>
                )}
              </div>
            )}

            {graphicsSubTab === 'templates' && hasFeature('graphics_library') && selectedMatch && (
              <TemplatesStudio
                matchId={selectedMatch.id}
                currentConfig={overlayConfig}
                onNotify={showNotification}
                onConfigUpdated={(cfg) => {
                  if (selectedMatch) selectedMatch.broadcastOverlay = cfg;
                }}
              />
            )}

            {graphicsSubTab === 'graphics_library' && !hasFeature('graphics_library') && (
              <div className="p-8 text-center cs-panel border border-dashed border-amber-500/35 space-y-2">
                <Lock className="w-7 h-7 text-amber-400 mx-auto" />
                <div className="text-xs font-bold text-[var(--cs-text)]">Pro Graphics Library is locked on your pass.</div>
                {onOpenBroadcastAccess && (
                  <button onClick={() => onOpenBroadcastAccess('buy')} className="px-3.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs">
                    Unlock Graphics Library
                  </button>
                )}
              </div>
            )}

            {graphicsSubTab === 'graphics_library' && hasFeature('graphics_library') && (
              selectedMatch ? (
                <CricSphereGraphicsStudio match={selectedMatch} />
              ) : matches.length > 0 ? (
                <CricSphereGraphicsStudio match={matches[0]} />
              ) : (
                <div className="p-10 text-center text-[var(--cs-text-muted)] cs-panel border text-xs">
                  Create or select a match above to preview graphics with live match context.
                </div>
              )
            )}

            {graphicsSubTab === 'designer' && !hasFeature('graphics_designer') && (
              <div className="p-8 text-center cs-panel border border-dashed border-amber-500/35 space-y-2">
                <Lock className="w-7 h-7 text-amber-400 mx-auto" />
                <div className="text-xs font-bold text-[var(--cs-text)]">Custom Graphics Designer Studio is locked on your pass.</div>
                {onOpenBroadcastAccess && (
                  <button onClick={() => onOpenBroadcastAccess('buy')} className="px-3.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs">
                    Unlock Designer Studio
                  </button>
                )}
              </div>
            )}

            {graphicsSubTab === 'designer' && hasFeature('graphics_designer') && selectedMatch && (
              <GraphicsDesignerStudio
                matchId={selectedMatch.id}
                currentConfig={overlayConfig}
                onNotify={showNotification}
                onConfigUpdated={(cfg) => {
                  if (selectedMatch) selectedMatch.broadcastOverlay = cfg;
                  setMatches(cricketEngine.getMatches());
                }}
              />
            )}
          </div>
        )}

        {/* ==================== HUB 3: AUTOMATION & ADS ==================== */}
        {!loadingAccess && hasAnyActiveFeature && !matchQuotaError && hasFeature('autopilot_ads') && activeHub === 'automation' && selectedMatch && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5 p-1 cs-tab-rail w-fit">
              {[
                { id: 'autopilot', label: 'Autopilot' },
                { id: 'tournament_rules', label: 'Tournament Rules' },
                { id: 'sponsors', label: 'Sponsors' },
                { id: 'social', label: 'Social Posts' },
              ].map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => setAutomationSubTab(sub.id as AutomationSubTab)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                    automationSubTab === sub.id
                      ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-ink)] font-black shadow-sm'
                      : 'text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)]'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>

            {automationSubTab === 'autopilot' && (
              <AutopilotPanel
                matchId={selectedMatch.id}
                format={selectedMatch.format}
                onNotify={showNotification}
              />
            )}

            {automationSubTab === 'tournament_rules' && (
              <AutoLiveGraphicsStudio
                currentMatchId={selectedMatchId}
                onNotify={showNotification}
              />
            )}

            {automationSubTab === 'sponsors' && (
              <SponsorsManager matchId={selectedMatch.id} onNotify={showNotification} />
            )}

            {automationSubTab === 'social' && (
              <SocialAutomationPanel matchId={selectedMatch.id} onNotify={showNotification} />
            )}
          </div>
        )}

        {/* ==================== HUB 4: SCREENS & HEALTH ==================== */}
        {!loadingAccess && hasAnyActiveFeature && !matchQuotaError && hasFeature('screens_health') && activeHub === 'system' && selectedMatch && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5 p-1 cs-tab-rail w-fit">
              {[
                { id: 'ground_screen', label: 'Ground Screen' },
                { id: 'overlay', label: 'Overlay Defaults' },
                { id: 'health_audit', label: 'Health & Audit' },
                { id: 'event_bus', label: `Event Bus (${eventHistory.length})` },
              ].map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => setSystemSubTab(sub.id as SystemSubTab)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                    systemSubTab === sub.id
                      ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-ink)] shadow-sm'
                      : 'text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)]'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>

            {systemSubTab === 'ground_screen' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-center justify-between p-4 cs-panel border gap-3">
                  <div className="space-y-0.5">
                    <h3 className="text-sm font-extrabold text-[var(--cs-text)]">Stadium Jumbotron Display</h3>
                    <p className="text-xs text-[var(--cs-text-muted)]">
                      High-contrast full-screen view for stadium LED walls and external screens.
                    </p>
                  </div>
                  <a
                    href={`${origin}/?view=ground_screen&matchId=${selectedMatch.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-lg shrink-0"
                  >
                    <ExternalLink className="w-4 h-4" /> Open Dedicated Window
                  </a>
                </div>
                <div data-theme-lock="dark" className="rounded-3xl border border-[var(--cs-border)] overflow-hidden shadow-2xl">
                  <GroundScreenDisplay matchId={selectedMatch.id} />
                </div>
              </div>
            )}

            {systemSubTab === 'overlay' && (
              <div className="p-5 cs-panel border space-y-5">
                <div>
                  <h2 className="text-sm font-extrabold text-[var(--cs-text)] flex items-center gap-2">
                    <Settings className="w-4 h-4 text-indigo-400" /> Overlay Defaults &amp; Branding
                  </h2>
                  <p className="text-xs text-[var(--cs-text-muted)]">
                    Set default scorebug style, feed theme, and sponsor tag. Layout position is switched live from <strong>Live Air</strong>.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-[var(--cs-surface-inset)] border border-[var(--cs-border)] rounded-xl space-y-2.5">
                    <h3 className="text-xs font-bold text-[var(--cs-text)] flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-cyan-400" /> Scorebug Style
                    </h3>
                    <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                      {[
                        { id: 'STYLE_A', label: 'Style A: Compact Horizontal' },
                        { id: 'STYLE_B', label: 'Style B: Premium Layered' },
                        { id: 'STYLE_C', label: 'Style C: Minimal Modern' },
                        { id: 'STYLE_D', label: 'Style D: Team-Colour Gradient' },
                        { id: 'STYLE_E', label: 'Style E: Dark Stadium LED' },
                        { id: 'STYLE_F', label: 'Style F: Tournament Commercial' },
                        { id: 'STANDARD', label: 'Default: International Flagship' },
                      ].map((comp) => (
                        <label
                          key={comp.id}
                          className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer text-xs transition ${
                            ((overlayConfig as any)?.scorebugComposition || 'STYLE_A') === comp.id
                              ? 'border-[var(--cs-accent)] bg-[var(--cs-surface-2)] text-[var(--cs-text)] font-bold'
                              : 'border-[var(--cs-border)] hover:bg-[var(--cs-surface-2)] text-[var(--cs-text-secondary)]'
                          }`}
                        >
                          <input
                            type="radio"
                            name="scorebugComposition"
                            checked={((overlayConfig as any)?.scorebugComposition || 'STYLE_A') === comp.id}
                            onChange={() =>
                              broadcastService.updateConfig(selectedMatch.id, {
                                scorebugComposition: comp.id as any,
                              } as any)
                            }
                            disabled={!isAuthorized}
                          />
                          <span className="truncate">{comp.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 bg-[var(--cs-surface-inset)] border border-[var(--cs-border)] rounded-xl space-y-2.5">
                    <h3 className="text-xs font-bold text-[var(--cs-text)] flex items-center gap-1.5">
                      <Palette className="w-4 h-4 text-amber-400" /> Default Theme
                    </h3>
                    <div className="space-y-2">
                      {(['transparent', 'dark_broadcast', 'chroma_green'] as const).map((thm) => (
                        <label
                          key={thm}
                          className="flex items-center gap-2 p-2.5 rounded-lg border border-[var(--cs-border)] hover:bg-[var(--cs-surface-2)] cursor-pointer text-xs"
                        >
                          <input
                            type="radio"
                            name="theme"
                            checked={overlayConfig?.theme === thm}
                            onChange={() => broadcastService.updateConfig(selectedMatch.id, { theme: thm })}
                            disabled={!isAuthorized}
                          />
                          <span className="font-semibold text-[var(--cs-text-secondary)] capitalize">
                            {thm.replace('_', ' ')}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 bg-[var(--cs-surface-inset)] border border-[var(--cs-border)] rounded-xl space-y-3">
                    <h3 className="text-xs font-bold text-[var(--cs-text)] flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-emerald-400" /> Sponsor Attribution
                    </h3>
                    <label className="flex items-center gap-2 cursor-pointer text-xs">
                      <input
                        type="checkbox"
                        checked={overlayConfig?.showSponsor ?? true}
                        onChange={(e) =>
                          broadcastService.updateConfig(selectedMatch.id, { showSponsor: e.target.checked })
                        }
                        disabled={!isAuthorized}
                        className="rounded border-[var(--cs-border-strong)]"
                      />
                      <span className="font-semibold text-[var(--cs-text-secondary)]">Show Sponsor Tag</span>
                    </label>
                    <div>
                      <label className="text-[11px] text-[var(--cs-text-muted)] block mb-1">Brand Title</label>
                      <input
                        type="text"
                        value={overlayConfig?.sponsorName || ''}
                        onChange={(e) =>
                          broadcastService.updateConfig(selectedMatch.id, { sponsorName: e.target.value })
                        }
                        placeholder="e.g. Official Match Sponsor"
                        disabled={!isAuthorized}
                        className="w-full px-3 py-1.5 bg-[var(--cs-surface)] border border-[var(--cs-border-strong)] rounded-lg text-xs text-[var(--cs-text)]"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {systemSubTab === 'health_audit' && (
              <BroadcastHealthAndAuditPanel
                matchId={selectedMatch.id}
                onNotify={showNotification}
              />
            )}

            {systemSubTab === 'event_bus' && (
              <div className="p-5 cs-panel border space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-extrabold text-[var(--cs-text)] flex items-center gap-2">
                      <Activity className="w-4 h-4 text-rose-400" /> Live Event Stream
                    </h2>
                    <p className="text-xs text-[var(--cs-text-muted)]">Chronological scoring-to-overlay events.</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-[var(--cs-surface-inset)] border border-[var(--cs-border)] font-mono text-xs text-cyan-400">
                    {eventHistory.length} events
                  </span>
                </div>

                <div className="divide-y divide-[var(--cs-border)] bg-[var(--cs-surface-inset)] rounded-xl border border-[var(--cs-border)] overflow-hidden max-h-96 overflow-y-auto">
                  {eventHistory.length === 0 ? (
                    <div className="p-8 text-center text-[var(--cs-text-muted)] text-xs">
                      No broadcast events recorded yet. Events stream automatically during live scoring.
                    </div>
                  ) : (
                    eventHistory
                      .slice()
                      .reverse()
                      .map((evt) => (
                        <div key={evt.id} className="p-3 flex items-center justify-between gap-3 text-xs hover:bg-[var(--cs-surface-2)]">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-black uppercase shrink-0 ${
                                evt.type.includes('BOUNDARY') || evt.type.includes('SIX')
                                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/35'
                                  : evt.type === 'WICKET'
                                  ? 'bg-rose-500/15 text-rose-400 border border-rose-500/35'
                                  : 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/35'
                              }`}
                            >
                              {evt.type}
                            </span>
                            <div className="min-w-0">
                              <div className="font-bold text-[var(--cs-text)] truncate">{evt.title}</div>
                              <div className="text-[11px] text-[var(--cs-text-muted)] truncate">{evt.description}</div>
                            </div>
                          </div>
                          <div className="text-[10px] font-mono text-[var(--cs-text-muted)] shrink-0">
                            {new Date(evt.timestamp).toLocaleTimeString()}
                          </div>
                        </div>
                      ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ROTATE TOKEN MODAL */}
      {showRegenModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => setShowRegenModal(false)}
        >
          <div
            className="cs-panel border border-[var(--cs-border-strong)] max-w-md w-full p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-full bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400 mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-extrabold text-[var(--cs-text)]">Rotate Secure Token?</h3>
              <p className="text-xs text-[var(--cs-text-muted)]">
                Existing OBS/vMix URLs will stop working immediately until updated with the new link.
              </p>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => setShowRegenModal(false)}
                className="w-1/2 py-2.5 rounded-xl border border-[var(--cs-border-strong)] bg-[var(--cs-surface-inset)] text-xs font-bold text-[var(--cs-text)] hover:bg-[var(--cs-surface-2)]"
              >
                Cancel
              </button>
              <button
                onClick={handleRegenerateToken}
                className="w-1/2 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg"
              >
                Rotate Token
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REVOKE ACCESS MODAL */}
      {showRevokeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => setShowRevokeModal(false)}
        >
          <div
            className="cs-panel border border-[var(--cs-border-strong)] max-w-md w-full p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-full bg-rose-500/15 border border-rose-500/35 flex items-center justify-center text-rose-400 mx-auto">
              <PowerOff className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-extrabold text-[var(--cs-text)]">Revoke Broadcast URL?</h3>
              <p className="text-xs text-[var(--cs-text-muted)]">
                Connected OBS/vMix overlays will switch offline immediately until a new URL is generated.
              </p>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => setShowRevokeModal(false)}
                className="w-1/2 py-2.5 rounded-xl border border-[var(--cs-border-strong)] bg-[var(--cs-surface-inset)] text-xs font-bold text-[var(--cs-text)] hover:bg-[var(--cs-surface-2)]"
              >
                Cancel
              </button>
              <button
                onClick={handleRevokeToken}
                className="w-1/2 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs shadow-lg"
              >
                Revoke URL
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
