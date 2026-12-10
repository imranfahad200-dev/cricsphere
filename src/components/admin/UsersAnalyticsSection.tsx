import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  Globe,
  Laptop,
  MapPin,
  RefreshCw,
  Search,
  Shield,
  Smartphone,
  Users,
  X,
} from 'lucide-react';
import {
  AdminAnalyticsUserItem,
  AdminUsersAnalytics,
  adminSystemService,
  UserLocationRecord,
} from '../../services/adminSystemService';

interface UsersAnalyticsSectionProps {
  onJumpToManageUsers?: (searchQuery: string) => void;
  onError?: (message: string) => void;
}

type ActivityFilter = 'ALL' | 'ONLINE' | 'ACTIVE_TODAY' | 'ADMINS' | 'MEMBERS';

function formatSourceLabel(source: UserLocationRecord['source']): string {
  switch (source) {
    case 'proxy_geo':
      return 'Edge Geo';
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

function formatRelativeTime(iso?: string): string {
  if (!iso) return 'Never';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return iso;
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(ms).toLocaleDateString();
}

function sanitizeCsvCell(value: unknown): string {
  const raw = String(value ?? '').replace(/\r?\n/g, ' ').trim();
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export const UsersAnalyticsSection: React.FC<UsersAnalyticsSectionProps> = ({
  onJumpToManageUsers,
  onError,
}) => {
  const [analytics, setAnalytics] = useState<AdminUsersAnalytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>('ALL');
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [showRawIps, setShowRawIps] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const data = await adminSystemService.fetchUsersAnalytics();
      setAnalytics(data);
    } catch (err: any) {
      onError?.(err?.message || 'Could not load user & location analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const filteredUsers = useMemo(() => {
    const list = analytics?.users || [];
    const q = search.trim().toLowerCase();
    return list.filter((u) => {
      if (activityFilter === 'ONLINE' && !u.onlineNow) return false;
      if (activityFilter === 'ACTIVE_TODAY' && !u.activeToday) return false;
      if (activityFilter === 'ADMINS' && !u.isAppAdmin) return false;
      if (activityFilter === 'MEMBERS' && u.isAppAdmin) return false;
      if (selectedCountry && u.location.country !== selectedCountry) return false;
      if (selectedCity && u.location.city !== selectedCity) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.localMobile || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q) ||
        u.location.country.toLowerCase().includes(q) ||
        u.location.city.toLowerCase().includes(q) ||
        (u.location.region || '').toLowerCase().includes(q) ||
        (u.location.timezone || '').toLowerCase().includes(q) ||
        (u.location.ipAddress || '').toLowerCase().includes(q) ||
        (u.location.maskedIp || '').toLowerCase().includes(q)
      );
    });
  }, [analytics, search, activityFilter, selectedCountry, selectedCity]);

  const selectedUser: AdminAnalyticsUserItem | null = useMemo(() => {
    if (!selectedUserId || !analytics) return null;
    return analytics.users.find((u) => u.id === selectedUserId) || null;
  }, [selectedUserId, analytics]);

  const handleExportCsv = () => {
    if (!filteredUsers.length) return;
    const headers = [
      'User ID',
      'Name',
      'Mobile',
      'Email',
      'Role',
      'App Admin',
      'Status',
      'Online Now',
      'Active 24h',
      'Country',
      'City',
      'Region',
      'Timezone',
      'Location Source',
      'Device',
      'OS',
      'Browser',
      'IP Address',
      'Active Sessions',
      'Matches Created',
      'Tournaments Created',
      'Joined At',
      'Last Seen At',
    ];

    const rows = filteredUsers.map((u) =>
      [
        u.id,
        u.name,
        u.localMobile || u.phone || '',
        u.email || '',
        u.role,
        u.isAppAdmin ? 'Yes' : 'No',
        u.accountStatus,
        u.onlineNow ? 'Online' : 'Offline',
        u.activeToday ? 'Yes' : 'No',
        u.location.country,
        u.location.city,
        u.location.region || '',
        u.location.timezone || '',
        formatSourceLabel(u.location.source),
        u.location.deviceType,
        u.location.os,
        u.location.browser,
        showRawIps ? u.location.ipAddress || '' : u.location.maskedIp || '',
        u.activeSessionsCount,
        u.matchesCreated,
        u.tournamentsCreated,
        u.createdAt,
        u.lastSeenAt,
      ]
        .map(sanitizeCsvCell)
        .join(',')
    );

    const csv = [headers.map(sanitizeCsvCell).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cricsphere-users-locations-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const summary = analytics?.summary;

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white">
            Users &amp; Live Location Analytics
          </h2>
          <p className="text-xs text-slate-300 mt-0.5" dir="rtl">
            مکمل یوزر کاؤنٹ، تفصیلات اور ملک/شہر کے لحاظ سے لائیو لوکیشن رپورٹ
          </p>
          {analytics?.generatedAt && (
            <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-1">
              Synced: {new Date(analytics.generatedAt).toLocaleString()}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowRawIps((prev) => !prev)}
            className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-200 text-xs font-semibold transition inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {showRawIps ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{showRawIps ? 'Mask IPs' : 'Show Full IPs'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredUsers.length === 0}
            className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 disabled:opacity-40 text-slate-200 text-xs font-semibold transition inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={loadAnalytics}
            disabled={loading}
            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-bold transition inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* 5-Metric Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Users</span>
            <Users className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono tabular-nums">
            {summary ? summary.totalUsers : '—'}
          </div>
          <div className="text-[11px] text-slate-400 font-mono tabular-nums">
            {summary ? `+${summary.newTodayCount} today · +${summary.newThisWeekCount} 7d` : 'Loading...'}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Online Now (5m)</span>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-300 font-mono tabular-nums">
            {summary ? summary.onlineNowCount : '—'}
          </div>
          <div className="text-[11px] text-slate-400 font-mono tabular-nums">
            {summary ? `${summary.activeSessionsCount} active session(s)` : 'Loading...'}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Active Today (24h)</span>
            <Laptop className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono tabular-nums">
            {summary ? summary.activeTodayCount : '—'}
          </div>
          <div className="text-[11px] text-slate-400 font-mono tabular-nums">
            {summary ? `${summary.activeThisWeekCount} active this week` : 'Loading...'}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Locations</span>
            <Globe className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono tabular-nums">
            {summary ? `${summary.countriesCount} / ${summary.citiesCount}` : '—'}
          </div>
          <div className="text-[11px] text-slate-400">Countries / Cities</div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Admins &amp; Members</span>
            <Shield className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono tabular-nums">
            {summary ? `${summary.appAdminsCount} / ${summary.regularMembersCount}` : '—'}
          </div>
          <div className="text-[11px] text-slate-400 font-mono tabular-nums">
            {summary ? `${summary.suspendedCount} suspended` : 'Loading...'}
          </div>
        </div>
      </div>

      {/* Geographic & Device Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Top Countries */}
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Globe className="w-4 h-4 text-amber-400" />
                <span>Users by Country</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5" dir="rtl">
                ممالک کے لحاظ سے صارفین — فلٹر کرنے کے لیے کسی ملک پر کلک کریں
              </p>
            </div>
            {selectedCountry && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCountry(null);
                  setSelectedCity(null);
                }}
                className="min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-700 text-[11px] text-slate-300 hover:text-white whitespace-nowrap shrink-0"
              >
                Clear Filter
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-800 max-h-72 overflow-y-auto">
            {(analytics?.byCountry || []).map((c) => {
              const isSelected = selectedCountry === c.country;
              return (
                <button
                  key={`${c.countryCode}-${c.country}`}
                  type="button"
                  onClick={() => {
                    setSelectedCity(null);
                    setSelectedCountry(isSelected ? null : c.country);
                  }}
                  className={`w-full px-5 py-3 text-left transition flex items-center justify-between gap-4 ${
                    isSelected ? 'bg-amber-500/10' : 'hover:bg-slate-800/40'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-white truncate">
                        <span className="font-mono text-amber-300 mr-2">{c.countryCode}</span>
                        {c.country}
                      </span>
                      <span className="font-mono tabular-nums text-slate-300 shrink-0">
                        {c.totalUsers} users ({c.percentage}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-950 rounded overflow-hidden">
                      <div
                        className="h-full bg-amber-400"
                        style={{ width: `${Math.min(100, Math.max(4, c.percentage))}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-right text-[11px] font-mono tabular-nums text-emerald-300 shrink-0">
                    {c.onlineNow} live
                  </div>
                </button>
              );
            })}
            {!loading && (!analytics || analytics.byCountry.length === 0) && (
              <div className="p-6 text-center text-xs text-slate-400">No country data recorded yet.</div>
            )}
          </div>
        </div>

        {/* Top Cities & Devices */}
        <div className="space-y-4">
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-emerald-400" />
                  <span>Top Cities &amp; Regions</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5" dir="rtl">
                  شہر اور علاقے جہاں سے ایپ استعمال ہو رہی ہے
                </p>
              </div>
              {selectedCity && (
                <button
                  type="button"
                  onClick={() => setSelectedCity(null)}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-700 text-[11px] text-slate-300 hover:text-white whitespace-nowrap shrink-0"
                >
                  Clear City
                </button>
              )}
            </div>

            <div className="divide-y divide-slate-800 max-h-56 overflow-y-auto">
              {(analytics?.byCity || []).slice(0, 10).map((cityRow) => {
                const isSelected = selectedCity === cityRow.city;
                return (
                  <button
                    key={`${cityRow.city}-${cityRow.country}`}
                    type="button"
                    onClick={() => setSelectedCity(isSelected ? null : cityRow.city)}
                    className={`w-full px-5 py-2.5 text-left transition flex items-center justify-between gap-3 ${
                      isSelected ? 'bg-emerald-500/10' : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">
                        {cityRow.city}
                        {cityRow.region && cityRow.region !== cityRow.city ? `, ${cityRow.region}` : ''}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {cityRow.countryCode} · {cityRow.country}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <div className="text-xs font-bold text-white">{cityRow.totalUsers}</div>
                      <div className="text-[10px] text-emerald-300">{cityRow.onlineNow} online</div>
                    </div>
                  </button>
                );
              })}
              {!loading && (!analytics || analytics.byCity.length === 0) && (
                <div className="p-6 text-center text-xs text-slate-400">No city data recorded yet.</div>
              )}
            </div>
          </div>

          {/* Device / OS Strip */}
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-cyan-400" />
                <span>Devices &amp; Platforms</span>
              </h3>
              <span className="text-[11px] text-slate-400 font-mono tabular-nums">
                {analytics?.byDevice.length || 0} platforms
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(analytics?.byDevice || []).slice(0, 6).map((d) => (
                <div
                  key={`${d.deviceType}-${d.os}`}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="text-slate-200 truncate">
                    {d.deviceType} · {d.os}
                  </span>
                  <span className="font-mono tabular-nums text-cyan-300 font-semibold shrink-0">
                    {d.count} ({d.percentage}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Selected User Detail Drawer / Inspector */}
      {selectedUser && (
        <div className="rounded-2xl bg-slate-900/95 border border-cyan-500/40 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">{selectedUser.name}</h3>
                <span className="text-[11px] font-mono text-cyan-300">
                  {selectedUser.isAppAdmin ? selectedUser.appAdminLevel : selectedUser.role}
                </span>
              </div>
              <div className="text-xs text-slate-400 font-mono mt-0.5">
                {selectedUser.localMobile || selectedUser.phone || 'No mobile'}
                {selectedUser.email ? ` · ${selectedUser.email}` : ''}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {onJumpToManageUsers && (
                <button
                  type="button"
                  onClick={() =>
                    onJumpToManageUsers(selectedUser.localMobile || selectedUser.email || selectedUser.name)
                  }
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <span>Manage Role &amp; Status</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedUserId(null)}
                aria-label="Close user inspector"
                className="min-h-[38px] min-w-[38px] p-2 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-300 transition flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <div className="text-slate-400">Location &amp; Origin</div>
              <div className="font-semibold text-white">
                {selectedUser.location.city}, {selectedUser.location.country}
              </div>
              <div className="text-[11px] text-slate-400">
                Source: {formatSourceLabel(selectedUser.location.source)}
                {selectedUser.location.timezone ? ` · ${selectedUser.location.timezone}` : ''}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <div className="text-slate-400">Device &amp; Network</div>
              <div className="font-semibold text-white">
                {selectedUser.location.os} · {selectedUser.location.browser} ({selectedUser.location.deviceType})
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                IP: {showRawIps ? selectedUser.location.ipAddress || '—' : selectedUser.location.maskedIp || '—'}
                {selectedUser.location.language ? ` · ${selectedUser.location.language}` : ''}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <div className="text-slate-400">Session &amp; Presence</div>
              <div className={`font-semibold ${selectedUser.onlineNow ? 'text-emerald-300' : 'text-slate-200'}`}>
                {selectedUser.onlineNow ? 'Online Now' : `Last seen ${formatRelativeTime(selectedUser.lastSeenAt)}`}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-400">
                {selectedUser.activeSessionsCount} active session(s) · {selectedUser.accountStatus}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <div className="text-slate-400">Engagement &amp; Joined</div>
              <div className="font-semibold text-white font-mono tabular-nums">
                {selectedUser.matchesCreated} matches · {selectedUser.tournamentsCreated} tournaments
              </div>
              <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                Joined {new Date(selectedUser.createdAt).toLocaleDateString()} · {selectedUser.authProvider}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Searchable User Directory & Location Table */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search user name, mobile, city, country, timezone, or IP..."
              className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'ALL', label: 'All' },
                { id: 'ONLINE', label: 'Online' },
                { id: 'ACTIVE_TODAY', label: '24h Active' },
                { id: 'ADMINS', label: 'App Admins' },
                { id: 'MEMBERS', label: 'Members' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActivityFilter(tab.id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  activityFilter === tab.id
                    ? 'bg-emerald-500 text-slate-950 font-bold'
                    : 'bg-slate-950 border border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {(selectedCountry || selectedCity) && (
          <div className="px-4 py-2.5 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="text-slate-300">
              Showing users in{' '}
              <span className="font-semibold text-white">
                {[selectedCity, selectedCountry].filter(Boolean).join(', ')}
              </span>{' '}
              ({filteredUsers.length})
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedCountry(null);
                setSelectedCity(null);
              }}
              className="text-amber-300 hover:text-amber-200 font-semibold whitespace-nowrap"
            >
              Reset Location Filter
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400 bg-slate-950/60">
                <th className="py-3 px-4 font-semibold">User Details</th>
                <th className="py-3 px-4 font-semibold">Activity</th>
                <th className="py-3 px-4 font-semibold">Location</th>
                <th className="py-3 px-4 font-semibold">Device &amp; Network</th>
                <th className="py-3 px-4 font-semibold text-right">Usage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-xs">
              {filteredUsers.map((u) => {
                const isSelected = selectedUserId === u.id;
                return (
                  <tr
                    key={u.id}
                    onClick={() => setSelectedUserId(isSelected ? null : u.id)}
                    className={`cursor-pointer transition ${
                      isSelected ? 'bg-cyan-500/10' : 'hover:bg-slate-800/35'
                    }`}
                  >
                    <td className="py-3.5 px-4 align-top">
                      <div className="font-semibold text-white">{u.name}</div>
                      <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                        {u.localMobile || u.phone || u.email || '—'}
                      </div>
                      <div className="text-[10px] mt-1 font-mono text-slate-400">
                        {u.isAppAdmin ? (
                          <span className="text-amber-300 font-semibold">{u.appAdminLevel}</span>
                        ) : (
                          <span>{u.role}</span>
                        )}{' '}
                        · {u.accountStatus}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <div
                        className={`font-semibold ${
                          u.onlineNow
                            ? 'text-emerald-300'
                            : u.activeToday
                            ? 'text-sky-300'
                            : 'text-slate-300'
                        }`}
                      >
                        {u.onlineNow ? 'Online Now' : formatRelativeTime(u.lastSeenAt)}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                        {u.activeSessionsCount} session(s)
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      <div className="font-semibold text-white">
                        {u.location.city}, {u.location.country}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {u.location.timezone || u.location.region || '—'} ·{' '}
                        <span className="text-slate-300">{formatSourceLabel(u.location.source)}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      <div className="text-slate-200">
                        {u.location.deviceType} · {u.location.os} · {u.location.browser}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                        {showRawIps ? u.location.ipAddress || '—' : u.location.maskedIp || '—'}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top text-right whitespace-nowrap font-mono tabular-nums">
                      <div className="text-white font-semibold">
                        {u.matchesCreated}M · {u.tournamentsCreated}T
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {!loading && filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-xs text-slate-400">
                    No users match the selected search or location filter.
                  </td>
                </tr>
              )}

              {loading && !analytics && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-xs text-slate-400">
                    Loading user count and location telemetry...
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
