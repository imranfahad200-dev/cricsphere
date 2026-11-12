import React, { useState, useEffect } from 'react';
import {
  Share2,
  Tv,
  Palette,
  UserCheck,
  CheckCircle2,
  ExternalLink,
  Copy,
  Radio,
  Sliders,
  Sparkles,
  Zap,
  Globe,
  AlertCircle,
  Eye,
  X,
  Play,
  Award,
  Shield,
  Layers,
  Flame,
  Clock,
  Trophy,
  ArrowRight,
} from 'lucide-react';
import { cricketEngine } from '../../services/cricketEngine';
import { broadcastService } from '../../services/broadcastService';
import { boardService } from '../../services/boardService';
import { autoGraphicsService } from '../../services/autoGraphicsService';
import { tournamentTopPerformerResolver } from '../../services/tournamentTopPerformerResolver';
import { CricketMatch, BoardOfficial, BroadcastActiveGraphic, BroadcastGraphicType } from '../../types';
import { OrchestratorCommandResponse } from '../../types/aiAgentTypes';
import { ThemeResearchCard } from './ThemeResearchCard';

interface UniversalAppControlCardProps {
  command: string;
  lastCommandResult: OrchestratorCommandResponse;
  onNavigateToBroadcastCenter?: (matchId?: string) => void;
  onNavigateToLiveScoring?: (matchId?: string) => void;
  onNavigateToBoards?: (boardId?: string) => void;
  onOpenManualShareModal?: (matchId: string) => void;
  onApproveChangeRequest?: (crId: string) => void;
}

export const UniversalAppControlCard: React.FC<UniversalAppControlCardProps> = ({
  command,
  lastCommandResult,
  onNavigateToBroadcastCenter,
  onNavigateToLiveScoring,
  onNavigateToBoards,
  onOpenManualShareModal,
  onApproveChangeRequest,
}) => {
  const cmdLower = (command || '').toLowerCase().trim();
  const intentLower = (lastCommandResult?.interpretedIntent || '').toLowerCase();

  // Cricket Matches state
  const [matches, setMatches] = useState<CricketMatch[]>(() => {
    const all = cricketEngine.getMatches();
    return all.length > 0 ? all : [];
  });

  const [selectedMatchId, setSelectedMatchId] = useState<string>(() => {
    const live = matches.find((m) => m.status === 'Live');
    if (live) return live.id;
    return matches.length > 0 ? matches[0].id : '';
  });

  const activeMatch = matches.find((m) => m.id === selectedMatchId) || matches[0];

  // Officials State
  const [officials, setOfficials] = useState<BoardOfficial[]>(() => {
    const offs = boardService.getAllOfficials();
    if (offs.length > 0) return offs;
    return [
      {
        officialId: 'off-pcb-1',
        boardId: 'board-pcb-01',
        fullName: 'Mohsin Naqvi',
        officialRole: 'Chairman & President',
        designation: 'PCB Chairman',
        status: 'ACTIVE',
        displayOrder: 1,
        broadcastPublic: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        officialId: 'off-pcb-2',
        boardId: 'board-pcb-01',
        fullName: 'Salman Naseer',
        officialRole: 'Chief Operating Officer',
        designation: 'COO / Tournament Director',
        status: 'ACTIVE',
        displayOrder: 2,
        broadcastPublic: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        officialId: 'off-pcb-3',
        boardId: 'board-pcb-01',
        fullName: 'Aleem Dar',
        officialRole: 'Chief Match Referee',
        designation: 'ICC Elite Panel Referee',
        status: 'ACTIVE',
        displayOrder: 3,
        broadcastPublic: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
  });

  const [selectedOfficialId, setSelectedOfficialId] = useState<string>(officials[0]?.officialId || '');

  // Broadcast Theme State
  const broadcastThemes = [
    {
      id: 'intl_pakistan_ptv',
      name: 'PTV Sports Green Crest',
      badge: '🇵🇰 Pakistan TV Standard',
      color: '#22c55e',
      border: 'border-emerald-500/50',
      bg: 'bg-emerald-950/30',
      description: 'Crest filigree with national green & gold highlights, high visibility.',
    },
    {
      id: 'intl_india_star',
      name: 'Star Sports Ultra 4K',
      badge: '🇮🇳 Star Sports Ultra',
      color: '#38bdf8',
      border: 'border-sky-500/50',
      bg: 'bg-sky-950/30',
      description: 'Electric blue and amber glow for international premier franchise matches.',
    },
    {
      id: 'intl_england_sky',
      name: 'Sky Sports Modern Minimal',
      badge: '🇬🇧 Sky Sports HD',
      color: '#f43f5e',
      border: 'border-rose-500/50',
      bg: 'bg-rose-950/30',
      description: 'Ultra-clean British broadcast lower-third scorebug with typography focus.',
    },
    {
      id: 'cyber_neon',
      name: 'Cyber Stadium Neo 60fps',
      badge: '⚡ Cyber Neon OLED',
      color: '#22c55e',
      border: 'border-lime-500/50',
      bg: 'bg-lime-950/30',
      description: 'OLED pitch-black (#020408) + 60fps floodlight neon lime. 16.8:1 contrast.',
    },
    {
      id: 'transparent_clean',
      name: 'Transparent Minimal OBS Alpha',
      badge: '🪟 OBS Alpha Clean',
      color: '#94a3b8',
      border: 'border-slate-500/50',
      bg: 'bg-slate-900/40',
      description: 'Zero background blur for direct alpha overlay on camera video sources.',
    },
  ];

  const [selectedBroadcastTheme, setSelectedBroadcastTheme] = useState<string>('intl_pakistan_ptv');
  const [themeAppliedMessage, setThemeAppliedMessage] = useState<string | null>(null);

  // Active On-Air graphic countdown
  const [onAirGraphic, setOnAirGraphic] = useState<BroadcastActiveGraphic | null>(null);
  const [onAirSecondsRemaining, setOnAirSecondsRemaining] = useState<number>(0);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  // Poll active graphic from broadcastService
  useEffect(() => {
    if (!activeMatch) return;
    const current = broadcastService.getActiveGraphic(activeMatch.id);
    setOnAirGraphic(current);

    const interval = setInterval(() => {
      const g = broadcastService.getActiveGraphic(activeMatch.id);
      setOnAirGraphic(g);
      if (g && g.durationSeconds) {
        const elapsed = (Date.now() - (g.startedAt || g.createdAt || Date.now())) / 1000;
        const rem = Math.max(0, Math.ceil(g.durationSeconds - elapsed));
        setOnAirSecondsRemaining(rem);
      } else {
        setOnAirSecondsRemaining(0);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [activeMatch?.id]);

  // Execute actual action on initial load if triggered by Admin Command
  useEffect(() => {
    if (!activeMatch) return;

    if (isOfficialGraphic && activeOfficial) {
      handleTriggerOfficialGraphic(activeOfficial, 'OFFICIAL_PROFILE');
    } else if (isBroadcastTheme) {
      const targetTheme = cmdLower.includes('star')
        ? 'intl_india_star'
        : cmdLower.includes('cyber') || cmdLower.includes('black') || cmdLower.includes('neon')
        ? 'cyber_neon'
        : 'intl_pakistan_ptv';
      handleApplyBroadcastTheme(targetTheme);
    } else if (isEventGraphic) {
      const evType = cmdLower.includes('six') || cmdLower.includes('چھکا')
        ? 'SIX'
        : cmdLower.includes('wicket') || cmdLower.includes('وکٹ')
        ? 'WICKET'
        : 'FOUR';
      handleTriggerEventGraphic(evType);
    }
  }, [command]);

  // Determine which sections to highlight based on user command
  const isScoringShare =
    cmdLower.includes('سکورنگ') ||
    cmdLower.includes('score') ||
    cmdLower.includes('میچ کا لنک') ||
    cmdLower.includes('whatsapp') ||
    cmdLower.includes('وٹس ایپ') ||
    intentLower.includes('scoring link') ||
    (cmdLower.includes('شئیر') && !cmdLower.includes('براڈکاسٹ'));

  const isBroadcastShare =
    cmdLower.includes('براڈکاسٹنگ لنک') ||
    cmdLower.includes('broadcast link') ||
    cmdLower.includes('اسٹریمنگ') ||
    cmdLower.includes('obs') ||
    intentLower.includes('broadcast overlay link');

  const isBroadcastTheme =
    cmdLower.includes('براڈکاسٹنگ تھیم') ||
    cmdLower.includes('broadcast theme') ||
    cmdLower.includes('اوورلے تھیم') ||
    cmdLower.includes('overlay theme') ||
    cmdLower.includes('ptv') ||
    cmdLower.includes('star sports') ||
    intentLower.includes('tv scorebug');

  const isOfficialGraphic =
    cmdLower.includes('آفیشل') ||
    cmdLower.includes('official') ||
    cmdLower.includes('بورڈ کے آفیشل') ||
    cmdLower.includes('بورڈ آفیشل') ||
    intentLower.includes('board official');

  const isEventGraphic =
    cmdLower.includes('چھکا') ||
    cmdLower.includes('چوکا') ||
    cmdLower.includes('وکٹ') ||
    cmdLower.includes('گرافکس دکھاؤ') ||
    cmdLower.includes('boundary') ||
    cmdLower.includes('wicket');

  const isAppTheme =
    (cmdLower.includes('theme') || cmdLower.includes('تھیم') || cmdLower.includes('طرز')) &&
    !cmdLower.includes('براڈکاسٹ') &&
    !cmdLower.includes('broadcast') &&
    !cmdLower.includes('اوورلے');

  // Helpers for links
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const matchId = activeMatch?.id || 'demo_match';
  const publicScoringUrl = `${origin}/?view=live_match&matchId=${encodeURIComponent(matchId)}&public=true`;

  const overlayConfig = activeMatch ? broadcastService.getOverlayConfig(activeMatch.id) : null;
  let overlayToken = overlayConfig?.token || 'demo_token';
  if (!overlayConfig?.token && activeMatch) {
    try {
      overlayToken = broadcastService.generateToken(activeMatch.id).token;
    } catch {
      overlayToken = 'demo_token';
    }
  }
  const broadcastOverlayUrl = `${origin}/?view=broadcast_live&token=${encodeURIComponent(overlayToken)}`;

  // Formatted WhatsApp Match Scoring Text
  const matchTitle = activeMatch ? `${activeMatch.teamA?.teamName || 'Team A'} vs ${activeMatch.teamB?.teamName || 'Team B'}` : 'Live Cricket Match';
  const currentInningsNum = (activeMatch?.status === 'Live' && activeMatch.innings2) ? 2 : 1;
  const battingTeam = currentInningsNum === 2 ? (activeMatch?.teamB?.teamName || 'Team B') : (activeMatch?.teamA?.teamName || 'Team A');
  const activeInnings = currentInningsNum === 2 ? activeMatch?.innings2 : activeMatch?.innings1;
  const runs = activeInnings?.totalRuns || 0;
  const wickets = activeInnings?.wickets || 0;
  const overs = activeInnings?.oversBowled || '0.0';

  const waScoreText = `🏏 *CricSphere Live Score Update*
🏆 *${matchTitle}*
📊 Current Score: *${runs}/${wickets}* (${overs} ov) — ${battingTeam} Batting
👉 Watch real-time ball-by-ball scoreboard here:
${publicScoringUrl}`;

  const waBroadcastText = `📺 *CricSphere Live Stream & Broadcast Overlay Feed*
🏆 *${matchTitle}*
🎥 Live OBS Stream Overlay Token: *${overlayToken}*
🌐 Browser Source (1920x1080 60fps Alpha):
${broadcastOverlayUrl}
⚡ Sub-45ms WebSocket scorebug with live sponsor and boundary graphics.`;

  // Action handlers
  const handleOpenWhatsAppScoring = () => {
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(waScoreText)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleOpenWhatsAppBroadcast = () => {
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(waBroadcastText)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleCopy = (text: string, label: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopyFeedback(`${label} Copied to Clipboard!`);
      setTimeout(() => setCopyFeedback(null), 3000);
    }
  };

  const handleWebShare = async (title: string, text: string, url: string) => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title, text, url });
      } catch (e) {
        console.warn('Share cancelled or not supported', e);
      }
    } else {
      handleCopy(url, 'Link');
    }
  };

  const handleApplyBroadcastTheme = (themeId: string) => {
    if (!activeMatch) return;
    try {
      broadcastService.updateConfig(activeMatch.id, {
        templateId: themeId,
      } as any);
      setSelectedBroadcastTheme(themeId);
      const thName = broadcastThemes.find((t) => t.id === themeId)?.name || themeId;
      setThemeAppliedMessage(`⚡ Broadcast Overlay Theme updated to "${thName}" in real-time!`);
      setTimeout(() => setThemeAppliedMessage(null), 4000);
    } catch (err: any) {
      console.error('Failed to update broadcast theme', err);
    }
  };

  const handleTriggerOfficialGraphic = (official: BoardOfficial, _graphicType: 'OFFICIAL_PROFILE' | 'OFFICIAL_APPOINTMENT' | 'OFFICIAL_AWARD_PRESENTER') => {
    if (!activeMatch) return;
    const title = official.fullName;
    const subtitle = official.designation || official.officialRole;

    const graphic: BroadcastActiveGraphic = {
      id: `off-${Date.now()}`,
      type: 'OFFICIAL_CHAIRMAN',
      priority: 10,
      startedAt: Date.now(),
      durationSeconds: 12,
      source: 'MANUAL_OPERATOR',
      title,
      subtitle,
      data: {
        officialId: official.officialId,
        fullName: official.fullName,
        designation: official.designation,
        officialRole: official.officialRole,
        boardId: official.boardId,
        photo: official.photo,
        bio: official.bio,
      },
    };

    broadcastService.setActiveGraphic(activeMatch.id, graphic);
    setOnAirGraphic(graphic);
    setOnAirSecondsRemaining(12);
  };

  const handleTriggerEventGraphic = (type: 'FOUR' | 'SIX' | 'WICKET' | 'MILESTONE') => {
    if (!activeMatch) return;
    const titles = {
      FOUR: 'FOUR! CRACKING BOUNDARY ⚡',
      SIX: 'MASSIVE SIX! 🚀 INTO THE STANDS',
      WICKET: 'WICKET! BOWLED HIM! 🎯',
      MILESTONE: 'BRILLIANT 50! HALF CENTURY 💯',
    };

    const typeMap: Record<string, BroadcastGraphicType> = {
      FOUR: 'BOUNDARY_FOUR',
      SIX: 'BOUNDARY_SIX',
      WICKET: 'WICKET',
      MILESTONE: 'BATTER_MILESTONE',
    };

    const graphic: BroadcastActiveGraphic = {
      id: `ev-${Date.now()}`,
      type: typeMap[type] || 'BOUNDARY_FOUR',
      priority: 10,
      startedAt: Date.now(),
      durationSeconds: 8,
      source: 'MANUAL_OPERATOR',
      title: titles[type],
      subtitle: `${activeMatch.teamA?.teamName || 'Team A'} vs ${activeMatch.teamB?.teamName || 'Team B'}`,
      data: {
        runs: type === 'FOUR' ? 4 : type === 'SIX' ? 6 : 0,
      },
    };

    broadcastService.setActiveGraphic(activeMatch.id, graphic);
    setOnAirGraphic(graphic);
    setOnAirSecondsRemaining(8);
  };

  const handleTakeOffAir = () => {
    if (!activeMatch) return;
    broadcastService.clearActiveGraphic(activeMatch.id);
    setOnAirGraphic(null);
    setOnAirSecondsRemaining(0);
  };

  const activeOfficial = officials.find((o) => o.officialId === selectedOfficialId) || officials[0];

  return (
    <div className="space-y-4 pt-1 animate-in fade-in duration-300">
      {/* Toast Notification Banner */}
      {copyFeedback && (
        <div className="p-2.5 rounded-xl bg-emerald-950 border border-emerald-500/50 text-emerald-300 text-xs font-semibold flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{copyFeedback}</span>
          </div>
          <span className="text-[10px] text-emerald-400/80">Ready to paste</span>
        </div>
      )}

      {/* Match Selector Strip */}
      {matches.length > 1 && (
        <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs">
          <span className="text-slate-400 font-medium shrink-0 flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            Active Target Match:
          </span>
          <select
            value={selectedMatchId}
            onChange={(e) => setSelectedMatchId(e.target.value)}
            className="bg-slate-950 text-white rounded-lg px-2.5 py-1 border border-slate-700 text-xs font-semibold focus:outline-none focus:border-emerald-500"
          >
            {matches.map((m) => (
              <option key={m.id} value={m.id}>
                {m.teamA?.teamName || 'T1'} vs {m.teamB?.teamName || 'T2'} ({m.status})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 1. WHATSAPP & SCORING LINK SHARING ACTION CARD */}
      {/* ------------------------------------------------------------- */}
      <div
        className={`p-4 rounded-2xl border transition-all ${
          isScoringShare
            ? 'bg-slate-900/95 border-emerald-500 shadow-xl shadow-emerald-950/40 ring-1 ring-emerald-500/30'
            : 'bg-slate-900/70 border-slate-800'
        }`}
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
              <Share2 className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-bold text-white">Live Match Scoring Link (WhatsApp & Public)</h4>
                {isScoringShare && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500 text-slate-950 uppercase tracking-wider">
                    Command Target
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                فلاں میچ کا سکورنگ لنک وٹس ایپ پہ شئیر کرو — ایک کلک سے خودکار کارڈ کے ساتھ
              </p>
            </div>
          </div>

          {/* Manual Control Direct Link */}
          <button
            onClick={() => {
              if (onOpenManualShareModal && activeMatch) {
                onOpenManualShareModal(activeMatch.id);
              } else if (onNavigateToLiveScoring && activeMatch) {
                onNavigateToLiveScoring(activeMatch.id);
              }
            }}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 text-xs flex items-center gap-1 transition shrink-0"
            title="Open manual share dialogue"
          >
            <Sliders className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-[11px] font-medium">مینوئل شیئر / کسٹم</span>
          </button>
        </div>

        {/* Live Match Summary Preview */}
        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 mb-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-white flex items-center gap-1.5">
              <Radio className="w-3 h-3 text-red-500 animate-pulse" />
              {matchTitle}
            </span>
            <span className="text-emerald-400 font-mono font-bold">
              {runs}/{wickets} ({overs} ov)
            </span>
          </div>
          <div className="text-[11px] text-slate-400 font-mono truncate bg-slate-900 px-2 py-1 rounded border border-slate-800">
            🔗 {publicScoringUrl}
          </div>
        </div>

        {/* One-Click Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleOpenWhatsAppScoring}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-2 shadow-md hover:shadow-emerald-600/30 transition transform hover:-translate-y-0.5"
          >
            <span className="text-sm">📱</span>
            <span>وٹس ایپ پر سکورنگ لنک شئیر کرو (WhatsApp Share)</span>
          </button>

          <button
            onClick={() => handleCopy(publicScoringUrl, 'Scoring Link')}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center gap-1.5 border border-slate-700 transition"
          >
            <Copy className="w-3.5 h-3.5 text-slate-400" />
            <span>Copy Link</span>
          </button>

          <button
            onClick={() => handleWebShare(matchTitle, waScoreText, publicScoringUrl)}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center gap-1.5 border border-slate-700 transition"
          >
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            <span>Web Share</span>
          </button>

          {onNavigateToLiveScoring && activeMatch && (
            <button
              onClick={() => onNavigateToLiveScoring(activeMatch.id)}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium text-xs flex items-center gap-1.5 border border-slate-700 transition ml-auto"
            >
              <span>مینوئل اسکورنگ کنسول</span>
            </button>
          )}
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 2. BROADCASTING & OBS STREAM LINK SHARING ACTION CARD */}
      {/* ------------------------------------------------------------- */}
      <div
        className={`p-4 rounded-2xl border transition-all ${
          isBroadcastShare
            ? 'bg-slate-900/95 border-sky-500 shadow-xl shadow-sky-950/40 ring-1 ring-sky-500/30'
            : 'bg-slate-900/70 border-slate-800'
        }`}
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-400 shrink-0">
              <Tv className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-bold text-white">Live Broadcasting & OBS Stream Overlay Link</h4>
                {isBroadcastShare && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-sky-500 text-slate-950 uppercase tracking-wider">
                    Command Target
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                براڈکاسٹنگ لنک شئیر کرو — OBS Studio اور PRISM لائیو اسٹریمنگ کے لیے شفاف اوورلے
              </p>
            </div>
          </div>

          {onNavigateToBroadcastCenter && (
            <button
              onClick={() => onNavigateToBroadcastCenter(activeMatch?.id)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 text-xs flex items-center gap-1 transition shrink-0"
            >
              <Sliders className="w-3.5 h-3.5 text-sky-400" />
              <span className="text-[11px] font-medium">مینوئل براڈکاسٹ اسٹوڈیو</span>
            </button>
          )}
        </div>

        {/* OBS Stream URL display */}
        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 mb-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-sky-300 font-semibold flex items-center gap-1.5">
              <Radio className="w-3 h-3 text-sky-400 animate-pulse" />
              OBS Browser Source (1920x1080 60fps Alpha Channel)
            </span>
            <span className="text-[10px] font-mono text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
              Token: {overlayToken.slice(0, 14)}...
            </span>
          </div>
          <div className="text-[11px] text-sky-400 font-mono truncate bg-slate-900 px-2 py-1 rounded border border-slate-800">
            {broadcastOverlayUrl}
          </div>
        </div>

        {/* One-Click Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleOpenWhatsAppBroadcast}
            className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center gap-2 shadow-md hover:shadow-sky-600/30 transition transform hover:-translate-y-0.5"
          >
            <span className="text-sm">📱</span>
            <span>وٹس ایپ پر براڈکاسٹنگ لنک شئیر کرو</span>
          </button>

          <button
            onClick={() => handleCopy(broadcastOverlayUrl, 'OBS Browser Source URL')}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center gap-1.5 border border-slate-700 transition"
          >
            <Copy className="w-3.5 h-3.5 text-slate-400" />
            <span>Copy OBS Link</span>
          </button>

          <button
            onClick={() => window.open(broadcastOverlayUrl, '_blank')}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center gap-1.5 border border-slate-700 transition"
          >
            <Eye className="w-3.5 h-3.5 text-slate-400" />
            <span>Launch Overlay Preview</span>
          </button>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 3. BROADCASTING THEME / SCOREBUG STYLE CHANGER */}
      {/* ------------------------------------------------------------- */}
      <div
        className={`p-4 rounded-2xl border transition-all ${
          isBroadcastTheme
            ? 'bg-slate-900/95 border-amber-500 shadow-xl shadow-amber-950/40 ring-1 ring-amber-500/30'
            : 'bg-slate-900/70 border-slate-800'
        }`}
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
              <Palette className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-bold text-white">Live Broadcast Theme & TV Scorebug Switcher</h4>
                {isBroadcastTheme && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500 text-slate-950 uppercase tracking-wider">
                    Command Target
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                براڈکاسٹنگ تھیم کو تبدیل کرو — PTV اسپورٹس، اسٹار اسپورٹس، اسکائی اور سائبر نیون
              </p>
            </div>
          </div>

          {onNavigateToBroadcastCenter && (
            <button
              onClick={() => onNavigateToBroadcastCenter(activeMatch?.id)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 text-xs flex items-center gap-1 transition shrink-0"
            >
              <Sliders className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-[11px] font-medium">مینوئل تھیم کسٹمائزر</span>
            </button>
          )}
        </div>

        {/* Feedback notification if switched */}
        {themeAppliedMessage && (
          <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs font-semibold mb-3 flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{themeAppliedMessage}</span>
          </div>
        )}

        {/* Theme presets grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 mb-3">
          {broadcastThemes.map((th) => {
            const isSelected = selectedBroadcastTheme === th.id;
            return (
              <div
                key={th.id}
                onClick={() => setSelectedBroadcastTheme(th.id)}
                className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                  isSelected
                    ? `${th.bg} ${th.border} ring-1 ring-amber-400/50 shadow-md`
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: th.color }} />
                    {th.name}
                  </span>
                  {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />}
                </div>
                <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">{th.description}</p>
              </div>
            );
          })}
        </div>

        {/* Apply Theme Action */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleApplyBroadcastTheme(selectedBroadcastTheme)}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-md transition transform hover:-translate-y-0.5"
          >
            <Zap className="w-4 h-4 text-slate-950" />
            <span>براڈکاسٹ میں تھیم نافذ کرو (Apply to Live Stream Now)</span>
          </button>
          <span className="text-[11px] text-slate-400">Instant live update across all OBS and screen overlays</span>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 4. BOARD OFFICIALS GRAPHICS IN LIVE BROADCAST */}
      {/* ------------------------------------------------------------- */}
      <div
        className={`p-4 rounded-2xl border transition-all ${
          isOfficialGraphic
            ? 'bg-slate-900/95 border-purple-500 shadow-xl shadow-purple-950/40 ring-1 ring-purple-500/30'
            : 'bg-slate-900/70 border-slate-800'
        }`}
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400 shrink-0">
              <UserCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-bold text-white">Board Officials Live Broadcast Graphics</h4>
                {isOfficialGraphic && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-500 text-slate-950 uppercase tracking-wider">
                    Command Target
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                فلاں بورڈ کے آفیشلز کو لائیو براڈکاسٹ میں گرافکس دکھاؤ — لوئر تھرڈ پروفائل اور اعزازی اعلان
              </p>
            </div>
          </div>

          {onNavigateToBoards && (
            <button
              onClick={() => onNavigateToBoards(activeOfficial?.boardId)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 text-xs flex items-center gap-1 transition shrink-0"
            >
              <Sliders className="w-3.5 h-3.5 text-purple-400" />
              <span className="text-[11px] font-medium">مینوئل بورڈ آفیشلز</span>
            </button>
          )}
        </div>

        {/* On-Air Status Indicator if a graphic is currently broadcasting */}
        {onAirGraphic && (
          <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/60 text-white mb-3 flex items-center justify-between gap-2 animate-pulse">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-rose-400 animate-spin" />
              <span className="text-xs font-bold text-rose-300">
                🔴 LIVE ON-AIR GRAPHIC: {onAirGraphic.title} ({onAirGraphic.type})
              </span>
              {onAirSecondsRemaining > 0 && (
                <span className="text-[10px] font-mono bg-rose-900/80 px-2 py-0.5 rounded text-rose-200">
                  {onAirSecondsRemaining}s left
                </span>
              )}
            </div>
            <button
              onClick={handleTakeOffAir}
              className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              <span>Take Off Air (اسکرین سے ہٹاؤ)</span>
            </button>
          </div>
        )}

        {/* Officials Selection */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-3">
          {officials.map((off) => {
            const isSelected = selectedOfficialId === off.officialId;
            return (
              <div
                key={off.officialId}
                onClick={() => setSelectedOfficialId(off.officialId)}
                className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-purple-950/40 border-purple-500/80 ring-1 ring-purple-400/40'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-7 h-7 rounded-full bg-purple-500/20 text-purple-400 font-bold flex items-center justify-center text-xs">
                    {off.fullName.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-white truncate">{off.fullName}</p>
                    <p className="text-[10px] text-purple-300 truncate">{off.designation || off.officialRole}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Action Buttons to Trigger Graphics */}
        {activeOfficial && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => handleTriggerOfficialGraphic(activeOfficial, 'OFFICIAL_PROFILE')}
              className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-2 shadow-md transition transform hover:-translate-y-0.5"
            >
              <Zap className="w-4 h-4 text-purple-200" />
              <span>آفیشل کی پروفائل لائیو دکھاؤ (Profile Lower-Third)</span>
            </button>

            <button
              onClick={() => handleTriggerOfficialGraphic(activeOfficial, 'OFFICIAL_APPOINTMENT')}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center gap-1.5 border border-slate-700 transition"
            >
              <Award className="w-3.5 h-3.5 text-purple-400" />
              <span>اعزازی اعلان (Appointment)</span>
            </button>

            <button
              onClick={() => handleTriggerOfficialGraphic(activeOfficial, 'OFFICIAL_AWARD_PRESENTER')}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center gap-1.5 border border-slate-700 transition"
            >
              <Shield className="w-3.5 h-3.5 text-purple-400" />
              <span>اوارڈ تقسیم کار (Award Presenter)</span>
            </button>
          </div>
        )}
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 5. MATCH EVENT GRAPHICS TRIGGER (Boundaries, Wickets) */}
      {/* ------------------------------------------------------------- */}
      {(isEventGraphic || cmdLower.includes('گرافکس')) && (
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-400" />
              <h4 className="text-xs font-bold text-white">Live Match Event Overlays (Instant Triggers)</h4>
            </div>
            <span className="text-[10px] text-slate-400">Bypasses queue for broadcast testing</span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => handleTriggerEventGraphic('FOUR')}
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition"
            >
              💥 چوکا گرافکس (FOUR)
            </button>
            <button
              onClick={() => handleTriggerEventGraphic('SIX')}
              className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition"
            >
              🚀 چھکا گرافکس (SIX)
            </button>
            <button
              onClick={() => handleTriggerEventGraphic('WICKET')}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition"
            >
              🎯 وکٹ گرافکس (WICKET)
            </button>
            <button
              onClick={() => handleTriggerEventGraphic('MILESTONE')}
              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs transition"
            >
              💯 سنچری / ففٹی (MILESTONE)
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 6. AUTO LIVE GRAPHICS & TOURNAMENT AUTOMATION CARD (PART 2) */}
      {/* ------------------------------------------------------------- */}
      {(() => {
        const isAutoGraphics =
          cmdLower.includes('auto graphics') ||
          cmdLower.includes('sequence') ||
          cmdLower.includes('top two') ||
          cmdLower.includes('top 2') ||
          cmdLower.includes('batter') ||
          cmdLower.includes('bowler') ||
          cmdLower.includes('sponsor') ||
          cmdLower.includes('queue') ||
          cmdLower.includes('override') ||
          cmdLower.includes('ٹورنامنٹ') ||
          cmdLower.includes('ٹاپ') ||
          intentLower.includes('top') ||
          intentLower.includes('graphics') ||
          intentLower.includes('profile');

        if (!isAutoGraphics && !lastCommandResult?.results?.toolExecution) return null;

        const currentProfile = autoGraphicsService.resolveActiveProfileForMatch(matchId).profile;
        const tournamentMatches = cricketEngine.getMatchesByTournament(activeMatch?.tournamentId || '');
        const performers = tournamentTopPerformerResolver.resolveTournamentPerformers({
          matchId,
          teamRole: 'batting',
        });
        const queueState = broadcastService.getLiveQueueState(matchId);

        return (
          <div className="p-5 rounded-2xl bg-slate-900 border border-amber-500/30 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-black text-white">Auto Live Graphics & Tournament Studio</h4>
                    <span className="px-2 py-0.5 rounded text-[9px] font-black uppercase bg-amber-500/20 text-amber-300 border border-amber-500/40">
                      PART 2 ENGINE
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Tournament: <strong className="text-slate-200">{performers.tournamentName}</strong> • Profile: <strong className="text-amber-400">{currentProfile?.name || 'Default'}</strong>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (activeMatch?.tournamentId && currentProfile) {
                      autoGraphicsService.applyProfileToTournament(activeMatch.tournamentId, currentProfile.profileId);
                      handleCopy('Applied to tournament', 'Tournament Profile Applied');
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs shadow-md shadow-amber-500/20 flex items-center gap-1.5"
                >
                  <Zap className="w-3.5 h-3.5 fill-slate-950" />
                  <span>Apply to Entire Tournament ({tournamentMatches.length} Matches)</span>
                </button>

                {onNavigateToBroadcastCenter && (
                  <button
                    onClick={() => onNavigateToBroadcastCenter(activeMatch?.id)}
                    className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
                    title="Open Full Studio"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* TOP 2 PERFORMERS QUICK PLAY GRID */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* TOP 2 BATTERS */}
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-amber-400 flex items-center gap-1.5">
                    🏏 Tournament Top 2 Batters ({performers.teamName})
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">Real Verified Stats</span>
                </div>

                <div className="space-y-1.5">
                  {performers.top2Batters.map((b) => (
                    <div key={b.playerId} className="flex items-center justify-between p-2 rounded-lg bg-slate-900/80 border border-slate-800/80 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={b.profilePhoto}
                          alt={b.playerName}
                          className="w-7 h-7 rounded-full object-cover border border-amber-500/40 shrink-0 bg-slate-800"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate">{b.playerName}</p>
                          <p className="text-[10px] text-slate-400">{b.role} • SR {b.strikeRate}</p>
                        </div>
                      </div>
                      <span className="font-mono font-black text-amber-400 text-xs px-2 py-0.5 rounded bg-amber-950/60 border border-amber-800">
                        {b.battingRuns} Runs
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => {
                      broadcastService.triggerTournamentTopBatters(matchId, { durationSeconds: 8 });
                      handleCopy('Triggered Top Batters', 'Top 2 Batters Live on Air');
                    }}
                    className="flex-1 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-slate-950 font-black text-xs flex items-center justify-center gap-1 shadow-sm"
                  >
                    <Play className="w-3 h-3 fill-slate-950" /> Play Batters Live Now
                  </button>
                </div>
              </div>

              {/* TOP 2 BOWLERS */}
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-cyan-400 flex items-center gap-1.5">
                    🎯 Tournament Top 2 Bowlers ({performers.teamName})
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">Real Verified Figures</span>
                </div>

                <div className="space-y-1.5">
                  {performers.top2Bowlers.map((bw) => (
                    <div key={bw.playerId} className="flex items-center justify-between p-2 rounded-lg bg-slate-900/80 border border-slate-800/80 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={bw.profilePhoto}
                          alt={bw.playerName}
                          className="w-7 h-7 rounded-full object-cover border border-cyan-500/40 shrink-0 bg-slate-800"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate">{bw.playerName}</p>
                          <p className="text-[10px] text-slate-400">Econ {bw.economy} • Best {bw.bestBowling}</p>
                        </div>
                      </div>
                      <span className="font-mono font-black text-cyan-400 text-xs px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-800">
                        {bw.wickets} Wkts
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => {
                      broadcastService.triggerTournamentTopBowlers(matchId, { durationSeconds: 8 });
                      handleCopy('Triggered Top Bowlers', 'Top 2 Bowlers Live on Air');
                    }}
                    className="flex-1 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-black text-xs flex items-center justify-center gap-1 shadow-sm"
                  >
                    <Play className="w-3 h-3 fill-slate-950" /> Play Bowlers Live Now
                  </button>
                </div>
              </div>
            </div>

            {/* LIVE QUEUE CONTROLS BAR */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${queueState.isPaused ? 'bg-amber-400' : 'bg-emerald-400 animate-ping'}`} />
                <span className="font-bold text-white">Queue Playout:</span>
                <span className={`font-mono font-bold ${queueState.isPaused ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {queueState.isPaused ? 'PAUSED' : 'AUTO RUNNING'} ({queueState.queue.length} in queue)
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    if (queueState.isPaused) {
                      broadcastService.resumeQueue(matchId);
                      handleCopy('Queue Resumed', 'Live Queue Resumed');
                    } else {
                      broadcastService.pauseQueue(matchId);
                      handleCopy('Queue Paused', 'Live Queue Paused');
                    }
                  }}
                  className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs"
                >
                  {queueState.isPaused ? 'Resume' : 'Pause'}
                </button>
                <button
                  onClick={() => {
                    broadcastService.skipCurrentGraphic(matchId);
                    handleCopy('Graphic Skipped', 'On-Air Graphic Skipped');
                  }}
                  className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs"
                >
                  Skip
                </button>
                <button
                  onClick={() => {
                    broadcastService.returnToLiveScorebug(matchId);
                    handleCopy('Returned to Scorebug', 'Returned to Live HUD Scorebug');
                  }}
                  className="px-3 py-1 rounded-lg bg-indigo-950 border border-indigo-800 text-indigo-300 font-bold text-xs"
                >
                  Return to Scorebug
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ------------------------------------------------------------- */}
      {/* 7. APP THEME RESEARCH CARD (If App Theme was requested) */}
      {/* ------------------------------------------------------------- */}
      {isAppTheme && (
        <ThemeResearchCard
          onApproveChangeRequest={(crId) => {
            if (onApproveChangeRequest) onApproveChangeRequest(crId);
          }}
        />
      )}
    </div>
  );
};
