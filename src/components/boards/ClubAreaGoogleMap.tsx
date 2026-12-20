import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  InfoWindow,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { BoardBoundary, CricketBoard, Player, TournamentTeam } from '../../types';
import {
  LatLng,
  calculatePolygonAreaSqKm,
  formatAreaLabel,
  getDefaultClubColor,
  getPlayerCoords,
  getPlayerLocationLabel,
  getPlayerMapUrl,
  getPolygonCenter,
  getTeamCoords,
  getTeamMapUrl,
} from '../../utils/locationUtils';
import {
  MapPin,
  Shield,
  Users,
  Maximize2,
  ExternalLink,
  Navigation,
  Search,
  Layers,
  AlertCircle,
  Loader2,
  User,
  Lock,
  Pentagon,
} from 'lucide-react';

interface ClubAreaGoogleMapProps {
  board: CricketBoard;
  teams: TournamentTeam[];
  players: Player[];
  selectedTeamId: string | 'ALL';
  onSelectTeamFilter: (teamId: string | 'ALL') => void;
  onSelectPlayer?: (playerId: string) => void;
  isSharedView?: boolean;
  canEditBoundaries?: boolean;
  onEditClubBoundary?: (team: TournamentTeam) => void;
}

type MapMode = 'roadmap' | 'satellite' | 'hybrid';

interface ResolvedPin {
  id: string;
  kind: 'club' | 'player';
  title: string;
  subtitle: string;
  locationLabel: string;
  mapUrl: string | null;
  coords: LatLng;
  source: 'exact' | 'geocoded';
  teamId?: string;
  teamName?: string;
  playerId?: string;
  photoUrl?: string;
  role?: string;
  initials: string;
}

interface UnpinnedItem {
  id: string;
  kind: 'club' | 'player';
  name: string;
  teamName?: string;
  label: string;
  mapUrl: string | null;
}

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';
const ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

function getInitials(name: string): string {
  const parts = (name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function normalizeQueryText(val?: string | null): string {
  if (!val) return '';
  const trimmed = val.trim();
  if (!trimmed) return '';
  const lower = trimmed.toLowerCase();
  if (
    lower === 'protected' ||
    lower === 'hidden' ||
    lower === 'n/a' ||
    lower === 'na' ||
    lower === 'none' ||
    lower === 'pinned location' ||
    lower.startsWith('http://') ||
    lower.startsWith('https://')
  ) {
    return '';
  }
  return trimmed;
}

function MapViewportController({
  pins,
  focusedPin,
  fitTrigger,
}: {
  pins: ResolvedPin[];
  focusedPin: ResolvedPin | null;
  fitTrigger: number;
}) {
  const map = useMap();
  const coreLib = useMapsLibrary('core');
  const initialFitDoneRef = useRef(false);

  useEffect(() => {
    if (!map || !focusedPin) return;
    map.panTo(focusedPin.coords);
    const currentZoom = map.getZoom() ?? 10;
    if (currentZoom < 14) {
      map.setZoom(15);
    }
  }, [map, focusedPin]);

  useEffect(() => {
    if (!map || pins.length === 0) return;
    if (initialFitDoneRef.current && fitTrigger === 0) return;

    if (pins.length === 1) {
      map.panTo(pins[0].coords);
      map.setZoom(15);
      initialFitDoneRef.current = true;
    } else if (coreLib?.LatLngBounds) {
      const bounds = new coreLib.LatLngBounds();
      pins.forEach((p) => bounds.extend(p.coords));
      map.fitBounds(bounds, { top: 56, right: 48, bottom: 56, left: 48 });
      initialFitDoneRef.current = true;
    }
  }, [map, coreLib, pins, fitTrigger]);

  return null;
}

function SavedBoundaryOverlay({ boundary }: { boundary?: BoardBoundary }) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const polygonRef = useRef<any>(null);

  useEffect(() => {
    if (!map || !mapsLib?.Polygon) return;
    if (!boundary || !boundary.points || boundary.points.length < 3) {
      if (polygonRef.current) {
        polygonRef.current.setMap(null);
        polygonRef.current = null;
      }
      return;
    }
    const color = boundary.color || '#10b981';
    if (!polygonRef.current) {
      polygonRef.current = new mapsLib.Polygon({
        map,
        paths: boundary.points,
        strokeColor: color,
        strokeOpacity: 0.9,
        strokeWeight: 2.5,
        fillColor: color,
        fillOpacity: 0.12,
        clickable: false,
        zIndex: 5,
      });
    } else {
      polygonRef.current.setOptions({
        paths: boundary.points,
        strokeColor: color,
        fillColor: color,
      });
      polygonRef.current.setMap(map);
    }
  }, [map, mapsLib, boundary]);

  useEffect(() => {
    return () => {
      if (polygonRef.current) {
        polygonRef.current.setMap(null);
        polygonRef.current = null;
      }
    };
  }, []);

  return null;
}

function ClubBoundaryPolygon({
  points,
  color,
  isHighlighted,
}: {
  points: { lat: number; lng: number }[];
  color: string;
  isHighlighted: boolean;
}) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const polygonRef = useRef<any>(null);

  useEffect(() => {
    if (!map || !mapsLib?.Polygon) return;
    if (!points || points.length < 3) {
      if (polygonRef.current) polygonRef.current.setMap(null);
      return;
    }
    if (!polygonRef.current) {
      polygonRef.current = new mapsLib.Polygon({
        map,
        paths: points,
        strokeColor: color,
        strokeOpacity: isHighlighted ? 1 : 0.85,
        strokeWeight: isHighlighted ? 3.5 : 2,
        fillColor: color,
        fillOpacity: isHighlighted ? 0.24 : 0.14,
        clickable: false,
        zIndex: isHighlighted ? 15 : 8,
      });
    } else {
      polygonRef.current.setOptions({
        paths: points,
        strokeColor: color,
        strokeOpacity: isHighlighted ? 1 : 0.85,
        strokeWeight: isHighlighted ? 3.5 : 2,
        fillColor: color,
        fillOpacity: isHighlighted ? 0.24 : 0.14,
        zIndex: isHighlighted ? 15 : 8,
      });
      polygonRef.current.setMap(map);
    }
  }, [map, mapsLib, points, color, isHighlighted]);

  useEffect(() => {
    return () => {
      if (polygonRef.current) {
        polygonRef.current.setMap(null);
        polygonRef.current = null;
      }
    };
  }, []);

  return null;
}

const PinMarker: React.FC<{
  pin: ResolvedPin;
  isSelected: boolean;
  coLocatedCount: number;
  onSelect: (pin: ResolvedPin) => void;
  onClose: () => void;
  coLocatedPins: ResolvedPin[];
  onSelectPlayer?: (playerId: string) => void;
  isSharedView?: boolean;
  canEditBoundaries?: boolean;
  onEditTeamBoundary?: (teamId: string) => void;
}> = ({
  pin,
  isSelected,
  coLocatedCount,
  onSelect,
  onClose,
  coLocatedPins,
  onSelectPlayer,
  isSharedView,
  canEditBoundaries,
  onEditTeamBoundary,
}) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const isClub = pin.kind === 'club';

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={pin.coords}
        title={pin.title}
        zIndex={isSelected ? 100 : isClub ? 60 : 25}
        onClick={() => onSelect(pin)}
      >
        {isClub ? (
          <div className="relative flex flex-col items-center cursor-pointer group">
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border-2 shadow-[0_6px_18px_rgba(0,0,0,0.45)] transition-transform ${
                isSelected
                  ? 'bg-amber-400 border-white text-slate-950 scale-110'
                  : 'bg-emerald-600 border-white text-white group-hover:scale-105'
              }`}
            >
              <Shield className="w-3.5 h-3.5 shrink-0" />
              <span className="text-[11px] font-black tracking-tight max-w-[120px] truncate">
                {pin.title}
              </span>
            </div>
            <div
              className={`w-0 h-0 border-l-[6px] border-r-[6px] border-t-[7px] border-l-transparent border-r-transparent ${
                isSelected ? 'border-t-amber-400' : 'border-t-emerald-600'
              }`}
            />
          </div>
        ) : (
          <div className="relative flex flex-col items-center cursor-pointer group">
            <div
              className={`w-9 h-9 rounded-full border-2 overflow-hidden flex items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.45)] transition-transform ${
                isSelected
                  ? 'bg-cyan-400 border-white text-slate-950 scale-110 ring-4 ring-cyan-400/35'
                  : 'bg-slate-900 border-cyan-300 text-cyan-200 group-hover:scale-110'
              }`}
            >
              {pin.photoUrl ? (
                <img
                  src={pin.photoUrl}
                  alt={pin.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-[11px] font-black">{pin.initials}</span>
              )}
            </div>
            {coLocatedCount > 1 && (
              <span className="absolute -top-1.5 -right-1.5 px-1.5 min-w-[18px] h-[18px] rounded-full bg-amber-400 text-slate-950 text-[10px] font-black flex items-center justify-center border border-slate-950">
                {coLocatedCount}
              </span>
            )}
            <div className="w-2 h-2 rotate-45 -mt-1 bg-cyan-300 border-r border-b border-white" />
          </div>
        )}
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow
          anchor={marker}
          onCloseClick={onClose}
          maxWidth={290}
        >
          <div className="text-slate-900 p-1 min-w-[215px] max-w-[260px] space-y-2">
            <div className="flex items-start gap-2.5">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 overflow-hidden ${
                  isClub ? 'bg-emerald-100 text-emerald-700' : 'bg-cyan-100 text-cyan-800'
                }`}
              >
                {isClub ? (
                  <Shield className="w-5 h-5" />
                ) : pin.photoUrl ? (
                  <img
                    src={pin.photoUrl}
                    alt={pin.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <span
                  className={`inline-block text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded mb-0.5 ${
                    isClub ? 'bg-emerald-600 text-white' : 'bg-cyan-700 text-white'
                  }`}
                >
                  {isClub ? 'Registered Club' : 'Registered Player'}
                </span>
                <h4 className="text-sm font-black text-slate-950 leading-tight truncate">
                  {pin.title}
                </h4>
                <p className="text-[11px] text-slate-600 truncate">{pin.subtitle}</p>
              </div>
            </div>

            <div className="bg-slate-100 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-700 space-y-0.5">
              <div className="flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                <span className="font-semibold leading-snug break-words">
                  {pin.locationLabel || `${pin.coords.lat.toFixed(5)}, ${pin.coords.lng.toFixed(5)}`}
                </span>
              </div>
              <div className="text-[10px] text-slate-500 pl-5 font-mono">
                {pin.coords.lat.toFixed(5)}, {pin.coords.lng.toFixed(5)}
                {pin.source === 'geocoded' ? ' • Resolved address' : ' • Exact pin'}
              </div>
            </div>

            {coLocatedPins.length > 1 && (
              <div className="space-y-1 pt-1 border-t border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Same location ({coLocatedPins.length})
                </span>
                <div className="flex flex-wrap gap-1">
                  {coLocatedPins
                    .filter((item) => item.id !== pin.id)
                    .slice(0, 6)
                    .map((other) => (
                      <button
                        key={other.id}
                        type="button"
                        onClick={() => onSelect(other)}
                        className="px-2 py-0.5 rounded-md bg-slate-200 hover:bg-slate-300 text-[10px] font-bold text-slate-800 truncate max-w-[140px]"
                      >
                        {other.title}
                      </button>
                    ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {pin.mapUrl && (
                <a
                  href={pin.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Google Maps</span>
                </a>
              )}
              {isClub && canEditBoundaries && onEditTeamBoundary && pin.teamId && (
                <button
                  type="button"
                  onClick={() => onEditTeamBoundary(pin.teamId!)}
                  className="px-2.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white text-[11px] font-bold transition inline-flex items-center gap-1"
                >
                  <Pentagon className="w-3 h-3" />
                  <span>Range</span>
                </button>
              )}
              {!isClub && !isSharedView && onSelectPlayer && pin.playerId && (
                <button
                  type="button"
                  onClick={() => onSelectPlayer(pin.playerId!)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold transition"
                >
                  Profile
                </button>
              )}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

export const ClubAreaGoogleMap: React.FC<ClubAreaGoogleMapProps> = ({
  board,
  teams,
  players,
  selectedTeamId,
  onSelectTeamFilter,
  onSelectPlayer,
  isSharedView = false,
  canEditBoundaries = false,
  onEditClubBoundary,
}) => {
  const [mapMode, setMapMode] = useState<MapMode>('roadmap');
  const [showClubRanges, setShowClubRanges] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [fitTrigger, setFitTrigger] = useState(0);
  const [geocodedMap, setGeocodedMap] = useState<Record<string, LatLng>>({});
  const [geocodingActive, setGeocodingActive] = useState(false);
  const [quotaBlocked, setQuotaBlocked] = useState(false);

  const clubBoundaries = useMemo(
    () =>
      teams
        .filter((t) => t.boundary?.points && t.boundary.points.length >= 3)
        .filter((t) => selectedTeamId === 'ALL' || t.id === selectedTeamId)
        .map((t, idx) => ({
          team: t,
          id: t.id,
          name: t.name,
          points: t.boundary!.points,
          color: t.boundary!.color || getDefaultClubColor(idx),
          areaSqKm: t.boundary!.areaSqKm || calculatePolygonAreaSqKm(t.boundary!.points),
          center: getPolygonCenter(t.boundary!.points),
        })),
    [teams, selectedTeamId]
  );

  const attemptedKeysRef = useRef<Set<string>>(new Set());
  const inFlightRef = useRef(false);

  const visibleTeams = useMemo(() => {
    if (selectedTeamId === 'ALL') return teams;
    return teams.filter((t) => t.id === selectedTeamId);
  }, [teams, selectedTeamId]);

  const visiblePlayers = useMemo(() => {
    const base =
      selectedTeamId === 'ALL'
        ? players
        : players.filter((p) => p.teamId === selectedTeamId);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter((p) => {
      const loc = getPlayerLocationLabel(p).toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        loc.includes(q) ||
        (p.primaryRole || '').toLowerCase().includes(q)
      );
    });
  }, [players, selectedTeamId, searchQuery]);

  const teamById = useMemo(() => {
    const lookup: Record<string, TournamentTeam> = {};
    teams.forEach((t) => {
      lookup[t.id] = t;
    });
    return lookup;
  }, [teams]);

  // Build unique address keys needing geocoding (strictly real user-supplied text only)
  const pendingGeocodeQueries = useMemo(() => {
    const unique: { key: string; query: string }[] = [];
    const seen = new Set<string>();

    const boardHint = [board.city, board.region, board.country]
      .filter((v) => v && v.trim())
      .join(', ');

    const addCandidate = (raw: string | undefined) => {
      const clean = normalizeQueryText(raw);
      if (!clean || clean.length < 2) return;
      const withContext =
        boardHint && !clean.toLowerCase().includes((board.city || '').toLowerCase()) && clean.length < 36
          ? `${clean}, ${boardHint}`
          : clean;
      const key = withContext.toLowerCase().replace(/\s+/g, ' ');
      if (seen.has(key) || geocodedMap[key] || attemptedKeysRef.current.has(key)) return;
      seen.add(key);
      unique.push({ key, query: withContext });
    };

    visibleTeams.forEach((team) => {
      if (getTeamCoords(team)) return;
      addCandidate(team.location || board.city);
    });

    visiblePlayers.forEach((player) => {
      if (getPlayerCoords(player)) return;
      const label = getPlayerLocationLabel(player);
      addCandidate(label);
    });

    return unique;
  }, [visibleTeams, visiblePlayers, board.city, board.region, board.country, geocodedMap]);

  const pendingKeyString = useMemo(
    () => pendingGeocodeQueries.map((q) => q.key).sort().join('|'),
    [pendingGeocodeQueries]
  );

  // Sequential server-proxy geocoding (safe against loops & rate limits)
  useEffect(() => {
    if (!MAPS_API_KEY || quotaBlocked || !pendingKeyString || inFlightRef.current) return;
    let cancelled = false;
    const batch = pendingGeocodeQueries.slice(0, 12);
    if (batch.length === 0) return;

    const run = async () => {
      inFlightRef.current = true;
      setGeocodingActive(true);
      const nextEntries: Record<string, LatLng> = {};

      try {
        for (const item of batch) {
          if (cancelled) break;
          if (attemptedKeysRef.current.has(item.key)) continue;
          attemptedKeysRef.current.add(item.key);

          try {
            const res = await fetch('/api/maps/geocode', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ address: item.query }),
            });
            if (res.status === 429) {
              setQuotaBlocked(true);
              window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
              break;
            }
            if (!res.ok) continue;
            const data = await res.json();
            if (
              data?.success &&
              typeof data.lat === 'number' &&
              typeof data.lng === 'number' &&
              Number.isFinite(data.lat) &&
              Number.isFinite(data.lng)
            ) {
              nextEntries[item.key] = { lat: data.lat, lng: data.lng };
            }
          } catch {
            // Skip transient errors without retrying in a loop
          }
        }

        if (!cancelled && Object.keys(nextEntries).length > 0) {
          setGeocodedMap((prev) => ({ ...prev, ...nextEntries }));
        }
      } finally {
        inFlightRef.current = false;
        if (!cancelled) {
          setGeocodingActive(false);
        }
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [pendingKeyString, quotaBlocked, pendingGeocodeQueries]);

  const { pins, unpinned } = useMemo(() => {
    const resolvedPins: ResolvedPin[] = [];
    const unresolvedList: UnpinnedItem[] = [];
    const boardHint = [board.city, board.region, board.country]
      .filter((v) => v && v.trim())
      .join(', ');

    const lookupGeocoded = (raw?: string): LatLng | null => {
      const clean = normalizeQueryText(raw);
      if (!clean) return null;
      const withContext =
        boardHint && !clean.toLowerCase().includes((board.city || '').toLowerCase()) && clean.length < 36
          ? `${clean}, ${boardHint}`
          : clean;
      const key = withContext.toLowerCase().replace(/\s+/g, ' ');
      return geocodedMap[key] || null;
    };

    visibleTeams.forEach((team) => {
      const exact = getTeamCoords(team);
      const geo = exact ? null : lookupGeocoded(team.location || board.city);
      const coords = exact || geo;
      const mapUrl = getTeamMapUrl(team, board.city);
      const teamPlayersCount = players.filter((p) => p.teamId === team.id).length;

      if (coords) {
        resolvedPins.push({
          id: `club-${team.id}`,
          kind: 'club',
          title: team.name,
          subtitle: `${teamPlayersCount} registered player${teamPlayersCount === 1 ? '' : 's'}`,
          locationLabel: team.location || board.city,
          mapUrl,
          coords,
          source: exact ? 'exact' : 'geocoded',
          teamId: team.id,
          teamName: team.name,
          initials: getInitials(team.name),
        });
      } else {
        unresolvedList.push({
          id: `club-${team.id}`,
          kind: 'club',
          name: team.name,
          label: team.location || board.city || 'No address saved',
          mapUrl,
        });
      }
    });

    visiblePlayers.forEach((player) => {
      const exact = getPlayerCoords(player);
      const label = getPlayerLocationLabel(player);
      const geo = exact ? null : lookupGeocoded(label);
      const coords = exact || geo;
      const mapUrl = getPlayerMapUrl(player);
      const teamName = player.teamId ? teamById[player.teamId]?.name : undefined;

      if (coords) {
        resolvedPins.push({
          id: `player-${player.id}`,
          kind: 'player',
          title: player.name,
          subtitle: [teamName || 'Independent', player.primaryRole].filter(Boolean).join(' • '),
          locationLabel: label || `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`,
          mapUrl,
          coords,
          source: exact ? 'exact' : 'geocoded',
          teamId: player.teamId,
          teamName,
          playerId: player.id,
          photoUrl: player.photoUrl,
          role: player.primaryRole,
          initials: getInitials(player.name),
        });
      } else {
        unresolvedList.push({
          id: `player-${player.id}`,
          kind: 'player',
          name: player.name,
          teamName,
          label: label || 'Location not added yet',
          mapUrl,
        });
      }
    });

    return { pins: resolvedPins, unpinned: unresolvedList };
  }, [visibleTeams, visiblePlayers, players, teamById, board.city, board.region, board.country, geocodedMap]);

  // Group co-located pins strictly by real identical coordinates (never fake offsets)
  const coLocatedByCoord = useMemo(() => {
    const groups: Record<string, ResolvedPin[]> = {};
    pins.forEach((pin) => {
      const key = `${pin.coords.lat.toFixed(5)},${pin.coords.lng.toFixed(5)}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(pin);
    });
    return groups;
  }, [pins]);

  const clubPinsCount = pins.filter((p) => p.kind === 'club').length;
  const playerPinsCount = pins.filter((p) => p.kind === 'player').length;

  const focusedPin = useMemo(
    () => pins.find((p) => p.id === selectedPinId) || null,
    [pins, selectedPinId]
  );

  // Trigger fit bounds when club filter changes
  useEffect(() => {
    setSelectedPinId(null);
    setFitTrigger((n) => n + 1);
  }, [selectedTeamId]);

  const defaultCenter: LatLng = useMemo(() => {
    if (pins.length > 0) return pins[0].coords;
    return { lat: 30.3753, lng: 69.3451 }; // Neutral initial viewport when 0 pins exist; no marker plotted
  }, [pins]);

  return (
    <div className="space-y-4">
      {/* Header & Club Filter Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 border border-emerald-400/35 flex items-center justify-center text-emerald-300 shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-black text-white leading-tight">
                Live Area Map — Clubs &amp; Players
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Real saved locations only — no fake boundaries. Click any club or player pin to inspect or open in Google Maps.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
            <div className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold tabular-nums flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              <span>{clubPinsCount} Clubs</span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-200 font-bold tabular-nums flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              <span>{playerPinsCount} Players</span>
            </div>
            {geocodingActive && (
              <div className="px-2.5 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                <span>Locating...</span>
              </div>
            )}
          </div>
        </div>

        {/* Club selector pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => onSelectTeamFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition shrink-0 ${
              selectedTeamId === 'ALL'
                ? 'bg-emerald-500 text-slate-950 font-black'
                : 'bg-slate-950 text-slate-300 hover:text-white border border-slate-800'
            }`}
          >
            All Clubs ({teams.length})
          </button>
          {teams.map((team) => {
            const count = players.filter((p) => p.teamId === team.id).length;
            const active = selectedTeamId === team.id;
            return (
              <button
                key={team.id}
                type="button"
                onClick={() => onSelectTeamFilter(team.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition shrink-0 flex items-center gap-1.5 ${
                  active
                    ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-black'
                    : 'bg-slate-950 text-slate-300 hover:text-white border border-slate-800 hover:border-emerald-500/40'
                }`}
              >
                <Shield className="w-3 h-3" />
                <span>{team.name}</span>
                <span
                  className={`text-[10px] px-1.5 rounded-md tabular-nums ${
                    active ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Grid: Google Map + Directory */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Map Panel */}
        <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          {/* Toolbar */}
          <div className="px-3.5 py-2.5 bg-slate-950/85 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
              {(['roadmap', 'satellite', 'hybrid'] as MapMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setMapMode(mode)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize transition flex items-center gap-1 ${
                    mapMode === mode
                      ? 'bg-emerald-500 text-slate-950 font-black'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {mode === 'hybrid' && <Layers className="w-3 h-3" />}
                  <span>{mode === 'roadmap' ? 'Map' : mode}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {clubBoundaries.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowClubRanges((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 transition ${
                    showClubRanges
                      ? 'bg-cyan-500/20 border-cyan-400/45 text-cyan-200'
                      : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  <Pentagon className="w-3.5 h-3.5" />
                  <span>Ranges ({clubBoundaries.length})</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSelectedPinId(null);
                  setFitTrigger((n) => n + 1);
                }}
                disabled={pins.length === 0}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-bold text-slate-100 flex items-center gap-1.5 transition"
              >
                <Maximize2 className="w-3.5 h-3.5 text-cyan-300" />
                <span>Fit All Pins</span>
              </button>
            </div>
          </div>

          {/* Map Canvas (Explicit Height Required — CF2) */}
          {!MAPS_API_KEY ? (
            <div className="h-[420px] flex flex-col items-center justify-center p-6 text-center bg-slate-950 space-y-3">
              <AlertCircle className="w-10 h-10 text-amber-400" />
              <div className="space-y-1 max-w-md">
                <h4 className="text-sm font-bold text-white">Interactive Map Unavailable</h4>
                <p className="text-xs text-slate-400">
                  Google Maps API key is not configured yet. You can still open every saved club and player location directly in Google Maps from the list beside this panel.
                </p>
              </div>
            </div>
          ) : (
            <div className="relative h-[440px] sm:h-[520px] lg:h-[560px] w-full bg-slate-950">
              <APIProvider apiKey={MAPS_API_KEY} libraries={['marker', 'maps', 'core']}>
                <GoogleMap
                  mapId="DEMO_MAP_ID"
                  internalUsageAttributionIds={ATTRIBUTION_IDS}
                  mapTypeId={mapMode}
                  defaultCenter={defaultCenter}
                  defaultZoom={pins.length > 0 ? 12 : 5}
                  gestureHandling="greedy"
                  fullscreenControl
                  streetViewControl
                  mapTypeControl={false}
                  className="w-full h-full"
                >
                  <MapViewportController
                    pins={pins}
                    focusedPin={focusedPin}
                    fitTrigger={fitTrigger}
                  />
                  <SavedBoundaryOverlay boundary={board.boundary} />
                  {showClubRanges &&
                    clubBoundaries.map((cb) => (
                      <React.Fragment key={`club-range-${cb.id}`}>
                        <ClubBoundaryPolygon
                          points={cb.points}
                          color={cb.color}
                          isHighlighted={selectedTeamId === cb.id}
                        />
                        {cb.center && (
                          <AdvancedMarker position={cb.center} title={`${cb.name} (${formatAreaLabel(cb.areaSqKm)})`} zIndex={18}>
                            <div
                              className="px-2 py-0.5 rounded-md bg-slate-950/92 text-white text-[10px] font-bold border shadow-md whitespace-nowrap flex items-center gap-1"
                              style={{ borderColor: cb.color }}
                            >
                              <span
                                className="w-2 h-2 rounded-full inline-block shrink-0"
                                style={{ backgroundColor: cb.color }}
                              />
                              <span className="max-w-[110px] truncate">{cb.name}</span>
                              <span className="text-[9px] text-slate-300 tabular-nums">
                                {formatAreaLabel(cb.areaSqKm)}
                              </span>
                            </div>
                          </AdvancedMarker>
                        )}
                      </React.Fragment>
                    ))}
                  {pins.map((pin) => {
                    const coordKey = `${pin.coords.lat.toFixed(5)},${pin.coords.lng.toFixed(5)}`;
                    const coLocatedPins = coLocatedByCoord[coordKey] || [pin];
                    return (
                      <PinMarker
                        key={pin.id}
                        pin={pin}
                        isSelected={selectedPinId === pin.id}
                        coLocatedCount={coLocatedPins.length}
                        coLocatedPins={coLocatedPins}
                        onSelect={(p) => setSelectedPinId(p.id)}
                        onClose={() => setSelectedPinId(null)}
                        onSelectPlayer={onSelectPlayer}
                        isSharedView={isSharedView}
                        canEditBoundaries={canEditBoundaries}
                        onEditTeamBoundary={(tId) => {
                          const target = teams.find((t) => t.id === tId);
                          if (target && onEditClubBoundary) onEditClubBoundary(target);
                        }}
                      />
                    );
                  })}
                </GoogleMap>
              </APIProvider>

              {pins.length === 0 && !geocodingActive && (
                <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-6 pointer-events-none">
                  <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 max-w-sm text-center space-y-2">
                    <Navigation className="w-7 h-7 text-cyan-400 mx-auto" />
                    <h4 className="text-sm font-black text-white">No Pinned Locations Yet</h4>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Add a club ground location or a player&apos;s home/current location via GPS or a WhatsApp/Google Maps link and real pins will appear here automatically.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Legend & Privacy Footer */}
          <div className="px-4 py-2.5 bg-slate-950/90 border-t border-slate-800 space-y-2 text-[11px] text-slate-300">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <span className="w-3 h-3 rounded bg-emerald-600 border border-white inline-block" />
                  Registered Club Pin
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <span className="w-3 h-3 rounded-full bg-slate-900 border-2 border-cyan-300 inline-block" />
                  Player Home / Current Pin
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-slate-400">
                <Lock className="w-3 h-3 text-emerald-400" />
                CNIC &amp; phone numbers stay hidden
              </span>
            </div>
            {clubBoundaries.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-slate-800/80">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                  Club Ranges:
                </span>
                {clubBoundaries.map((cb) => (
                  <button
                    key={`leg-${cb.id}`}
                    type="button"
                    onClick={() => onSelectTeamFilter(selectedTeamId === cb.id ? 'ALL' : cb.id)}
                    className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold flex items-center gap-1.5 transition ${
                      selectedTeamId === cb.id
                        ? 'bg-white/10 text-white'
                        : 'bg-slate-900 text-slate-200 hover:bg-slate-800'
                    }`}
                    style={{ borderColor: `${cb.color}88` }}
                  >
                    <span
                      className="w-2 h-2 rounded-full inline-block shrink-0"
                      style={{ backgroundColor: cb.color }}
                    />
                    <span className="truncate max-w-[120px]">{cb.name}</span>
                    <span className="text-slate-400 tabular-nums">{formatAreaLabel(cb.areaSqKm)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Side Directory Panel */}
        <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col max-h-[650px]">
          <div className="p-3.5 bg-slate-950/85 border-b border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black uppercase tracking-wider text-white">
                Locations Directory
              </h4>
              <span className="text-[11px] text-slate-400 font-semibold tabular-nums">
                {pins.length} pinned
              </span>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search player or area..."
                className="w-full pl-8 pr-3 py-2 bg-slate-900 border border-slate-750 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="p-3 space-y-2 overflow-y-auto flex-1">
            {pins.map((pin) => {
              const active = selectedPinId === pin.id;
              const isClub = pin.kind === 'club';
              return (
                <div
                  key={pin.id}
                  onClick={() => setSelectedPinId(pin.id)}
                  className={`p-3 rounded-xl border cursor-pointer transition space-y-1.5 ${
                    active
                      ? isClub
                        ? 'bg-emerald-500/15 border-emerald-400'
                        : 'bg-cyan-500/15 border-cyan-400'
                      : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 overflow-hidden ${
                          isClub
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                            : 'bg-slate-800 text-cyan-200 border border-cyan-400/35'
                        }`}
                      >
                        {isClub ? (
                          <Shield className="w-4 h-4" />
                        ) : pin.photoUrl ? (
                          <img
                            src={pin.photoUrl}
                            alt={pin.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-[11px] font-black">{pin.initials}</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{pin.title}</div>
                        <div className="text-[10px] text-slate-400 truncate">{pin.subtitle}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {isClub && canEditBoundaries && onEditClubBoundary && pin.teamId && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const target = teams.find((t) => t.id === pin.teamId);
                            if (target) onEditClubBoundary(target);
                          }}
                          title="Set / Edit Club Boundary Range"
                          className="px-2 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/40 text-cyan-200 text-[10px] font-bold"
                        >
                          Range
                        </button>
                      )}
                      {pin.mapUrl && (
                        <a
                          href={pin.mapUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          title="Open in Google Maps"
                          className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 shrink-0"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300 pl-10">
                    <span className="truncate">{pin.locationLabel}</span>
                    <span className="text-[9px] uppercase tracking-wider font-bold text-slate-500 shrink-0">
                      {pin.source === 'exact' ? 'GPS' : 'Addr'}
                    </span>
                  </div>
                </div>
              );
            })}

            {unpinned.length > 0 && (
              <div className="pt-3 mt-2 border-t border-slate-800 space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">
                  Needs Exact Pin / Address ({unpinned.length})
                </div>
                {unpinned.map((item) => (
                  <div
                    key={item.id}
                    className="px-3 py-2 rounded-xl bg-slate-950/40 border border-dashed border-slate-800 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-200 truncate">
                        {item.name}
                        <span className="text-[10px] text-slate-500 ml-1.5 uppercase">
                          {item.kind}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">{item.label}</div>
                    </div>
                    {item.mapUrl && (
                      <a
                        href={item.mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] font-bold text-cyan-300 hover:text-cyan-200 shrink-0 inline-flex items-center gap-1"
                      >
                        <span>Map</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}

            {pins.length === 0 && unpinned.length === 0 && (
              <div className="py-10 text-center text-xs text-slate-400">
                No matching clubs or players in this view.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
