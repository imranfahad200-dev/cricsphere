import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  Tv,
  Clock,
  Layers,
  Sparkles,
  AlertCircle,
  Radio,
  XCircle,
} from 'lucide-react';
import { broadcastService } from '../../services/broadcastService';
import { LiveQueueState } from '../../types/autoGraphicsTypes';

interface LiveGraphicsQueueMonitorProps {
  matchId: string;
  onNotify?: (msg: string) => void;
  className?: string;
}

export const LiveGraphicsQueueMonitor: React.FC<LiveGraphicsQueueMonitorProps> = ({
  matchId,
  onNotify,
  className = '',
}) => {
  const [queueState, setQueueState] = useState<LiveQueueState>(() =>
    broadcastService.getLiveQueueState(matchId)
  );
  const [secondsRemaining, setSecondsRemaining] = useState<number>(0);

  useEffect(() => {
    const unsubQueue = broadcastService.subscribeToQueue(matchId, () => {
      setQueueState(broadcastService.getLiveQueueState(matchId));
    });

    const updatePlaying = () => {
      const state = broadcastService.getLiveQueueState(matchId);
      setQueueState(state);
      if (state.currentlyPlaying && state.currentlyPlaying.durationSeconds > 0) {
        const elapsed = (Date.now() - state.currentlyPlaying.startedAt) / 1000;
        const rem = Math.max(0, Math.ceil(state.currentlyPlaying.durationSeconds - elapsed));
        setSecondsRemaining(rem);
      } else {
        setSecondsRemaining(0);
      }
    };

    updatePlaying();
    const interval = setInterval(updatePlaying, 500);

    return () => {
      unsubQueue();
      clearInterval(interval);
    };
  }, [matchId]);

  const handleTogglePause = () => {
    if (queueState.isPaused) {
      broadcastService.resumeQueue(matchId);
      onNotify?.('Live Graphics Queue RESUMED');
    } else {
      broadcastService.pauseQueue(matchId);
      onNotify?.('Live Graphics Queue PAUSED');
    }
  };

  const handleSkip = () => {
    broadcastService.skipCurrentGraphic(matchId);
    onNotify?.('Current graphic skipped');
  };

  const handleReplay = () => {
    const rep = broadcastService.replayLastGraphic(matchId);
    if (rep) {
      onNotify?.(`Replaying graphic: ${rep.type}`);
    } else {
      onNotify?.('No previous graphic in history to replay');
    }
  };

  const handleReturnToScorebug = () => {
    broadcastService.returnToLiveScorebug(matchId);
    onNotify?.('Returned stream to Live Scorebug HUD');
  };

  const handleClearQueue = () => {
    broadcastService.clearQueue(matchId);
    onNotify?.('Cleared all items from broadcast queue');
  };

  const handleTakeLive = (itemId: string) => {
    const taken = broadcastService.takeLive(matchId, itemId);
    if (taken) {
      onNotify?.(`TAKE LIVE: ${taken.title}`);
    }
  };

  const handleMove = (itemId: string, direction: 'UP' | 'DOWN') => {
    broadcastService.moveQueueItem(matchId, itemId, direction);
  };

  const handleRemove = (itemId: string) => {
    broadcastService.removeFromQueue(matchId, itemId);
  };

  const handleCuePreview = (item: any) => {
    broadcastService.setPreviewGraphic(matchId, item);
    onNotify?.(`Cued into Preview: ${item.title}`);
  };

  const getPriorityBadge = (priority: number) => {
    if (priority >= 900) {
      return <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-rose-500/20 text-rose-300 border border-rose-500/40">CRITICAL</span>;
    }
    if (priority >= 700) {
      return <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/40">HIGH</span>;
    }
    if (priority >= 400) {
      return <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">NORMAL</span>;
    }
    return <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-slate-800 text-slate-400">LOW</span>;
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* 1. MASTER QUEUE HEADER & GLOBAL CONTROLS */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-xl border flex items-center justify-center ${
            queueState.isPaused
              ? 'bg-amber-500/20 border-amber-500/40 text-amber-400'
              : 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
          }`}>
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-black text-white">Live Graphics Queue & Master Engine</h3>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                queueState.isPaused
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                  : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 animate-pulse'
              }`}>
                {queueState.isPaused ? 'PAUSED' : 'AUTO RUNNING'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              {queueState.queue.length} items in line • Automatic priority-based playout
            </p>
          </div>
        </div>

        {/* Master Control Buttons */}
        <div className="flex items-center flex-wrap gap-1.5">
          <button
            onClick={handleTogglePause}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition-all shadow-sm ${
              queueState.isPaused
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                : 'bg-amber-600 hover:bg-amber-500 text-white'
            }`}
          >
            {queueState.isPaused ? <Play className="w-3.5 h-3.5 fill-white" /> : <Pause className="w-3.5 h-3.5 fill-white" />}
            <span>{queueState.isPaused ? 'Resume Queue' : 'Pause Queue'}</span>
          </button>

          <button
            onClick={handleSkip}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition-all"
            title="Skip current playing graphic"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>Skip</span>
          </button>

          <button
            onClick={handleReplay}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition-all"
            title="Replay last graphic"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Replay</span>
          </button>

          <button
            onClick={handleReturnToScorebug}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-cyan-950 border border-cyan-800 hover:bg-cyan-900 text-xs font-black text-cyan-300 transition-all"
            title="Return broadcast overlay to clean live scorebug"
          >
            <Tv className="w-3.5 h-3.5" />
            <span>Return to Scorebug</span>
          </button>

          <button
            onClick={handleClearQueue}
            disabled={queueState.queue.length === 0}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-900/40 disabled:opacity-40 text-xs font-bold text-slate-300 hover:text-rose-300 transition-all"
            title="Clear all queue items"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2. 3-TIER STATUS GRID: CURRENTLY PLAYING | NEXT | QUEUE COUNT */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* CURRENTLY PLAYING TIER */}
        <div className="p-4 rounded-2xl bg-slate-900 border border-rose-900/50 shadow-lg relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 right-0 left-0 h-1 bg-slate-800">
            {queueState.currentlyPlaying && queueState.currentlyPlaying.durationSeconds > 0 && (
              <div
                className="h-full bg-rose-500 transition-all duration-500 ease-linear"
                style={{
                  width: `${Math.min(100, (secondsRemaining / queueState.currentlyPlaying.durationSeconds) * 100)}%`,
                }}
              />
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="flex items-center gap-1.5 text-xs font-black text-rose-400 uppercase tracking-widest">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping inline-block" />
                CURRENTLY PLAYING ON AIR
              </span>
              {queueState.currentlyPlaying && (
                <div className="flex items-center gap-2">
                  {getPriorityBadge(queueState.currentlyPlaying.priority)}
                  <span className="text-xs font-mono font-black text-white px-2 py-0.5 rounded bg-rose-950 border border-rose-800">
                    {secondsRemaining}s remaining
                  </span>
                </div>
              )}
            </div>

            {queueState.currentlyPlaying ? (
              <div className="mt-2 space-y-1">
                <h4 className="text-base font-black text-white truncate">
                  {queueState.currentlyPlaying.title}
                </h4>
                <p className="text-xs text-slate-400 font-mono truncate">
                  {queueState.currentlyPlaying.type} {queueState.currentlyPlaying.subtitle ? `• ${queueState.currentlyPlaying.subtitle}` : ''}
                </p>
              </div>
            ) : (
              <div className="mt-2 py-3 text-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                No active graphic on air. Live HUD Scorebug is active.
              </div>
            )}
          </div>

          <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-800 text-[11px] text-slate-400">
            <span>Source: <strong className="text-slate-300">Live Engine / Overlay Bus</strong></span>
            <button
              onClick={handleReturnToScorebug}
              disabled={!queueState.currentlyPlaying}
              className="text-xs text-rose-400 hover:text-rose-300 font-black flex items-center gap-1 disabled:opacity-30"
            >
              <XCircle className="w-3.5 h-3.5" /> Clear On-Air Now
            </button>
          </div>
        </div>

        {/* NEXT IN LINE TIER */}
        <div className="p-4 rounded-2xl bg-slate-900 border border-indigo-900/50 shadow-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-black text-indigo-400 uppercase tracking-widest flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                NEXT IN LINE
              </span>
              {queueState.next && getPriorityBadge(queueState.next.priority)}
            </div>

            {queueState.next ? (
              <div className="mt-2 space-y-1">
                <h4 className="text-base font-black text-white truncate">
                  {queueState.next.title}
                </h4>
                <p className="text-xs text-slate-400 font-mono truncate">
                  {queueState.next.type} • {queueState.next.durationSeconds}s duration
                </p>
              </div>
            ) : (
              <div className="mt-2 py-3 text-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                Queue is empty. Automatic sequence will trigger on next ball event.
              </div>
            )}
          </div>

          <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-800">
            <span className="text-[11px] text-slate-400">
              Autoplay: <strong className="text-slate-300">{queueState.isPaused ? 'Holding' : 'Auto After Current'}</strong>
            </span>
            {queueState.next && (
              <button
                onClick={() => handleTakeLive(queueState.next!.id)}
                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center gap-1 shadow-sm"
              >
                <Play className="w-3 h-3 fill-white" /> Take Live Immediately
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 3. QUEUED GRAPHICS LIST */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-black text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-indigo-400" />
            STAGED GRAPHICS PLAYLIST ({queueState.queue.length})
          </span>
          <span className="text-[11px] text-slate-500">
            Drag, reorder, or trigger manual override at any time
          </span>
        </div>

        {queueState.queue.length === 0 ? (
          <div className="p-8 text-center rounded-xl bg-slate-950/60 border border-dashed border-slate-800 text-slate-500 text-xs">
            The transmission queue is currently empty.
            <div className="text-[11px] text-slate-600 mt-1">
              Trigger any graphic card below or wait for automatic event playout.
            </div>
          </div>
        ) : (
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {queueState.queue.map((item, index) => {
              const isPlaying = item.status === 'PLAYING';
              return (
                <div
                  key={item.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                    isPlaying
                      ? 'bg-rose-950/40 border-rose-600/60 shadow-md shadow-rose-950/40'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-slate-800 text-slate-300 font-mono text-xs font-black flex items-center justify-center flex-shrink-0">
                      #{index + 1}
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-white truncate">{item.title}</span>
                        {getPriorityBadge(item.priority)}
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                          isPlaying ? 'bg-rose-500 text-white animate-pulse' : 'bg-slate-800 text-slate-400'
                        }`}>
                          {item.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono truncate">
                        {item.type} • {item.durationSeconds}s hold
                      </div>
                    </div>
                  </div>

                  {/* Actions per queue item */}
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      onClick={() => handleMove(item.id, 'UP')}
                      disabled={index === 0}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-20 text-slate-300"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleMove(item.id, 'DOWN')}
                      disabled={index === queueState.queue.length - 1}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-20 text-slate-300"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleCuePreview(item)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-amber-600/30 text-amber-300"
                      title="Cue into Preview monitor"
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
                      onClick={() => handleRemove(item.id)}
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
    </div>
  );
};
