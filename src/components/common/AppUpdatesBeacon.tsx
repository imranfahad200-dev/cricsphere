import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Flame,
  Layers,
  Link2,
  Radio,
  Rocket,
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

const AUTO_HIDE_TIMEOUT_MS = 14000;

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

function getAccentClasses(hue: AppUpdateAccentHue) {
  switch (hue) {
    case 'amber':
      return {
        iconBox: 'bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950',
        label: 'text-amber-300',
        hoverBorder: 'hover:border-amber-400/60',
      };
    case 'emerald':
      return {
        iconBox: 'bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950',
        label: 'text-emerald-300',
        hoverBorder: 'hover:border-emerald-400/60',
      };
    case 'rose':
      return {
        iconBox: 'bg-gradient-to-br from-rose-500 to-pink-500 text-white',
        label: 'text-rose-300',
        hoverBorder: 'hover:border-rose-400/60',
      };
    case 'indigo':
      return {
        iconBox: 'bg-gradient-to-br from-indigo-400 to-violet-500 text-white',
        label: 'text-indigo-300',
        hoverBorder: 'hover:border-indigo-400/60',
      };
    default:
      return {
        iconBox: 'bg-gradient-to-br from-cyan-400 to-sky-500 text-slate-950',
        label: 'text-cyan-300',
        hoverBorder: 'hover:border-cyan-400/60',
      };
  }
}

function renderCategoryIcon(entry: AppUpdateEntry) {
  switch (entry.category) {
    case 'CLUB_MIRROR':
      return <Link2 className="w-4 h-4 shrink-0" />;
    case 'RANKINGS_BOARD':
      return <Trophy className="w-4 h-4 shrink-0" />;
    case 'MATCH_UPDATE':
      return <Radio className="w-4 h-4 shrink-0" />;
    case 'TOURNAMENT':
      return <Layers className="w-4 h-4 shrink-0" />;
    case 'SYSTEM_UPGRADE':
      return <Zap className="w-4 h-4 shrink-0" />;
    default:
      return <Rocket className="w-4 h-4 shrink-0" />;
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
  const [windowTab, setWindowTab] = useState<TimeWindowTab>('24h');
  const autoHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastManualTriggerRef = useRef(0);

  const clearAutoHide = () => {
    if (autoHideTimerRef.current) {
      clearTimeout(autoHideTimerRef.current);
      autoHideTimerRef.current = null;
    }
  };

  // Load initial feed and subscribe to real-time WebSocket updates
  useEffect(() => {
    let mounted = true;

    const handlePayload = (nextPayload: AppUpdatesFeedPayload, forcePopup = false) => {
      if (!mounted) return;
      setFeed(nextPayload);
      const unseen = appUpdatesService.hasUnseenUpdates(nextPayload);
      if (forcePopup || unseen) {
        setIsVisible(true);
        // Default to 1h tab if updates occurred inside the last hour
        setWindowTab(nextPayload.lastHourCount > 0 ? '1h' : '24h');
      }
    };

    appUpdatesService
      .fetchUpdatesFeed()
      .then((payload) => handlePayload(payload))
      .catch(() => {});

    const disconnect = appUpdatesService.connectUpdatesStream((evt) => {
      if (evt.type === 'UPDATES_INITIAL') {
        handlePayload(evt.payload);
      } else if (evt.type === 'UPDATES_CHANGED') {
        handlePayload(evt.payload, true);
      }
    });

    return () => {
      mounted = false;
      disconnect();
      clearAutoHide();
    };
  }, [user?.id, user?.role]);

  // Allow explicit manual open from More menu
  useEffect(() => {
    if (manualOpenTrigger > 0 && manualOpenTrigger !== lastManualTriggerRef.current) {
      lastManualTriggerRef.current = manualOpenTrigger;
      clearAutoHide();
      setIsVisible(true);
      setIsOpen(true);
      appUpdatesService
        .fetchUpdatesFeed()
        .then((payload) => setFeed(payload))
        .catch(() => {});
    }
  }, [manualOpenTrigger]);

  // Smart auto-hide: attracts user attention during new updates, then tucks away cleanly
  useEffect(() => {
    clearAutoHide();
    if (!isVisible || isOpen || isHovering) return;

    autoHideTimerRef.current = setTimeout(() => {
      if (feed?.latestTimestamp) {
        appUpdatesService.markSeen(feed.latestTimestamp);
      }
      setIsVisible(false);
    }, AUTO_HIDE_TIMEOUT_MS);

    return clearAutoHide;
  }, [isVisible, isOpen, isHovering, feed?.latestTimestamp]);

  const handleDismiss = () => {
    clearAutoHide();
    if (feed?.latestTimestamp) {
      appUpdatesService.markSeen(feed.latestTimestamp);
    }
    setIsOpen(false);
    setIsVisible(false);
  };

  const handleSelectFeature = (entry: AppUpdateEntry) => {
    clearAutoHide();
    if (feed?.latestTimestamp) {
      appUpdatesService.markSeen(feed.latestTimestamp);
    }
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
  const unseenBadgeCount =
    feed.lastHourCount > 0 ? feed.lastHourCount : feed.lastDayCount;

  return (
    <div
      className="fixed z-40 right-3 sm:right-6 bottom-20 lg:bottom-6 flex flex-col items-end gap-2.5 pointer-events-none"
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      {/* Expanded Colorful Popover Drawer */}
      {isOpen && (
        <section
          role="dialog"
          aria-label="New Features and Updates Summary"
          className="pointer-events-auto w-[min(390px,calc(100vw-24px))] max-h-[min(520px,76dvh)] flex flex-col rounded-2xl bg-[#0F172A] border border-cyan-400/45 shadow-[0_24px_64px_rgba(2,6,23,0.88)] overflow-hidden text-white animate-in fade-in slide-in-from-bottom-3 duration-200"
        >
          {/* Vivid Top Spectrum Header */}
          <div className="h-1.5 w-full bg-gradient-to-r from-cyan-400 via-rose-500 to-amber-400 shrink-0" />

          <header className="px-4 py-3.5 bg-gradient-to-r from-[#0F172A] via-[#1E1B4B] to-[#064E3B]/70 border-b border-white/12 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 via-rose-500 to-cyan-400 text-slate-950 flex items-center justify-center shadow-lg shrink-0">
                <Flame className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-black text-white leading-tight truncate">
                  What&apos;s New &amp; Feature Guide
                </h2>
                <p className="text-[11px] text-cyan-200 leading-tight truncate">
                  Tap any update to open the feature directly
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Hide updates popup"
              title="Close & hide"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition shrink-0 focus-visible:outline-2 focus-visible:outline-cyan-400"
            >
              <X className="w-4 h-4" />
            </button>
          </header>

          {/* 1 Hour vs 24 Hours Summary Switcher */}
          <div className="px-4 pt-3 pb-2 bg-[#0B1120] border-b border-white/10 grid grid-cols-2 gap-2 shrink-0 tabular-nums">
            <button
              type="button"
              onClick={() => setWindowTab('1h')}
              className={`px-3 py-2.5 rounded-xl border text-left transition flex items-center justify-between gap-2 ${
                windowTab === '1h'
                  ? 'bg-gradient-to-r from-rose-500/25 to-amber-500/25 border-amber-400/70 text-white shadow-sm'
                  : 'bg-slate-900/80 border-white/10 text-slate-300 hover:text-white hover:border-white/25'
              }`}
            >
              <div>
                <span className="text-[11px] font-semibold block text-amber-200">
                  Last 1 Hour
                </span>
                <span className="text-[10px] text-slate-400 block">
                  Recent activity
                </span>
              </div>
              <span className="text-xl font-black text-amber-300">
                {feed.lastHourCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setWindowTab('24h')}
              className={`px-3 py-2.5 rounded-xl border text-left transition flex items-center justify-between gap-2 ${
                windowTab === '24h'
                  ? 'bg-gradient-to-r from-cyan-500/25 to-emerald-500/25 border-cyan-400/70 text-white shadow-sm'
                  : 'bg-slate-900/80 border-white/10 text-slate-300 hover:text-white hover:border-white/25'
              }`}
            >
              <div>
                <span className="text-[11px] font-semibold block text-cyan-200">
                  Today (24h)
                </span>
                <span className="text-[10px] text-slate-400 block">
                  Daily total
                </span>
              </div>
              <span className="text-xl font-black text-cyan-300">
                {feed.lastDayCount}
              </span>
            </button>
          </div>

          {/* Interactive Updates & Feature Pointer List */}
          <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2 bg-[#0B1120]">
            {visibleItems.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-slate-900/70 p-4 text-center space-y-2">
                <p className="text-xs font-semibold text-slate-300">
                  No updates recorded inside this {windowTab === '1h' ? 'hour' : '24-hour window'}.
                </p>
                {windowTab === '1h' && feed.lastDayCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setWindowTab('24h')}
                    className="px-3 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-xs font-bold hover:bg-cyan-500/30 transition"
                  >
                    View all {feed.lastDayCount} updates today
                  </button>
                )}
              </div>
            ) : (
              visibleItems.map((item) => {
                const accent = getAccentClasses(item.accentHue);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectFeature(item)}
                    className={`w-full text-left p-3 rounded-xl bg-slate-900/90 hover:bg-slate-800/95 border border-white/10 ${accent.hoverBorder} transition flex items-start gap-3 group focus-visible:outline-2 focus-visible:outline-cyan-400`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl ${accent.iconBox} flex items-center justify-center shrink-0 shadow-sm mt-0.5`}
                    >
                      {renderCategoryIcon(item)}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-white truncate group-hover:text-cyan-200 transition-colors">
                          {item.title}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-400 tabular-nums shrink-0 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatRelativeTime(item.timestamp)}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-snug line-clamp-2">
                        {item.summary}
                      </p>
                      <div className={`inline-flex items-center gap-1 text-[11px] font-bold ${accent.label}`}>
                        <span>Open feature</span>
                        <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <footer className="px-4 py-2.5 bg-[#0F172A] border-t border-white/10 flex items-center justify-between gap-2 text-[11px] text-slate-400 shrink-0 tabular-nums">
            <span>Auto-hides once reviewed</span>
            <button
              type="button"
              onClick={handleDismiss}
              className="font-bold text-cyan-300 hover:text-white transition whitespace-nowrap"
            >
              Mark all seen
            </button>
          </footer>
        </section>
      )}

      {/* Minimized Colorful Floating Jewel Chip + Flame Launcher Icon (Shown only on New Updates) */}
      <div className="pointer-events-auto flex items-center gap-1.5 max-w-[calc(100vw-24px)]">
        {!isOpen && newestItem && (
          <div className="flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-gradient-to-r from-[#0F172A]/95 via-[#311042]/95 to-[#064E3B]/95 backdrop-blur-md border border-amber-400/60 shadow-[0_10px_28px_rgba(244,63,94,0.32)] animate-in fade-in slide-in-from-right-3 duration-200">
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="flex items-center gap-1.5 text-[11px] font-extrabold text-white tabular-nums whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-300 rounded-full"
              title={newestItem.title}
            >
              <span className="text-amber-300">{feed.lastHourCount} / 1h</span>
              <span className="text-slate-400" aria-hidden="true">·</span>
              <span className="text-cyan-300">{feed.lastDayCount} / 24h</span>
            </button>

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Hide updates alert"
              title="Hide"
              className="w-5 h-5 rounded-full flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/15 shrink-0 transition"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Minimized Vibrant Jewel Icon (Eye-catching Flame emblem) */}
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-label="New feature updates and hourly summary"
          title="What's New & Feature Updates"
          className="relative w-9 h-9 rounded-full bg-gradient-to-br from-amber-400 via-rose-500 to-cyan-400 p-[2px] shadow-[0_8px_22px_rgba(244,63,94,0.48)] hover:scale-110 active:scale-95 transition-transform shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
        >
          <span className="w-full h-full rounded-full bg-gradient-to-br from-[#3B0764] via-[#9F1239] to-[#0F172A] flex items-center justify-center text-amber-300">
            <Flame className="w-4 h-4 fill-amber-400/35" />
          </span>

          {unseenBadgeCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-gradient-to-r from-amber-300 to-rose-500 text-slate-950 font-black text-[10px] tabular-nums flex items-center justify-center border-[1.5px] border-[#0F172A] shadow">
              {unseenBadgeCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
};
