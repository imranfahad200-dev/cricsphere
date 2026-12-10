import React, { useState } from 'react';
import { Eye, Users, UserCheck, Clock, RefreshCw, MapPin, ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react';
import { BoardReachResponse } from '../services/boardService';

interface BoardReachCardProps {
  boardName: string;
  reach: BoardReachResponse | null;
  loading?: boolean;
  isAppAdmin: boolean;
  onRefresh?: () => void;
}

function formatRelativeTime(iso?: string | null): string {
  if (!iso) return 'Just now';
  const diffMs = Date.now() - new Date(iso).getTime();
  if (isNaN(diffMs) || diffMs < 60000) return 'Just now';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export const BoardReachCard: React.FC<BoardReachCardProps> = ({
  boardName,
  reach,
  loading = false,
  isAppAdmin,
  onRefresh,
}) => {
  const [showViewers, setShowViewers] = useState(false);

  const summary = reach?.summary || {
    boardId: '',
    totalViews: 0,
    uniqueViewers: 0,
    loggedInViewers: 0,
    guestViewers: 0,
    todayViews: 0,
    lastViewedAt: null,
  };

  const recentViewers = isAppAdmin && Array.isArray(reach?.recentViewers) ? reach.recentViewers : [];

  return (
    <section
      aria-label="Cricket Board Reach and Insights"
      className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden"
    >
      {/* Header Strip */}
      <div className="px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 bg-slate-950/60">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shrink-0">
            <Eye className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-black text-white tracking-tight">
                Board Reach &amp; Viewership · مشاہدہ کار اور رسائی
              </h2>
              <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded">
                Verified Real Traffic
              </span>
            </div>
            <p className="text-[11px] text-slate-400 truncate mt-0.5">
              Live visit telemetry for {boardName} · کوئی فرضی ڈیٹا نہیں
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isAppAdmin && (
            <button
              type="button"
              onClick={() => setShowViewers((v) => !v)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Real Viewers ({recentViewers.length})</span>
              {showViewers ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              title="Refresh real view metrics"
              className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {/* 4-Metric Hairline KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-800 border-t border-slate-800">
        <div className="px-4 py-3.5">
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold">
            <span>Total Views · کل ویوز</span>
            <Eye className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="mt-1 text-2xl font-black text-white font-mono tabular-nums">
            {loading && !reach ? '—' : (summary.totalViews ?? 0).toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Recorded board opens</div>
        </div>

        <div className="px-4 py-3.5">
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold">
            <span>Unique Viewers · منفرد</span>
            <Users className="w-3.5 h-3.5 text-sky-400" />
          </div>
          <div className="mt-1 text-2xl font-black text-sky-300 font-mono tabular-nums">
            {loading && !reach ? '—' : (summary.uniqueViewers ?? 0).toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Distinct visitors</div>
        </div>

        <div className="px-4 py-3.5">
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold">
            <span>App Users · صارفین</span>
            <UserCheck className="w-3.5 h-3.5 text-teal-400" />
          </div>
          <div className="mt-1 text-2xl font-black text-emerald-400 font-mono tabular-nums">
            {loading && !reach ? '—' : (summary.loggedInViewers ?? 0).toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
            {(summary.guestViewers ?? 0).toLocaleString()} guest visits
          </div>
        </div>

        <div className="px-4 py-3.5">
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold">
            <span>Today · آج</span>
            <Clock className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="mt-1 text-2xl font-black text-amber-300 font-mono tabular-nums">
            {loading && !reach ? '—' : (summary.todayViews ?? 0).toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Last visit: {formatRelativeTime(summary.lastViewedAt)}
          </div>
        </div>
      </div>

      {/* App Admin Only: Verified Viewer Log */}
      {isAppAdmin && showViewers && (
        <div className="border-t border-slate-800 bg-slate-950/80 px-4 sm:px-5 py-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-slate-300 uppercase tracking-wider">
              Verified App Viewers Breakdown (App Admin Only)
            </span>
            <span className="text-slate-500 font-mono tabular-nums">
              Showing {recentViewers.length} real visitor{recentViewers.length === 1 ? '' : 's'}
            </span>
          </div>

          {recentViewers.length === 0 ? (
            <p className="text-xs text-slate-400 py-3">
              No individual board visits have been logged yet. Visits appear automatically when app users open this board.
            </p>
          ) : (
            <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-xl bg-slate-900/60 overflow-hidden">
              {recentViewers.slice(0, 25).map((viewer) => (
                <div
                  key={viewer.viewerKey}
                  className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-[11px] shrink-0 border ${
                        viewer.isGuest
                          ? 'bg-slate-800 border-slate-700 text-slate-300'
                          : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                      }`}
                    >
                      {(viewer.name || 'G').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-white truncate">{viewer.name}</span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {viewer.mobileMasked}
                        </span>
                        <span className="text-[10px] uppercase font-bold px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 border border-slate-700">
                          {viewer.isGuest ? 'Guest' : viewer.role}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                        <span>
                          {viewer.city || 'Unknown'}, {viewer.country || 'Unknown'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right font-mono tabular-nums">
                    <div className="text-xs font-bold text-emerald-400">
                      {viewer.viewCount} {viewer.viewCount === 1 ? 'view' : 'views'}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {formatRelativeTime(viewer.lastViewedAt)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
