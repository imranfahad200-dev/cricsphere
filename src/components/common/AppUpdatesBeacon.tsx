import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Layers,
  Link2,
  Radio,
  Rocket,
  Sparkles,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  AppUpdateAccentHue,
  AppUpdateEntry,
  AppUpdatesFeedPayload,
  UserAccount,
} from '../../types';
import { appUpdatesService } from '../../services/appUpdatesService';

interface AppUpdatesBeaconProps {
  user: UserAccount | null;
  isImmersiveScoringMode?: boolean;
  manualOpenTrigger?: number;
  onNavigateToFeature: (entry: AppUpdateEntry) => void;
}

type TimeWindowTab = '1h' | '24h';

const AUTO_HIDE_TIMEOUT_MS = 9000;

function formatRelativeTime(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return 'Recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

function getAccentColor(hue: AppUpdateAccentHue) {
  switch (hue) {
    case 'amber':
      return 'text-amber-300 bg-amber-400/15 border-amber-300/25';
    case 'emerald':
      return 'text-emerald-300 bg-emerald-400/15 border-emerald-300/25';
    case 'rose':
      return 'text-rose-300 bg-rose-400/15 border-rose-300/25';
    case 'indigo':
      return 'text-indigo-300 bg-indigo-400/15 border-indigo-300/25';
    default:
      return 'text-cyan-300 bg-cyan-400/15 border-cyan-300/25';
  }
}

function renderCategoryIcon(entry: AppUpdateEntry) {
  switch (entry.category) {
    case 'CLUB_MIRROR':
      return <Link2 className="w-3.5 h-3.5 shrink-0" />;
    case 'RANKINGS_BOARD':
      return <Trophy className="w-3.5 h-3.5 shrink-0" />;
    case 'MATCH_UPDATE':
      return <Radio className="w-3.5 h-3.5 shrink-0" />;
    case 'TOURNAMENT':
      return <Layers className="w-3.5 h-3.5 shrink-0" />;
    case 'SYSTEM_UPGRADE':
      return <Zap className="w-3.5 h-3.5 shrink-0" />;
    default:
      return <Rocket className="w-3.5 h-3.5 shrink-0" />;
  }
}

export const AppUpdatesBeacon: React.FC<AppUpdatesBeaconProps> = ({
  user,
  isImmersiveScoringMode = false,
  manualOpenTrigger = 0,
  onNavigateToFeature,
}) => {
  const [feed, setFeed] = useState<AppUpdatesFeedPayload | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [unseenCount, setUnseenCount] = useState(0);
  const [windowTab, setWindowTab] = useState<TimeWindowTab>('24h');
  const autoHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastManualTriggerRef = useRef(0);

  const clearAutoHide = () => {
    if (autoHideTimerRef.current) {
      clearTimeout(autoHideTimerRef.current);
      autoHideTimerRef.current = null;
    }
  };

  const markFeedSeen = (targetFeed: AppUpdatesFeedPayload | null) => {
    if (!targetFeed) return;
    const ids = targetFeed.items.map((item) => item.id).filter(Boolean);
    appUpdatesService.markSeen(targetFeed.latestTimestamp, ids);
    setUnseenCount(0);
  };

  // Load initial feed and subscribe to real-time updates — strictly show ONLY for truly unseen updates
  useEffect(() => {
    let mounted = true;

    const handlePayload = (nextPayload: AppUpdatesFeedPayload) => {
      if (!mounted) return;
      setFeed(nextPayload);
      const unseenItems = appUpdatesService.getUnseenItems(nextPayload);
      setUnseenCount(unseenItems.length);
      if (unseenItems.length > 0) {
        setIsVisible(true);
        setWindowTab(nextPayload.lastHourCount > 0 ? '1h' : '24h');
      }
    };

    appUpdatesService
      .fetchUpdatesFeed()
      .then((payload) => handlePayload(payload))
      .catch(() => {});

    const disconnect = appUpdatesService.connectUpdatesStream((evt) => {
      if (evt.type === 'UPDATES_INITIAL' || evt.type === 'UPDATES_CHANGED') {
        handlePayload(evt.payload);
      }
    });

    return () => {
      mounted = false;
      disconnect();
      clearAutoHide();
    };
  }, [user?.id, user?.role]);

  // Explicit manual open from More menu
  useEffect(() => {
    if (manualOpenTrigger > 0 && manualOpenTrigger !== lastManualTriggerRef.current) {
      lastManualTriggerRef.current = manualOpenTrigger;
      clearAutoHide();
      setIsVisible(true);
      setIsOpen(true);
      appUpdatesService
        .fetchUpdatesFeed()
        .then((payload) => {
          setFeed(payload);
          setUnseenCount(appUpdatesService.getUnseenItems(payload).length);
        })
        .catch(() => {});
    }
  }, [manualOpenTrigger]);

  // Auto-hide once displayed so screen stays clean and calm until the next genuine update arrives
  useEffect(() => {
    clearAutoHide();
    if (!isVisible || isOpen || isHovering) return;

    autoHideTimerRef.current = setTimeout(() => {
      markFeedSeen(feed);
      setIsVisible(false);
    }, AUTO_HIDE_TIMEOUT_MS);

    return clearAutoHide;
  }, [isVisible, isOpen, isHovering, feed]);

  const handleDismiss = () => {
    clearAutoHide();
    markFeedSeen(feed);
    setIsOpen(false);
    setIsVisible(false);
  };

  const handleSelectFeature = (entry: AppUpdateEntry) => {
    clearAutoHide();
    markFeedSeen(feed);
    setIsOpen(false);
    setIsVisible(false);
    onNavigateToFeature(entry);
  };

  const visibleItems = useMemo(() => {
    if (!feed) return [];
    const nowMs = Date.now();
    const cutoffMs =
      windowTab === '1h' ? nowMs - 60 * 60 * 1000 : nowMs - 24 * 60 * 60 * 1000;
    return feed.items.filter((item) => {
      const ms = Date.parse(item.timestamp);
      return Number.isFinite(ms) && ms >= cutoffMs;
    });
  }, [feed, windowTab]);

  if (isImmersiveScoringMode || !feed || !isVisible) {
    return null;
  }

  const newestItem = feed.items[0];
  const badgeNumber = unseenCount > 0 ? unseenCount : feed.lastHourCount > 0 ? feed.lastHourCount : feed.lastDayCount;

  return (
    <div
      data-theme-lock="dark"
      className="fixed z-40 right-3 sm:right-5 bottom-20 lg:bottom-5 flex flex-col items-end gap-2 pointer-events-none"
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      {/* Sleek Transparent Frosted-Glass Updates Panel */}
      {isOpen && (
        <section
          role="dialog"
          aria-label="New Updates Summary"
          className="pointer-events-auto w-[min(320px,calc(100vw-24px))] max-h-[min(420px,70dvh)] flex flex-col rounded-2xl bg-slate-950/65 backdrop-blur-2xl border border-white/18 shadow-[0_18px_48px_rgba(2,6,23,0.45)] overflow-hidden text-white animate-in fade-in slide-in-from-bottom-2 duration-200"
        >
          <header className="px-3.5 py-2.5 border-b border-white/12 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              <h2 className="text-xs font-bold tracking-wide text-white truncate">
                What&apos;s New
              </h2>
            </div>

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Hide updates"
              title="Close"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/12 transition shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </header>

          {/* Minimal Segmented Time Filter */}
          <div className="px-3 pt-2.5 pb-2 grid grid-cols-2 gap-1.5 shrink-0 tabular-nums">
            <button
              type="button"
              onClick={() => setWindowTab('1h')}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition flex items-center justify-between ${
                windowTab === '1h'
                  ? 'bg-white/16 border-white/30 text-white'
                  : 'bg-white/[0.04] border-white/10 text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <span>Last 1h</span>
              <span className="font-mono font-bold text-amber-300">{feed.lastHourCount}</span>
            </button>

            <button
              type="button"
              onClick={() => setWindowTab('24h')}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition flex items-center justify-between ${
                windowTab === '24h'
                  ? 'bg-white/16 border-white/30 text-white'
                  : 'bg-white/[0.04] border-white/10 text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <span>Today 24h</span>
              <span className="font-mono font-bold text-cyan-300">{feed.lastDayCount}</span>
            </button>
          </div>

          {/* Transparent Update Rows */}
          <div className="flex-1 overflow-y-auto px-3 pb-2.5 space-y-1.5">
            {visibleItems.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5 text-center space-y-1.5">
                <p className="text-[11px] text-slate-300">
                  No new updates in the last {windowTab === '1h' ? 'hour' : '24 hours'}.
                </p>
                {windowTab === '1h' && feed.lastDayCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setWindowTab('24h')}
                    className="text-[11px] font-semibold text-cyan-300 hover:underline"
                  >
                    Show today&apos;s updates ({feed.lastDayCount})
                  </button>
                )}
              </div>
            ) : (
              visibleItems.map((item) => {
                const iconTone = getAccentColor(item.accentHue);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectFeature(item)}
                    className="w-full text-left p-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 hover:border-white/25 transition flex items-start gap-2.5 group"
                  >
                    <div
                      className={`w-7 h-7 rounded-lg border ${iconTone} flex items-center justify-center shrink-0 mt-0.5`}
                    >
                      {renderCategoryIcon(item)}
                    </div>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-white truncate">
                          {item.title}
                        </span>
                        <span className="text-[10px] text-slate-300/85 tabular-nums shrink-0 flex items-center gap-0.5">
                          <Clock className="w-2.5 h-2.5" />
                          {formatRelativeTime(item.timestamp)}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-200/85 leading-snug line-clamp-2">
                        {item.summary}
                      </p>
                      <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-cyan-300 pt-0.5">
                        <span>Open</span>
                        <ArrowRight className="w-2.5 h-2.5 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <footer className="px-3.5 py-2 border-t border-white/10 flex items-center justify-end text-[10px]">
            <button
              type="button"
              onClick={handleDismiss}
              className="font-semibold text-slate-200 hover:text-white transition"
            >
              Mark seen &amp; hide
            </button>
          </footer>
        </section>
      )}

      {/* Compact Translucent Glass Pill (Only shown briefly when genuinely NEW updates arrive) */}
      {!isOpen && newestItem && (
        <div className="pointer-events-auto flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-full bg-slate-950/38 hover:bg-slate-950/60 backdrop-blur-xl border border-white/22 shadow-[0_8px_24px_rgba(2,6,23,0.28)] transition-all duration-200 animate-in fade-in slide-in-from-bottom-2">
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="flex items-center gap-1.5 text-[11px] font-semibold text-white/95 hover:text-white whitespace-nowrap tabular-nums"
            title={newestItem.title}
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <span>{badgeNumber > 0 ? `${badgeNumber} New` : 'Updates'}</span>
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Hide updates notice"
            title="Dismiss"
            className="w-5 h-5 rounded-full flex items-center justify-center text-white/75 hover:text-white hover:bg-white/15 shrink-0 transition"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
};
