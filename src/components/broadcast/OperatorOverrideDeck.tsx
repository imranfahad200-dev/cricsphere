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
import { BoardOfficialImageResolver } from '../../services/boardOfficialImageResolver';
import { buildMatchScorecardData } from '../../utils/broadcastScorecard';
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
  Target,
  Trophy,
  Shield,
  Plus,
  Trash2,
  Eye,
  ArrowUp,
  ArrowDown,
  Tv,
  ListOrdered,
  DollarSign,
  Sliders,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

type DeckCategory =
  | 'ALL'
  | 'EVENTS'
  | 'LEADERS'
  | 'SCOREBUGS'
  | 'OFFICIALS'
  | 'SPONSORS'
  | 'CUSTOM';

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
  const [activeCategory, setActiveCategory] = useState<DeckCategory>('ALL');
  const [scorecardInnings, setScorecardInnings] = useState<1 | 2 | undefined>(undefined);
  const [selectedSponsorId, setSelectedSponsorId] = useState<string>('none');
  const [boardOfficials, setBoardOfficials] = useState<BoardOfficial[]>([]);
  const [queueExpanded, setQueueExpanded] = useState<boolean>(false);

  // Custom Graphic Builder State
  const [customType, setCustomType] = useState<BroadcastGraphicType>('CUSTOM_ALERT');
  const [customTitle, setCustomTitle] = useState<string>('');
  const [customSubtitle, setCustomSubtitle] = useState<string>('');
  const [customDuration, setCustomDuration] = useState<number>(6);

  const sponsors: BroadcastSponsor[] = broadcastService.getMatchSponsors(matchId);
  const selectedSponsor = sponsors.find((s) => s.id === selectedSponsorId);

  useEffect(() => {
    const unsubQueue = broadcastService.subscribeToQueue(matchId, (q) => {
      setQueue(q);
      if (q.some((item) => item.status === 'PENDING')) {
        setQueueExpanded(true);
      }
    });
    const unsubPreview = broadcastService.subscribeToPreview(matchId, (p) => {
      setPreviewGraphic(p);
    });

    const checkState = () => {
      const g = broadcastService.getActiveGraphic(matchId);
      setActiveGraphic(g);
      if (g && g.durationSeconds > 0) {
        const elapsed = (Date.now() - g.startedAt) / 1000;
        setSecondsRemaining(Math.max(0, Math.ceil(g.durationSeconds - elapsed)));
      } else {
        setSecondsRemaining(0);
      }
    };

    checkState();
    const interval = setInterval(checkState, 500);

    const currentMatch = cricketEngine.getMatch(matchId);
    const resolvedBoardId =
      (matchState as any)?.boardId ||
      (currentMatch ? boardService.getBoardIdForMatch(currentMatch) : undefined);
    setBoardOfficials(resolvedBoardId ? boardService.getOfficialsByBoardId(resolvedBoardId) : []);

    return () => {
      unsubQueue();
      unsubPreview();
      clearInterval(interval);
    };
  }, [matchId, matchState]);

  const sponsorPayload = () => ({
    sponsorId: selectedSponsor?.id,
    sponsorName: selectedSponsor?.name,
    sponsorLogo: selectedSponsor?.logoUrl,
  });

  const triggerGraphic = (
    type: BroadcastGraphicType,
    label: string,
    customData?: Record<string, any>,
    durationOverride?: number
  ) => {
    const duration = durationOverride ?? overrideDuration;
    const graphic = broadcastService.setActiveGraphic(matchId, {
      type,
      durationSeconds: duration,
      title: label,
      subtitle: matchState?.competitionName || 'Live Broadcast',
      data: { ...customData, ...sponsorPayload() },
      priority: 999,
    });
    setActiveGraphic(graphic);
    onNotify?.(`ON-AIR: ${label} (${duration}s)`);
  };

  const handleAddToQueue = (
    type: BroadcastGraphicType,
    title: string,
    subtitle?: string,
    customData?: Record<string, any>,
    category?: string,
    durationOverride?: number
  ) => {
    const duration = durationOverride ?? overrideDuration;
    broadcastService.addToQueue(matchId, {
      type,
      title,
      subtitle: subtitle || matchState?.competitionName || 'Live Broadcast',
      category: category || activeCategory,
      durationSeconds: duration,
      data: { ...customData, ...sponsorPayload() },
    });
    setQueueExpanded(true);
    onNotify?.(`Queued: ${title} (${duration}s)`);
  };

  const handleCueToPreview = (
    type: BroadcastGraphicType,
    title: string,
    subtitle?: string,
    customData?: Record<string, any>,
    durationOverride?: number
  ) => {
    const duration = durationOverride ?? overrideDuration;
    const previewItem: BroadcastGraphicQueueItem = {
      id: `preview_${Date.now()}`,
      type,
      title,
      subtitle: subtitle || matchState?.competitionName || 'Live Broadcast',
      category: activeCategory,
      durationSeconds: duration,
      data: { ...customData, ...sponsorPayload() },
      createdAt: Date.now(),
      status: 'PENDING',
    };
    broadcastService.setPreviewGraphic(matchId, previewItem);
    onNotify?.(`Cued in Preview: ${title} (${duration}s)`);
  };

  const handleTakeLive = (queueItemId?: string) => {
    const taken = broadcastService.takeLive(matchId, queueItemId);
    if (taken) {
      onNotify?.(`ON-AIR: ${taken.title} (${taken.durationSeconds}s)`);
    } else {
      onNotify?.('No pending graphic in queue.');
    }
  };

  const handleTakeFromPreview = () => {
    if (!previewGraphic) return;
    triggerGraphic(
      previewGraphic.type,
      previewGraphic.title,
      previewGraphic.data,
      previewGraphic.durationSeconds
    );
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
    onNotify?.('Returned to default scorebug.');
  };

  const handleReplay = () => {
    const rep = broadcastService.replayLastGraphic(matchId);
    if (rep) {
      setActiveGraphic(rep);
      onNotify?.(`Replaying: ${rep.type}`);
    } else {
      onNotify?.('No previous graphic to replay.');
    }
  };

  const handleClear = () => {
    broadcastService.clearActiveGraphic(matchId);
    setActiveGraphic(null);
    onNotify?.('Cleared active graphic.');
  };

  const handleScorecardGraphic = (
    mode: 'FULL' | 'BATTING' | 'BOWLING',
    action: 'LIVE' | 'QUEUE' | 'PREVIEW',
    explicitInnings?: 1 | 2
  ) => {
    const chosenInnings = explicitInnings ?? scorecardInnings;
    const scorecard = buildMatchScorecardData(matchId, matchState, chosenInnings);
    const type: BroadcastGraphicType =
      mode === 'BATTING'
        ? 'BATTING_SCORECARD'
        : mode === 'BOWLING'
        ? 'BOWLING_SCORECARD'
        : 'FULL_SCORECARD';
    const innLabel = scorecard.inningsNumber === 2 ? '2nd Inn' : '1st Inn';
    const label =
      mode === 'BATTING'
        ? `${scorecard.battingTeamShort} Batting Card (${innLabel})`
        : mode === 'BOWLING'
        ? `${scorecard.bowlingTeamShort} Bowling Card (${innLabel})`
        : `${scorecard.battingTeamShort} Scorecard (${innLabel})`;
    const subtitle = `${scorecard.battingTeamShort} ${scorecard.totalRuns}/${scorecard.wickets} (${scorecard.overs} ov)`;
    const duration = mode === 'FULL' ? 20 : 10;
    const data = {
      scorecard,
      inningsNumber: scorecard.inningsNumber,
      flipPhaseSeconds: 10,
    };

    if (action === 'LIVE') {
      if (mode === 'FULL') {
        const g = broadcastService.playInningsFlipScorecard(matchId, scorecard.inningsNumber as 1 | 2, {
          source: 'MANUAL_OPERATOR',
          flipPhaseSeconds: 10,
        });
        setActiveGraphic(g);
        onNotify?.(`ON-AIR: ${label} — 10s Batting ⇄ 10s Bowling`);
      } else {
        triggerGraphic(type, label, data, duration);
      }
    } else if (action === 'QUEUE') {
      handleAddToQueue(type, label, subtitle, data, 'LEADERS', duration);
    } else {
      handleCueToPreview(type, label, subtitle, data, duration);
    }
  };

  const handleCreateCustom = (destination: 'LIVE' | 'QUEUE') => {
    if (!customTitle.trim()) {
      onNotify?.('Please enter a graphic headline.');
      return;
    }
    const subtitle = customSubtitle || matchState?.competitionName || 'Live Announcement';
    if (destination === 'LIVE') {
      broadcastService.setActiveGraphic(matchId, {
        type: customType,
        durationSeconds: customDuration,
        title: customTitle,
        subtitle,
        data: sponsorPayload(),
        priority: 999,
      });
      onNotify?.(`ON-AIR Custom: ${customTitle}`);
    } else {
      broadcastService.addToQueue(matchId, {
        type: customType,
        title: customTitle,
        subtitle,
        durationSeconds: customDuration,
        category: 'CUSTOM',
        data: sponsorPayload(),
      });
      setQueueExpanded(true);
      onNotify?.(`Queued Custom: ${customTitle}`);
    }
  };

  const pendingCount = queue.filter((q) => q.status === 'PENDING').length;

  const renderTile = (cfg: {
    key: string;
    title: string;
    subtitle: string;
    badge: string;
    icon: React.ComponentType<{ className?: string }>;
    borderClass: string;
    accentClass: string;
    badgeClass: string;
    btnClass: string;
    onLive: () => void;
    onQueue: () => void;
    onPreview: () => void;
  }) => {
    const Icon = cfg.icon;
    return (
      <div
        key={cfg.key}
        className={`p-3 rounded-xl bg-[var(--cs-surface-inset)] border ${cfg.borderClass} transition-all flex flex-col justify-between gap-2.5`}
      >
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-1">
            <Icon className={`w-4 h-4 shrink-0 ${cfg.accentClass}`} />
            <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-black uppercase ${cfg.badgeClass}`}>
              {cfg.badge}
            </span>
          </div>
          <div className="text-xs font-black text-[var(--cs-text)] leading-tight">{cfg.title}</div>
          <div className="text-[10px] text-[var(--cs-text-muted)] mt-0.5 leading-tight">{cfg.subtitle}</div>
        </div>
        <div className="flex items-center gap-1 pt-2 border-t border-[var(--cs-border)]">
          <button
            onClick={cfg.onLive}
            className={`flex-1 py-1.5 rounded-lg text-white font-black text-[10px] flex items-center justify-center gap-1 transition ${cfg.btnClass}`}
          >
            <Play className="w-3 h-3 fill-white" /> Live
          </button>
          <button
            onClick={cfg.onQueue}
            className="px-2 py-1.5 rounded-lg bg-[var(--cs-surface)] hover:bg-[var(--cs-surface-2)] border border-[var(--cs-border)] text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)] text-[10px] font-bold flex items-center gap-0.5"
            title="Add to queue"
          >
            <Plus className="w-3 h-3" /> Q
          </button>
          <button
            onClick={cfg.onPreview}
            className="p-1.5 rounded-lg bg-[var(--cs-surface)] hover:bg-amber-500/20 border border-[var(--cs-border)] text-amber-400"
            title="Send to preview"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  };

  const categoryTabs: { id: DeckCategory; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'ALL', label: 'All', icon: Layers },
    { id: 'EVENTS', label: 'Events & Flash', icon: Flame },
    { id: 'LEADERS', label: 'Scorecards & Milestones', icon: ListOrdered },
    { id: 'SCOREBUGS', label: 'Scorebugs', icon: Tv },
    { id: 'OFFICIALS', label: 'Officials', icon: Shield },
    { id: 'SPONSORS', label: 'Sponsors', icon: DollarSign },
    { id: 'CUSTOM', label: 'Custom', icon: Sliders },
  ];

  return (
    <div className="space-y-3.5 select-none font-sans">
      {/* 1. COMPACT ON-AIR & PREVIEW STATUS BAR */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* ON-AIR */}
        <div className="p-3 rounded-xl bg-[var(--cs-surface-inset)] border border-[var(--cs-border)] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[var(--cs-text-secondary)]">
              <span
                className={`w-2 h-2 rounded-full ${
                  activeGraphic ? 'bg-rose-500 animate-pulse' : 'bg-emerald-500'
                }`}
              />
              <span>On-Air</span>
              {activeGraphic && (
                <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 font-mono text-[9px]">
                  {secondsRemaining}s
                </span>
              )}
            </div>
            <div className="text-xs font-black text-[var(--cs-text)] truncate mt-0.5">
              {activeGraphic ? activeGraphic.title || activeGraphic.type : 'Default Scorebug'}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => handleScorecardGraphic('FULL', 'LIVE')}
              className="px-2.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-[11px] font-black text-white flex items-center gap-1 transition shadow-sm"
              title="Play transparent 3D flipping Scorecard (10s Batting → 10s Bowling)"
            >
              <ListOrdered className="w-3.5 h-3.5" /> Scorecard 20s
            </button>
            <button
              onClick={handleSkip}
              disabled={!activeGraphic}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--cs-surface)] hover:bg-[var(--cs-surface-2)] border border-[var(--cs-border)] disabled:opacity-35 text-[11px] font-bold text-[var(--cs-text)] flex items-center gap-1"
              title="Cut back to scorebug"
            >
              <SkipForward className="w-3.5 h-3.5" /> Cut
            </button>
            <button
              onClick={handleReplay}
              className="px-2 py-1.5 rounded-lg bg-[var(--cs-surface)] hover:bg-[var(--cs-surface-2)] border border-[var(--cs-border)] text-[11px] font-bold text-[var(--cs-text)]"
              title="Replay last graphic"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleClear}
              disabled={!activeGraphic}
              className="px-2 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 disabled:opacity-35 text-[11px] font-bold text-rose-400"
              title="Clear graphic"
            >
              <XCircle className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* PREVIEW STAGE */}
        <div className="p-3 rounded-xl bg-[var(--cs-surface-inset)] border border-indigo-500/35 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-400">
              <Eye className="w-3 h-3" />
              <span>Preview Stage</span>
              {previewGraphic && (
                <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 font-mono text-[9px]">
                  {previewGraphic.durationSeconds}s
                </span>
              )}
            </div>
            <div className="text-xs font-black text-[var(--cs-text)] truncate mt-0.5">
              {previewGraphic ? previewGraphic.title : 'Nothing cued'}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {previewGraphic && (
              <button
                onClick={() => broadcastService.setPreviewGraphic(matchId, null)}
                className="px-2 py-1.5 rounded-lg bg-[var(--cs-surface)] hover:bg-[var(--cs-surface-2)] border border-[var(--cs-border)] text-[11px] font-bold text-[var(--cs-text-secondary)]"
              >
                Clear
              </button>
            )}
            <button
              onClick={handleTakeFromPreview}
              disabled={!previewGraphic}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-35 text-[11px] font-black text-white flex items-center gap-1 shadow-sm"
            >
              <Play className="w-3 h-3 fill-white" /> Take Live
            </button>
          </div>
        </div>
      </div>

      {/* 2. SLIM COLLAPSIBLE QUEUE BAR */}
      <div className="rounded-xl bg-[var(--cs-surface-inset)] border border-[var(--cs-border)] overflow-hidden">
        <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setQueueExpanded((prev) => !prev)}
            className="flex items-center gap-2 text-xs font-bold text-[var(--cs-text)] hover:text-[var(--cs-accent)] transition"
          >
            <ListOrdered className="w-4 h-4 text-indigo-400" />
            <span>Queue</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-indigo-500/15 text-indigo-400 border border-indigo-500/35">
              {pendingCount}
            </span>
            {queueExpanded ? (
              <ChevronUp className="w-3.5 h-3.5 text-[var(--cs-text-muted)]" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-[var(--cs-text-muted)]" />
            )}
          </button>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => handleTakeLive()}
              disabled={pendingCount === 0}
              className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-35 text-[11px] font-black text-white flex items-center gap-1"
            >
              <Play className="w-3 h-3 fill-white" /> Next Live
            </button>
            <button
              onClick={() => {
                broadcastService.clearQueue(matchId);
                onNotify?.('Queue cleared.');
              }}
              disabled={queue.length === 0}
              className="p-1.5 rounded-lg bg-[var(--cs-surface)] hover:bg-[var(--cs-surface-2)] border border-[var(--cs-border)] disabled:opacity-35 text-[var(--cs-text-secondary)]"
              title="Clear queue"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {queueExpanded && (
          <div className="px-3 pb-3 border-t border-[var(--cs-border)] pt-2">
            {queue.length === 0 ? (
              <div className="text-[11px] text-[var(--cs-text-muted)] text-center py-2">
                Queue is empty. Tap <strong>+ Q</strong> on any graphic card below to stage it.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                {queue.map((item, index) => (
                  <div
                    key={item.id}
                    className={`p-2 rounded-lg border flex items-center justify-between gap-2 text-xs ${
                      item.status === 'PLAYING'
                        ? 'bg-rose-500/15 border-rose-500/50'
                        : item.status === 'COMPLETED'
                        ? 'bg-[var(--cs-surface)] border-[var(--cs-border)] opacity-60'
                        : 'bg-[var(--cs-surface)] border-[var(--cs-border)]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[10px] font-mono text-[var(--cs-text-muted)] w-5 shrink-0">#{index + 1}</span>
                      <div className="min-w-0">
                        <div className="font-bold text-[var(--cs-text)] truncate">{item.title}</div>
                        <div className="text-[10px] text-[var(--cs-text-muted)] font-mono truncate">
                          {item.durationSeconds}s · {item.status}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => handleMoveQueueItem(index, 'UP')}
                        disabled={index === 0}
                        className="p-1 rounded bg-[var(--cs-surface-2)] hover:bg-[var(--cs-border)] disabled:opacity-25 text-[var(--cs-text)]"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => handleMoveQueueItem(index, 'DOWN')}
                        disabled={index === queue.length - 1}
                        className="p-1 rounded bg-[var(--cs-surface-2)] hover:bg-[var(--cs-border)] disabled:opacity-25 text-[var(--cs-text)]"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => broadcastService.setPreviewGraphic(matchId, item)}
                        className="p-1 rounded bg-[var(--cs-surface-2)] hover:bg-amber-500/20 text-amber-400"
                        title="Preview"
                      >
                        <Eye className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => handleTakeLive(item.id)}
                        className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black"
                      >
                        Live
                      </button>
                      <button
                        onClick={() => broadcastService.removeFromQueue(matchId, item.id)}
                        className="p-1 rounded bg-[var(--cs-surface-2)] hover:bg-rose-500/20 text-[var(--cs-text-secondary)] hover:text-rose-400"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. UNIFIED TIMING & SPONSOR BAR */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 p-2.5 rounded-xl bg-[var(--cs-surface-inset)] border border-[var(--cs-border)] text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[var(--cs-text-secondary)] font-semibold flex items-center gap-1 mr-1">
            <Clock className="w-3.5 h-3.5 text-indigo-400" /> Duration:
          </span>
          {[3, 5, 6, 8, 10, 15, 30].map((d) => (
            <button
              key={d}
              onClick={() => setOverrideDuration(d)}
              className={`px-2 py-1 rounded-md font-mono text-[11px] font-bold transition ${
                overrideDuration === d
                  ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-ink)]'
                  : 'bg-[var(--cs-surface)] text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)] border border-[var(--cs-border)]'
              }`}
            >
              {d}s
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[var(--cs-text-secondary)] font-semibold flex items-center gap-1">
            <DollarSign className="w-3.5 h-3.5 text-amber-400" /> Sponsor:
          </span>
          <select
            value={selectedSponsorId}
            onChange={(e) => setSelectedSponsorId(e.target.value)}
            className="bg-[var(--cs-surface)] border border-[var(--cs-border-strong)] rounded-lg px-2.5 py-1 text-[11px] text-[var(--cs-text)] focus:outline-none focus:border-[var(--cs-accent)] max-w-[180px]"
          >
            <option value="none">None</option>
            {sponsors.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4. STREAMLINED 7 CATEGORY TABS (down from 10 overlapping tabs) */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 text-xs font-bold">
        {categoryTabs.map((cat) => {
          const Icon = cat.icon;
          const isActive = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition shrink-0 whitespace-nowrap ${
                isActive
                  ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-ink)] shadow-sm'
                  : 'bg-[var(--cs-surface-inset)] border border-[var(--cs-border)] text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)] hover:bg-[var(--cs-surface-2)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* 5. GRAPHIC TILES OR CUSTOM CREATOR */}
      {activeCategory === 'CUSTOM' ? (
        <div className="p-4 rounded-xl bg-[var(--cs-surface-inset)] border border-[var(--cs-border)] space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-[var(--cs-text-secondary)] mb-1 block">Card Type</label>
              <select
                value={customType}
                onChange={(e) => setCustomType(e.target.value as BroadcastGraphicType)}
                className="w-full bg-[var(--cs-surface)] border border-[var(--cs-border-strong)] rounded-xl px-3 py-2 text-xs text-[var(--cs-text)]"
              >
                <option value="CUSTOM_ALERT">Custom Alert Banner</option>
                <option value="MATCH_PREVIEW">Match Preview Card</option>
                <option value="RAIN_DELAY">Rain Delay</option>
                <option value="DRINKS_BREAK">Drinks Break</option>
                <option value="STRATEGIC_TIMEOUT">Strategic Timeout</option>
                <option value="TECHNICAL_DELAY">Technical Delay</option>
                <option value="SPONSOR_SPOTLIGHT">Sponsor Spotlight</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-[var(--cs-text-secondary)] mb-1 block">Duration (seconds)</label>
              <input
                type="number"
                min={2}
                max={60}
                value={customDuration}
                onChange={(e) => setCustomDuration(Number(e.target.value))}
                className="w-full bg-[var(--cs-surface)] border border-[var(--cs-border-strong)] rounded-xl px-3 py-2 text-xs text-[var(--cs-text)] font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold text-[var(--cs-text-secondary)] mb-1 block">Headline</label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g. Drinks Break, Special Guest Arrival"
                className="w-full bg-[var(--cs-surface)] border border-[var(--cs-border-strong)] rounded-xl px-3 py-2 text-xs text-[var(--cs-text)] font-bold"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold text-[var(--cs-text-secondary)] mb-1 block">Subtitle</label>
              <input
                type="text"
                value={customSubtitle}
                onChange={(e) => setCustomSubtitle(e.target.value)}
                placeholder="Optional short message"
                className="w-full bg-[var(--cs-surface)] border border-[var(--cs-border-strong)] rounded-xl px-3 py-2 text-xs text-[var(--cs-text)]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--cs-border)]">
            <button
              onClick={() => handleCreateCustom('QUEUE')}
              className="px-3.5 py-2 rounded-xl bg-[var(--cs-surface)] hover:bg-[var(--cs-surface-2)] border border-[var(--cs-border-strong)] text-xs font-bold text-[var(--cs-text)] flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5 text-indigo-400" /> Add to Queue
            </button>
            <button
              onClick={() => handleCreateCustom('LIVE')}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-black text-white flex items-center gap-1"
            >
              <Play className="w-3.5 h-3.5 fill-white" /> Take Live Now
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {activeCategory === 'LEADERS' && (
            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--cs-surface-inset)] border border-cyan-500/35 text-xs">
              <span className="font-bold text-cyan-300 flex items-center gap-1.5">
                <ListOrdered className="w-3.5 h-3.5" /> Flip Scorecard Innings (10s Bat ⇄ 10s Bowl)
              </span>
              <div className="inline-flex rounded-lg bg-[var(--cs-surface)] p-0.5 border border-[var(--cs-border)]">
                {([
                  { id: undefined, label: 'Auto' },
                  { id: 1 as const, label: '1st Inn' },
                  { id: 2 as const, label: '2nd Inn' },
                ]).map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setScorecardInnings(opt.id)}
                    className={`px-3 py-1 rounded-md text-[11px] font-bold transition ${
                      scorecardInnings === opt.id
                        ? 'bg-cyan-600 text-white'
                        : 'text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5">
            {/* EVENTS & FLASH */}
            {(activeCategory === 'ALL' || activeCategory === 'EVENTS') && (
              <>
                {renderTile({
                  key: 'wicket',
                  title: 'WICKET!',
                  subtitle: 'Dismissal flash',
                  badge: 'Flash',
                  icon: Flame,
                  borderClass: 'border-rose-700/70 hover:border-rose-500',
                  accentClass: 'text-rose-400',
                  badgeClass: 'bg-rose-900/60 text-rose-200',
                  btnClass: 'bg-rose-600 hover:bg-rose-500',
                  onLive: () => triggerGraphic('WICKET', 'WICKET!'),
                  onQueue: () => handleAddToQueue('WICKET', 'WICKET!'),
                  onPreview: () => handleCueToPreview('WICKET', 'WICKET!'),
                })}
                {renderTile({
                  key: 'six',
                  title: 'MAXIMUM (6)',
                  subtitle: 'Six celebration',
                  badge: 'Flash',
                  icon: Sparkles,
                  borderClass: 'border-amber-700/70 hover:border-amber-500',
                  accentClass: 'text-amber-400',
                  badgeClass: 'bg-amber-900/60 text-amber-200',
                  btnClass: 'bg-amber-600 hover:bg-amber-500',
                  onLive: () => triggerGraphic('BOUNDARY_SIX', 'MAXIMUM! 6 RUNS'),
                  onQueue: () => handleAddToQueue('BOUNDARY_SIX', 'MAXIMUM! 6 RUNS'),
                  onPreview: () => handleCueToPreview('BOUNDARY_SIX', 'MAXIMUM! 6 RUNS'),
                })}
                {renderTile({
                  key: 'four',
                  title: 'BOUNDARY (4)',
                  subtitle: 'Four flash ribbon',
                  badge: 'Flash',
                  icon: Zap,
                  borderClass: 'border-sky-700/70 hover:border-sky-500',
                  accentClass: 'text-sky-400',
                  badgeClass: 'bg-sky-900/60 text-sky-200',
                  btnClass: 'bg-sky-600 hover:bg-sky-500',
                  onLive: () => triggerGraphic('BOUNDARY_FOUR', 'FOUR! BOUNDARY'),
                  onQueue: () => handleAddToQueue('BOUNDARY_FOUR', 'FOUR! BOUNDARY'),
                  onPreview: () => handleCueToPreview('BOUNDARY_FOUR', 'FOUR! BOUNDARY'),
                })}
                {renderTile({
                  key: 'hat_trick',
                  title: 'HAT-TRICK',
                  subtitle: '3 wickets in 3 balls',
                  badge: 'Special',
                  icon: Award,
                  borderClass: 'border-purple-700/70 hover:border-purple-500',
                  accentClass: 'text-purple-400',
                  badgeClass: 'bg-purple-900/60 text-purple-200',
                  btnClass: 'bg-purple-600 hover:bg-purple-500',
                  onLive: () => triggerGraphic('HAT_TRICK', 'HAT-TRICK!'),
                  onQueue: () => handleAddToQueue('HAT_TRICK', 'HAT-TRICK!'),
                  onPreview: () => handleCueToPreview('HAT_TRICK', 'HAT-TRICK!'),
                })}
                {renderTile({
                  key: 'drs',
                  title: 'DRS REVIEW',
                  subtitle: 'Third umpire check',
                  badge: 'Review',
                  icon: Radio,
                  borderClass: 'border-rose-800/70 hover:border-rose-500',
                  accentClass: 'text-rose-400',
                  badgeClass: 'bg-rose-950 text-rose-300',
                  btnClass: 'bg-rose-600 hover:bg-rose-500',
                  onLive: () => triggerGraphic('DRS_REVIEW', 'DECISION REVIEW (DRS)'),
                  onQueue: () => handleAddToQueue('DRS_REVIEW', 'DECISION REVIEW (DRS)'),
                  onPreview: () => handleCueToPreview('DRS_REVIEW', 'DECISION REVIEW (DRS)'),
                })}
                {renderTile({
                  key: 'over_summary',
                  title: 'OVER SUMMARY',
                  subtitle: 'End-of-over recap',
                  badge: 'Over',
                  icon: Clock,
                  borderClass: 'border-indigo-700/70 hover:border-indigo-500',
                  accentClass: 'text-indigo-400',
                  badgeClass: 'bg-indigo-900/60 text-indigo-200',
                  btnClass: 'bg-indigo-600 hover:bg-indigo-500',
                  onLive: () => triggerGraphic('OVER_SUMMARY', 'Over Summary'),
                  onQueue: () => handleAddToQueue('OVER_SUMMARY', 'Over Summary'),
                  onPreview: () => handleCueToPreview('OVER_SUMMARY', 'Over Summary'),
                })}
              </>
            )}

            {/* LEADERS & MILESTONES */}
            {(activeCategory === 'ALL' || activeCategory === 'LEADERS') && (
              <>
                {renderTile({
                  key: 'fifty',
                  title: '50 RUNS',
                  subtitle: 'Half-century card',
                  badge: 'Milestone',
                  icon: Award,
                  borderClass: 'border-indigo-700/70 hover:border-indigo-500',
                  accentClass: 'text-indigo-400',
                  badgeClass: 'bg-indigo-900/60 text-indigo-200',
                  btnClass: 'bg-indigo-600 hover:bg-indigo-500',
                  onLive: () => triggerGraphic('BATTER_50', '50 RUNS MILESTONE'),
                  onQueue: () => handleAddToQueue('BATTER_50', '50 RUNS MILESTONE'),
                  onPreview: () => handleCueToPreview('BATTER_50', '50 RUNS MILESTONE'),
                })}
                {renderTile({
                  key: 'century',
                  title: '100 RUNS',
                  subtitle: 'Century celebration',
                  badge: 'Century',
                  icon: Trophy,
                  borderClass: 'border-amber-700/70 hover:border-amber-500',
                  accentClass: 'text-amber-400',
                  badgeClass: 'bg-amber-900/60 text-amber-200',
                  btnClass: 'bg-amber-600 hover:bg-amber-500',
                  onLive: () => triggerGraphic('BATTER_100', '100 RUNS CENTURY'),
                  onQueue: () => handleAddToQueue('BATTER_100', '100 RUNS CENTURY'),
                  onPreview: () => handleCueToPreview('BATTER_100', '100 RUNS CENTURY'),
                })}
                {renderTile({
                  key: 'full_scorecard',
                  title: 'FLIP SCORECARD',
                  subtitle: '10s Bat ⇄ 10s Bowl (20s)',
                  badge: '20s Auto',
                  icon: ListOrdered,
                  borderClass: 'border-cyan-500/70 hover:border-cyan-300',
                  accentClass: 'text-cyan-300',
                  badgeClass: 'bg-cyan-900/60 text-cyan-200',
                  btnClass: 'bg-cyan-600 hover:bg-cyan-500',
                  onLive: () => handleScorecardGraphic('FULL', 'LIVE'),
                  onQueue: () => handleScorecardGraphic('FULL', 'QUEUE'),
                  onPreview: () => handleScorecardGraphic('FULL', 'PREVIEW'),
                })}
                {renderTile({
                  key: 'batting_scorecard',
                  title: 'BATTING CARD',
                  subtitle: 'Transparent 10s card',
                  badge: '10s',
                  icon: Trophy,
                  borderClass: 'border-amber-600/60 hover:border-amber-400',
                  accentClass: 'text-amber-400',
                  badgeClass: 'bg-amber-900/60 text-amber-200',
                  btnClass: 'bg-amber-600 hover:bg-amber-500',
                  onLive: () => handleScorecardGraphic('BATTING', 'LIVE'),
                  onQueue: () => handleScorecardGraphic('BATTING', 'QUEUE'),
                  onPreview: () => handleScorecardGraphic('BATTING', 'PREVIEW'),
                })}
                {renderTile({
                  key: 'bowling_scorecard',
                  title: 'BOWLING CARD',
                  subtitle: 'Transparent 10s card',
                  badge: '10s',
                  icon: Target,
                  borderClass: 'border-emerald-600/60 hover:border-emerald-400',
                  accentClass: 'text-emerald-400',
                  badgeClass: 'bg-emerald-900/60 text-emerald-200',
                  btnClass: 'bg-emerald-600 hover:bg-emerald-500',
                  onLive: () => handleScorecardGraphic('BOWLING', 'LIVE'),
                  onQueue: () => handleScorecardGraphic('BOWLING', 'QUEUE'),
                  onPreview: () => handleScorecardGraphic('BOWLING', 'PREVIEW'),
                })}
              </>
            )}

            {/* SCOREBUGS */}
            {(activeCategory === 'ALL' || activeCategory === 'SCOREBUGS') && (
              <>
                {renderTile({
                  key: 'intl_bug',
                  title: 'INTL SCOREBUG',
                  subtitle: 'Modern world feed',
                  badge: 'Bug',
                  icon: Tv,
                  borderClass: 'border-cyan-700/70 hover:border-cyan-500',
                  accentClass: 'text-cyan-400',
                  badgeClass: 'bg-cyan-900/60 text-cyan-200',
                  btnClass: 'bg-cyan-600 hover:bg-cyan-500',
                  onLive: () => triggerGraphic('SCOREBUG_INTERNATIONAL_MODERN', 'International Modern Scorebug'),
                  onQueue: () => handleAddToQueue('SCOREBUG_INTERNATIONAL_MODERN', 'International Modern Scorebug'),
                  onPreview: () => handleCueToPreview('SCOREBUG_INTERNATIONAL_MODERN', 'International Modern Scorebug'),
                })}
                {renderTile({
                  key: 'chase_bug',
                  title: 'TARGET & RRR',
                  subtitle: 'Chase equation bug',
                  badge: 'Chase',
                  icon: Target,
                  borderClass: 'border-amber-700/70 hover:border-amber-500',
                  accentClass: 'text-amber-400',
                  badgeClass: 'bg-amber-900/60 text-amber-200',
                  btnClass: 'bg-amber-600 hover:bg-amber-500',
                  onLive: () => triggerGraphic('SCOREBUG_CHASE', 'Target Chase Scorebug'),
                  onQueue: () => handleAddToQueue('SCOREBUG_CHASE', 'Target Chase Scorebug'),
                  onPreview: () => handleCueToPreview('SCOREBUG_CHASE', 'Target Chase Scorebug'),
                })}
                {renderTile({
                  key: 'versus_card',
                  title: 'MATCHUP VERSUS',
                  subtitle: 'League intro card',
                  badge: 'Versus',
                  icon: Layers,
                  borderClass: 'border-emerald-700/70 hover:border-emerald-500',
                  accentClass: 'text-emerald-400',
                  badgeClass: 'bg-emerald-900/60 text-emerald-200',
                  btnClass: 'bg-emerald-600 hover:bg-emerald-500',
                  onLive: () => triggerGraphic('MATCHUP_VERSUS_LEAGUE', 'Matchup Versus Card'),
                  onQueue: () => handleAddToQueue('MATCHUP_VERSUS_LEAGUE', 'Matchup Versus Card'),
                  onPreview: () => handleCueToPreview('MATCHUP_VERSUS_LEAGUE', 'Matchup Versus Card'),
                })}
                {renderTile({
                  key: 'squad_lineup',
                  title: 'PLAYING XI / SQUAD',
                  subtitle: 'Both teams lineup',
                  badge: 'Squad',
                  icon: Shield,
                  borderClass: 'border-emerald-600/70 hover:border-emerald-400',
                  accentClass: 'text-emerald-400',
                  badgeClass: 'bg-emerald-900/60 text-emerald-200',
                  btnClass: 'bg-emerald-600 hover:bg-emerald-500',
                  onLive: () => triggerGraphic('PLAYING_XI', 'Playing XI Squad'),
                  onQueue: () => handleAddToQueue('PLAYING_XI', 'Playing XI Squad'),
                  onPreview: () => handleCueToPreview('PLAYING_XI', 'Playing XI Squad'),
                })}
                {renderTile({
                  key: 'player_records',
                  title: 'PLAYER RECORDS',
                  subtitle: 'Live stats spotlight',
                  badge: 'Stats',
                  icon: Award,
                  borderClass: 'border-indigo-600/70 hover:border-indigo-400',
                  accentClass: 'text-indigo-400',
                  badgeClass: 'bg-indigo-900/60 text-indigo-200',
                  btnClass: 'bg-indigo-600 hover:bg-indigo-500',
                  onLive: () => triggerGraphic('PLAYER_STATISTICS', 'Player Records & Stats'),
                  onQueue: () => handleAddToQueue('PLAYER_STATISTICS', 'Player Records & Stats'),
                  onPreview: () => handleCueToPreview('PLAYER_STATISTICS', 'Player Records & Stats'),
                })}
                {renderTile({
                  key: 'app_brand_showcase',
                  title: 'APP BRANDING',
                  subtitle: 'CricSphere 3D bumper',
                  badge: 'Platform',
                  icon: Layers,
                  borderClass: 'border-cyan-500/70 hover:border-cyan-300',
                  accentClass: 'text-cyan-300',
                  badgeClass: 'bg-cyan-900/60 text-cyan-200',
                  btnClass: 'bg-cyan-600 hover:bg-cyan-500',
                  onLive: () => triggerGraphic('APP_BRAND_SHOWCASE', 'CricSphere App Showcase'),
                  onQueue: () => handleAddToQueue('APP_BRAND_SHOWCASE', 'CricSphere App Showcase'),
                  onPreview: () => handleCueToPreview('APP_BRAND_SHOWCASE', 'CricSphere App Showcase'),
                })}
              </>
            )}

            {/* OFFICIALS */}
            {(activeCategory === 'ALL' || activeCategory === 'OFFICIALS') && (
              <>
                {boardOfficials.map((off) => {
                  const offPhoto = BoardOfficialImageResolver.resolve(off);
                  const data = {
                    officialId: off.officialId,
                    fullName: off.fullName,
                    designation: off.designation,
                    officialRole: off.officialRole,
                    photo: off.photo,
                    bio: off.bio,
                  };
                  return (
                    <div
                      key={off.officialId}
                      className="p-3 rounded-xl bg-[var(--cs-surface-inset)] border border-amber-500/40 hover:border-amber-400 flex flex-col justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={offPhoto}
                          alt={off.fullName}
                          className="w-8 h-8 rounded-lg object-cover border border-amber-500/40 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-[11px] font-black text-[var(--cs-text)] truncate">{off.fullName}</div>
                          <div className="text-[10px] text-amber-400 truncate">{off.designation}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 pt-1.5 border-t border-[var(--cs-border)]">
                        <button
                          onClick={() => triggerGraphic('OFFICIAL_PROFILE', `${off.fullName} - ${off.designation}`, data)}
                          className="flex-1 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-black text-[10px] flex items-center justify-center gap-1"
                        >
                          <Play className="w-3 h-3 fill-white" /> Live
                        </button>
                        <button
                          onClick={() => handleAddToQueue('OFFICIAL_PROFILE', `${off.fullName} - ${off.designation}`, off.designation, data)}
                          className="px-2 py-1 rounded-lg bg-[var(--cs-surface)] hover:bg-[var(--cs-surface-2)] border border-[var(--cs-border)] text-[var(--cs-text-secondary)] text-[10px] font-bold"
                        >
                          + Q
                        </button>
                        <button
                          onClick={() => handleCueToPreview('OFFICIAL_PROFILE', `${off.fullName} - ${off.designation}`, off.officialRole, data)}
                          className="p-1 rounded-lg bg-[var(--cs-surface)] hover:bg-amber-500/20 border border-[var(--cs-border)] text-amber-400"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
                {renderTile({
                  key: 'exec_committee',
                  title: 'EXEC COMMITTEE',
                  subtitle: 'Board leadership grid',
                  badge: 'Board',
                  icon: Shield,
                  borderClass: 'border-amber-600/45 hover:border-amber-400',
                  accentClass: 'text-amber-400',
                  badgeClass: 'bg-amber-900/60 text-amber-200',
                  btnClass: 'bg-amber-600 hover:bg-amber-500',
                  onLive: () => triggerGraphic('OFFICIAL_EXECUTIVE_COMMITTEE', 'Executive Committee'),
                  onQueue: () => handleAddToQueue('OFFICIAL_EXECUTIVE_COMMITTEE', 'Executive Committee'),
                  onPreview: () => handleCueToPreview('OFFICIAL_EXECUTIVE_COMMITTEE', 'Executive Committee'),
                })}
                {renderTile({
                  key: 'award_presenter',
                  title: 'AWARD PRESENTER',
                  subtitle: 'VIP ceremony card',
                  badge: 'VIP',
                  icon: Trophy,
                  borderClass: 'border-amber-600/45 hover:border-amber-400',
                  accentClass: 'text-amber-400',
                  badgeClass: 'bg-amber-900/60 text-amber-200',
                  btnClass: 'bg-amber-600 hover:bg-amber-500',
                  onLive: () => triggerGraphic('OFFICIAL_AWARD_PRESENTER', 'Award Presenter'),
                  onQueue: () => handleAddToQueue('OFFICIAL_AWARD_PRESENTER', 'Award Presenter'),
                  onPreview: () => handleCueToPreview('OFFICIAL_AWARD_PRESENTER', 'Award Presenter'),
                })}
              </>
            )}

            {/* SPONSORS */}
            {(activeCategory === 'ALL' || activeCategory === 'SPONSORS') &&
              renderTile({
                key: 'sponsor_card',
                title: 'SPONSOR CARD',
                subtitle: 'Brand spotlight',
                badge: 'Ad',
                icon: DollarSign,
                borderClass: 'border-amber-500/50 hover:border-amber-400',
                accentClass: 'text-amber-400',
                badgeClass: 'bg-amber-900/60 text-amber-200',
                btnClass: 'bg-amber-600 hover:bg-amber-500',
                onLive: () => triggerGraphic('SPONSOR_SPOTLIGHT', 'Commercial Partner Card'),
                onQueue: () => handleAddToQueue('SPONSOR_SPOTLIGHT', 'Commercial Partner Card'),
                onPreview: () => handleCueToPreview('SPONSOR_SPOTLIGHT', 'Commercial Partner Card'),
              })}
          </div>
        </div>
      )}
    </div>
  );
};
