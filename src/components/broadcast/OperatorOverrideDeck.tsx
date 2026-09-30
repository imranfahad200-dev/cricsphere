import React, { useState, useEffect } from 'react';
import {
  BroadcastActiveGraphic,
  BroadcastGraphicType,
  BroadcastMatchState,
  BroadcastGraphicQueueItem,
  BroadcastSponsor,
  BoardOfficial,
} from '../../types';
import { broadcastService } from '../../services/broadcastService';
import { boardService } from '../../services/boardService';
import { cricketEngine } from '../../services/cricketEngine';
import { broadcastTemplateRegistry } from '../../services/broadcastTemplateRegistry';
import { BoardOfficialImageResolver } from '../../services/boardOfficialImageResolver';
import {
  Zap,
  Play,
  RotateCcw,
  SkipForward,
  XCircle,
  Clock,
  Radio,
  Sparkles,
  Layers,
  Flame,
  Award,
  Users,
  Target,
  Trophy,
  TrendingUp,
  Shield,
  Plus,
  Trash2,
  Eye,
  ArrowUp,
  ArrowDown,
  Tv,
  ListOrdered,
  DollarSign,
  UserCheck,
  CheckCircle2,
  Calendar,
  Sliders,
  Maximize2,
  ChevronRight,
} from 'lucide-react';

interface OperatorOverrideDeckProps {
  matchId: string;
  matchState: BroadcastMatchState | null;
  onNotify?: (msg: string) => void;
}

export const OperatorOverrideDeck: React.FC<OperatorOverrideDeckProps> = ({
  matchId,
  matchState,
  onNotify,
}) => {
  const [activeGraphic, setActiveGraphic] = useState<BroadcastActiveGraphic | null>(() =>
    broadcastService.getActiveGraphic(matchId)
  );
  const [queue, setQueue] = useState<BroadcastGraphicQueueItem[]>(() =>
    broadcastService.getQueue(matchId)
  );
  const [previewGraphic, setPreviewGraphic] = useState<BroadcastGraphicQueueItem | null>(() =>
    broadcastService.getPreviewGraphic(matchId)
  );

  const [overrideDuration, setOverrideDuration] = useState<number>(6);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(0);
  const [activeCategory, setActiveCategory] = useState<
    'ALL' | 'TOURNAMENT' | 'SCORES' | 'BATTER' | 'BOWLER' | 'BOUNDARIES' | 'EVENTS' | 'OFFICIALS' | 'SPONSORS' | 'CUSTOM'
  >('ALL');
  const [tournamentTeamRole, setTournamentTeamRole] = useState<'batting' | 'bowling' | 'teamA' | 'teamB'>('batting');
  const [selectedSponsorId, setSelectedSponsorId] = useState<string>('none');
  const [boardOfficials, setBoardOfficials] = useState<BoardOfficial[]>([]);

  // Custom Graphic Builder State
  const [customType, setCustomType] = useState<BroadcastGraphicType>('CUSTOM_ALERT');
  const [customTitle, setCustomTitle] = useState<string>('');
  const [customSubtitle, setCustomSubtitle] = useState<string>('');
  const [customDuration, setCustomDuration] = useState<number>(6);

  const sponsors: BroadcastSponsor[] = broadcastService.getMatchSponsors(matchId);
  const selectedSponsor = sponsors.find((s) => s.id === selectedSponsorId);

  // Subscribe to BroadcastService state
  useEffect(() => {
    const unsubQueue = broadcastService.subscribeToQueue(matchId, (q) => {
      setQueue(q);
    });
    const unsubPreview = broadcastService.subscribeToPreview(matchId, (p) => {
      setPreviewGraphic(p);
    });

    const checkState = () => {
      const g = broadcastService.getActiveGraphic(matchId);
      setActiveGraphic(g);
      if (g && g.durationSeconds > 0) {
        const elapsed = (Date.now() - g.startedAt) / 1000;
        const rem = Math.max(0, Math.ceil(g.durationSeconds - elapsed));
        setSecondsRemaining(rem);
      } else {
        setSecondsRemaining(0);
      }
    };

    checkState();
    const interval = setInterval(checkState, 500);

    // Load board officials
    const currentMatch = cricketEngine.getMatch(matchId);
    const resolvedBoardId = (matchState as any)?.boardId || (currentMatch ? boardService.getBoardIdForMatch(currentMatch) : undefined);
    const officials = resolvedBoardId ? boardService.getOfficialsByBoardId(resolvedBoardId) : [];
    setBoardOfficials(officials);

    return () => {
      unsubQueue();
      unsubPreview();
      clearInterval(interval);
    };
  }, [matchId, matchState]);

  // Take an item live
  const handleTakeLive = (queueItemId?: string) => {
    const taken = broadcastService.takeLive(matchId, queueItemId);
    if (taken) {
      onNotify?.(`TAKE LIVE: ${taken.title} (${taken.durationSeconds}s)`);
    } else {
      onNotify?.('No pending graphic in queue to take live.');
    }
  };

  // Immediate On-Air Trigger
  const triggerGraphic = (
    type: BroadcastGraphicType,
    label: string,
    customData?: Record<string, any>
  ) => {
    const dataWithSponsor = {
      ...customData,
      sponsorId: selectedSponsor?.id,
      sponsorName: selectedSponsor?.name,
      sponsorLogo: selectedSponsor?.logoUrl,
    };

    const graphic = broadcastService.setActiveGraphic(matchId, {
      type,
      durationSeconds: overrideDuration,
      title: label,
      subtitle: matchState?.competitionName || 'Live Broadcast',
      data: dataWithSponsor,
      priority: 999, // Operator manual authority
    });
    setActiveGraphic(graphic);
    onNotify?.(`Triggered graphic on-air: ${label} (${overrideDuration}s)`);
  };

  // Add Graphic to Staging Queue
  const handleAddToQueue = (
    type: BroadcastGraphicType,
    title: string,
    subtitle?: string,
    customData?: Record<string, any>
  ) => {
    const dataWithSponsor = {
      ...customData,
      sponsorId: selectedSponsor?.id,
      sponsorName: selectedSponsor?.name,
      sponsorLogo: selectedSponsor?.logoUrl,
    };

    const newItem = broadcastService.addToQueue(matchId, {
      type,
      title,
      subtitle: subtitle || matchState?.competitionName || 'Live Broadcast',
      category: activeCategory,
      durationSeconds: overrideDuration,
      data: dataWithSponsor,
    });
    onNotify?.(`Queued: ${title} (${overrideDuration}s)`);
  };

  // Cue to Preview Monitor
  const handleCueToPreview = (
    type: BroadcastGraphicType,
    title: string,
    subtitle?: string,
    customData?: Record<string, any>
  ) => {
    const dataWithSponsor = {
      ...customData,
      sponsorId: selectedSponsor?.id,
      sponsorName: selectedSponsor?.name,
      sponsorLogo: selectedSponsor?.logoUrl,
    };

    const previewItem: BroadcastGraphicQueueItem = {
      id: `preview_${Date.now()}`,
      type,
      title,
      subtitle: subtitle || matchState?.competitionName || 'Live Broadcast',
      category: activeCategory,
      durationSeconds: overrideDuration,
      data: dataWithSponsor,
      createdAt: Date.now(),
      status: 'PENDING',
    };
    broadcastService.setPreviewGraphic(matchId, previewItem);
    onNotify?.(`Cued to Preview: ${title}`);
  };

  const handleTakeFromPreview = () => {
    if (!previewGraphic) return;
    triggerGraphic(previewGraphic.type, previewGraphic.title, previewGraphic.data);
    onNotify?.(`Took Live from Preview: ${previewGraphic.title}`);
  };

  const handleRemoveFromQueue = (id: string) => {
    broadcastService.removeFromQueue(matchId, id);
    onNotify?.('Removed graphic from queue.');
  };

  const handleClearQueue = () => {
    broadcastService.clearQueue(matchId);
    onNotify?.('Cleared graphics queue.');
  };

  const handleMoveQueueItem = (index: number, direction: 'UP' | 'DOWN') => {
    const newIdx = direction === 'UP' ? index - 1 : index + 1;
    if (newIdx < 0 || newIdx >= queue.length) return;
    const reordered = [...queue];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(newIdx, 0, moved);
    broadcastService.reorderQueue(
      matchId,
      reordered.map((item) => item.id)
    );
  };

  const handleSkip = () => {
    broadcastService.skipCurrentGraphic(matchId);
    setActiveGraphic(null);
    onNotify?.('Active graphic skipped, returned to scorebug.');
  };

  const handleReplay = () => {
    const rep = broadcastService.replayLastGraphic(matchId);
    if (rep) {
      setActiveGraphic(rep);
      onNotify?.(`Replaying last graphic: ${rep.type}`);
    } else {
      onNotify?.('No previous graphic found in history to replay.');
    }
  };

  const handleClear = () => {
    broadcastService.clearActiveGraphic(matchId);
    setActiveGraphic(null);
    onNotify?.('Cleared all broadcast graphics.');
  };

  // Tournament Top Performers Handlers
  const handleTriggerTournamentBatters = () => {
    const res = broadcastService.triggerTournamentTopBatters(matchId, {
      teamRole: tournamentTeamRole,
      durationSeconds: overrideDuration,
    });
    if (res.graphic) {
      setActiveGraphic(res.graphic);
    }
    onNotify?.(res.message);
  };

  const handleTriggerTournamentBowlers = () => {
    const res = broadcastService.triggerTournamentTopBowlers(matchId, {
      teamRole: tournamentTeamRole,
      durationSeconds: overrideDuration,
    });
    if (res.graphic) {
      setActiveGraphic(res.graphic);
    }
    onNotify?.(res.message);
  };

  const handleQueueTournamentBatters = () => {
    const performers = broadcastService.getTournamentTopPerformers(matchId, tournamentTeamRole);
    broadcastService.addToQueue(matchId, {
      type: 'TOURNAMENT_TOP_2_BATTERS',
      title: `${performers.teamName} — Tournament Top 2 Batters`,
      subtitle: performers.tournamentName,
      category: 'BATTER',
      durationSeconds: overrideDuration,
      data: {
        tournamentId: performers.tournamentId,
        tournamentName: performers.tournamentName,
        teamId: performers.teamId,
        teamName: performers.teamName,
        teamLogo: performers.teamLogo,
        batters: performers.top2Batters,
        performerType: 'batters',
        sponsorId: selectedSponsor?.id,
        sponsorName: selectedSponsor?.name,
      },
    });
    onNotify?.(`Queued: ${performers.teamName} Top 2 Batters (${overrideDuration}s)`);
  };

  const handleQueueTournamentBowlers = () => {
    const performers = broadcastService.getTournamentTopPerformers(matchId, tournamentTeamRole);
    broadcastService.addToQueue(matchId, {
      type: 'TOURNAMENT_TOP_2_BOWLERS',
      title: `${performers.teamName} — Tournament Top 2 Bowlers`,
      subtitle: performers.tournamentName,
      category: 'BOWLER',
      durationSeconds: overrideDuration,
      data: {
        tournamentId: performers.tournamentId,
        tournamentName: performers.tournamentName,
        teamId: performers.teamId,
        teamName: performers.teamName,
        teamLogo: performers.teamLogo,
        bowlers: performers.top2Bowlers,
        performerType: 'bowlers',
        sponsorId: selectedSponsor?.id,
        sponsorName: selectedSponsor?.name,
      },
    });
    onNotify?.(`Queued: ${performers.teamName} Top 2 Bowlers (${overrideDuration}s)`);
  };

  const handleCueTournamentBatters = () => {
    const performers = broadcastService.getTournamentTopPerformers(matchId, tournamentTeamRole);
    broadcastService.setPreviewGraphic(matchId, {
      id: `preview_top_batters_${Date.now()}`,
      type: 'TOURNAMENT_TOP_2_BATTERS',
      title: `${performers.teamName} — Top 2 Batters`,
      subtitle: performers.tournamentName,
      category: 'BATTER',
      durationSeconds: overrideDuration,
      status: 'QUEUED',
      createdAt: Date.now(),
      data: {
        tournamentId: performers.tournamentId,
        tournamentName: performers.tournamentName,
        teamId: performers.teamId,
        teamName: performers.teamName,
        teamLogo: performers.teamLogo,
        batters: performers.top2Batters,
        performerType: 'batters',
      },
    });
    onNotify?.(`Cued into Preview: ${performers.teamName} Top 2 Batters`);
  };

  const handleCueTournamentBowlers = () => {
    const performers = broadcastService.getTournamentTopPerformers(matchId, tournamentTeamRole);
    broadcastService.setPreviewGraphic(matchId, {
      id: `preview_top_bowlers_${Date.now()}`,
      type: 'TOURNAMENT_TOP_2_BOWLERS',
      title: `${performers.teamName} — Top 2 Bowlers`,
      subtitle: performers.tournamentName,
      category: 'BOWLER',
      durationSeconds: overrideDuration,
      status: 'QUEUED',
      createdAt: Date.now(),
      data: {
        tournamentId: performers.tournamentId,
        tournamentName: performers.tournamentName,
        teamId: performers.teamId,
        teamName: performers.teamName,
        teamLogo: performers.teamLogo,
        bowlers: performers.top2Bowlers,
        performerType: 'bowlers',
      },
    });
    onNotify?.(`Cued into Preview: ${performers.teamName} Top 2 Bowlers`);
  };

  const triggerBoardOfficialGraphic = (
    type: BroadcastGraphicType,
    title: string,
    official?: BoardOfficial
  ) => {
    const data = official
      ? {
          officialId: official.officialId,
          fullName: official.fullName,
          designation: official.designation,
          officialRole: official.officialRole,
          photo: official.photo,
          bio: official.bio,
          employeeId: official.employeeId,
          startDate: official.startDate,
        }
      : {};

    triggerGraphic(type, title, data);
  };

  const queueBoardOfficialGraphic = (
    type: BroadcastGraphicType,
    title: string,
    official?: BoardOfficial
  ) => {
    const data = official
      ? {
          officialId: official.officialId,
          fullName: official.fullName,
          designation: official.designation,
          officialRole: official.officialRole,
          photo: official.photo,
          bio: official.bio,
          employeeId: official.employeeId,
          startDate: official.startDate,
        }
      : {};

    handleAddToQueue(type, title, official?.designation, data);
  };

  const handleCreateCustom = (destination: 'LIVE' | 'QUEUE') => {
    if (!customTitle.trim()) {
      onNotify?.('Please enter a graphic title.');
      return;
    }

    const data = {
      sponsorId: selectedSponsor?.id,
      sponsorName: selectedSponsor?.name,
      sponsorLogo: selectedSponsor?.logoUrl,
    };

    if (destination === 'LIVE') {
      broadcastService.setActiveGraphic(matchId, {
        type: customType,
        durationSeconds: customDuration,
        title: customTitle,
        subtitle: customSubtitle || matchState?.competitionName || 'Live Announcement',
        data,
        priority: 999,
      });
      onNotify?.(`Pushed Custom Graphic Live: ${customTitle}`);
    } else {
      broadcastService.addToQueue(matchId, {
        type: customType,
        title: customTitle,
        subtitle: customSubtitle || matchState?.competitionName || 'Live Announcement',
        durationSeconds: customDuration,
        category: 'CUSTOM',
        data,
      });
      onNotify?.(`Queued Custom Graphic: ${customTitle}`);
    }
  };

  const pendingCount = queue.filter((q) => q.status === 'PENDING').length;

  return (
    <div className="space-y-5 select-none font-sans">
      {/* ============================================================ */}
      {/* 1. MASTER CONTROL HEADER: ON-AIR vs PREVIEW MONITORS */}
      {/* ============================================================ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* ON-AIR LIVE MONITOR */}
        <div className="p-4 rounded-2xl bg-slate-900 border-2 border-slate-800 shadow-xl flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between mb-3 border-b border-slate-800/80 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="relative flex h-3 w-3">
                <span
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    activeGraphic ? 'bg-rose-400' : 'bg-emerald-400'
                  }`}
                />
                <span
                  className={`relative inline-flex rounded-full h-3 w-3 ${
                    activeGraphic ? 'bg-rose-500' : 'bg-emerald-500'
                  }`}
                />
              </span>
              <span className="text-xs font-black uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-rose-500" /> PROGRAM OUT (ON-AIR)
              </span>
            </div>

            {activeGraphic && (
              <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-mono font-black">
                <Clock className="w-3 h-3 animate-spin" />
                <span>{secondsRemaining}s REMAINING</span>
              </div>
            )}
          </div>

          <div className="min-h-[70px] flex items-center justify-between gap-4 p-3 rounded-xl bg-slate-950/80 border border-slate-800">
            <div>
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Current Broadcast Graphic
              </div>
              <div className="text-base font-black text-white flex items-center gap-2">
                <span>{activeGraphic ? activeGraphic.title || activeGraphic.type : 'DEFAULT SCOREBUG (NORMAL FEED)'}</span>
              </div>
              <div className="text-xs text-slate-400 font-mono mt-0.5">
                {activeGraphic ? `${activeGraphic.type} • Priority ${activeGraphic.priority}` : 'No manual override active'}
              </div>
            </div>

            {/* LIVE ACTION BUTTONS */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={handleSkip}
                disabled={!activeGraphic}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-xs font-bold text-slate-200 transition-all shadow-sm"
                title="Cut current graphic back to scorebug"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>Cut / Skip</span>
              </button>
              <button
                onClick={handleReplay}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition-all shadow-sm"
                title="Replay previous graphic"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay</span>
              </button>
              <button
                onClick={handleClear}
                disabled={!activeGraphic}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 disabled:opacity-30 text-xs font-bold text-rose-300 transition-all shadow-sm"
                title="Clear all active graphics"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Blackout</span>
              </button>
            </div>
          </div>
        </div>

        {/* STAGING PREVIEW MONITOR */}
        <div className="p-4 rounded-2xl bg-slate-900 border-2 border-indigo-900/40 shadow-xl flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between mb-3 border-b border-slate-800/80 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <span className="text-xs font-black uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-amber-400" /> PREVIEW STAGE (NEXT UP)
              </span>
            </div>

            {previewGraphic && (
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 border border-amber-500/30 text-amber-300">
                HOLD {previewGraphic.durationSeconds}s
              </span>
            )}
          </div>

          <div className="min-h-[70px] flex items-center justify-between gap-4 p-3 rounded-xl bg-slate-950/80 border border-slate-800">
            <div>
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Cued For Transmission
              </div>
              <div className="text-base font-black text-amber-300 flex items-center gap-2">
                <span>{previewGraphic ? previewGraphic.title : 'NO GRAPHIC CUED IN PREVIEW'}</span>
              </div>
              <div className="text-xs text-slate-400 font-mono mt-0.5">
                {previewGraphic ? `${previewGraphic.type} • Ready to Take Live` : 'Select preview on any graphic below'}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {previewGraphic && (
                <button
                  onClick={() => broadcastService.setPreviewGraphic(matchId, null)}
                  className="px-2 py-1.5 rounded-xl text-slate-400 hover:text-white bg-slate-800 text-xs font-bold"
                >
                  Clear
                </button>
              )}
              <button
                onClick={handleTakeFromPreview}
                disabled={!previewGraphic}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-30 text-xs font-black text-white transition-all shadow-lg shadow-emerald-600/30 hover:scale-105 active:scale-95"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>TAKE LIVE</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 2. STAGING QUEUE MANAGEMENT BAR & DRAWER */}
      {/* ============================================================ */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-3 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <ListOrdered className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-black text-white flex items-center gap-2">
                <span>Graphics Transmission Queue</span>
                <span className="px-2 py-0.2 rounded-full text-xs font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {pendingCount} Pending
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                Order and automate manual graphics lineup for post-wicket, strategic timeouts or innings breaks.
              </div>
            </div>
          </div>

          {/* QUEUE ACTIONS */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => handleTakeLive()}
              disabled={pendingCount === 0}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-xs font-black text-white transition-all shadow-md shadow-emerald-600/20"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>TAKE NEXT LIVE</span>
            </button>

            <button
              onClick={handleClearQueue}
              disabled={queue.length === 0}
              className="flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-bold text-slate-300 transition-all"
              title="Clear all queue items"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Queue</span>
            </button>
          </div>
        </div>

        {/* QUEUE ITEMS LIST */}
        {queue.length === 0 ? (
          <div className="p-6 text-center rounded-xl bg-slate-950/50 border border-dashed border-slate-800 text-slate-500 text-xs">
            Queue is empty. Click the <span className="font-bold text-indigo-400">+ Queue</span> button on any graphic card below to stage it here.
          </div>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {queue.map((item, index) => {
              const isPlaying = item.status === 'PLAYING';
              const isCompleted = item.status === 'COMPLETED';

              return (
                <div
                  key={item.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                    isPlaying
                      ? 'bg-rose-950/40 border-rose-600/60 shadow-md shadow-rose-950/50'
                      : isCompleted
                      ? 'bg-slate-950/40 border-slate-800 opacity-60'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-slate-800 text-slate-400 font-mono text-xs font-black flex items-center justify-center flex-shrink-0">
                      #{index + 1}
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-white truncate">{item.title}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                            isPlaying
                              ? 'bg-rose-500 text-white animate-pulse'
                              : isCompleted
                              ? 'bg-slate-800 text-slate-400'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono truncate">
                        {item.type} • {item.durationSeconds}s hold
                      </div>
                    </div>
                  </div>

                  {/* QUEUE ITEM ACTIONS */}
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      onClick={() => handleMoveQueueItem(index, 'UP')}
                      disabled={index === 0}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-20 text-slate-300"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleMoveQueueItem(index, 'DOWN')}
                      disabled={index === queue.length - 1}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-20 text-slate-300"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => broadcastService.setPreviewGraphic(matchId, item)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-amber-600/30 text-amber-300"
                      title="Cue into Preview stage"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleTakeLive(item.id)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center gap-1 shadow-sm"
                      title="Take Live Immediately"
                    >
                      <Play className="w-3 h-3 fill-white" /> Take Live
                    </button>
                    <button
                      onClick={() => handleRemoveFromQueue(item.id)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/40 text-slate-400 hover:text-rose-300"
                      title="Remove from Queue"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* 3. CONTROLS: DURATION PRESETS & SPONSOR ATTACHMENT */}
      {/* ============================================================ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* DURATION PRESET SELECTOR */}
        <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold">
          <span className="text-slate-300 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-indigo-400" /> Hold Airtime:
          </span>
          <div className="flex items-center gap-1">
            {[3, 5, 6, 8, 10, 15, 30].map((d) => (
              <button
                key={d}
                onClick={() => setOverrideDuration(d)}
                className={`px-2.5 py-1 rounded-lg font-mono text-xs font-bold transition-all ${
                  overrideDuration === d
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-950 text-slate-400 hover:text-white'
                }`}
              >
                {d}s
              </button>
            ))}
          </div>
        </div>

        {/* SPONSOR ATTACHMENT SELECTOR */}
        <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold">
          <span className="text-slate-300 flex items-center gap-1.5">
            <DollarSign className="w-4 h-4 text-amber-400" /> Attach Sponsor:
          </span>
          <select
            value={selectedSponsorId}
            onChange={(e) => setSelectedSponsorId(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1 text-xs text-white focus:outline-none focus:border-indigo-500 font-sans max-w-[200px]"
          >
            <option value="none">No Sponsor Attachment</option>
            {sponsors.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.sponsorTier || 'General'})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 4. CATEGORY SELECTOR TABS */}
      {/* ============================================================ */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-bold">
        {[
          { id: 'ALL', label: 'All Graphics', icon: Layers },
          { id: 'TOURNAMENT', label: 'Tournament Performers', icon: Trophy },
          { id: 'SCORES', label: 'Scorebugs', icon: Tv },
          { id: 'BATTER', label: 'Batting & Milestones', icon: Award },
          { id: 'BOWLER', label: 'Bowling & Wickets', icon: Target },
          { id: 'BOUNDARIES', label: 'Boundaries & Streaks', icon: Flame },
          { id: 'EVENTS', label: 'Match Events & DRS', icon: Sparkles },
          { id: 'OFFICIALS', label: 'Board Officials', icon: Shield },
          { id: 'SPONSORS', label: 'Sponsors & Promos', icon: DollarSign },
          { id: 'CUSTOM', label: 'Custom Graphic', icon: Sliders },
        ].map((cat) => {
          const Icon = cat.icon;
          const isActive = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id as any)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all shrink-0 ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                  : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* ============================================================ */}
      {/* 5. GRAPHICS CATALOG MATRIX */}
      {/* ============================================================ */}
      {activeCategory === 'CUSTOM' ? (
        /* CUSTOM GRAPHIC CREATOR FORM */
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center gap-2 text-sm font-black text-white">
            <Sliders className="w-4 h-4 text-indigo-400" />
            <span>Create Custom Broadcast Announcement Card</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-400 mb-1 block">Graphic Template Type</label>
              <select
                value={customType}
                onChange={(e) => setCustomType(e.target.value as BroadcastGraphicType)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="CUSTOM_ALERT">CUSTOM ALERT BANNER</option>
                <option value="MATCH_PREVIEW">MATCH PREVIEW CARD</option>
                <option value="TECHNICAL_DELAY">TECHNICAL DELAY</option>
                <option value="RAIN_DELAY">RAIN DELAY</option>
                <option value="DRINKS_BREAK">DRINKS BREAK</option>
                <option value="STRATEGIC_TIMEOUT">STRATEGIC TIMEOUT</option>
                <option value="SPONSOR_SPOTLIGHT">SPONSOR SPOTLIGHT</option>
                <option value="OFFICIAL_PROFILE">BOARD OFFICIAL ANNOUNCEMENT</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-400 mb-1 block">Hold Duration (seconds)</label>
              <input
                type="number"
                min={2}
                max={60}
                value={customDuration}
                onChange={(e) => setCustomDuration(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-slate-400 mb-1 block">Headline / Title</label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g. SPECIAL GUEST ARRIVAL, INNINGS EXTENSION, POWER INTERRUPTION"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 font-bold"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-slate-400 mb-1 block">Subtitle / Description</label>
              <input
                type="text"
                value={customSubtitle}
                onChange={(e) => setCustomSubtitle(e.target.value)}
                placeholder="e.g. Honorable President arrives at the VIP pavilion for the ceremony"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              onClick={() => handleCreateCustom('QUEUE')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition-all"
            >
              <Plus className="w-4 h-4 text-indigo-400" />
              <span>Add to Queue</span>
            </button>
            <button
              onClick={() => handleCreateCustom('LIVE')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-black text-white transition-all shadow-md shadow-emerald-600/20"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Take Live Now</span>
            </button>
          </div>
        </div>
      ) : (
        /* STANDARD GRAPHIC TILES WITH TAKE LIVE, QUEUE, AND PREVIEW ACTIONS */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {/* 1. BOARD OFFICIALS CATEGORY TILES */}
          {(activeCategory === 'ALL' || activeCategory === 'OFFICIALS') && (
            <>
              {/* If real board officials exist, display personalized cards for each */}
              {boardOfficials.map((off) => {
                const offPhoto = BoardOfficialImageResolver.resolve(off);
                return (
                  <div
                    key={off.officialId}
                    className="p-3.5 rounded-2xl bg-slate-900 border border-amber-600/40 hover:border-amber-500 transition-all group flex flex-col justify-between"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <img
                        src={offPhoto}
                        alt={off.fullName}
                        className="w-10 h-10 rounded-xl object-cover border border-amber-500/40 bg-slate-950 flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold uppercase">
                          {off.officialRole}
                        </span>
                        <div className="text-xs font-black text-white truncate group-hover:text-amber-300 mt-0.5">
                          {off.fullName}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">{off.designation}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-slate-800">
                      <button
                        onClick={() =>
                          triggerBoardOfficialGraphic('OFFICIAL_PROFILE', `${off.fullName} - ${off.designation}`, off)
                        }
                        className="flex-1 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-black text-[11px] flex items-center justify-center gap-1 shadow-sm"
                        title="Broadcast official lower-third now"
                      >
                        <Play className="w-3 h-3 fill-white" /> Take Live
                      </button>
                      <button
                        onClick={() =>
                          queueBoardOfficialGraphic('OFFICIAL_PROFILE', `${off.fullName} - ${off.designation}`, off)
                        }
                        className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold"
                        title="Add to transmission queue"
                      >
                        <Plus className="w-3.5 h-3.5" /> Queue
                      </button>
                      <button
                        onClick={() =>
                          handleCueToPreview('OFFICIAL_PROFILE', `${off.fullName} - ${off.designation}`, off.officialRole, off)
                        }
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-amber-600/30 text-amber-300"
                        title="Cue into preview stage"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Official Executive Committee Group Card */}
              <div className="p-3.5 rounded-2xl bg-slate-900 border border-amber-600/40 hover:border-amber-500 transition-all flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-amber-400 mb-1">
                    <Shield className="w-4 h-4" />
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-900/60 font-black">
                      BOARD LEADERSHIP
                    </span>
                  </div>
                  <div className="text-xs font-black text-white">EXECUTIVE COMMITTEE</div>
                  <div className="text-[10px] text-slate-400">Full Board Leadership Grid</div>
                </div>
                <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-slate-800">
                  <button
                    onClick={() => triggerGraphic('OFFICIAL_EXECUTIVE_COMMITTEE', 'Executive Committee & Board Leadership')}
                    className="flex-1 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-black text-[11px] flex items-center justify-center gap-1"
                  >
                    <Play className="w-3 h-3 fill-white" /> Take Live
                  </button>
                  <button
                    onClick={() => handleAddToQueue('OFFICIAL_EXECUTIVE_COMMITTEE', 'Executive Committee & Board Leadership')}
                    className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Queue
                  </button>
                  <button
                    onClick={() => handleCueToPreview('OFFICIAL_EXECUTIVE_COMMITTEE', 'Executive Committee & Board Leadership')}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-amber-600/30 text-amber-300"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Award Presenter VIP Card */}
              <div className="p-3.5 rounded-2xl bg-slate-900 border border-amber-600/40 hover:border-amber-500 transition-all flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-amber-400 mb-1">
                    <Trophy className="w-4 h-4" />
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-900/60 font-black">
                      CEREMONY
                    </span>
                  </div>
                  <div className="text-xs font-black text-white">AWARD PRESENTER</div>
                  <div className="text-[10px] text-slate-400">Post-Match Dignitary Presenter</div>
                </div>
                <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-slate-800">
                  <button
                    onClick={() => triggerGraphic('OFFICIAL_AWARD_PRESENTER', 'Award Presenter & Honored Guest')}
                    className="flex-1 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-black text-[11px] flex items-center justify-center gap-1"
                  >
                    <Play className="w-3 h-3 fill-white" /> Take Live
                  </button>
                  <button
                    onClick={() => handleAddToQueue('OFFICIAL_AWARD_PRESENTER', 'Award Presenter & Honored Guest')}
                    className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Queue
                  </button>
                  <button
                    onClick={() => handleCueToPreview('OFFICIAL_AWARD_PRESENTER', 'Award Presenter & Honored Guest')}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-amber-600/30 text-amber-300"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}

          {/* TOURNAMENT TOP PERFORMERS (PART 1) */}
          {(activeCategory === 'ALL' || activeCategory === 'TOURNAMENT' || activeCategory === 'BATTER' || activeCategory === 'BOWLER') && (
            <>
              {/* TEAM CONTEXT CONTROLLER (IF IN TOURNAMENT TAB) */}
              {activeCategory === 'TOURNAMENT' && (
                <div className="col-span-full p-3.5 rounded-2xl bg-slate-900 border border-amber-500/30 flex flex-wrap items-center justify-between gap-3 text-xs mb-1">
                  <div className="flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-400" />
                    <span className="font-bold text-white uppercase tracking-wider">Tournament Scope:</span>
                    <span className="text-slate-400 font-mono">{matchState?.competitionName || 'Current Tournament'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 font-semibold">Target Team:</span>
                    <div className="inline-flex rounded-xl bg-slate-950 p-1 border border-slate-800">
                      <button
                        onClick={() => setTournamentTeamRole('batting')}
                        className={`px-3 py-1 rounded-lg text-xs font-black transition-all ${
                          tournamentTeamRole === 'batting'
                            ? 'bg-amber-500 text-slate-950 shadow-sm'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Batting ({matchState?.battingTeamShort || 'Batting'})
                      </button>
                      <button
                        onClick={() => setTournamentTeamRole('bowling')}
                        className={`px-3 py-1 rounded-lg text-xs font-black transition-all ${
                          tournamentTeamRole === 'bowling'
                            ? 'bg-emerald-500 text-slate-950 shadow-sm'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Bowling ({matchState?.bowlingTeamShort || 'Bowling'})
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* CARD 1: TOURNAMENT TOP 2 BATTERS */}
              {(activeCategory === 'ALL' || activeCategory === 'TOURNAMENT' || activeCategory === 'BATTER') && (
                <div className="p-3.5 rounded-2xl bg-amber-950/40 border border-amber-600/50 hover:border-amber-400 transition-all flex flex-col justify-between shadow-lg shadow-amber-950/20">
                  <div>
                    <div className="flex items-center justify-between text-amber-400 mb-1">
                      <div className="flex items-center gap-1.5">
                        <Trophy className="w-4 h-4" />
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-900/60 font-black">
                          TOURNAMENT LEADERS
                        </span>
                      </div>
                      <span className="text-[10px] text-amber-300 font-black">
                        {tournamentTeamRole === 'batting' ? matchState?.battingTeamShort : matchState?.bowlingTeamShort}
                      </span>
                    </div>
                    <div className="text-xs font-black text-white">TOURNAMENT TOP 2 BATTERS</div>
                    <div className="text-[10px] text-slate-400">
                      Ranked by tournament runs + actual player profile photos
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 mt-3 pt-2 border-t border-slate-800">
                    <button
                      onClick={handleTriggerTournamentBatters}
                      className="flex-1 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-black text-[11px] flex items-center justify-center gap-1 shadow-sm"
                      title="Broadcast Tournament Top 2 Batters"
                    >
                      <Play className="w-3 h-3 fill-white" /> Take Live
                    </button>
                    <button
                      onClick={handleQueueTournamentBatters}
                      className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold"
                      title="Add to transmission queue"
                    >
                      <Plus className="w-3.5 h-3.5" /> Queue
                    </button>
                    <button
                      onClick={handleCueTournamentBatters}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-amber-600/30 text-amber-300"
                      title="Cue into preview stage"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* CARD 2: TOURNAMENT TOP 2 BOWLERS */}
              {(activeCategory === 'ALL' || activeCategory === 'TOURNAMENT' || activeCategory === 'BOWLER') && (
                <div className="p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-600/50 hover:border-emerald-400 transition-all flex flex-col justify-between shadow-lg shadow-emerald-950/20">
                  <div>
                    <div className="flex items-center justify-between text-emerald-400 mb-1">
                      <div className="flex items-center gap-1.5">
                        <Target className="w-4 h-4" />
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-900/60 font-black">
                          TOURNAMENT LEADERS
                        </span>
                      </div>
                      <span className="text-[10px] text-emerald-300 font-black">
                        {tournamentTeamRole === 'bowling' ? matchState?.bowlingTeamShort : matchState?.battingTeamShort}
                      </span>
                    </div>
                    <div className="text-xs font-black text-white">TOURNAMENT TOP 2 BOWLERS</div>
                    <div className="text-[10px] text-slate-400">
                      Ranked by tournament wickets + actual player profile photos
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 mt-3 pt-2 border-t border-slate-800">
                    <button
                      onClick={handleTriggerTournamentBowlers}
                      className="flex-1 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[11px] flex items-center justify-center gap-1 shadow-sm"
                      title="Broadcast Tournament Top 2 Bowlers"
                    >
                      <Play className="w-3 h-3 fill-white" /> Take Live
                    </button>
                    <button
                      onClick={handleQueueTournamentBowlers}
                      className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold"
                      title="Add to transmission queue"
                    >
                      <Plus className="w-3.5 h-3.5" /> Queue
                    </button>
                    <button
                      onClick={handleCueTournamentBowlers}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600/30 text-emerald-300"
                      title="Cue into preview stage"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* 2. BOUNDARIES & WICKETS */}
          {(activeCategory === 'ALL' || activeCategory === 'BOUNDARIES' || activeCategory === 'BOWLER') && (
            <>
              {/* WICKET */}
              <div className="p-3.5 rounded-2xl bg-rose-950/40 border border-rose-800 hover:border-rose-600 transition-all flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-rose-400 mb-1">
                    <Flame className="w-4 h-4" />
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-rose-900/60 font-black">
                      PRIORITY 90
                    </span>
                  </div>
                  <div className="text-xs font-black text-white">WICKET BANNER</div>
                  <div className="text-[10px] text-slate-400">Dismissal Flash & Batter Out</div>
                </div>
                <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-slate-800/80">
                  <button
                    onClick={() => triggerGraphic('WICKET', 'WICKET!')}
                    className="flex-1 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black text-[11px] flex items-center justify-center gap-1"
                  >
                    <Play className="w-3 h-3 fill-white" /> Take Live
                  </button>
                  <button
                    onClick={() => handleAddToQueue('WICKET', 'WICKET!')}
                    className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Queue
                  </button>
                  <button
                    onClick={() => handleCueToPreview('WICKET', 'WICKET!')}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/30 text-rose-300"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* BOUNDARY SIX */}
              <div className="p-3.5 rounded-2xl bg-amber-950/40 border border-amber-800 hover:border-amber-600 transition-all flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-amber-400 mb-1">
                    <Sparkles className="w-4 h-4" />
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-900/60 font-black">
                      PRIORITY 70
                    </span>
                  </div>
                  <div className="text-xs font-black text-white">MAXIMUM SIX (6)</div>
                  <div className="text-[10px] text-slate-400">Over Boundary Celebration</div>
                </div>
                <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-slate-800/80">
                  <button
                    onClick={() => triggerGraphic('BOUNDARY_SIX', 'MAXIMUM! 6 RUNS')}
                    className="flex-1 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-black text-[11px] flex items-center justify-center gap-1"
                  >
                    <Play className="w-3 h-3 fill-white" /> Take Live
                  </button>
                  <button
                    onClick={() => handleAddToQueue('BOUNDARY_SIX', 'MAXIMUM! 6 RUNS')}
                    className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Queue
                  </button>
                  <button
                    onClick={() => handleCueToPreview('BOUNDARY_SIX', 'MAXIMUM! 6 RUNS')}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-amber-600/30 text-amber-300"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* BOUNDARY FOUR */}
              <div className="p-3.5 rounded-2xl bg-sky-950/40 border border-sky-800 hover:border-sky-600 transition-all flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-sky-400 mb-1">
                    <Zap className="w-4 h-4" />
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-900/60 font-black">
                      PRIORITY 60
                    </span>
                  </div>
                  <div className="text-xs font-black text-white">BOUNDARY FOUR (4)</div>
                  <div className="text-[10px] text-slate-400">Four Flash Ribbon</div>
                </div>
                <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-slate-800/80">
                  <button
                    onClick={() => triggerGraphic('BOUNDARY_FOUR', 'FOUR! BOUNDARY')}
                    className="flex-1 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-black text-[11px] flex items-center justify-center gap-1"
                  >
                    <Play className="w-3 h-3 fill-white" /> Take Live
                  </button>
                  <button
                    onClick={() => handleAddToQueue('BOUNDARY_FOUR', 'FOUR! BOUNDARY')}
                    className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Queue
                  </button>
                  <button
                    onClick={() => handleCueToPreview('BOUNDARY_FOUR', 'FOUR! BOUNDARY')}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-sky-600/30 text-sky-300"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* HAT-TRICK */}
              <div className="p-3.5 rounded-2xl bg-purple-950/40 border border-purple-800 hover:border-purple-600 transition-all flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-purple-400 mb-1">
                    <Award className="w-4 h-4" />
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-purple-900/60 font-black">
                      PRIORITY 95
                    </span>
                  </div>
                  <div className="text-xs font-black text-white">HAT-TRICK CELEBRATION</div>
                  <div className="text-[10px] text-slate-400">3 Wickets in 3 Balls</div>
                </div>
                <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-slate-800/80">
                  <button
                    onClick={() => triggerGraphic('HAT_TRICK', 'HAT-TRICK!')}
                    className="flex-1 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-black text-[11px] flex items-center justify-center gap-1"
                  >
                    <Play className="w-3 h-3 fill-white" /> Take Live
                  </button>
                  <button
                    onClick={() => handleAddToQueue('HAT_TRICK', 'HAT-TRICK!')}
                    className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Queue
                  </button>
                  <button
                    onClick={() => handleCueToPreview('HAT_TRICK', 'HAT-TRICK!')}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-purple-600/30 text-purple-300"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}

          {/* 3. BATTER MILESTONES */}
          {(activeCategory === 'ALL' || activeCategory === 'BATTER') && (
            <>
              {/* FIFTY */}
              <div className="p-3.5 rounded-2xl bg-indigo-950/40 border border-indigo-800 hover:border-indigo-600 transition-all flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-indigo-400 mb-1">
                    <Award className="w-4 h-4" />
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-900/60 font-black">
                      MILESTONE
                    </span>
                  </div>
                  <div className="text-xs font-black text-white">BATTER 50 RUNS</div>
                  <div className="text-[10px] text-slate-400">Half Century Milestone Card</div>
                </div>
                <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-slate-800/80">
                  <button
                    onClick={() => triggerGraphic('BATTER_MILESTONE', '50 RUNS MILESTONE')}
                    className="flex-1 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-black text-[11px] flex items-center justify-center gap-1"
                  >
                    <Play className="w-3 h-3 fill-white" /> Take Live
                  </button>
                  <button
                    onClick={() => handleAddToQueue('BATTER_MILESTONE', '50 RUNS MILESTONE')}
                    className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Queue
                  </button>
                  <button
                    onClick={() => handleCueToPreview('BATTER_MILESTONE', '50 RUNS MILESTONE')}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600/30 text-indigo-300"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* CENTURY */}
              <div className="p-3.5 rounded-2xl bg-amber-950/40 border border-amber-700 hover:border-amber-500 transition-all flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-amber-400 mb-1">
                    <Trophy className="w-4 h-4" />
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-900/60 font-black">
                      CENTURY
                    </span>
                  </div>
                  <div className="text-xs font-black text-white">BATTER 100 RUNS</div>
                  <div className="text-[10px] text-slate-400">Regal Century Card</div>
                </div>
                <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-slate-800/80">
                  <button
                    onClick={() => triggerGraphic('BATTER_MILESTONE', '100 RUNS CENTURY')}
                    className="flex-1 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-black text-[11px] flex items-center justify-center gap-1"
                  >
                    <Play className="w-3 h-3 fill-white" /> Take Live
                  </button>
                  <button
                    onClick={() => handleAddToQueue('BATTER_MILESTONE', '100 RUNS CENTURY')}
                    className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Queue
                  </button>
                  <button
                    onClick={() => handleCueToPreview('BATTER_MILESTONE', '100 RUNS CENTURY')}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-amber-600/30 text-amber-300"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}

          {/* 4. SCOREBUGS & BARS */}
          {(activeCategory === 'ALL' || activeCategory === 'SCORES') && (
            <>
              {/* INTL SCOREBUG */}
              <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-cyan-400 mb-1">
                    <Tv className="w-4 h-4" />
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-900/60 font-black">
                      SCOREBUG
                    </span>
                  </div>
                  <div className="text-xs font-black text-white">INTERNATIONAL MODERN</div>
                  <div className="text-[10px] text-slate-400">High Contrast World Feed Bug</div>
                </div>
                <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-slate-800">
                  <button
                    onClick={() => triggerGraphic('SCOREBUG_INTERNATIONAL_MODERN', 'International Modern Scorebug')}
                    className="flex-1 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-black text-[11px] flex items-center justify-center gap-1"
                  >
                    <Play className="w-3 h-3 fill-white" /> Take Live
                  </button>
                  <button
                    onClick={() => handleAddToQueue('SCOREBUG_INTERNATIONAL_MODERN', 'International Modern Scorebug')}
                    className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Queue
                  </button>
                  <button
                    onClick={() => handleCueToPreview('SCOREBUG_INTERNATIONAL_MODERN', 'International Modern Scorebug')}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-cyan-600/30 text-cyan-300"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* CHASE / TARGET BUG */}
              <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-amber-400 mb-1">
                    <Target className="w-4 h-4" />
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-900/60 font-black">
                      CHASE
                    </span>
                  </div>
                  <div className="text-xs font-black text-white">TARGET & RRR SCOREBUG</div>
                  <div className="text-[10px] text-slate-400">Runs needed and required run rate</div>
                </div>
                <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-slate-800">
                  <button
                    onClick={() => triggerGraphic('SCOREBUG_CHASE', 'Target Chase Scorebug')}
                    className="flex-1 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-black text-[11px] flex items-center justify-center gap-1"
                  >
                    <Play className="w-3 h-3 fill-white" /> Take Live
                  </button>
                  <button
                    onClick={() => handleAddToQueue('SCOREBUG_CHASE', 'Target Chase Scorebug')}
                    className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Queue
                  </button>
                  <button
                    onClick={() => handleCueToPreview('SCOREBUG_CHASE', 'Target Chase Scorebug')}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-amber-600/30 text-amber-300"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}

          {/* 5. MATCH EVENTS & REVIEWS */}
          {(activeCategory === 'ALL' || activeCategory === 'EVENTS') && (
            <>
              {/* DRS REVIEW */}
              <div className="p-3.5 rounded-2xl bg-slate-900 border border-rose-900/60 hover:border-rose-600 transition-all flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-rose-400 mb-1">
                    <Radio className="w-4 h-4" />
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-rose-950 text-rose-400 font-black">
                      DRS
                    </span>
                  </div>
                  <div className="text-xs font-black text-white">DECISION REVIEW PENDING</div>
                  <div className="text-[10px] text-slate-400">Third Umpire Review Screen</div>
                </div>
                <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-slate-800">
                  <button
                    onClick={() => triggerGraphic('DRS_REVIEW', 'DECISION REVIEW SYSTEM (DRS)')}
                    className="flex-1 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black text-[11px] flex items-center justify-center gap-1"
                  >
                    <Play className="w-3 h-3 fill-white" /> Take Live
                  </button>
                  <button
                    onClick={() => handleAddToQueue('DRS_REVIEW', 'DECISION REVIEW SYSTEM (DRS)')}
                    className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Queue
                  </button>
                  <button
                    onClick={() => handleCueToPreview('DRS_REVIEW', 'DECISION REVIEW SYSTEM (DRS)')}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/30 text-rose-300"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* OVER SUMMARY */}
              <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-indigo-400 mb-1">
                    <Clock className="w-4 h-4" />
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-900/60 font-black">
                      OVER END
                    </span>
                  </div>
                  <div className="text-xs font-black text-white">END OF OVER SUMMARY</div>
                  <div className="text-[10px] text-slate-400">Ball-by-ball analysis & runs</div>
                </div>
                <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-slate-800">
                  <button
                    onClick={() => triggerGraphic('OVER_SUMMARY', 'Over Summary')}
                    className="flex-1 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-black text-[11px] flex items-center justify-center gap-1"
                  >
                    <Play className="w-3 h-3 fill-white" /> Take Live
                  </button>
                  <button
                    onClick={() => handleAddToQueue('OVER_SUMMARY', 'Over Summary')}
                    className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Queue
                  </button>
                  <button
                    onClick={() => handleCueToPreview('OVER_SUMMARY', 'Over Summary')}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600/30 text-indigo-300"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}

          {/* 6. SPONSORS CATEGORY TILES */}
          {(activeCategory === 'ALL' || activeCategory === 'SPONSORS') && (
            <>
              {/* SPONSOR SPOTLIGHT */}
              <div className="p-3.5 rounded-2xl bg-slate-900 border border-amber-500/40 hover:border-amber-400 transition-all flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-amber-400 mb-1">
                    <DollarSign className="w-4 h-4" />
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-900/60 font-black">
                      COMMERCIAL
                    </span>
                  </div>
                  <div className="text-xs font-black text-white">SPONSOR SPOTLIGHT</div>
                  <div className="text-[10px] text-slate-400">Prominent Brand Takeover Card</div>
                </div>
                <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-slate-800">
                  <button
                    onClick={() => triggerGraphic('SPONSOR_SPOTLIGHT', 'Commercial Partner Spotlight')}
                    className="flex-1 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-black text-[11px] flex items-center justify-center gap-1"
                  >
                    <Play className="w-3 h-3 fill-white" /> Take Live
                  </button>
                  <button
                    onClick={() => handleAddToQueue('SPONSOR_SPOTLIGHT', 'Commercial Partner Spotlight')}
                    className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Queue
                  </button>
                  <button
                    onClick={() => handleCueToPreview('SPONSOR_SPOTLIGHT', 'Commercial Partner Spotlight')}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-amber-600/30 text-amber-300"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
