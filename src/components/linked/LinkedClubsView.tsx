import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Link2,
  Lock,
  MapPin,
  Pause,
  Play,
  Radio,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  Trophy,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  LinkedClubMatchRecord,
  LinkedClubMirror,
  LinkedClubUpdateEvent,
  UserAccount,
} from '../../types';
import {
  linkedClubService,
  LinkedClubStreamStatus,
} from '../../services/linkedClubService';
import { Back3DButton } from '../common/Back3DButton';
import { LinkedClubLeaders } from './LinkedClubLeaders';
import { isAppAdmin } from '../../utils/rbac';

interface LinkedClubsViewProps {
  user: UserAccount | null;
  onBack: () => void;
}

type DetailTab = 'overview' | 'leaders' | 'matches' | 'players' | 'standings' | 'updates' | 'inspector';
type MatchFilter = 'ALL' | 'Live' | 'Fixture' | 'Completed';
type PlayerSort = 'runs' | 'wickets' | 'catches' | 'matches' | 'name';

const PLATFORM_LABELS: Record<LinkedClubMirror['platform'], string> = {
  CRICSPHERE_REMOTE: 'CricSphere Board Link',
  CRICCLUBS: 'CricClubs Web Source',
  CRICHEROES: 'CricHeroes Web Source',
  PLAY_CRICKET: 'Play-Cricket Source',
  JSON_FEED: 'External JSON API',
  SCHEMA_ORG_SITE: 'SportsClub Structured Web',
  EXTERNAL_WEB: 'External Club Website',
};

function formatTimeShort(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function formatDateTimeCompact(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
}

export const LinkedClubsView: React.FC<LinkedClubsViewProps> = ({ user, onBack }) => {
  const canUnlink = isAppAdmin(user);
  const [clubs, setClubs] = useState<LinkedClubMirror[]>([]);
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [matchFilter, setMatchFilter] = useState<MatchFilter>('ALL');
  const [playerSort, setPlayerSort] = useState<PlayerSort>('runs');
  const [searchQuery, setSearchQuery] = useState('');

  const [urlInput, setUrlInput] = useState('');
  const [intervalSec, setIntervalSec] = useState<number>(15);
  const [isLoadingInitial, setIsLoadingInitial] = useState(true);
  const [isLinking, setIsLinking] = useState(false);
  const [syncingClubId, setSyncingClubId] = useState<string | null>(null);
  const [confirmUnlinkClub, setConfirmUnlinkClub] = useState<LinkedClubMirror | null>(null);
  const [isUnlinking, setIsUnlinking] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);
  const [streamStatus, setStreamStatus] = useState<LinkedClubStreamStatus>('CONNECTING');
  const [liveFlashClubId, setLiveFlashClubId] = useState<string | null>(null);
  const [brokenLogos, setBrokenLogos] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let mounted = true;
    linkedClubService
      .fetchLinkedClubs()
      .then((list) => {
        if (!mounted) return;
        setClubs(list);
        if (list.length > 0) {
          setSelectedClubId((prev) => prev || list[0].id);
        }
      })
      .catch((err: any) => {
        if (mounted) setErrorBanner(err?.message || 'Unable to load linked clubs.');
      })
      .finally(() => {
        if (mounted) setIsLoadingInitial(false);
      });

    const disconnect = linkedClubService.connectLiveStream(
      (event) => {
        if (!mounted) return;
        if (event.type === 'LINKED_CLUBS_INITIAL') {
          setClubs(event.clubs);
          setSelectedClubId((prev) => {
            if (prev && event.clubs.some((c) => c.id === prev)) return prev;
            return event.clubs[0]?.id || null;
          });
          setIsLoadingInitial(false);
          return;
        }

        if (event.type === 'LINKED_CLUB_LINKED') {
          setClubs((prev) => {
            const exists = prev.some((c) => c.id === event.club.id);
            return exists
              ? prev.map((c) => (c.id === event.club.id ? event.club : c))
              : [event.club, ...prev];
          });
          setSelectedClubId(event.club.id);
          return;
        }

        if (event.type === 'LINKED_CLUB_UPDATED') {
          setClubs((prev) =>
            prev.map((c) => (c.id === event.club.id ? event.club : c))
          );
          setLiveFlashClubId(event.club.id);
          setTimeout(() => {
            setLiveFlashClubId((curr) => (curr === event.club.id ? null : curr));
          }, 3000);
          if (event.newUpdates.length > 0) {
            setNoticeBanner(
              `${event.club.clubName}: ${event.newUpdates[0].summary}`
            );
          }
          return;
        }

        if (event.type === 'LINKED_CLUB_CHECKED') {
          setClubs((prev) =>
            prev.map((c) => (c.id === event.club.id ? event.club : c))
          );
          return;
        }

        if (event.type === 'LINKED_CLUB_ERROR') {
          if (event.club) {
            setClubs((prev) =>
              prev.map((c) => (c.id === event.club!.id ? event.club! : c))
            );
          }
          return;
        }

        if (event.type === 'LINKED_CLUB_REMOVED') {
          setClubs((prev) => {
            const next = prev.filter((c) => c.id !== event.clubId);
            setSelectedClubId((curr) =>
              curr === event.clubId ? next[0]?.id || null : curr
            );
            return next;
          });
        }
      },
      (status) => {
        if (mounted) setStreamStatus(status);
      }
    );

    return () => {
      mounted = false;
      disconnect();
    };
  }, []);

  const selectedClub = useMemo(
    () => clubs.find((c) => c.id === selectedClubId) || clubs[0] || null,
    [clubs, selectedClubId]
  );

  const handleLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner(null);
    setNoticeBanner(null);

    const trimmed = urlInput.trim();
    if (!trimmed) {
      setErrorBanner('Paste an external club URL starting with https:// or http://');
      return;
    }

    setIsLinking(true);
    try {
      const { club, created } = await linkedClubService.linkClubUrl(trimmed, intervalSec);
      setClubs((prev) => {
        const exists = prev.some((c) => c.id === club.id);
        return exists ? prev.map((c) => (c.id === club.id ? club : c)) : [club, ...prev];
      });
      setSelectedClubId(club.id);
      setUrlInput('');
      setActiveTab('overview');
      setNoticeBanner(
        created
          ? `Linked "${club.clubName}" in read-only live mirror mode (${club.matches.length} matches, ${club.players.length} players, ${club.standings.length} standings).`
          : `Refreshed existing mirror for "${club.clubName}".`
      );
    } catch (err: any) {
      setErrorBanner(err?.message || 'Unable to link this URL.');
    } finally {
      setIsLinking(false);
    }
  };

  const handleManualSync = async (clubId: string) => {
    setErrorBanner(null);
    setSyncingClubId(clubId);
    try {
      const res = await linkedClubService.syncClubNow(clubId, true);
      setClubs((prev) => prev.map((c) => (c.id === res.club.id ? res.club : c)));
      setNoticeBanner(
        res.changed
          ? `Live update pulled from source: ${res.newUpdates[0]?.summary || 'Records updated'}`
          : `Source checked — records match the external app cleanly (no source changes).`
      );
    } catch (err: any) {
      setErrorBanner(err?.message || 'Source sync failed.');
    } finally {
      setSyncingClubId(null);
    }
  };

  const handleToggleAutoSync = async (club: LinkedClubMirror) => {
    setErrorBanner(null);
    try {
      const updated = await linkedClubService.updateSyncSettings(club.id, {
        autoSyncEnabled: !club.autoSyncEnabled,
      });
      setClubs((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to update auto-sync setting.');
    }
  };

  const handleChangeInterval = async (club: LinkedClubMirror, nextSec: number) => {
    setErrorBanner(null);
    try {
      const updated = await linkedClubService.updateSyncSettings(club.id, {
        syncIntervalSec: nextSec,
      });
      setClubs((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to update sync interval.');
    }
  };

  const handleConfirmUnlink = async () => {
    if (!confirmUnlinkClub || !canUnlink) return;
    const target = confirmUnlinkClub;
    setErrorBanner(null);
    setIsUnlinking(true);
    try {
      await linkedClubService.unlinkClub(target.id, target.sourceUrl);
      setClubs((prev) => {
        const next = prev.filter((c) => c.id !== target.id);
        if (selectedClubId === target.id) {
          setSelectedClubId(next[0]?.id || null);
        }
        return next;
      });
      setConfirmUnlinkClub(null);
      setNoticeBanner(`"${target.clubName}" unlinked by App Admin.`);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Only an App Admin can unlink a linked club.');
    } finally {
      setIsUnlinking(false);
    }
  };

  const filteredMatches = useMemo(() => {
    if (!selectedClub) return [];
    const q = searchQuery.trim().toLowerCase();
    return selectedClub.matches.filter((m) => {
      if (matchFilter !== 'ALL' && m.status !== matchFilter) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.teamA.toLowerCase().includes(q) ||
        m.teamB.toLowerCase().includes(q) ||
        (m.venue || '').toLowerCase().includes(q) ||
        (m.competition || '').toLowerCase().includes(q) ||
        (m.resultText || '').toLowerCase().includes(q) ||
        (m.tossText || '').toLowerCase().includes(q) ||
        (m.playerOfMatch || '').toLowerCase().includes(q)
      );
    });
  }, [selectedClub, matchFilter, searchQuery]);

  const sortedPlayers = useMemo(() => {
    if (!selectedClub) return [];
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? selectedClub.players.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            (p.role || '').toLowerCase().includes(q) ||
            (p.teamName || '').toLowerCase().includes(q) ||
            (p.battingStyle || '').toLowerCase().includes(q) ||
            (p.bowlingStyle || '').toLowerCase().includes(q) ||
            (p.city || '').toLowerCase().includes(q)
        )
      : [...selectedClub.players];

    list.sort((a, b) => {
      if (playerSort === 'runs') {
        return (b.runs ?? -1) - (a.runs ?? -1) || (b.wickets ?? -1) - (a.wickets ?? -1) || a.name.localeCompare(b.name);
      }
      if (playerSort === 'wickets') {
        return (b.wickets ?? -1) - (a.wickets ?? -1) || (b.runs ?? -1) - (a.runs ?? -1) || a.name.localeCompare(b.name);
      }
      if (playerSort === 'catches') {
        return (
          (b.catches ?? -1) - (a.catches ?? -1) ||
          (b.totalDismissals ?? -1) - (a.totalDismissals ?? -1) ||
          (b.runOuts ?? -1) - (a.runOuts ?? -1) ||
          a.name.localeCompare(b.name)
        );
      }
      if (playerSort === 'matches') {
        return (b.matches ?? -1) - (a.matches ?? -1) || (b.runs ?? -1) - (a.runs ?? -1) || a.name.localeCompare(b.name);
      }
      return a.name.localeCompare(b.name);
    });
    return list;
  }, [selectedClub, searchQuery, playerSort]);

  const overviewTopPlayers = useMemo(() => {
    if (!selectedClub) return [];
    return [...selectedClub.players]
      .sort((a, b) => (b.runs ?? -1) - (a.runs ?? -1) || (b.wickets ?? -1) - (a.wickets ?? -1) || a.name.localeCompare(b.name))
      .slice(0, 8);
  }, [selectedClub]);

  const totalLiveMatchesAcrossAll = useMemo(
    () => clubs.reduce((acc, c) => acc + (c.counts?.liveMatches || 0), 0),
    [clubs]
  );

  return (
    <div className="max-w-[1400px] mx-auto px-3 sm:px-5 py-5 space-y-5">
      {/* Page Header & Real-Time Stream Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Back3DButton onClick={onBack} label="Back" />
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2.5 truncate">
              <Link2 className="w-6 h-6 text-cyan-400 shrink-0" />
              <span className="truncate">Linked Clubs</span>
            </h1>
            <p className="text-xs text-slate-300 mt-0.5">
              Source-synced external club mirrors — records update automatically in real time only when the external app updates
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs tabular-nums">
          <div className="flex items-center gap-1.5 text-slate-200 font-semibold">
            {streamStatus === 'CONNECTED' ? (
              <>
                <Wifi className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-emerald-300">Live Stream Active</span>
              </>
            ) : (
              <>
                <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="text-amber-300">
                  {streamStatus === 'CONNECTING' ? 'Connecting Stream' : 'Reconnecting Stream'}
                </span>
              </>
            )}
          </div>
          <span className="text-slate-600">|</span>
          <span className="text-slate-300 font-semibold">
            {clubs.length} Linked {clubs.length === 1 ? 'Club' : 'Clubs'}
          </span>
          {totalLiveMatchesAcrossAll > 0 && (
            <>
              <span className="text-slate-600">|</span>
              <span className="text-rose-400 font-bold flex items-center gap-1">
                <Radio className="w-3.5 h-3.5" />
                {totalLiveMatchesAcrossAll} Live
              </span>
            </>
          )}
        </div>
      </div>

      {/* Paste External Club URL Card */}
      <section className="cs-panel rounded-2xl border border-white/15 p-4 sm:p-5 space-y-3 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Globe className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>Link External Club by URL</span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>Strict Read-Only Mirror — Upstream Changes Only</span>
          </div>
        </div>

        <form onSubmit={handleLinkSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Link2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Paste external club link (e.g. https://club-app.example/team/lahore-lions or shared board URL)"
              aria-label="External club URL"
              className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-950/85 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 transition"
              required
            />
          </div>

          <select
            value={intervalSec}
            onChange={(e) => setIntervalSec(Number(e.target.value))}
            aria-label="Real-time check interval"
            className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-950/85 border border-slate-700 text-xs font-semibold text-slate-200 focus:outline-none focus:border-cyan-400"
          >
            <option value={10}>Sync every 10s</option>
            <option value={15}>Sync every 15s</option>
            <option value={30}>Sync every 30s</option>
            <option value={60}>Sync every 60s</option>
          </select>

          <button
            type="submit"
            disabled={isLinking}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 disabled:opacity-60 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition shadow-lg shrink-0"
          >
            {isLinking ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Connecting Source...</span>
              </>
            ) : (
              <>
                <Link2 className="w-4 h-4" />
                <span>Link Club</span>
              </>
            )}
          </button>
        </form>

        <p className="text-[11px] text-slate-400">
          Supports public external cricket club pages, structured JSON club feeds, and shared board links. Once linked, all matches, players, teams, and standings stay synchronized automatically whenever the original source changes.
        </p>

        {errorBanner && (
          <div className="px-3.5 py-2.5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorBanner}</span>
          </div>
        )}

        {noticeBanner && !errorBanner && (
          <div className="px-3.5 py-2.5 rounded-xl bg-emerald-950/60 border border-emerald-500/35 text-xs text-emerald-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="truncate">{noticeBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setNoticeBanner(null)}
              className="text-[11px] font-semibold text-emerald-300 hover:text-white shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}
      </section>

      {/* Main Content Area */}
      {isLoadingInitial ? (
        <div className="cs-panel rounded-2xl border border-white/10 p-10 text-center space-y-2">
          <RefreshCw className="w-6 h-6 text-cyan-400 animate-spin mx-auto" />
          <p className="text-sm font-semibold text-slate-200">Loading linked club mirrors...</p>
        </div>
      ) : clubs.length === 0 ? (
        <div className="cs-panel rounded-2xl border border-white/12 p-8 sm:p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 flex items-center justify-center mx-auto">
            <Link2 className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-extrabold text-white">No External Clubs Linked Yet</h2>
          <p className="text-xs sm:text-sm text-slate-300 max-w-lg mx-auto leading-relaxed">
            Paste any external club URL above to mirror its matches, live scores, squad roster, teams, and standings here. Mirrored data cannot be edited locally and reflects upstream updates in real time.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Linked Clubs Directory */}
          <aside className="lg:col-span-3 space-y-2.5">
            <div className="flex items-center justify-between px-1 text-xs font-bold text-slate-300 uppercase tracking-wider">
              <span>Mirrored Directory</span>
              <span className="tabular-nums text-slate-400">{clubs.length}</span>
            </div>

            <div className="space-y-2.5">
              {clubs.map((club) => {
                const isSelected = selectedClub?.id === club.id;
                const isFlashing = liveFlashClubId === club.id;
                const hasLogo = club.logoUrl && !brokenLogos[club.id];
                const isSyncing = syncingClubId === club.id;

                return (
                  <div
                    key={club.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedClubId(club.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedClubId(club.id);
                      }
                    }}
                    className={`w-full text-left p-3.5 rounded-2xl border transition cursor-pointer space-y-2.5 ${
                      isSelected
                        ? 'cs-panel border-cyan-400/60 shadow-[0_0_24px_rgba(34,211,238,0.16)]'
                        : 'bg-slate-900/75 hover:bg-slate-900 border-white/10 hover:border-white/20'
                    } ${isFlashing ? 'ring-2 ring-emerald-400/70' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {hasLogo ? (
                          <img
                            src={club.logoUrl}
                            alt={club.clubName}
                            referrerPolicy="no-referrer"
                            onError={() => setBrokenLogos((b) => ({ ...b, [club.id]: true }))}
                            className="w-10 h-10 rounded-xl object-cover bg-slate-950 border border-white/15 shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/25 to-emerald-500/25 border border-cyan-400/35 text-cyan-200 font-black text-sm flex items-center justify-center shrink-0">
                            {club.clubName.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-white truncate">
                            {club.clubName}
                          </div>
                          <div className="text-[11px] text-cyan-300/90 font-mono truncate">
                            {club.domain}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleManualSync(club.id);
                          }}
                          title="Check source now"
                          aria-label={`Sync ${club.clubName}`}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-cyan-400' : ''}`} />
                        </button>
                        {canUnlink && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmUnlinkClub(club);
                            }}
                            title="Unlink club (Admin only)"
                            aria-label={`Unlink ${club.clubName}`}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/70 text-slate-400 hover:text-rose-300 transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {canUnlink && confirmUnlinkClub?.id === club.id && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="p-2.5 rounded-xl bg-rose-950/75 border border-rose-500/45 space-y-2 text-[11px]"
                      >
                        <p className="font-semibold text-rose-100 leading-snug">
                          Unlink <span className="font-bold text-white">{club.clubName}</span>? It stays permanently linked until you confirm.
                        </p>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={isUnlinking}
                            onClick={() => setConfirmUnlinkClub(null)}
                            className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-200 font-semibold transition cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={isUnlinking}
                            onClick={() => void handleConfirmUnlink()}
                            className="px-2.5 py-1 rounded-lg bg-rose-500 hover:bg-rose-400 disabled:opacity-60 text-white font-extrabold transition cursor-pointer"
                          >
                            {isUnlinking ? 'Unlinking...' : 'Confirm Unlink'}
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] tabular-nums border-t border-white/10">
                      <div>
                        <span className="text-slate-400 block">Matches</span>
                        <span className="font-bold text-white">{club.counts.matches}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Players</span>
                        <span className="font-bold text-white">{club.counts.players}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Standings</span>
                        <span className="font-bold text-white">{club.counts.standings}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[10px] tabular-nums pt-0.5">
                      <span
                        className={`font-semibold ${
                          club.syncStatus === 'ERROR'
                            ? 'text-rose-400'
                            : club.syncStatus === 'SYNCED'
                            ? 'text-emerald-300'
                            : 'text-slate-300'
                        }`}
                      >
                        {club.syncStatus === 'ERROR'
                          ? 'Source unreachable'
                          : club.autoSyncEnabled
                          ? `Auto-sync ${club.syncIntervalSec}s`
                          : 'Auto-sync paused'}
                      </span>
                      <span className="text-slate-400">
                        {formatTimeShort(club.lastCheckedAt)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Right Column: Selected Club Inspector */}
          {selectedClub && (
            <div className="lg:col-span-9 space-y-4 min-w-0">
              {/* Club Hero Header */}
              <div className="cs-panel rounded-2xl border border-white/15 p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    {selectedClub.logoUrl && !brokenLogos[selectedClub.id] ? (
                      <img
                        src={selectedClub.logoUrl}
                        alt={selectedClub.clubName}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenLogos((b) => ({ ...b, [selectedClub.id]: true }))
                        }
                        className="w-14 h-14 rounded-2xl object-cover bg-slate-950 border border-white/15 shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-500/25 to-emerald-500/25 border border-cyan-400/35 text-cyan-200 font-black text-lg flex items-center justify-center shrink-0">
                        {selectedClub.clubName.slice(0, 2).toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg sm:text-xl font-black text-white truncate">
                          {selectedClub.clubName}
                        </h2>
                        <span className="text-[11px] font-bold text-emerald-300 flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          Read-Only Mirror
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
                        <span className="font-semibold text-cyan-300">
                          {PLATFORM_LABELS[selectedClub.platform]}
                        </span>
                        {(selectedClub.city || selectedClub.country) && (
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            {[selectedClub.city, selectedClub.country].filter(Boolean).join(', ')}
                          </span>
                        )}
                        {selectedClub.season && (
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            {selectedClub.season}
                          </span>
                        )}
                      </div>

                      <a
                        href={selectedClub.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-mono text-cyan-300 hover:text-cyan-200 underline underline-offset-2 break-all"
                      >
                        <span>{selectedClub.sourceUrl}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </div>
                  </div>

                  {/* Controls: Sync Now, Auto-Sync Toggle, Interval */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleManualSync(selectedClub.id)}
                      disabled={syncingClubId === selectedClub.id}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:opacity-60 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 transition"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${
                          syncingClubId === selectedClub.id ? 'animate-spin' : ''
                        }`}
                      />
                      <span>Check Source Now</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleToggleAutoSync(selectedClub)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition ${
                        selectedClub.autoSyncEnabled
                          ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/50'
                          : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                      }`}
                    >
                      {selectedClub.autoSyncEnabled ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          <span>Live Auto-Sync On</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          <span>Resume Auto-Sync</span>
                        </>
                      )}
                    </button>

                    <select
                      value={selectedClub.syncIntervalSec}
                      onChange={(e) =>
                        void handleChangeInterval(selectedClub, Number(e.target.value))
                      }
                      aria-label="Selected club sync frequency"
                      className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-semibold text-slate-200 focus:outline-none focus:border-cyan-400"
                    >
                      <option value={10}>10s</option>
                      <option value={15}>15s</option>
                      <option value={30}>30s</option>
                      <option value={60}>60s</option>
                      <option value={120}>2m</option>
                    </select>
                  </div>
                </div>

                {selectedClub.description && (
                  <p className="text-xs text-slate-300 leading-relaxed border-t border-white/10 pt-3">
                    {selectedClub.description}
                  </p>
                )}

                {selectedClub.lastError && (
                  <div className="px-3 py-2 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>Last source check failed: {selectedClub.lastError}</span>
                  </div>
                )}

                {/* Diagnostic Notice when a linked site yielded 0 structured records */}
                {selectedClub.matches.length === 0 &&
                  selectedClub.players.length === 0 &&
                  selectedClub.teams.length === 0 &&
                  selectedClub.standings.length === 0 && (
                    <div className="p-3.5 rounded-xl bg-amber-950/60 border border-amber-400/40 text-xs text-amber-100 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <AlertCircle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                        <div className="space-y-0.5">
                          <div className="font-bold text-amber-200">
                            Connected to source, but 0 structured club records were readable yet
                          </div>
                          <p className="text-[11px] text-amber-100/90 leading-relaxed">
                            {selectedClub.diagnosticHint ||
                              'The linked page may load records inside protected client scripts or require public sharing on the source app.'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleManualSync(selectedClub.id)}
                        disabled={syncingClubId === selectedClub.id}
                        className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-[11px] shrink-0 transition"
                      >
                        Re-Check Deep Source
                      </button>
                    </div>
                  )}

                {/* Key Sync Telemetry Strip (4 balanced metrics) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 tabular-nums">
                  <div className="p-3 rounded-xl bg-slate-950/75 border border-white/10">
                    <span className="text-[11px] text-slate-400 block">Matches Mirrored</span>
                    <span className="text-lg font-black text-white">
                      {selectedClub.teamStats?.totalMatches &&
                      selectedClub.teamStats.totalMatches > selectedClub.matches.length
                        ? `${selectedClub.matches.length} / ${selectedClub.teamStats.totalMatches}`
                        : selectedClub.matches.length}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/75 border border-white/10">
                    <span className="text-[11px] text-slate-400 block">Players Mirrored</span>
                    <span className="text-lg font-black text-white">
                      {selectedClub.players.length}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/75 border border-white/10">
                    <span className="text-[11px] text-slate-400 block">Last Source Update</span>
                    <span className="text-xs font-bold text-emerald-300 block mt-1">
                      {formatDateTimeCompact(selectedClub.lastUpdatedFromSourceAt)}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/75 border border-white/10">
                    <span className="text-[11px] text-slate-400 block">Last Source Check</span>
                    <span className="text-xs font-bold text-cyan-300 block mt-1">
                      {formatDateTimeCompact(selectedClub.lastCheckedAt)}
                    </span>
                  </div>
                </div>

                {/* Official Source Team Record Strip */}
                {selectedClub.teamStats && (
                  <div className="rounded-xl bg-gradient-to-r from-cyan-950/55 via-slate-950/80 to-emerald-950/55 border border-cyan-400/25 p-3.5 space-y-2.5 tabular-nums">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-extrabold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                        <Trophy className="w-3.5 h-3.5 text-amber-400" />
                        Official Source Team Record
                      </span>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-slate-300 font-semibold">
                        {(selectedClub.teamStats.totalDraws ?? 0) > 0 && (
                          <span>Draws {selectedClub.teamStats.totalDraws}</span>
                        )}
                        {(selectedClub.teamStats.totalTie ?? 0) > 0 && (
                          <span>Ties {selectedClub.teamStats.totalTie}</span>
                        )}
                        {(selectedClub.teamStats.totalNoResult ?? 0) > 0 && (
                          <span>NR {selectedClub.teamStats.totalNoResult}</span>
                        )}
                        {selectedClub.teamStats.followerCount !== undefined && (
                          <span>{selectedClub.teamStats.followerCount.toLocaleString()} Followers</span>
                        )}
                        {selectedClub.teamStats.visitCount !== undefined && (
                          <span>{selectedClub.teamStats.visitCount.toLocaleString()} Visits</span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 text-center">
                      <div className="p-2 rounded-lg bg-slate-950/65 border border-white/10">
                        <span className="text-[10px] uppercase text-slate-400 block font-bold">Played</span>
                        <span className="text-base font-black text-white">
                          {selectedClub.teamStats.totalMatches ?? 0}
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-emerald-950/50 border border-emerald-500/25">
                        <span className="text-[10px] uppercase text-emerald-300/90 block font-bold">Won</span>
                        <span className="text-base font-black text-emerald-300">
                          {selectedClub.teamStats.totalWin ?? 0}
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-rose-950/45 border border-rose-500/25">
                        <span className="text-[10px] uppercase text-rose-300/90 block font-bold">Lost</span>
                        <span className="text-base font-black text-rose-300">
                          {selectedClub.teamStats.totalLose ?? 0}
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-950/65 border border-white/10">
                        <span className="text-[10px] uppercase text-slate-400 block font-bold">Win %</span>
                        <span className="text-base font-black text-amber-300">
                          {selectedClub.teamStats.totalMatches && selectedClub.teamStats.totalMatches > 0
                            ? `${(
                                ((selectedClub.teamStats.totalWin ?? 0) /
                                  selectedClub.teamStats.totalMatches) *
                                100
                              ).toFixed(1)}%`
                            : '—'}
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-950/65 border border-white/10">
                        <span className="text-[10px] uppercase text-slate-400 block font-bold">Total Runs</span>
                        <span className="text-base font-black text-cyan-300">
                          {selectedClub.teamStats.totalRuns !== undefined
                            ? selectedClub.teamStats.totalRuns.toLocaleString()
                            : '—'}
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-950/65 border border-white/10">
                        <span className="text-[10px] uppercase text-slate-400 block font-bold">Squad</span>
                        <span className="text-base font-black text-white">
                          {selectedClub.teamStats.playerCount ?? selectedClub.players.length}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Navigation Sub-Tabs + Search */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="cs-tab-rail p-1 rounded-2xl flex flex-wrap items-center gap-1 text-xs font-bold">
                  {(
                    [
                      {
                        id: 'overview',
                        label: 'All Club Data',
                        icon: <Globe className="w-3.5 h-3.5" />,
                      },
                      {
                        id: 'leaders',
                        label: 'Top 5 Leaders',
                        icon: <Award className="w-3.5 h-3.5" />,
                      },
                      {
                        id: 'matches',
                        label: `Matches (${selectedClub.matches.length})`,
                        icon: <Radio className="w-3.5 h-3.5" />,
                      },
                      {
                        id: 'players',
                        label: `Squad (${selectedClub.players.length})`,
                        icon: <Users className="w-3.5 h-3.5" />,
                      },
                      {
                        id: 'standings',
                        label: `Standings (${selectedClub.standings.length})`,
                        icon: <Trophy className="w-3.5 h-3.5" />,
                      },
                      {
                        id: 'updates',
                        label: `Updates (${selectedClub.updatesFeed.length})`,
                        icon: <Activity className="w-3.5 h-3.5" />,
                      },
                      {
                        id: 'inspector',
                        label: 'Source Lock',
                        icon: <ShieldCheck className="w-3.5 h-3.5" />,
                      },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      className={`min-h-[36px] px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition tabular-nums ${
                        activeTab === t.id
                          ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 font-extrabold shadow'
                          : 'text-slate-200 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {t.icon}
                      <span>{t.label}</span>
                    </button>
                  ))}
                </div>

                {(activeTab === 'matches' || activeTab === 'players') && (
                  <div className="relative min-w-[200px] flex-1 sm:flex-initial">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={
                        activeTab === 'matches' ? 'Filter matches...' : 'Search squad...'
                      }
                      className="w-full min-h-[36px] pl-8 pr-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                )}
              </div>

              {/* TAB 0: ALL CLUB DATA OVERVIEW */}
              {activeTab === 'overview' && (
                <div className="space-y-4">
                  {/* Top 5 Batsmen, Bowlers & Fielders Showcase */}
                  <LinkedClubLeaders
                    players={selectedClub.players}
                    clubName={selectedClub.clubName}
                    fieldingMatchesCompiled={selectedClub.teamStats?.fieldingMatchesCompiled}
                    onViewFullSquad={(sortKey) => {
                      setPlayerSort(sortKey);
                      setActiveTab('players');
                    }}
                  />

                  {/* Matches Preview */}
                  <div className="cs-panel rounded-2xl border border-white/12 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                          <Radio className="w-4 h-4 text-rose-400" />
                          <span>
                            Mirrored Matches ({selectedClub.matches.length}
                            {selectedClub.teamStats?.totalMatches &&
                            selectedClub.teamStats.totalMatches > selectedClub.matches.length
                              ? ` of ${selectedClub.teamStats.totalMatches}`
                              : ''}
                            )
                          </span>
                        </h3>
                        {selectedClub.teamStats?.totalMatches &&
                          selectedClub.teamStats.totalMatches > selectedClub.matches.length && (
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              Showing latest {selectedClub.matches.length} of {selectedClub.teamStats.totalMatches} matches published on the source team feed.
                            </p>
                          )}
                      </div>
                      {selectedClub.matches.length > 4 && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('matches')}
                          className="text-xs font-bold text-cyan-300 hover:text-white transition"
                        >
                          View all matches
                        </button>
                      )}
                    </div>
                    {selectedClub.matches.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        No matches were present in the synced snapshot.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {selectedClub.matches.slice(0, 4).map((m) => (
                          <div
                            key={m.id}
                            className="p-3.5 rounded-xl bg-slate-950/75 border border-white/10 space-y-2 tabular-nums"
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="font-semibold text-slate-300 truncate">
                                {[m.competition, m.format].filter(Boolean).join(' · ') || 'Club Match'}
                              </span>
                              <span
                                className={`font-extrabold uppercase shrink-0 ${
                                  m.status === 'Live'
                                    ? 'text-rose-400'
                                    : m.status === 'Completed'
                                    ? 'text-emerald-300'
                                    : 'text-cyan-300'
                                }`}
                              >
                                {m.status}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-xs font-bold text-white gap-2">
                              <span className="truncate">{m.teamA}</span>
                              <span className="font-mono text-cyan-200 shrink-0">{m.scoreA || '—'}</span>
                            </div>
                            <div className="flex items-center justify-between text-xs font-bold text-white gap-2">
                              <span className="truncate">{m.teamB}</span>
                              <span className="font-mono text-slate-200 shrink-0">{m.scoreB || '—'}</span>
                            </div>
                            {m.resultText && (
                              <p className="text-[11px] font-semibold text-amber-300">{m.resultText}</p>
                            )}
                            {m.playerOfMatch && (
                              <p className="text-[11px] text-emerald-300 flex items-center gap-1 truncate">
                                <Award className="w-3 h-3 shrink-0" />
                                <span className="truncate">
                                  POTM: <strong className="font-bold">{m.playerOfMatch}</strong>
                                  {m.playerOfMatchSummary ? ` (${m.playerOfMatchSummary})` : ''}
                                </span>
                              </p>
                            )}
                            {(m.venue || m.dateText) && (
                              <p className="text-[10px] text-slate-400 truncate">
                                {[m.venue, m.dateText].filter(Boolean).join(' · ')}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Squad Preview + Standings Preview */}
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                    <div className="cs-panel rounded-2xl border border-white/12 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                          <Users className="w-4 h-4 text-cyan-400" />
                          <span>Top Performers &amp; Squad ({selectedClub.players.length})</span>
                        </h3>
                        {selectedClub.players.length > 8 && (
                          <button
                            type="button"
                            onClick={() => setActiveTab('players')}
                            className="text-xs font-bold text-cyan-300 hover:text-white transition"
                          >
                            Full squad
                          </button>
                        )}
                      </div>
                      {overviewTopPlayers.length === 0 ? (
                        <p className="text-xs text-slate-400">
                          No player roster returned by the source link.
                        </p>
                      ) : (
                        <div className="divide-y divide-white/10 text-xs tabular-nums">
                          {overviewTopPlayers.map((p) => (
                            <div key={p.id} className="py-2 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                {p.photoUrl && !brokenLogos[`p_${p.id}`] ? (
                                  <img
                                    src={p.photoUrl}
                                    alt={p.name}
                                    referrerPolicy="no-referrer"
                                    onError={() => setBrokenLogos((b) => ({ ...b, [`p_${p.id}`]: true }))}
                                    className="w-7 h-7 rounded-lg object-cover bg-slate-800 border border-white/10 shrink-0"
                                  />
                                ) : (
                                  <div className="w-7 h-7 rounded-lg bg-slate-800 border border-white/10 text-cyan-300 font-bold text-[10px] flex items-center justify-center shrink-0">
                                    {p.name.slice(0, 2).toUpperCase()}
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <div className="font-bold text-white truncate">{p.name}</div>
                                  <div className="text-[11px] text-slate-400 truncate">
                                    {[p.role, p.isWicketKeeper ? 'WK' : undefined, p.matches !== undefined ? `${p.matches} mat` : undefined]
                                      .filter(Boolean)
                                      .join(' · ') || 'Squad Member'}
                                  </div>
                                </div>
                              </div>
                              <div className="text-right shrink-0 font-semibold">
                                {p.runs !== undefined && (
                                  <span className="text-cyan-300">{p.runs} r</span>
                                )}
                                {p.runs !== undefined && p.wickets !== undefined && (
                                  <span className="text-slate-500"> · </span>
                                )}
                                {p.wickets !== undefined && (
                                  <span className="text-emerald-300">{p.wickets} w</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="cs-panel rounded-2xl border border-white/12 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                          <Trophy className="w-4 h-4 text-amber-400" />
                          <span>Standings &amp; Teams ({selectedClub.standings.length || selectedClub.teams.length})</span>
                        </h3>
                        {(selectedClub.standings.length > 0 || selectedClub.teams.length > 0) && (
                          <button
                            type="button"
                            onClick={() => setActiveTab('standings')}
                            className="text-xs font-bold text-cyan-300 hover:text-white transition"
                          >
                            Full table
                          </button>
                        )}
                      </div>
                      {selectedClub.standings.length > 0 ? (
                        <div className="divide-y divide-white/10 text-xs tabular-nums">
                          {selectedClub.standings.slice(0, 6).map((st, idx) => (
                            <div key={st.id} className="py-2 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-slate-400 font-bold w-5">{st.position ?? idx + 1}</span>
                                <span className="font-bold text-white truncate">{st.teamName}</span>
                              </div>
                              <span className="font-extrabold text-amber-300 shrink-0">
                                {st.points ?? 0} pts {st.nrr ? `(${st.nrr})` : ''}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : selectedClub.teams.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {selectedClub.teams.slice(0, 6).map((tm) => (
                            <div
                              key={tm.id}
                              className="p-2.5 rounded-xl bg-slate-950/75 border border-white/10 font-bold text-white truncate"
                            >
                              {tm.name}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400">
                          No standings table or teams listed on this URL.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Extracted Source Highlights if available */}
                  {selectedClub.sourceHighlights && selectedClub.sourceHighlights.length > 0 && (
                    <div className="cs-panel rounded-2xl border border-white/12 p-4 space-y-2">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                        Extracted Source Summary
                      </h3>
                      <ul className="space-y-1.5 text-xs text-slate-200 list-disc pl-4">
                        {selectedClub.sourceHighlights.map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 1: REAL-TIME SOURCE UPDATES FEED */}
              {activeTab === 'updates' && (
                <div className="cs-panel rounded-2xl border border-white/12 p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                      <Clock className="w-4 h-4 text-cyan-400" />
                      <span>Real-Time External Change Log</span>
                    </h3>
                    <span className="text-[11px] text-slate-400">
                      Only source-verified diffs appear here
                    </span>
                  </div>

                  {selectedClub.updatesFeed.length === 0 ? (
                    <p className="text-xs text-slate-400 py-6 text-center">
                      No upstream changes recorded yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-white/10">
                      {selectedClub.updatesFeed.map((evt: LinkedClubUpdateEvent) => (
                        <div
                          key={evt.id}
                          className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 text-[11px] font-bold">
                              <span className="text-cyan-300 uppercase tracking-wide">
                                {evt.category}
                              </span>
                              <span className="text-slate-500">·</span>
                              <span className="text-slate-400 font-mono">
                                {evt.changedFields.join(', ')}
                              </span>
                            </div>
                            <p className="text-xs sm:text-sm font-semibold text-white">
                              {evt.summary}
                            </p>
                          </div>
                          <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                            {formatDateTimeCompact(evt.timestamp)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: MATCHES & SCORES */}
              {activeTab === 'matches' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      {(['ALL', 'Live', 'Fixture', 'Completed'] as MatchFilter[]).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setMatchFilter(status)}
                          className={`px-3 py-1 rounded-lg font-bold transition ${
                            matchFilter === status
                              ? 'bg-cyan-400 text-slate-950'
                              : 'bg-slate-900 border border-white/10 text-slate-300 hover:text-white'
                          }`}
                        >
                          {status === 'ALL' ? 'All Matches' : status}
                        </button>
                      ))}
                    </div>
                    {selectedClub.teamStats?.totalMatches &&
                      selectedClub.teamStats.totalMatches > selectedClub.matches.length && (
                        <span className="text-[11px] text-amber-200/90 font-semibold">
                          Showing latest {selectedClub.matches.length} of {selectedClub.teamStats.totalMatches} matches published on the source team feed
                        </span>
                      )}
                  </div>

                  {filteredMatches.length === 0 ? (
                    <div className="cs-panel rounded-2xl border border-white/12 p-8 text-center text-xs text-slate-400">
                      No matches available in this source snapshot for the selected filter.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {filteredMatches.map((m: LinkedClubMatchRecord) => (
                        <div
                          key={m.id}
                          className="cs-panel rounded-2xl border border-white/12 p-4 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-bold text-slate-300 truncate">
                              {[m.competition, m.format].filter(Boolean).join(' · ') || 'Club Fixture'}
                            </span>
                            <span
                              className={`font-extrabold uppercase shrink-0 ${
                                m.status === 'Live'
                                  ? 'text-rose-400'
                                  : m.status === 'Completed'
                                  ? 'text-emerald-300'
                                  : 'text-cyan-300'
                              }`}
                            >
                              {m.status}
                            </span>
                          </div>

                          <div className="space-y-1.5 text-sm tabular-nums">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-white truncate">{m.teamA}</span>
                              <span className="font-mono font-extrabold text-cyan-200 shrink-0">
                                {m.scoreA || '—'}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-white truncate">{m.teamB}</span>
                              <span className="font-mono font-extrabold text-slate-200 shrink-0">
                                {m.scoreB || '—'}
                              </span>
                            </div>
                          </div>

                          {m.resultText && (
                            <p className="text-xs font-semibold text-amber-300 pt-1.5 border-t border-white/10">
                              {m.resultText}
                            </p>
                          )}

                          {m.tossText && (
                            <p className="text-[11px] text-slate-300">
                              <span className="text-slate-400 font-semibold">Toss:</span> {m.tossText}
                            </p>
                          )}

                          {m.playerOfMatch && (
                            <p className="text-[11px] text-emerald-300 flex items-start gap-1.5">
                              <Award className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-300" />
                              <span>
                                <strong className="font-bold">Player of the Match:</strong> {m.playerOfMatch}
                                {m.playerOfMatchSummary ? ` — ${m.playerOfMatchSummary}` : ''}
                              </span>
                            </p>
                          )}

                          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 pt-1 border-t border-white/5">
                            <span className="truncate">
                              {[m.venue, m.dateText].filter(Boolean).join(' · ') || 'Source schedule'}
                            </span>
                            {m.externalUrl && (
                              <a
                                href={m.externalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-0.5 text-cyan-300 hover:text-cyan-200 font-semibold shrink-0"
                              >
                                <span>Summary</span>
                                <ArrowUpRight className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 0B: DEDICATED TOP 5 LEADERS SHOWCASE */}
              {activeTab === 'leaders' && (
                <LinkedClubLeaders
                  players={selectedClub.players}
                  clubName={selectedClub.clubName}
                  fieldingMatchesCompiled={selectedClub.teamStats?.fieldingMatchesCompiled}
                  onViewFullSquad={(sortKey) => {
                    setPlayerSort(sortKey);
                    setActiveTab('players');
                  }}
                />
              )}

              {/* TAB 3: SQUAD & PLAYERS */}
              {activeTab === 'players' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-slate-400 font-semibold mr-1">Sort by:</span>
                      {(
                        [
                          { id: 'runs', label: 'Runs' },
                          { id: 'wickets', label: 'Wickets' },
                          { id: 'catches', label: 'Catches' },
                          { id: 'matches', label: 'Matches' },
                          { id: 'name', label: 'Name' },
                        ] as { id: PlayerSort; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPlayerSort(opt.id)}
                          className={`px-3 py-1 rounded-lg font-bold transition ${
                            playerSort === opt.id
                              ? 'bg-cyan-400 text-slate-950'
                              : 'bg-slate-900 border border-white/10 text-slate-300 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      Showing {sortedPlayers.length} of {selectedClub.players.length} players
                    </span>
                  </div>

                  <div className="cs-panel rounded-2xl border border-white/12 overflow-hidden">
                    {sortedPlayers.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-400">
                        No player records match your search filter.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs tabular-nums min-w-[820px]">
                          <thead>
                            <tr className="bg-slate-950/85 border-b border-white/10 text-slate-400 uppercase text-[10px]">
                              <th className="py-3 px-3.5 font-bold">Player</th>
                              <th className="py-3 px-2 font-bold text-right">Mat</th>
                              <th className="py-3 px-2 font-bold text-right">Runs</th>
                              <th className="py-3 px-2 font-bold text-right">HS</th>
                              <th className="py-3 px-2 font-bold text-right">Avg</th>
                              <th className="py-3 px-2 font-bold text-right">SR</th>
                              <th className="py-3 px-2 font-bold text-right">4s/6s</th>
                              <th className="py-3 px-2 font-bold text-right">50/100</th>
                              <th className="py-3 px-2 font-bold text-right">Wkts</th>
                              <th className="py-3 px-2 font-bold text-right">Ov</th>
                              <th className="py-3 px-2 font-bold text-right">Econ</th>
                              <th className="py-3 px-2 font-bold text-right">Bowl Avg</th>
                              <th className="py-3 px-3.5 font-bold text-right">Ct / Dis</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/10">
                            {sortedPlayers.map((p) => (
                              <tr key={p.id} className="hover:bg-white/5 transition">
                                <td className="py-2.5 px-3.5">
                                  <div className="flex items-center gap-2.5 min-w-[190px]">
                                    {p.photoUrl && !brokenLogos[`t_${p.id}`] ? (
                                      <img
                                        src={p.photoUrl}
                                        alt={p.name}
                                        referrerPolicy="no-referrer"
                                        onError={() =>
                                          setBrokenLogos((b) => ({ ...b, [`t_${p.id}`]: true }))
                                        }
                                        className="w-8 h-8 rounded-lg object-cover bg-slate-800 border border-white/10 shrink-0"
                                      />
                                    ) : (
                                      <div className="w-8 h-8 rounded-lg bg-slate-800 border border-white/10 text-cyan-300 font-bold text-[10px] flex items-center justify-center shrink-0">
                                        {p.name.slice(0, 2).toUpperCase()}
                                      </div>
                                    )}
                                    <div className="min-w-0">
                                      <div className="font-bold text-white truncate max-w-[190px] flex items-center gap-1.5">
                                        <span className="truncate">{p.name}</span>
                                        {p.jerseyNumber && (
                                          <span className="text-[10px] font-mono text-slate-400 shrink-0">
                                            #{p.jerseyNumber}
                                          </span>
                                        )}
                                        {p.isWicketKeeper && (
                                          <span className="text-[10px] font-extrabold text-amber-300 shrink-0">
                                            WK
                                          </span>
                                        )}
                                      </div>
                                      <div className="text-[10px] text-slate-400 truncate max-w-[210px]">
                                        {[p.role, p.battingStyle, p.bowlingStyle, p.city]
                                          .filter(Boolean)
                                          .join(' · ') || p.teamName || 'Squad Player'}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-2.5 px-2 text-right text-slate-200 font-semibold">
                                  {p.matches ?? '—'}
                                </td>
                                <td className="py-2.5 px-2 text-right text-cyan-300 font-bold">
                                  {p.runs ?? '—'}
                                </td>
                                <td className="py-2.5 px-2 text-right text-slate-200">
                                  {p.highScore || '—'}
                                </td>
                                <td className="py-2.5 px-2 text-right text-slate-300">
                                  {p.average !== undefined ? p.average.toFixed(1) : '—'}
                                </td>
                                <td className="py-2.5 px-2 text-right text-slate-300">
                                  {p.strikeRate !== undefined ? p.strikeRate.toFixed(1) : '—'}
                                </td>
                                <td className="py-2.5 px-2 text-right text-slate-300">
                                  {p.fours !== undefined || p.sixes !== undefined
                                    ? `${p.fours ?? 0}/${p.sixes ?? 0}`
                                    : '—'}
                                </td>
                                <td className="py-2.5 px-2 text-right text-amber-200">
                                  {p.fifties !== undefined || p.hundreds !== undefined
                                    ? `${p.fifties ?? 0}/${p.hundreds ?? 0}`
                                    : '—'}
                                </td>
                                <td className="py-2.5 px-2 text-right text-emerald-300 font-bold">
                                  {p.wickets ?? '—'}
                                </td>
                                <td className="py-2.5 px-2 text-right text-slate-300">
                                  {p.overs || '—'}
                                </td>
                                <td className="py-2.5 px-2 text-right text-slate-300">
                                  {p.economy !== undefined ? p.economy.toFixed(2) : '—'}
                                </td>
                                <td className="py-2.5 px-2 text-right text-slate-300">
                                  {p.bowlingAverage !== undefined
                                    ? p.bowlingAverage.toFixed(1)
                                    : '—'}
                                </td>
                                <td className="py-2.5 px-3.5 text-right text-sky-300 font-bold whitespace-nowrap">
                                  {p.catches !== undefined || p.stumpings !== undefined || p.runOuts !== undefined
                                    ? `${p.catches ?? 0}${(p.stumpings ?? 0) > 0 || (p.runOuts ?? 0) > 0 ? ` (${p.totalDismissals ?? ((p.catches ?? 0) + (p.stumpings ?? 0) + (p.runOuts ?? 0))})` : ''}`
                                    : '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: STANDINGS & TEAMS */}
              {activeTab === 'standings' && (
                <div className="space-y-4">
                  <div className="cs-panel rounded-2xl border border-white/12 overflow-hidden">
                    <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
                      <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                        <Trophy className="w-4 h-4 text-amber-400" />
                        <span>Competition Standings</span>
                      </h3>
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        {selectedClub.standings.length} Entries
                      </span>
                    </div>

                    {selectedClub.standings.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400">
                        No standings table published on the linked source page.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs tabular-nums">
                          <thead>
                            <tr className="bg-slate-950/80 border-b border-white/10 text-slate-400 uppercase text-[10px]">
                              <th className="py-2.5 px-4 font-bold">#</th>
                              <th className="py-2.5 px-3 font-bold">Team</th>
                              <th className="py-2.5 px-3 font-bold text-right">P</th>
                              <th className="py-2.5 px-3 font-bold text-right">W</th>
                              <th className="py-2.5 px-3 font-bold text-right">L</th>
                              <th className="py-2.5 px-3 font-bold text-right">NRR</th>
                              <th className="py-2.5 px-4 font-bold text-right">Pts</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/10">
                            {selectedClub.standings.map((st, idx) => (
                              <tr key={st.id} className="hover:bg-white/5 transition">
                                <td className="py-2.5 px-4 font-bold text-slate-400">
                                  {st.position ?? idx + 1}
                                </td>
                                <td className="py-2.5 px-3 font-bold text-white">
                                  {st.teamName}
                                </td>
                                <td className="py-2.5 px-3 text-right text-slate-200">
                                  {st.played ?? '—'}
                                </td>
                                <td className="py-2.5 px-3 text-right text-emerald-300 font-semibold">
                                  {st.won ?? '—'}
                                </td>
                                <td className="py-2.5 px-3 text-right text-rose-300">
                                  {st.lost ?? '—'}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono text-slate-300">
                                  {st.nrr ?? '—'}
                                </td>
                                <td className="py-2.5 px-4 text-right font-extrabold text-amber-300">
                                  {st.points ?? '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {selectedClub.teams.length > 0 && (
                    <div className="cs-panel rounded-2xl border border-white/12 p-4 space-y-3">
                      <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                        <Shield className="w-4 h-4 text-cyan-400" />
                        <span>Registered Club Squads ({selectedClub.teams.length})</span>
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {selectedClub.teams.map((tm) => (
                          <div
                            key={tm.id}
                            className="p-3 rounded-xl bg-slate-950/75 border border-white/10 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-white truncate">{tm.name}</div>
                              <div className="text-[11px] text-slate-400 truncate">
                                {[tm.division, tm.captain ? `Capt: ${tm.captain}` : undefined]
                                  .filter(Boolean)
                                  .join(' · ') || 'Source Registered Squad'}
                              </div>
                            </div>
                            {tm.playersCount !== undefined && (
                              <span className="font-bold text-cyan-300 tabular-nums shrink-0">
                                {tm.playersCount} players
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: SOURCE VERIFICATION & READ-ONLY LOCK INSPECTOR */}
              {activeTab === 'inspector' && (
                <div className="cs-panel rounded-2xl border border-white/12 p-4 sm:p-5 space-y-3 text-xs">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-300">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Read-Only Cryptographic Source Mirror</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Every record displayed in this club mirror is locked against local edits. Updates occur exclusively when the server detects a SHA-256 content change from the upstream source link.
                  </p>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 tabular-nums">
                    <div className="p-3 rounded-xl bg-slate-950/80 border border-white/10">
                      <dt className="text-slate-400 text-[11px]">Linked Source URL</dt>
                      <dd className="font-mono text-cyan-300 break-all mt-0.5">
                        {selectedClub.sourceUrl}
                      </dd>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950/80 border border-white/10">
                      <dt className="text-slate-400 text-[11px]">Resolved Feed Endpoint</dt>
                      <dd className="font-mono text-slate-200 break-all mt-0.5">
                        {selectedClub.resolvedFetchUrl}
                      </dd>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950/80 border border-white/10">
                      <dt className="text-slate-400 text-[11px]">Source Snapshot SHA-256</dt>
                      <dd className="font-mono text-emerald-300 break-all mt-0.5">
                        {selectedClub.contentHash}
                      </dd>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950/80 border border-white/10">
                      <dt className="text-slate-400 text-[11px]">Sync Performance &amp; Policy</dt>
                      <dd className="text-slate-200 font-semibold mt-0.5">
                        {selectedClub.lastSyncLatencyMs !== undefined
                          ? `${selectedClub.lastSyncLatencyMs} ms upstream latency`
                          : 'Verified'}{' '}
                        · Read-Only Mode Enforced
                      </dd>
                    </div>
                  </dl>

                  <div className="p-3 rounded-xl bg-emerald-950/45 border border-emerald-500/30 flex items-start gap-2.5 text-[11px] text-emerald-100">
                    <Lock className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                    <span>
                      This club link is permanently protected across app updates, restarts, and user logouts. Only an authenticated App Admin can unlink it using explicit confirmation.
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
