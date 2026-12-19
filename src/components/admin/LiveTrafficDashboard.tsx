import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Download,
  Eye,
  EyeOff,
  Globe,
  Laptop,
  MapPin,
  Minus,
  Navigation,
  RefreshCw,
  Search,
  Smartphone,
  TrendingUp,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  adminSystemService,
  TrafficAreaRow,
  TrafficDailyPoint,
  TrafficGrowthMetric,
  TrafficOverviewPayload,
  TrafficRangeKey,
  TrafficVisitorItem,
  UserLocationRecord,
} from '../../services/adminSystemService';
import { trafficTracker } from '../../services/trafficTracker';

interface LiveTrafficDashboardProps {
  onError?: (message: string) => void;
  onSuccess?: (message: string) => void;
}

type LocationTab = 'area' | 'city' | 'country';
type VisitorFilter = 'ALL' | 'LIVE' | 'SIGNED_IN' | 'GUEST';

function formatSourceLabel(source: UserLocationRecord['source']): string {
  switch (source) {
    case 'gps_verified':
      return 'Verified Area';
    case 'proxy_geo':
      return 'Edge Geo';
    case 'ip_geo':
      return 'Network Geo';
    case 'timezone_inferred':
      return 'Timezone';
    case 'phone_prefix':
      return 'Mobile Prefix';
    case 'local_network':
      return 'Localhost';
    case 'network_ip':
      return 'Network IP';
    default:
      return 'Pending Sync';
  }
}

function formatScreenLabel(screen: string): string {
  const clean = String(screen || 'home').replace(/[_-]+/g, ' ').trim();
  if (!clean) return 'Home';
  return clean
    .split(' ')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function formatRelativeTime(iso?: string): string {
  if (!iso) return 'Never';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return iso;
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 15) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

function sanitizeCsvCell(value: unknown): string {
  const raw = String(value ?? '').replace(/\r?\n/g, ' ').trim();
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

const GrowthDeltaReadout: React.FC<{
  metric: TrafficGrowthMetric;
  comparisonLabel: string;
}> = ({ metric, comparisonLabel }) => {
  if (metric.previous === 0 && metric.current === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-mono tabular-nums text-slate-400">
        <Minus className="w-3 h-3 shrink-0" />
        <span>0 {comparisonLabel}</span>
      </span>
    );
  }
  if (metric.trend === 'up') {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-mono tabular-nums text-emerald-400">
        <ArrowUpRight className="w-3 h-3 shrink-0" />
        <span>
          +{metric.delta}
          {metric.deltaPct !== null ? ` (+${metric.deltaPct}%)` : ' new'} {comparisonLabel}
        </span>
      </span>
    );
  }
  if (metric.trend === 'down') {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-mono tabular-nums text-rose-400">
        <ArrowDownRight className="w-3 h-3 shrink-0" />
        <span>
          {metric.delta}
          {metric.deltaPct !== null ? ` (${metric.deltaPct}%)` : ''} {comparisonLabel}
        </span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-mono tabular-nums text-slate-400">
      <Minus className="w-3 h-3 shrink-0" />
      <span>No change {comparisonLabel}</span>
    </span>
  );
};

const DailyTrendChart: React.FC<{
  series: TrafficDailyPoint[];
  selectedDate: string | null;
  onSelectDate: (date: string) => void;
}> = ({ series, selectedDate, onSelectDate }) => {
  const maxVal = useMemo(() => {
    let peak = 1;
    for (const p of series) {
      peak = Math.max(peak, p.uniqueVisitors, p.signedInUsers, p.newSignups);
    }
    return peak;
  }, [series]);

  const chartHeight = 176;
  const topPad = 14;
  const bottomPad = 24;
  const plotHeight = chartHeight - topPad - bottomPad;
  const barGroupWidth = series.length > 0 ? 100 / series.length : 10;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-slate-200">
            <span className="w-2.5 h-2.5 rounded-sm bg-cyan-400" aria-hidden="true" />
            <span>Visitors</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-200">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400" aria-hidden="true" />
            <span>Signed-In Users</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-200">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" aria-hidden="true" />
            <span>New Signups</span>
          </span>
        </div>
        <span className="font-mono tabular-nums text-slate-400">
          Peak daily count: {maxVal}
        </span>
      </div>

      <div className="relative w-full overflow-x-auto pb-1">
        <div className="min-w-[460px]">
          <svg
            viewBox={`0 0 100 ${chartHeight}`}
            preserveAspectRatio="none"
            className="w-full h-48 overflow-visible"
            role="img"
            aria-label="Daily visitors, signed-in users, and new signups chart"
          >
            {/* Horizontal gridlines */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = topPad + plotHeight * (1 - ratio);
              return (
                <line
                  key={ratio}
                  x1={0}
                  x2={100}
                  y1={y}
                  y2={y}
                  stroke="#1E293B"
                  strokeWidth={0.35}
                />
              );
            })}

            {/* Bars per day */}
            {series.map((point, idx) => {
              const xCenter = idx * barGroupWidth + barGroupWidth / 2;
              const singleW = Math.min(2.1, Math.max(0.55, barGroupWidth * 0.24));
              const gap = singleW * 0.2;
              const isSelected = selectedDate === point.date;

              const vH = (point.uniqueVisitors / maxVal) * plotHeight;
              const uH = (point.signedInUsers / maxVal) * plotHeight;
              const sH = (point.newSignups / maxVal) * plotHeight;

              return (
                <g
                  key={point.date}
                  onClick={() => onSelectDate(point.date)}
                  className="cursor-pointer"
                >
                  <rect
                    x={idx * barGroupWidth}
                    y={0}
                    width={barGroupWidth}
                    height={chartHeight - bottomPad}
                    fill={isSelected ? 'rgba(56, 189, 248, 0.08)' : 'transparent'}
                  />
                  {/* Visitors bar */}
                  {point.uniqueVisitors > 0 && (
                    <rect
                      x={xCenter - singleW * 1.5 - gap}
                      y={topPad + plotHeight - Math.max(2, vH)}
                      width={singleW}
                      height={Math.max(2, vH)}
                      rx={0.25}
                      fill="#22D3EE"
                    />
                  )}
                  {/* Signed-in users bar */}
                  {point.signedInUsers > 0 && (
                    <rect
                      x={xCenter - singleW * 0.5}
                      y={topPad + plotHeight - Math.max(2, uH)}
                      width={singleW}
                      height={Math.max(2, uH)}
                      rx={0.25}
                      fill="#34D399"
                    />
                  )}
                  {/* New signups bar */}
                  {point.newSignups > 0 && (
                    <rect
                      x={xCenter + singleW * 0.5 + gap}
                      y={topPad + plotHeight - Math.max(2, sH)}
                      width={singleW}
                      height={Math.max(2, sH)}
                      rx={0.25}
                      fill="#FBBF24"
                    />
                  )}
                </g>
              );
            })}
          </svg>

          {/* X-axis clickable date labels */}
          <div className="grid -mt-5" style={{ gridTemplateColumns: `repeat(${Math.max(1, series.length)}, minmax(0, 1fr))` }}>
            {series.map((point, idx) => {
              const showLabel =
                series.length <= 10 ||
                idx === 0 ||
                idx === series.length - 1 ||
                idx % (series.length > 20 ? 4 : 2) === 0;
              const isSelected = selectedDate === point.date;
              return (
                <button
                  key={point.date}
                  type="button"
                  onClick={() => onSelectDate(point.date)}
                  className={`text-center text-[10px] font-mono tabular-nums py-1 transition ${
                    isSelected ? 'text-cyan-300 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                  title={`${point.date}: ${point.uniqueVisitors} visitors, ${point.signedInUsers} users, ${point.newSignups} signups`}
                >
                  {showLabel || isSelected ? point.label : '·'}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export const LiveTrafficDashboard: React.FC<LiveTrafficDashboardProps> = ({
  onError,
  onSuccess,
}) => {
  const [range, setRange] = useState<TrafficRangeKey>('7d');
  const [data, setData] = useState<TrafficOverviewPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [streamStatus, setStreamStatus] = useState<'connecting' | 'connected' | 'reconnecting' | 'error'>('connecting');
  const [locationTab, setLocationTab] = useState<LocationTab>('area');
  const [selectedAreaFilter, setSelectedAreaFilter] = useState<{ label: string; tab: LocationTab; value: string } | null>(null);
  const [visitorFilter, setVisitorFilter] = useState<VisitorFilter>('ALL');
  const [search, setSearch] = useState('');
  const [showRawIps, setShowRawIps] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [sharingArea, setSharingArea] = useState(false);

  const loadSnapshot = async (targetRange: TrafficRangeKey = range) => {
    setLoading(true);
    try {
      const payload = await adminSystemService.fetchTrafficOverview(targetRange);
      setData(payload);
      setSelectedDate((cur) => cur && payload.dailySeries.some((p) => p.date === cur) ? cur : payload.todayDate);
    } catch (err: any) {
      onError?.(err?.message || 'Could not load live traffic overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSnapshot(range);
    const unsubscribe = adminSystemService.subscribeTrafficStream(
      range,
      (payload) => {
        setData(payload);
        setSelectedDate((cur) => (cur && payload.dailySeries.some((p) => p.date === cur) ? cur : payload.todayDate));
      },
      (status) => setStreamStatus(status)
    );
    return () => {
      unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range]);

  const locationRows: TrafficAreaRow[] = useMemo(() => {
    if (!data) return [];
    if (locationTab === 'country') return data.byCountry;
    if (locationTab === 'city') return data.byCity;
    return data.byArea;
  }, [data, locationTab]);

  const filteredVisitors: TrafficVisitorItem[] = useMemo(() => {
    if (!data) return [];
    const baseList = visitorFilter === 'LIVE' ? data.liveVisitors : data.recentVisitors;
    const q = search.trim().toLowerCase();

    return baseList.filter((v) => {
      if (visitorFilter === 'SIGNED_IN' && !v.isAuthenticated) return false;
      if (visitorFilter === 'GUEST' && v.isAuthenticated) return false;
      if (selectedAreaFilter) {
        if (selectedAreaFilter.tab === 'country' && v.country !== selectedAreaFilter.value) return false;
        if (selectedAreaFilter.tab === 'city' && v.city !== selectedAreaFilter.value) return false;
        if (selectedAreaFilter.tab === 'area' && v.area !== selectedAreaFilter.value) return false;
      }
      if (!q) return true;
      return (
        v.displayName.toLowerCase().includes(q) ||
        v.area.toLowerCase().includes(q) ||
        v.city.toLowerCase().includes(q) ||
        (v.region || '').toLowerCase().includes(q) ||
        v.country.toLowerCase().includes(q) ||
        v.currentScreen.toLowerCase().includes(q) ||
        v.maskedIp.toLowerCase().includes(q) ||
        (v.ipAddress || '').toLowerCase().includes(q)
      );
    });
  }, [data, visitorFilter, search, selectedAreaFilter]);

  const activeDayPoint = useMemo(() => {
    if (!data?.dailySeries.length) return null;
    return data.dailySeries.find((p) => p.date === selectedDate) || data.dailySeries[data.dailySeries.length - 1];
  }, [data, selectedDate]);

  const handleShareOwnArea = async () => {
    setSharingArea(true);
    try {
      const res = await trafficTracker.requestPreciseAreaShare();
      if (res.ok) {
        onSuccess?.(`Your current area updated to ${[res.area, res.city, res.country].filter(Boolean).join(', ')}.`);
        await loadSnapshot(range);
      } else {
        onError?.(res.error || 'Could not read current area location.');
      }
    } finally {
      setSharingArea(false);
    }
  };

  const handleExportCsv = () => {
    if (!data) return;
    const headers = [
      'Type',
      'Location / Area',
      'City',
      'Region',
      'Country',
      'Country Code',
      'Live Now',
      'Period Visitors',
      'Previous Period Visitors',
      'Change',
      'Change %',
      'Signed-In Users',
      'Page Views',
      'Share %',
      'Source',
    ];
    const rows = locationRows.map((r) =>
      [
        locationTab.toUpperCase(),
        r.area,
        r.city,
        r.region || '',
        r.country,
        r.countryCode,
        r.liveNow,
        r.currentVisitors,
        r.previousVisitors,
        r.deltaVisitors,
        r.deltaPct === null ? 'N/A' : `${r.deltaPct}%`,
        r.signedInUsers,
        r.pageViews,
        `${r.sharePct}%`,
        formatSourceLabel(r.source),
      ]
        .map(sanitizeCsvCell)
        .join(',')
    );
    const csv = [headers.map(sanitizeCsvCell).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cricsphere-traffic-${locationTab}-${range}-${data.todayDate}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="p-4 sm:p-5 rounded-xl bg-slate-900 border border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-base sm:text-lg font-bold text-white">
              Live Traffic &amp; Area Analytics
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-300">
              <span
                className={`w-2 h-2 rounded-full ${
                  streamStatus === 'connected'
                    ? 'bg-emerald-400 animate-pulse'
                    : streamStatus === 'error'
                    ? 'bg-rose-400'
                    : 'bg-amber-400'
                }`}
                aria-hidden="true"
              />
              <span>
                {streamStatus === 'connected'
                  ? 'Live stream'
                  : streamStatus === 'error'
                  ? 'Offline'
                  : 'Connecting'}
              </span>
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Real visitor sessions, daily active users, area-wise distribution, and period growth/decline. Zero simulated data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Date Range Segmented Control */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-950 border border-slate-800">
            {(
              [
                { id: '7d', label: '7D' },
                { id: '14d', label: '14D' },
                { id: '30d', label: '30D' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-mono font-semibold transition whitespace-nowrap shrink-0 ${
                  range === opt.id
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleShareOwnArea}
            disabled={sharingArea}
            className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 disabled:opacity-50 text-slate-200 text-xs font-semibold transition inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            title="Update your own device area location (~1.1 km rounded precision)"
          >
            <Navigation className={`w-3.5 h-3.5 text-cyan-400 ${sharingArea ? 'animate-spin' : ''}`} />
            <span>Update My Area</span>
          </button>

          <button
            type="button"
            onClick={() => setShowRawIps((prev) => !prev)}
            className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-200 text-xs font-semibold transition inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {showRawIps ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{showRawIps ? 'Mask IPs' : 'Full IPs'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!data || locationRows.length === 0}
            className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 disabled:opacity-40 text-slate-200 text-xs font-semibold transition inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => void loadSnapshot(range)}
            disabled={loading}
            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-bold transition inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* 5-Metric Live & Growth Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Live Now (3m)</span>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-300 font-mono tabular-nums">
            {data ? data.live.activeNowCount : '—'}
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-400">
            {data
              ? `${data.live.onlineSignedInCount} users · ${data.live.onlineGuestCount} guests · peak ${data.live.peakLiveToday}`
              : 'Loading...'}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Today&apos;s Visitors</span>
            <Globe className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono tabular-nums">
            {data ? data.today.visitors.current : '—'}
          </div>
          <div>
            {data ? (
              <GrowthDeltaReadout metric={data.today.visitors} comparisonLabel="vs yesterday" />
            ) : (
              <span className="text-[11px] text-slate-400">Loading...</span>
            )}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Daily Active Users</span>
            <Users className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono tabular-nums">
            {data ? data.today.signedInUsers.current : '—'}
          </div>
          <div>
            {data ? (
              <GrowthDeltaReadout metric={data.today.signedInUsers} comparisonLabel="vs yesterday" />
            ) : (
              <span className="text-[11px] text-slate-400">Loading...</span>
            )}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Page Views Today</span>
            <TrendingUp className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono tabular-nums">
            {data ? data.today.pageViews.current : '—'}
          </div>
          <div>
            {data ? (
              <GrowthDeltaReadout metric={data.today.pageViews} comparisonLabel="vs yesterday" />
            ) : (
              <span className="text-[11px] text-slate-400">Loading...</span>
            )}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>New Signups</span>
            <UserPlus className="w-4 h-4 text-violet-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono tabular-nums">
            {data ? data.period.newSignups.current : '—'}
          </div>
          <div>
            {data ? (
              <GrowthDeltaReadout
                metric={data.period.newSignups}
                comparisonLabel={`vs prev ${data.rangeDays}d`}
              />
            ) : (
              <span className="text-[11px] text-slate-400">Loading...</span>
            )}
          </div>
        </div>
      </div>

      {/* Daily Growth / Decline Trend Chart + Selected Day Readout */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white">
                Daily Growth &amp; Decline ({range.toUpperCase()})
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Recorded unique visitors, signed-in accounts, and real user signups per UTC day.
              </p>
            </div>
            {data && (
              <div className="text-[11px] font-mono tabular-nums text-slate-300">
                {data.period.visitors.current} visitors · {data.period.pageViews.current} views ·{' '}
                {data.period.totalDaysWithTraffic} active day(s)
              </div>
            )}
          </div>

          {data ? (
            <>
              <DailyTrendChart
                series={data.dailySeries}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
              />
              {data.period.totalDaysWithTraffic < 2 && (
                <div className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-300">
                  Real traffic logging is active. Previous days remain at 0 until visitors arrive — no historical data is simulated.
                </div>
              )}
            </>
          ) : (
            <div className="h-48 flex items-center justify-center text-xs text-slate-400">
              Loading daily traffic trend...
            </div>
          )}
        </div>

        {/* Selected Day Breakdown & Period Summary */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Selected Day Detail</h3>
              <span className="text-xs font-mono tabular-nums text-cyan-300">
                {activeDayPoint?.date || '—'}
              </span>
            </div>

            {activeDayPoint ? (
              <div className="divide-y divide-slate-800 text-xs">
                <div className="py-2 flex items-center justify-between">
                  <span className="text-slate-400">Unique Visitors</span>
                  <span className="font-mono tabular-nums font-bold text-white">
                    {activeDayPoint.uniqueVisitors}
                  </span>
                </div>
                <div className="py-2 flex items-center justify-between">
                  <span className="text-slate-400">Change vs Prev Day</span>
                  <span
                    className={`font-mono tabular-nums font-semibold ${
                      activeDayPoint.deltaVisitorsVsPrevDay > 0
                        ? 'text-emerald-400'
                        : activeDayPoint.deltaVisitorsVsPrevDay < 0
                        ? 'text-rose-400'
                        : 'text-slate-300'
                    }`}
                  >
                    {activeDayPoint.deltaVisitorsVsPrevDay > 0
                      ? `+${activeDayPoint.deltaVisitorsVsPrevDay}`
                      : activeDayPoint.deltaVisitorsVsPrevDay}
                  </span>
                </div>
                <div className="py-2 flex items-center justify-between">
                  <span className="text-slate-400">Signed-In / Guests</span>
                  <span className="font-mono tabular-nums text-slate-200">
                    {activeDayPoint.signedInUsers} / {activeDayPoint.guestVisitors}
                  </span>
                </div>
                <div className="py-2 flex items-center justify-between">
                  <span className="text-slate-400">New / Returning</span>
                  <span className="font-mono tabular-nums text-slate-200">
                    {activeDayPoint.newVisitors} / {activeDayPoint.returningVisitors}
                  </span>
                </div>
                <div className="py-2 flex items-center justify-between">
                  <span className="text-slate-400">Page Views</span>
                  <span className="font-mono tabular-nums text-amber-300 font-semibold">
                    {activeDayPoint.pageViews}
                  </span>
                </div>
                <div className="py-2 flex items-center justify-between">
                  <span className="text-slate-400">New Signups</span>
                  <span className="font-mono tabular-nums text-violet-300 font-semibold">
                    {activeDayPoint.newSignups}
                  </span>
                </div>
                <div className="py-2 flex items-center justify-between">
                  <span className="text-slate-400">Peak Concurrent Live</span>
                  <span className="font-mono tabular-nums text-emerald-300 font-semibold">
                    {activeDayPoint.peakLive}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-400 py-8 text-center">No day selected.</div>
            )}
          </div>

          {data && (
            <div className="pt-3 border-t border-slate-800 space-y-1 text-[11px] font-mono tabular-nums text-slate-400">
              <div className="flex items-center justify-between">
                <span>Total registered accounts</span>
                <span className="text-white font-semibold">{data.period.totalRegisteredUsers}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Live active areas</span>
                <span className="text-cyan-300 font-semibold">{data.live.uniqueAreasLive}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Area-Wise Breakdown Table (with Growth / Decline vs Previous Period) */}
      <div className="rounded-xl bg-slate-900 border border-slate-800 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-cyan-400" />
              <span>Area-Wise Traffic &amp; Growth</span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Compares last {data?.rangeDays ?? 7} days against previous {data?.rangeDays ?? 7} days. Click any row to filter visitors below.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-950 border border-slate-800 self-start sm:self-auto">
            {(
              [
                { id: 'area', label: 'Area / District' },
                { id: 'city', label: 'City' },
                { id: 'country', label: 'Country' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setLocationTab(tab.id);
                  setSelectedAreaFilter(null);
                }}
                className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  locationTab === tab.id
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4 font-semibold">Location</th>
                <th className="py-3 px-4 font-semibold">Source</th>
                <th className="py-3 px-4 font-semibold text-right">Live</th>
                <th className="py-3 px-4 font-semibold text-right">Visitors</th>
                <th className="py-3 px-4 font-semibold text-right">Users</th>
                <th className="py-3 px-4 font-semibold text-right">Views</th>
                <th className="py-3 px-4 font-semibold text-right">Growth / Decline</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-xs">
              {locationRows.map((row) => {
                const matchValue =
                  locationTab === 'country' ? row.country : locationTab === 'city' ? row.city : row.area;
                const isSelected =
                  selectedAreaFilter?.tab === locationTab && selectedAreaFilter?.value === matchValue;
                const titleText =
                  locationTab === 'country'
                    ? `${row.countryCode} · ${row.country}`
                    : locationTab === 'city'
                    ? `${row.city}${row.region && row.region !== row.city ? `, ${row.region}` : ''}`
                    : `${row.area}${row.city && row.city !== row.area ? `, ${row.city}` : ''}`;

                return (
                  <tr
                    key={row.key}
                    onClick={() =>
                      setSelectedAreaFilter(
                        isSelected ? null : { label: titleText, tab: locationTab, value: matchValue }
                      )
                    }
                    className={`cursor-pointer transition ${
                      isSelected ? 'bg-cyan-500/10' : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="font-semibold text-white">{titleText}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {locationTab === 'country' ? `${row.sharePct}% of period traffic` : `${row.countryCode} · ${row.country} · ${row.sharePct}%`}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-300 whitespace-nowrap">
                      {formatSourceLabel(row.source)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-emerald-300">
                      {row.liveNow}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-white">
                      {row.currentVisitors}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-sky-300">
                      {row.signedInUsers}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-200">
                      {row.pageViews}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <span
                        className={`inline-flex items-center justify-end gap-1 font-mono tabular-nums font-semibold ${
                          row.trend === 'up'
                            ? 'text-emerald-400'
                            : row.trend === 'down'
                            ? 'text-rose-400'
                            : 'text-slate-400'
                        }`}
                      >
                        {row.trend === 'up' && <ArrowUpRight className="w-3.5 h-3.5" />}
                        {row.trend === 'down' && <ArrowDownRight className="w-3.5 h-3.5" />}
                        {row.trend === 'flat' && <Minus className="w-3.5 h-3.5" />}
                        <span>
                          {row.deltaVisitors > 0 ? `+${row.deltaVisitors}` : row.deltaVisitors}
                          {row.deltaPct !== null ? ` (${row.deltaPct > 0 ? '+' : ''}${row.deltaPct}%)` : ''}
                        </span>
                      </span>
                    </td>
                  </tr>
                );
              })}

              {!loading && locationRows.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-slate-400">
                    No visitor locations recorded in this period yet. Real visits will appear here automatically.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Screens & Devices Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Laptop className="w-4 h-4 text-amber-400" />
              <span>Most Visited Screens</span>
            </h3>
            <span className="text-[11px] font-mono tabular-nums text-slate-400">
              {data?.topScreens.length || 0} screen(s)
            </span>
          </div>
          <div className="space-y-2.5">
            {(data?.topScreens || []).slice(0, 8).map((s) => (
              <div key={s.screen} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-200 font-medium">{formatScreenLabel(s.screen)}</span>
                  <span className="font-mono tabular-nums text-slate-300">
                    {s.views} views ({s.sharePct}%)
                  </span>
                </div>
                <div className="h-1.5 w-full rounded bg-slate-950 overflow-hidden">
                  <div
                    className="h-full bg-amber-400"
                    style={{ width: `${Math.min(100, Math.max(3, s.sharePct))}%` }}
                  />
                </div>
              </div>
            ))}
            {(!data || data.topScreens.length === 0) && (
              <div className="text-xs text-slate-400 py-4 text-center">No screen views logged yet.</div>
            )}
          </div>
        </div>

        <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-cyan-400" />
              <span>Devices &amp; Platforms</span>
            </h3>
            <span className="text-[11px] font-mono tabular-nums text-slate-400">
              {data?.byDevice.length || 0} platform(s)
            </span>
          </div>
          <div className="divide-y divide-slate-800">
            {(data?.byDevice || []).slice(0, 8).map((d) => (
              <div
                key={`${d.deviceType}-${d.os}`}
                className="py-2.5 flex items-center justify-between text-xs"
              >
                <span className="text-slate-200">
                  {d.deviceType} · {d.os}
                </span>
                <span className="font-mono tabular-nums font-semibold text-cyan-300">
                  {d.count} ({d.sharePct}%)
                </span>
              </div>
            ))}
            {(!data || data.byDevice.length === 0) && (
              <div className="text-xs text-slate-400 py-4 text-center">No device traffic logged yet.</div>
            )}
          </div>
        </div>
      </div>

      {/* Live & Recent Visitors Table */}
      <div className="rounded-xl bg-slate-900 border border-slate-800 overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search visitor, area, city, country, screen, or IP..."
              className="w-full min-h-[40px] pl-10 pr-3.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'ALL', label: 'All Recent' },
                { id: 'LIVE', label: `Live Now (${data?.live.activeNowCount ?? 0})` },
                { id: 'SIGNED_IN', label: 'Signed-In' },
                { id: 'GUEST', label: 'Guests' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setVisitorFilter(tab.id)}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  visitorFilter === tab.id
                    ? 'bg-emerald-500 text-slate-950 font-bold'
                    : 'bg-slate-950 border border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {selectedAreaFilter && (
          <div className="px-4 py-2.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-300">
              Filtered by <span className="font-semibold text-white">{selectedAreaFilter.label}</span> ({filteredVisitors.length})
            </span>
            <button
              type="button"
              onClick={() => setSelectedAreaFilter(null)}
              className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 font-semibold whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4 font-semibold">Visitor</th>
                <th className="py-3 px-4 font-semibold">Status &amp; Screen</th>
                <th className="py-3 px-4 font-semibold">Current Area</th>
                <th className="py-3 px-4 font-semibold">Device &amp; Network</th>
                <th className="py-3 px-4 font-semibold text-right">Views</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-xs">
              {filteredVisitors.map((v) => (
                <tr key={v.visitorId} className="hover:bg-slate-800/35 transition">
                  <td className="py-3 px-4 align-top">
                    <div className="font-semibold text-white">{v.displayName}</div>
                    <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                      {v.isAuthenticated ? (v.isAppAdmin ? 'App Admin' : v.userRole || 'Member') : 'Guest Visitor'} ·{' '}
                      {v.shortId}
                    </div>
                  </td>

                  <td className="py-3 px-4 align-top whitespace-nowrap">
                    <div className={`font-semibold ${v.onlineNow ? 'text-emerald-300' : 'text-slate-300'}`}>
                      {v.onlineNow ? 'Online Now' : formatRelativeTime(v.lastSeenAt)}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {formatScreenLabel(v.currentScreen)}
                    </div>
                  </td>

                  <td className="py-3 px-4 align-top">
                    <div className="font-semibold text-white">
                      {v.area}
                      {v.city && v.city !== v.area ? `, ${v.city}` : ''}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {v.region && v.region !== v.city ? `${v.region} · ` : ''}
                      {v.country} · <span className="text-slate-300">{formatSourceLabel(v.source)}</span>
                    </div>
                  </td>

                  <td className="py-3 px-4 align-top">
                    <div className="text-slate-200">
                      {v.deviceType} · {v.os} · {v.browser}
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
                      {showRawIps ? v.ipAddress || '—' : v.maskedIp}
                      {v.timezone ? ` · ${v.timezone}` : ''}
                    </div>
                  </td>

                  <td className="py-3 px-4 align-top text-right font-mono tabular-nums font-semibold text-white whitespace-nowrap">
                    {v.totalPageViews}
                  </td>
                </tr>
              ))}

              {!loading && filteredVisitors.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-xs text-slate-400">
                    No matching visitors recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
