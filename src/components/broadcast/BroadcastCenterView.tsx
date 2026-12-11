import React, { useState, useEffect } from 'react';
import {
  CricketMatch,
  UserAccount,
  BroadcastOverlayConfig,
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
  DollarSign,
  Monitor,
  Share2,
  Maximize2,
  Video,
  Trophy,
} from 'lucide-react';
import { Back3DButton } from '../common/Back3DButton';

interface BroadcastCenterViewProps {
  user: UserAccount | null;
  initialMatchId?: string;
  onSelectMatch?: (matchId: string) => void;
  onBack?: () => void;
}

export const BroadcastCenterView: React.FC<BroadcastCenterViewProps> = ({
  user,
  initialMatchId,
  onBack,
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

  const [activeTab, setActiveTab] = useState<
    'console' | 'auto_graphics' | 'graphics_library' | 'autopilot' | 'templates' | 'designer' | 'sponsors' | 'social' | 'ground_screen' | 'health_audit' | 'config' | 'telemetry' | 'roadmap'
  >('console');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'LIVE' | 'FIXTURE' | 'COMPLETED'>('ALL');
  const [copied, setCopied] = useState<boolean>(false);
  const [previewTheme, setPreviewTheme] = useState<'transparent' | 'dark_broadcast' | 'chroma_green'>('dark_broadcast');
  const [showRegenModal, setShowRegenModal] = useState<boolean>(false);
  const [showRevokeModal, setShowRevokeModal] = useState<boolean>(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const selectedMatch = matches.find((m) => m.id === selectedMatchId) || null;
  const isAuthorized = selectedMatch ? broadcastService.canManageBroadcast(selectedMatch, user) : false;

  const [broadcastState, setBroadcastState] = useState<BroadcastMatchState | null>(() =>
    selectedMatchId ? broadcastService.getBroadcastState(selectedMatchId) : null
  );

  const [eventHistory, setEventHistory] = useState<BroadcastEvent[]>(() =>
    selectedMatchId ? broadcastService.getEventHistory(selectedMatchId) : []
  );

  // Ensure the page document is never locked when navigating to or viewing the Broadcast Center
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('broadcast-mode');
      document.body.classList.remove('broadcast-mode');
      if (document.body.style.overflow === 'hidden') {
        document.body.style.overflow = '';
      }
    }
  }, []);

  // Keyboard navigation & modal dismissal (Escape key)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowRegenModal(false);
        setShowRevokeModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const unsubscribeEngine = cricketEngine.subscribe(() => {
      setMatches(cricketEngine.getMatches());
    });
    return () => unsubscribeEngine();
  }, []);

  useEffect(() => {
    if (!selectedMatchId) return;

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

  // Ensure current match has a token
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
      showNotification('Secure token regenerated. Previous overlay URLs invalidated.');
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
    const currentEnabled = selectedMatch.broadcastOverlay?.enabled ?? false;
    broadcastService.updateConfig(selectedMatch.id, { enabled: !currentEnabled });
    showNotification(`Broadcast overlay ${!currentEnabled ? 'enabled' : 'disabled'}.`);
  };

  const handleUpdateLifecycle = (status: BroadcastLifecycle) => {
    if (!selectedMatch) return;
    broadcastService.setLifecycleStatus(selectedMatch.id, status);
    showNotification(`Lifecycle updated to ${status}`);
  };

  const handleCopyUrl = () => {
    if (!selectedMatch?.broadcastOverlay?.token) return;
    const token = selectedMatch.broadcastOverlay.token;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const fullUrl = `${origin}/?view=broadcast_live&token=${token}`;
    navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
    showNotification('Overlay URL copied to clipboard! Ready for OBS Browser Source.');
  };

  const handleCopyCustomUrl = (url: string, label: string) => {
    navigator.clipboard.writeText(url);
    showNotification(`${label} copied to clipboard!`);
  };

  const handleOpenPreviewWindow = () => {
    if (!selectedMatch?.broadcastOverlay?.token) return;
    const token = selectedMatch.broadcastOverlay.token;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const fullUrl = `${origin}/?view=broadcast_live&token=${token}`;
    window.open(fullUrl, '_blank', 'width=1280,height=720,menubar=no,toolbar=no');
  };

  // Test event simulations for producer review
  const handleSimulateEvent = (type: 'FOUR' | 'SIX' | 'WICKET' | 'MILESTONE' | 'PSL_VERSUS' | 'INTL_SCOREBUG') => {
    if (!selectedMatch) return;
    if (type === 'FOUR') {
      broadcastService.emitEvent(selectedMatch.id, {
        type: 'BOUNDARY_FOUR',
        title: 'FOUR! CRACKING SHOT',
        description: 'Timed to perfection through the covers for 4 runs!',
      });
    } else if (type === 'SIX') {
      broadcastService.emitEvent(selectedMatch.id, {
        type: 'BOUNDARY_SIX',
        title: 'MAXIMUM! HUGE SIX',
        description: 'Dispatched over deep mid-wicket into the grandstand!',
      });
    } else if (type === 'WICKET') {
      broadcastService.emitEvent(selectedMatch.id, {
        type: 'WICKET',
        title: 'WICKET! CLEAN BOWLED',
        description: 'Off-stump uprooted! Major breakthrough in the innings!',
      });
    } else if (type === 'MILESTONE') {
      broadcastService.emitEvent(selectedMatch.id, {
        type: 'BATTER_MILESTONE',
        title: 'FIFTY! 50* UP',
        description: 'A stellar half-century from a pure batting masterclass!',
      });
    } else if (type === 'PSL_VERSUS') {
      broadcastService.setActiveGraphic(selectedMatch.id, {
        type: 'MATCHUP_VERSUS_LEAGUE',
        priority: 95,
        durationSeconds: 8,
        data: {
          matchNumberText: 'MATCH 40',
          competitionHeadline: 'PAKISTAN SUPER LEAGUE (PSL 11)',
          venueText: 'LIVE FROM NATIONAL STADIUM KARACHI',
        },
      });
    } else if (type === 'INTL_SCOREBUG') {
      broadcastService.setActiveGraphic(selectedMatch.id, {
        type: 'SCOREBUG_INTERNATIONAL_MODERN',
        priority: 90,
        durationSeconds: 15,
      });
    }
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

  return (
    <div className="min-h-full bg-slate-950 text-slate-100 p-4 md:p-6 pb-6 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* TOP BANNER NOTIFICATION */}
        {actionNotice && (
          <div className="p-3 bg-indigo-500/20 border border-indigo-500/40 text-indigo-200 rounded-xl text-xs font-semibold flex items-center justify-between shadow-lg">
            <span>{actionNotice}</span>
            <button onClick={() => setActionNotice(null)} className="text-indigo-400 hover:text-white">
              ✕
            </button>
          </div>
        )}

        {/* HEADER & MATCH SELECTOR */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 bg-slate-900/80 border border-slate-800/90 rounded-2xl shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-3 flex-wrap">
            {onBack && <Back3DButton onClick={onBack} label="Back" />}
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-600 to-amber-600 flex items-center justify-center text-white shadow-lg shadow-rose-500/20 shrink-0">
              <Radio className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black text-white tracking-tight">
                  Broadcast Center
                </h1>
                <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[10px] font-black uppercase tracking-wider">
                  Live Studio
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Core Broadcast Infrastructure · Unique Match Overlay URLs · Real-Time Engine Sync
              </p>
            </div>
          </div>

          {/* MATCH SELECTOR & FILTERS */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
              {(['ALL', 'LIVE', 'FIXTURE', 'COMPLETED'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setFilterStatus(st)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                    filterStatus === st
                      ? 'bg-slate-800 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <select
              value={selectedMatchId}
              onChange={(e) => setSelectedMatchId(e.target.value)}
              className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-semibold text-white focus:outline-none focus:border-indigo-500 max-w-xs"
            >
              {filteredMatches.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.status === 'Live' ? '🔴 [LIVE] ' : ''}
                  {m.teamA.shortName || m.teamA.teamName} vs {m.teamB.shortName || m.teamB.teamName} ({m.format})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* WORKSPACE NAVIGATION TABS */}
        <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto text-xs font-bold">
          <button
            onClick={() => setActiveTab('console')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all shrink-0 ${
              activeTab === 'console'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Tv className="w-4 h-4" /> Live Console & Override
          </button>
          <button
            onClick={() => setActiveTab('auto_graphics')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all shrink-0 ${
              activeTab === 'auto_graphics'
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black shadow-md shadow-amber-500/20'
                : 'text-amber-400 hover:text-amber-300 hover:bg-slate-900 border border-amber-500/30'
            }`}
          >
            <Trophy className="w-4 h-4" /> Auto Live Graphics Studio
          </button>
          <button
            onClick={() => setActiveTab('graphics_library')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all shrink-0 ${
              activeTab === 'graphics_library'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-black shadow-md shadow-cyan-500/20'
                : 'text-cyan-400 hover:text-cyan-300 hover:bg-slate-900 border border-cyan-500/30'
            }`}
          >
            <Layers className="w-4 h-4" /> Graphics Library (128+)
          </button>
          <button
            onClick={() => setActiveTab('autopilot')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all shrink-0 ${
              activeTab === 'autopilot'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Zap className="w-4 h-4 text-emerald-400" /> Autopilot Engine
          </button>
          <button
            onClick={() => setActiveTab('templates')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all shrink-0 ${
              activeTab === 'templates'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Palette className="w-4 h-4 text-pink-400" /> Templates (44+ Families · 24 Intl)
          </button>
          <button
            onClick={() => setActiveTab('designer')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all shrink-0 ${
              activeTab === 'designer'
                ? 'bg-gradient-to-r from-pink-600 to-indigo-600 text-white shadow-md shadow-pink-600/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Layers className="w-4 h-4 text-pink-400" /> Graphics Designer
          </button>
          <button
            onClick={() => setActiveTab('sponsors')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all shrink-0 ${
              activeTab === 'sponsors'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <DollarSign className="w-4 h-4 text-amber-400" /> Sponsors & Airtime
          </button>
          <button
            onClick={() => setActiveTab('social')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all shrink-0 ${
              activeTab === 'social'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Share2 className="w-4 h-4 text-cyan-400" /> Social Posts
          </button>
          <button
            onClick={() => setActiveTab('ground_screen')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all shrink-0 ${
              activeTab === 'ground_screen'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Maximize2 className="w-4 h-4 text-amber-400" /> Ground Screen
          </button>
          <button
            onClick={() => setActiveTab('health_audit')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all shrink-0 ${
              activeTab === 'health_audit'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Shield className="w-4 h-4 text-emerald-400" /> Health & Audit
          </button>
          <button
            onClick={() => setActiveTab('config')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all shrink-0 ${
              activeTab === 'config'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Sliders className="w-4 h-4" /> Overlay Settings
          </button>
          <button
            onClick={() => setActiveTab('telemetry')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all shrink-0 ${
              activeTab === 'telemetry'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Activity className="w-4 h-4" /> Live Event Bus ({eventHistory.length})
          </button>
          <button
            onClick={() => setActiveTab('roadmap')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all shrink-0 ${
              activeTab === 'roadmap'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-400" /> System Specs
          </button>
        </div>

        {/* TAB 1: CONSOLE & PREVIEW */}
        {activeTab === 'console' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* LEFT COLUMN: URL MANAGEMENT & CONTROLS (5 Cols) */}
            <div className="lg:col-span-5 space-y-5">
              {/* URL & PERMISSION STATUS CARD */}
              <div className="p-5 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Shield className={`w-4 h-4 ${isAuthorized ? 'text-emerald-400' : 'text-amber-400'}`} />
                    <span className="text-xs font-bold text-slate-300">
                      Access Control: {isAuthorized ? 'Authorized Producer' : 'Read-Only Viewer'}
                    </span>
                  </div>
                  {overlayConfig && (
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                        overlayConfig.enabled
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                      }`}
                    >
                      {overlayConfig.enabled ? 'FEED ONLINE' : 'FEED DISABLED'}
                    </span>
                  )}
                </div>

                {/* OVERLAY URL FIELD */}
                {overlayConfig?.token ? (
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 flex items-center justify-between">
                      <span>Unique Match Overlay URL (OBS / vMix Source)</span>
                      <span className="text-[10px] text-cyan-400 font-mono">1920x1080 Native</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={overlayFullUrl}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-cyan-300 select-all truncate"
                      />
                      <button
                        onClick={handleCopyUrl}
                        className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors shadow-lg shadow-indigo-600/20"
                        title="Copy to Clipboard"
                      >
                        {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                        <span>{copied ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>

                    {/* PRESET FORMAT CHIPS */}
                    <div className="pt-2 space-y-1.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Quick Broadcast Feed Formats
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          onClick={() =>
                            handleCopyCustomUrl(
                              `${origin}/?broadcast_token=${overlayConfig.token}&res=1080p`,
                              '1080p OBS Source URL'
                            )
                          }
                          className="px-2 py-1 bg-slate-800/80 hover:bg-slate-700 text-slate-300 rounded-lg text-[10px] font-bold flex items-center gap-1 border border-slate-700/60 transition-colors"
                        >
                          <Tv className="w-3 h-3 text-cyan-400" /> 1080p OBS/vMix
                        </button>
                        <button
                          onClick={() =>
                            handleCopyCustomUrl(
                              `${origin}/?broadcast_token=${overlayConfig.token}&res=720p`,
                              '720p Streamlabs URL'
                            )
                          }
                          className="px-2 py-1 bg-slate-800/80 hover:bg-slate-700 text-slate-300 rounded-lg text-[10px] font-bold flex items-center gap-1 border border-slate-700/60 transition-colors"
                        >
                          <Monitor className="w-3 h-3 text-emerald-400" /> 720p HD
                        </button>
                        <button
                          onClick={() =>
                            handleCopyCustomUrl(
                              `${origin}/?broadcast_token=${overlayConfig.token}&res=vertical`,
                              '9:16 Vertical Mobile URL'
                            )
                          }
                          className="px-2 py-1 bg-slate-800/80 hover:bg-slate-700 text-slate-300 rounded-lg text-[10px] font-bold flex items-center gap-1 border border-slate-700/60 transition-colors"
                        >
                          <Video className="w-3 h-3 text-pink-400" /> 9:16 Vertical (PRISM)
                        </button>
                        <button
                          onClick={() =>
                            handleCopyCustomUrl(
                              `${origin}/api/broadcast/${overlayConfig.token}/data`,
                              'JSON Match Data Feed'
                            )
                          }
                          className="px-2 py-1 bg-slate-800/80 hover:bg-slate-700 text-slate-300 rounded-lg text-[10px] font-bold flex items-center gap-1 border border-slate-700/60 transition-colors"
                        >
                          <Activity className="w-3 h-3 text-amber-400" /> JSON Feed API
                        </button>
                        <button
                          onClick={() =>
                            handleCopyCustomUrl(
                              `${origin}/api/broadcast/${overlayConfig.token}/xml`,
                              'XML vMix Data Source'
                            )
                          }
                          className="px-2 py-1 bg-slate-800/80 hover:bg-slate-700 text-slate-300 rounded-lg text-[10px] font-bold flex items-center gap-1 border border-slate-700/60 transition-colors"
                        >
                          <Layers className="w-3 h-3 text-violet-400" /> XML Feed (vMix)
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-slate-950/60 border border-dashed border-slate-800 rounded-xl text-center space-y-2">
                    <p className="text-xs text-slate-400">
                      No unique broadcast overlay URL has been provisioned for this match yet.
                    </p>
                    {isAuthorized && (
                      <button
                        onClick={handleEnsureToken}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-lg"
                      >
                        Generate Unique Overlay URL
                      </button>
                    )}
                  </div>
                )}

                {/* QUICK ACTIONS ROW */}
                {overlayConfig?.token && (
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <button
                      onClick={handleOpenPreviewWindow}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-cyan-400" /> Clean Window Source
                    </button>

                    {isAuthorized && (
                      <button
                        onClick={handleToggleEnable}
                        className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                          overlayConfig.enabled
                            ? 'bg-rose-950/40 text-rose-300 border border-rose-800 hover:bg-rose-900/50'
                            : 'bg-emerald-950/40 text-emerald-300 border border-emerald-800 hover:bg-emerald-900/50'
                        }`}
                      >
                        <PowerOff className="w-3.5 h-3.5" />
                        {overlayConfig.enabled ? 'Disable Feed' : 'Enable Feed'}
                      </button>
                    )}
                  </div>
                )}

                {/* SECURITY & TOKEN ROTATION CONTROLS (AUTHORIZED ONLY) */}
                {isAuthorized && overlayConfig?.token && (
                  <div className="border-t border-slate-800 pt-3 flex items-center justify-between text-xs">
                    <button
                      onClick={() => setShowRegenModal(true)}
                      className="text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Regenerate Token
                    </button>
                    <button
                      onClick={() => setShowRevokeModal(true)}
                      className="text-rose-400 hover:text-rose-300 font-semibold flex items-center gap-1"
                    >
                      <PowerOff className="w-3.5 h-3.5" /> Revoke Access
                    </button>
                  </div>
                )}
              </div>

              {/* LIFECYCLE CONTROLLER */}
              <div className="p-5 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl space-y-3">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                  Broadcast Lifecycle State
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {(['DRAFT', 'READY', 'LIVE', 'PAUSED', 'COMPLETED', 'ARCHIVED'] as const).map((st) => (
                    <button
                      key={st}
                      disabled={!isAuthorized}
                      onClick={() => handleUpdateLifecycle(st)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border ${
                        overlayConfig?.lifecycleStatus === st
                          ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-600/20'
                          : 'bg-slate-950/70 text-slate-400 border-slate-800 hover:text-slate-200'
                      } ${!isAuthorized ? 'opacity-60 cursor-not-allowed' : ''}`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* TEST EVENT TRIGGER BUTTONS (OBS PREVIEW TESTING) */}
              <div className="p-5 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                    Live Event Simulator (Test Graphics)
                  </h3>
                  <span className="text-[10px] text-slate-500">Real-time overlay flash</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleSimulateEvent('FOUR')}
                    className="px-3 py-2 bg-sky-950/40 text-sky-300 border border-sky-800 hover:bg-sky-900/40 rounded-xl text-xs font-bold"
                  >
                    Simulate 4 Runs
                  </button>
                  <button
                    onClick={() => handleSimulateEvent('SIX')}
                    className="px-3 py-2 bg-amber-950/40 text-amber-300 border border-amber-800 hover:bg-amber-900/40 rounded-xl text-xs font-bold"
                  >
                    Simulate 6 Runs
                  </button>
                  <button
                    onClick={() => handleSimulateEvent('WICKET')}
                    className="px-3 py-2 bg-rose-950/40 text-rose-300 border border-rose-800 hover:bg-rose-900/40 rounded-xl text-xs font-bold"
                  >
                    Simulate Wicket
                  </button>
                  <button
                    onClick={() => handleSimulateEvent('MILESTONE')}
                    className="px-3 py-2 bg-indigo-950/40 text-indigo-300 border border-indigo-800 hover:bg-indigo-900/40 rounded-xl text-xs font-bold"
                  >
                    Simulate 50*
                  </button>
                  <button
                    onClick={() => handleSimulateEvent('PSL_VERSUS')}
                    className="px-3 py-2 bg-emerald-950/50 text-emerald-300 border border-emerald-700/80 hover:bg-emerald-900/50 rounded-xl text-xs font-bold flex items-center justify-center gap-1"
                  >
                    <span>🇵🇰</span> PSL Versus Card
                  </button>
                  <button
                    onClick={() => handleSimulateEvent('INTL_SCOREBUG')}
                    className="px-3 py-2 bg-purple-950/50 text-purple-300 border border-purple-700/80 hover:bg-purple-900/50 rounded-xl text-xs font-bold flex items-center justify-center gap-1"
                  >
                    <span>🏏</span> Tamasha Scorebug
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: 16:9 LIVE MONITOR & SIMULATOR (7 Cols) */}
            <div className="lg:col-span-7 space-y-4">
              <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs font-extrabold text-white">Live Monitor (OBS Canvas Preview)</span>
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-500 text-[11px]">Preview Canvas:</span>
                    <button
                      onClick={() => setPreviewTheme('dark_broadcast')}
                      className={`px-2 py-1 rounded text-[11px] font-bold ${
                        previewTheme === 'dark_broadcast'
                          ? 'bg-slate-800 text-white border border-slate-700'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Stadium Dark
                    </button>
                    <button
                      onClick={() => setPreviewTheme('transparent')}
                      className={`px-2 py-1 rounded text-[11px] font-bold ${
                        previewTheme === 'transparent'
                          ? 'bg-slate-800 text-white border border-slate-700'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Transparent (OBS)
                    </button>
                    <button
                      onClick={() => setPreviewTheme('chroma_green')}
                      className={`px-2 py-1 rounded text-[11px] font-bold ${
                        previewTheme === 'chroma_green'
                          ? 'bg-[#00FF00] text-slate-950 font-black'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Chroma Key
                    </button>
                  </div>
                </div>

                {/* SCOREBUG LAYOUT SWITCHER BAR */}
                <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                  <span className="font-bold text-slate-300 pl-1 text-[11px] flex items-center gap-1.5">
                    <Monitor className="w-3.5 h-3.5 text-indigo-400" />
                    Scorebug Layout:
                  </span>
                  <div className="flex flex-wrap items-center gap-1">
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
                        onClick={() => {
                          if (!selectedMatch) return;
                          const updated = broadcastService.updateConfig(selectedMatch.id, {
                            layoutStyle: st.id as any,
                          });
                          if (updated) {
                            showNotification(`Switched Scorebug layout to ${st.label}`);
                          }
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                          overlayConfig?.layoutStyle === st.id
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'bg-slate-900 text-slate-400 hover:text-white'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 16:9 SIMULATION CONTAINER */}
                <div
                  className={`relative w-full aspect-video rounded-xl border border-slate-800 overflow-hidden shadow-2xl transition-colors duration-300 ${
                    previewTheme === 'chroma_green'
                      ? 'bg-[#00FF00]'
                      : previewTheme === 'transparent'
                      ? 'bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px] bg-slate-950/70'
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
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 text-xs space-y-2">
                      <Tv className="w-8 h-8 text-slate-600" />
                      <p>Generate overlay URL to activate live viewport</p>
                    </div>
                  )}

                  {/* OBS OVERLAY GUIDE LINES */}
                  <div className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/60 backdrop-blur-md text-[10px] font-mono text-slate-400 border border-slate-800 pointer-events-none">
                    1080p Web Source
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                  <span>Press <strong className="text-white">T</strong> to toggle preview background mode</span>
                  <span className="text-emerald-400 font-semibold flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" /> Engine Sync &lt; 30ms
                  </span>
                </div>
              </div>

              {/* OPERATOR OVERRIDE CONTROL DECK */}
              {selectedMatch && (
                <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Zap className="w-4 h-4 text-amber-400" />
                      <span className="text-xs font-black text-white uppercase tracking-wider">
                        Live Producer Push & Override Deck
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">
                      Priority 999 Manual Authority
                    </span>
                  </div>

                  <OperatorOverrideDeck
                    matchId={selectedMatch.id}
                    matchState={broadcastState}
                    onNotify={showNotification}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: AUTO LIVE GRAPHICS & TOURNAMENT AUTOMATION STUDIO */}
        {activeTab === 'auto_graphics' && (
          <AutoLiveGraphicsStudio
            currentMatchId={selectedMatchId}
            onNotify={showNotification}
          />
        )}

        {/* TAB: COMPLETE GRAPHICS LIBRARY & ALPHA PREVIEW CATALOG (128 GRAPHICS) */}
        {activeTab === 'graphics_library' && (
          selectedMatch ? (
            <CricSphereGraphicsStudio match={selectedMatch} />
          ) : matches.length > 0 ? (
            <CricSphereGraphicsStudio match={matches[0]} />
          ) : (
            <div className="p-12 text-center text-slate-400 bg-slate-900/60 border border-slate-800 rounded-2xl">
              No active match found. Create or select a match from the dropdown above to preview graphics with live context.
            </div>
          )
        )}
        {activeTab === 'config' && selectedMatch && (
          <div className="p-6 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl space-y-6">
            <div>
              <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                <Settings className="w-5 h-5 text-indigo-400" /> Broadcast Overlay Configuration Studio
              </h2>
              <p className="text-xs text-slate-400">
                Customize graphics themes, positioning, sponsor badges, and scorebug visibility elements.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Card 1: Scorebug Composition & Layout */}
              <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-xl space-y-3">
                <h3 className="text-xs font-bold text-white flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-cyan-400" /> Scorebug Composition (6 Pro Styles)
                  </span>
                  <span className="text-[10px] text-cyan-400 bg-cyan-950/80 px-2 py-0.5 rounded font-mono">
                    LIVE
                  </span>
                </h3>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {[
                    { id: 'STYLE_A', label: 'Style A: Compact Horizontal TV' },
                    { id: 'STYLE_B', label: 'Style B: Premium Layered TV' },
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
                          ? 'border-indigo-500 bg-indigo-950/40 text-white font-bold'
                          : 'border-slate-800 hover:bg-slate-900 text-slate-300'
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

                <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-400 text-[11px]">Placement Mode:</span>
                  <select
                    value={overlayConfig?.layoutStyle || 'lower_third'}
                    onChange={(e) =>
                      broadcastService.updateConfig(selectedMatch.id, {
                        layoutStyle: e.target.value as any,
                      })
                    }
                    disabled={!isAuthorized}
                    className="bg-slate-900 border border-slate-700 text-white text-[11px] rounded px-2 py-1"
                  >
                    <option value="lower_third">Lower Third (Bottom)</option>
                    <option value="top_bar">Top Bar (Scoreboard)</option>
                    <option value="compact_bug">Compact Bug (Corner)</option>
                  </select>
                </div>
              </div>

              {/* Card 2: Theme Style */}
              <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-xl space-y-3">
                <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Palette className="w-4 h-4 text-amber-400" /> Graphic Color Theme
                </h3>
                <div className="space-y-2">
                  {(['transparent', 'dark_broadcast', 'chroma_green'] as const).map((thm) => (
                    <label
                      key={thm}
                      className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-800 hover:bg-slate-900 cursor-pointer text-xs"
                    >
                      <input
                        type="radio"
                        name="theme"
                        checked={overlayConfig?.theme === thm}
                        onChange={() => broadcastService.updateConfig(selectedMatch.id, { theme: thm })}
                        disabled={!isAuthorized}
                      />
                      <span className="font-semibold text-slate-200 capitalize">
                        {thm.replace('_', ' ')}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Card 3: Sponsor & Branding */}
              <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-xl space-y-3">
                <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-emerald-400" /> Sponsor & Attribution
                </h3>
                <div className="space-y-3 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={overlayConfig?.showSponsor ?? true}
                      onChange={(e) =>
                        broadcastService.updateConfig(selectedMatch.id, { showSponsor: e.target.checked })
                      }
                      disabled={!isAuthorized}
                      className="rounded border-slate-700"
                    />
                    <span className="font-semibold text-slate-300">Display Sponsor Tag</span>
                  </label>

                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Sponsor Brand Title</label>
                    <input
                      type="text"
                      value={overlayConfig?.sponsorName || ''}
                      onChange={(e) =>
                        broadcastService.updateConfig(selectedMatch.id, { sponsorName: e.target.value })
                      }
                      placeholder="e.g. Official Tournament Sponsor"
                      disabled={!isAuthorized}
                      className="w-full px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: TELEMETRY & LIVE EVENT BUS AUDIT FEED */}
        {activeTab === 'telemetry' && (
          <div className="p-6 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                  <Activity className="w-5 h-5 text-rose-500" /> Real-Time Event Bus & Broadcast Pipeline
                </h2>
                <p className="text-xs text-slate-400">
                  Authoritative chronological stream of events emitted from CricketMatchEngine.
                </p>
              </div>
              <div className="px-3 py-1 rounded-lg bg-slate-950 border border-slate-800 font-mono text-xs text-cyan-400">
                Total Events: {eventHistory.length}
              </div>
            </div>

            <div className="divide-y divide-slate-800/80 bg-slate-950/60 rounded-xl border border-slate-800 overflow-hidden max-h-96 overflow-y-auto">
              {eventHistory.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-xs">
                  No broadcast events recorded for this match yet. Events appear automatically as scoring proceeds.
                </div>
              ) : (
                eventHistory
                  .slice()
                  .reverse()
                  .map((evt) => (
                    <div key={evt.id} className="p-3.5 flex items-center justify-between text-xs hover:bg-slate-900/40">
                      <div className="flex items-center gap-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                            evt.type.includes('BOUNDARY') || evt.type.includes('SIX')
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : evt.type === 'WICKET'
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                          }`}
                        >
                          {evt.type}
                        </span>
                        <div>
                          <div className="font-bold text-white">{evt.title}</div>
                          <div className="text-[11px] text-slate-400">{evt.description}</div>
                        </div>
                      </div>
                      <div className="text-[10px] font-mono text-slate-500">
                        {new Date(evt.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        )}

        {/* TAB 4: PARTS 2 & 3 ROADMAP PREVIEW */}
        {activeTab === 'roadmap' && (
          <div className="p-6 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl space-y-6">
            <div>
              <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400" /> CricSphere Broadcast Evolution Architecture
              </h2>
              <p className="text-xs text-slate-400">
                Three-part broadcast roadmap designed to scale without duplicate services or split engines.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Part 1 */}
              <div className="p-5 bg-slate-950/80 border-2 border-emerald-500/50 rounded-2xl space-y-3 shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase">
                    Part 1 · Active
                  </span>
                  <span className="text-xs font-mono text-emerald-400">100% Ready</span>
                </div>
                <h3 className="font-black text-sm text-white">Core Infrastructure & Overlay URLs</h3>
                <ul className="text-xs text-slate-400 space-y-2 list-disc pl-4">
                  <li>Single Source of Truth (`CricketMatchEngine`)</li>
                  <li>Centralized `broadcastService`</li>
                  <li>Unique Tokenized OBS Browser Source URLs</li>
                  <li>Real-time event synchronization</li>
                  <li>Admin/Owner Access Control</li>
                </ul>
              </div>

              {/* Part 2 */}
              <div className="p-5 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 text-[10px] font-black uppercase">
                    Part 2 · Architecture Ready
                  </span>
                  <span className="text-xs font-mono text-amber-400">Next Stage</span>
                </div>
                <h3 className="font-black text-sm text-white">AI Broadcast Autopilot & Lower Thirds</h3>
                <ul className="text-xs text-slate-400 space-y-2 list-disc pl-4">
                  <li>Automated AI commentary generation</li>
                  <li>Dynamic Player Milestone Lower-Thirds</li>
                  <li>Auto-trigger milestone graphics</li>
                  <li>Wagon wheel & hawk-eye integration</li>
                  <li>Auto-clip replay markers</li>
                </ul>
              </div>

              {/* Part 3 */}
              <div className="p-5 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-400 text-[10px] font-black uppercase">
                    Part 3 · Architecture Ready
                  </span>
                  <span className="text-xs font-mono text-indigo-400">Final Stage</span>
                </div>
                <h3 className="font-black text-sm text-white">Stadium LED & Multi-Feed Delivery</h3>
                <ul className="text-xs text-slate-400 space-y-2 list-disc pl-4">
                  <li>Ground LED Stadium Scoreboard mode</li>
                  <li>Multi-Camera Sync feeds</li>
                  <li>Public Data Feed API (WebSockets)</li>
                  <li>Automated Social Media Video Snippets</li>
                  <li>Direct RTMP & YouTube/FB Live streaming</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* TAB: AUTOPILOT ENGINE */}
        {activeTab === 'autopilot' && selectedMatch && (
          <AutopilotPanel
            matchId={selectedMatch.id}
            format={selectedMatch.format}
            onNotify={showNotification}
          />
        )}

        {/* TAB: TEMPLATES STUDIO */}
        {activeTab === 'templates' && selectedMatch && (
          <TemplatesStudio
            matchId={selectedMatch.id}
            currentConfig={overlayConfig}
            onNotify={showNotification}
            onConfigUpdated={(cfg) => {
              if (selectedMatch) {
                selectedMatch.broadcastOverlay = cfg;
              }
            }}
          />
        )}

        {/* TAB: GRAPHICS DESIGNER STUDIO */}
        {activeTab === 'designer' && selectedMatch && (
          <GraphicsDesignerStudio
            matchId={selectedMatch.id}
            currentConfig={overlayConfig}
            onNotify={showNotification}
            onConfigUpdated={(cfg) => {
              if (selectedMatch) {
                selectedMatch.broadcastOverlay = cfg;
              }
              setMatches(cricketEngine.getMatches());
            }}
          />
        )}

        {/* TAB: SPONSORS & MONETIZATION */}
        {activeTab === 'sponsors' && selectedMatch && (
          <SponsorsManager
            matchId={selectedMatch.id}
            onNotify={showNotification}
          />
        )}

        {/* TAB: SOCIAL AUTOMATION */}
        {activeTab === 'social' && selectedMatch && (
          <SocialAutomationPanel
            matchId={selectedMatch.id}
            onNotify={showNotification}
          />
        )}

        {/* TAB: GROUND SCREEN */}
        {activeTab === 'ground_screen' && selectedMatch && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-center justify-between p-4 bg-slate-900 border border-slate-800 rounded-2xl gap-3">
              <div className="space-y-0.5">
                <h3 className="text-sm font-extrabold text-white">Stadium Venue Jumbotron Display</h3>
                <p className="text-xs text-slate-400">
                  Dedicated high-contrast view for stadium screens. Can be launched full screen or sent to external monitors.
                </p>
              </div>
              <button
                onClick={() => window.open(`${window.location.origin}/?view=ground_screen&matchId=${selectedMatch.id}`, '_blank')}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-lg shrink-0"
              >
                <ExternalLink className="w-4 h-4" /> Open In Dedicated Window
              </button>
            </div>
            <div className="rounded-3xl border border-slate-800 overflow-hidden shadow-2xl">
              <GroundScreenDisplay matchId={selectedMatch.id} />
            </div>
          </div>
        )}

        {/* TAB: HEALTH, AUDIT TRAIL & REPLAY SANDBOX */}
        {activeTab === 'health_audit' && selectedMatch && (
          <BroadcastHealthAndAuditPanel
            matchId={selectedMatch.id}
            onNotify={showNotification}
          />
        )}
      </div>

      {/* REGENERATE TOKEN CONFIRMATION MODAL */}
      {showRegenModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setShowRegenModal(false)}
        >
          <div
            className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-full bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-extrabold text-white">Regenerate Secure Token?</h3>
              <p className="text-xs text-slate-400">
                This will immediately invalidate all existing OBS Browser Source URLs for this match. You will need to paste the new URL into your streaming software.
              </p>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => setShowRegenModal(false)}
                className="w-1/2 py-2.5 rounded-xl border border-slate-800 text-xs font-bold text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleRegenerateToken}
                className="w-1/2 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-slate-950 font-black text-xs shadow-lg"
              >
                Yes, Rotate Token
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REVOKE ACCESS CONFIRMATION MODAL */}
      {showRevokeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setShowRevokeModal(false)}
        >
          <div
            className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-full bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400 mx-auto">
              <PowerOff className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-extrabold text-white">Revoke Broadcast Access?</h3>
              <p className="text-xs text-slate-400">
                This will immediately disable the stream feed. All connected OBS/vMix overlays will show a clean offline screen.
              </p>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => setShowRevokeModal(false)}
                className="w-1/2 py-2.5 rounded-xl border border-slate-800 text-xs font-bold text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleRevokeToken}
                className="w-1/2 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs shadow-lg"
              >
                Revoke Feed
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
