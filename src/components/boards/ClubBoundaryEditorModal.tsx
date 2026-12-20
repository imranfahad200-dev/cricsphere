import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  BoardBoundaryPoint,
  ClubBoundary,
  CricketBoard,
  TournamentTeam,
} from '../../types';
import {
  CLUB_BOUNDARY_PALETTE,
  LatLng,
  calculatePolygonAreaSqKm,
  findOverlappingClubNames,
  formatAreaLabel,
  generateCirclePolygonPoints,
  getDefaultClubColor,
  getPolygonCenter,
  getTeamCoords,
  isPointInPolygon,
} from '../../utils/locationUtils';
import { boardService } from '../../services/boardService';
import {
  AlertCircle,
  CheckCircle2,
  CircleDot,
  Edit3,
  Layers,
  Loader2,
  Lock,
  Maximize2,
  Navigation,
  Pentagon,
  Save,
  Search,
  Shield,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';
const ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

type MapMode = 'roadmap' | 'satellite' | 'hybrid';
const RADIUS_PRESETS = [0.5, 1, 2, 3, 5, 10];

function ReferencePolygon({
  points,
  strokeColor,
  strokeWeight,
  strokeOpacity,
  fillOpacity,
  zIndex = 5,
}: {
  points: BoardBoundaryPoint[];
  strokeColor: string;
  strokeWeight: number;
  strokeOpacity: number;
  fillOpacity: number;
  zIndex?: number;
}) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const polygonRef = useRef<any>(null);

  useEffect(() => {
    if (!map || !mapsLib?.Polygon) return;
    if (!points || points.length < 2) {
      if (polygonRef.current) {
        polygonRef.current.setMap(null);
      }
      return;
    }

    if (!polygonRef.current) {
      polygonRef.current = new mapsLib.Polygon({
        map,
        paths: points,
        strokeColor,
        strokeOpacity,
        strokeWeight,
        fillColor: strokeColor,
        fillOpacity,
        clickable: false,
        zIndex,
      });
    } else {
      polygonRef.current.setOptions({
        paths: points,
        strokeColor,
        strokeOpacity,
        strokeWeight,
        fillColor: strokeColor,
        fillOpacity,
        zIndex,
      });
      polygonRef.current.setMap(map);
    }
  }, [map, mapsLib, points, strokeColor, strokeWeight, strokeOpacity, fillOpacity, zIndex]);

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

function ClubEditorViewportController({
  focusPoints,
  panTarget,
  fitTrigger,
}: {
  focusPoints: LatLng[];
  panTarget: { coords: LatLng; zoom: number; nonce: number } | null;
  fitTrigger: number;
}) {
  const map = useMap();
  const coreLib = useMapsLibrary('core');
  const didInitialFitRef = useRef(false);
  const lastTriggerRef = useRef(fitTrigger);

  useEffect(() => {
    if (!map || !panTarget) return;
    map.panTo(panTarget.coords);
    map.setZoom(panTarget.zoom);
  }, [map, panTarget]);

  useEffect(() => {
    if (!map || !coreLib?.LatLngBounds) return;
    const triggered = fitTrigger !== lastTriggerRef.current;
    if (didInitialFitRef.current && !triggered) return;
    if (focusPoints.length === 0) return;

    if (focusPoints.length === 1) {
      map.panTo(focusPoints[0]);
      map.setZoom(14);
    } else {
      const bounds = new coreLib.LatLngBounds();
      focusPoints.forEach((pt) => bounds.extend(pt));
      map.fitBounds(bounds, { top: 56, right: 56, bottom: 56, left: 56 });
    }
    didInitialFitRef.current = true;
    lastTriggerRef.current = fitTrigger;
  }, [map, coreLib, focusPoints, fitTrigger]);

  return null;
}

interface ClubBoundaryEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  board: CricketBoard;
  team: TournamentTeam;
  allTeams: TournamentTeam[];
  canEdit: boolean;
  editRole?: 'APP_ADMIN' | 'BOARD_OFFICIAL' | null;
  officialRole?: string | null;
  onSaved: (teamId: string, boundary: ClubBoundary | undefined) => void;
}

export const ClubBoundaryEditorModal: React.FC<ClubBoundaryEditorModalProps> = ({
  isOpen,
  onClose,
  board,
  team,
  allTeams,
  canEdit,
  editRole,
  officialRole,
  onSaved,
}) => {
  const teamIndex = useMemo(
    () => Math.max(0, allTeams.findIndex((t) => t.id === team.id)),
    [allTeams, team.id]
  );

  const [mode, setMode] = useState<'circle' | 'polygon'>('circle');
  const [circleCenter, setCircleCenter] = useState<LatLng | null>(null);
  const [radiusKm, setRadiusKm] = useState<number>(1.5);
  const [polygonPoints, setPolygonPoints] = useState<BoardBoundaryPoint[]>([]);
  const [color, setColor] = useState<string>(getDefaultClubColor(teamIndex));
  const [label, setLabel] = useState<string>('');
  const [selectedVertexIndex, setSelectedVertexIndex] = useState<number | null>(null);
  const [mapMode, setMapMode] = useState<MapMode>('hybrid');

  const [searchText, setSearchText] = useState('');
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [showDiscardPrompt, setShowDiscardPrompt] = useState(false);
  const [panTarget, setPanTarget] = useState<{ coords: LatLng; zoom: number; nonce: number } | null>(null);
  const [fitTrigger, setFitTrigger] = useState(0);
  const [savedSnapshot, setSavedSnapshot] = useState('');

  const wasOpenRef = useRef(false);
  const loadedTeamIdRef = useRef<string | null>(null);
  const initialAutoCenteredRef = useRef(false);

  const otherClubsWithBoundary = useMemo(
    () =>
      allTeams
        .filter((t) => t.id !== team.id && t.boundary?.points && t.boundary.points.length >= 3)
        .map((t, idx) => ({
          id: t.id,
          name: t.name,
          boundary: t.boundary!,
          color: t.boundary!.color || getDefaultClubColor(idx + 1),
          center: getPolygonCenter(t.boundary!.points),
        })),
    [allTeams, team.id]
  );

  // Initialize state only on open transition or when editing a different club
  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      return;
    }
    const teamChanged = loadedTeamIdRef.current !== team.id;
    if (wasOpenRef.current && !teamChanged) return;

    wasOpenRef.current = true;
    loadedTeamIdRef.current = team.id;
    initialAutoCenteredRef.current = false;

    const existing = team.boundary;
    const teamCoords = getTeamCoords(team);
    const boardCenter = getPolygonCenter(board.boundary?.points);
    const defaultCenter = teamCoords || boardCenter || null;

    if (existing && existing.points && existing.points.length >= 3) {
      const nextMode = existing.mode === 'circle' ? 'circle' : 'polygon';
      const nextCenter =
        nextMode === 'circle'
          ? existing.center || getPolygonCenter(existing.points) || defaultCenter
          : defaultCenter;
      const nextRadius = existing.radiusKm || 1.5;
      const nextColor = existing.color || getDefaultClubColor(teamIndex);
      const nextLabel = existing.label || '';

      setMode(nextMode);
      setCircleCenter(nextCenter);
      setRadiusKm(nextRadius);
      setPolygonPoints(nextMode === 'polygon' ? existing.points : []);
      setColor(nextColor);
      setLabel(nextLabel);
      setSavedSnapshot(
        JSON.stringify({
          mode: nextMode,
          circleCenter: nextMode === 'circle' ? nextCenter : null,
          radiusKm: nextMode === 'circle' ? nextRadius : 1.5,
          polygonPoints: nextMode === 'polygon' ? existing.points : [],
          color: nextColor,
          label: nextLabel,
        })
      );
    } else {
      const nextColor = getDefaultClubColor(teamIndex);
      setMode('circle');
      setCircleCenter(defaultCenter);
      setRadiusKm(1.5);
      setPolygonPoints([]);
      setColor(nextColor);
      setLabel('');
      setSavedSnapshot(
        JSON.stringify({
          mode: 'circle',
          circleCenter: null,
          radiusKm: 1.5,
          polygonPoints: [],
          color: nextColor,
          label: '',
        })
      );
    }

    setSelectedVertexIndex(null);
    setStatusMessage(null);
    setShowDiscardPrompt(false);
    setFitTrigger((n) => n + 1);
  }, [isOpen, team, board.boundary?.points, teamIndex]);

  // Auto-center once via Geocoding proxy when neither club coords nor board boundary exist
  useEffect(() => {
    if (!isOpen || !MAPS_API_KEY || initialAutoCenteredRef.current) return;
    if (team.boundary?.points?.length || getTeamCoords(team) || board.boundary?.points?.length) {
      initialAutoCenteredRef.current = true;
      return;
    }
    const q = [team.location, board.city, board.region, board.country].filter(Boolean).join(', ');
    if (!q) return;
    initialAutoCenteredRef.current = true;

    let cancelled = false;
    fetch('/api/maps/geocode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ address: q }),
    })
      .then(async (res) => {
        if (res.status === 429) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          return null;
        }
        return res.ok ? res.json() : null;
      })
      .then((data) => {
        if (!cancelled && data?.success && typeof data.lat === 'number' && typeof data.lng === 'number') {
          const coords = { lat: Number(data.lat.toFixed(6)), lng: Number(data.lng.toFixed(6)) };
          setPanTarget({ coords, zoom: 14, nonce: Date.now() });
          setCircleCenter((prev) => prev || coords);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [isOpen, team.boundary, team.location, board.boundary, board.city, board.region, board.country]);

  const activePoints = useMemo<BoardBoundaryPoint[]>(() => {
    if (mode === 'circle') {
      return circleCenter ? generateCirclePolygonPoints(circleCenter, radiusKm, 36) : [];
    }
    return polygonPoints;
  }, [mode, circleCenter, radiusKm, polygonPoints]);

  const areaSqKm = useMemo(() => calculatePolygonAreaSqKm(activePoints), [activePoints]);

  // Informational alignment check against Board Boundary (never blocks saving!)
  const boardAlignment = useMemo<'no_board' | 'inside' | 'partial' | 'outside'>(() => {
    const bp = board.boundary?.points;
    if (!bp || bp.length < 3 || activePoints.length < 3) return 'no_board';
    const insideCount = activePoints.filter((pt) => isPointInPolygon(pt, bp)).length;
    if (insideCount === activePoints.length) return 'inside';
    if (insideCount > 0) return 'partial';
    return 'outside';
  }, [board.boundary?.points, activePoints]);

  // Informational overlap check against other clubs (explicitly allowed!)
  const overlappingClubs = useMemo(
    () =>
      findOverlappingClubNames(
        activePoints,
        otherClubsWithBoundary.map((c) => ({ name: c.name, points: c.boundary.points }))
      ),
    [activePoints, otherClubsWithBoundary]
  );

  const focusPoints = useMemo<LatLng[]>(() => {
    if (activePoints.length >= 2) return activePoints;
    if (board.boundary?.points && board.boundary.points.length >= 3) return board.boundary.points;
    if (circleCenter) return [circleCenter];
    const teamCoords = getTeamCoords(team);
    return teamCoords ? [teamCoords] : [];
  }, [activePoints, board.boundary?.points, circleCenter, team]);

  if (!isOpen) return null;

  const currentSnapshot = JSON.stringify({
    mode,
    circleCenter: mode === 'circle' ? circleCenter : null,
    radiusKm: mode === 'circle' ? radiusKm : 1.5,
    polygonPoints: mode === 'polygon' ? polygonPoints : [],
    color,
    label,
  });
  const hasUnsavedChanges = canEdit && currentSnapshot !== savedSnapshot;
  const canSave = canEdit && activePoints.length >= 3;

  const handleMapClick = (ev: any) => {
    if (!canEdit) return;
    const raw = ev?.detail?.latLng ?? ev?.latLng;
    if (!raw) return;
    const lat = typeof raw.lat === 'function' ? raw.lat() : raw.lat;
    const lng = typeof raw.lng === 'function' ? raw.lng() : raw.lng;
    if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      return;
    }
    const clicked = { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
    if (mode === 'circle') {
      setCircleCenter(clicked);
    } else {
      setPolygonPoints((prev) => [...prev, clicked]);
    }
    setSelectedVertexIndex(null);
    setStatusMessage(null);
    setShowDiscardPrompt(false);
  };

  const handleSwitchMode = (nextMode: 'circle' | 'polygon') => {
    if (nextMode === mode) return;
    if (nextMode === 'polygon' && polygonPoints.length === 0 && activePoints.length >= 3) {
      // Let users refine a quick ring into custom corner lines seamlessly (8 clean handles)
      const step = Math.max(1, Math.floor(activePoints.length / 8));
      const sampled = activePoints.filter((_, i) => i % step === 0).slice(0, 12);
      setPolygonPoints(sampled);
    } else if (nextMode === 'circle' && !circleCenter && polygonPoints.length > 0) {
      setCircleCenter(getPolygonCenter(polygonPoints));
    }
    setMode(nextMode);
    setSelectedVertexIndex(null);
    setShowDiscardPrompt(false);
  };

  const handleSearchArea = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchText.trim();
    if (q.length < 2) return;
    setSearching(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/maps/geocode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: q }),
      });
      if (res.status === 429) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        setStatusMessage({ type: 'err', text: 'Google Maps quota reached.' });
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        setStatusMessage({ type: 'err', text: 'Location not found. Try adding city name.' });
        return;
      }
      const coords = { lat: Number(data.lat.toFixed(6)), lng: Number(data.lng.toFixed(6)) };
      setPanTarget({ coords, zoom: 14, nonce: Date.now() });
      if (mode === 'circle' && !circleCenter) {
        setCircleCenter(coords);
      }
    } catch {
      setStatusMessage({ type: 'err', text: 'Unable to search location right now.' });
    } finally {
      setSearching(false);
    }
  };

  const handleMyGps = () => {
    if (!navigator.geolocation) {
      setStatusMessage({ type: 'err', text: 'GPS is not available on this device.' });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        setPanTarget({ coords, zoom: 15, nonce: Date.now() });
        if (mode === 'circle') setCircleCenter(coords);
      },
      () => {
        setStatusMessage({ type: 'err', text: 'Location permission denied.' });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSave = async (closeAfterSave = false) => {
    if (activePoints.length < 3) {
      setStatusMessage({
        type: 'err',
        text:
          mode === 'circle'
            ? 'Tap anywhere on the map to place the club range center.'
            : 'Click at least 3 corners on the map to outline the club boundary.',
      });
      return;
    }
    setSaving(true);
    setStatusMessage(null);
    const result = await boardService.saveClubBoundary(board.id, team.id, {
      mode,
      points: activePoints,
      center: mode === 'circle' && circleCenter ? circleCenter : undefined,
      radiusKm: mode === 'circle' ? radiusKm : undefined,
      label: label.trim() || undefined,
      color,
    });
    setSaving(false);
    if (result.error || !result.boundary) {
      setStatusMessage({ type: 'err', text: result.error || 'Could not save club boundary.' });
      return;
    }

    setSavedSnapshot(currentSnapshot);
    setShowDiscardPrompt(false);
    onSaved(team.id, result.boundary);
    setStatusMessage({
      type: 'ok',
      text: `${team.name} boundary saved (${formatAreaLabel(result.boundary.areaSqKm || areaSqKm)}) and now visible on all board maps!`,
    });
    if (closeAfterSave) {
      onClose();
    }
  };

  const handleClear = async () => {
    if (!team.boundary) {
      setPolygonPoints([]);
      setCircleCenter(getTeamCoords(team) || getPolygonCenter(board.boundary?.points) || null);
      setSelectedVertexIndex(null);
      return;
    }
    if (!window.confirm(`Remove the saved boundary for ${team.name}?`)) return;
    setClearing(true);
    const res = await boardService.clearClubBoundary(board.id, team.id);
    setClearing(false);
    if (!res.success) {
      setStatusMessage({ type: 'err', text: res.error || 'Failed to remove club boundary.' });
      return;
    }
    setPolygonPoints([]);
    setSelectedVertexIndex(null);
    setShowDiscardPrompt(false);
    setSavedSnapshot(
      JSON.stringify({
        mode: 'circle',
        circleCenter: null,
        radiusKm: 1.5,
        polygonPoints: [],
        color,
        label: '',
      })
    );
    onSaved(team.id, undefined);
    setStatusMessage({ type: 'ok', text: `${team.name} boundary cleared.` });
  };

  const handleRequestClose = () => {
    if (hasUnsavedChanges && !saving) {
      setShowDiscardPrompt(true);
      return;
    }
    onClose();
  };

  const defaultCenter: LatLng =
    circleCenter ||
    getPolygonCenter(polygonPoints) ||
    getTeamCoords(team) ||
    getPolygonCenter(board.boundary?.points) || { lat: 30.3753, lng: 69.3451 };

  const activeCenterLabel = getPolygonCenter(activePoints);

  return (
    <div className="fixed inset-0 h-[100dvh] z-[90] bg-slate-950 flex flex-col overflow-hidden">
      {/* Top Bar */}
      <div className="px-4 py-3 bg-slate-950/95 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
            style={{
              backgroundColor: `${color}22`,
              borderColor: `${color}88`,
              color,
            }}
          >
            <Shield className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-black text-white truncate">
                {team.name} — Club Range / Boundary
              </h2>
              {canEdit ? (
                <span className="px-2 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 text-[10px] font-black uppercase">
                  {editRole === 'BOARD_OFFICIAL'
                    ? `Board Official${officialRole ? ` • ${officialRole}` : ''}`
                    : 'App Admin'}
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-[10px] font-bold flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Read-Only
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              {mode === 'circle'
                ? 'Tap map or drag the center pin, then choose radius (multiple clubs inside the board are allowed).'
                : 'Tap corners on the map to outline exact club boundary lines. Drag numbered pins to refine.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {canEdit && hasUnsavedChanges && canSave && (
            <button
              type="button"
              onClick={() => void handleSave(false)}
              disabled={saving}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 disabled:opacity-50 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-lg transition"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{saving ? 'Saving...' : 'Save Range'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleRequestClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white transition"
            aria-label="Close club boundary map"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Mode Switcher + Search Strip */}
      <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
        {canEdit && (
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => handleSwitchMode('circle')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                mode === 'circle'
                  ? 'bg-cyan-500 text-slate-950 font-black'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <CircleDot className="w-3.5 h-3.5" />
              <span>Quick Ring</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('polygon')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                mode === 'polygon'
                  ? 'bg-cyan-500 text-slate-950 font-black'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Pentagon className="w-3.5 h-3.5" />
              <span>Custom Lines</span>
            </button>
          </div>
        )}

        <form onSubmit={handleSearchArea} className="flex items-center gap-1.5 flex-1 min-w-[200px] max-w-sm">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Jump to area or ground..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white"
          >
            {searching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Go'}
          </button>
          <button
            type="button"
            onClick={handleMyGps}
            title="Use my current GPS"
            className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300"
          >
            <Navigation className="w-4 h-4" />
          </button>
        </form>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
            {(['roadmap', 'satellite', 'hybrid'] as MapMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMapMode(m)}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold capitalize transition flex items-center gap-1 ${
                  mapMode === m
                    ? 'bg-emerald-500 text-slate-950 font-black'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {m === 'hybrid' && <Layers className="w-3 h-3" />}
                <span>{m === 'roadmap' ? 'Map' : m}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setFitTrigger((n) => n + 1)}
            className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-100 flex items-center gap-1"
          >
            <Maximize2 className="w-3.5 h-3.5 text-cyan-300" />
            <span>Fit</span>
          </button>
        </div>
      </div>

      {/* Radius Quick Controls (in Quick Ring mode) */}
      {canEdit && mode === 'circle' && (
        <div className="px-4 py-2 bg-slate-950/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-400 mr-1">Range Radius:</span>
            {RADIUS_PRESETS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRadiusKm(r)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold tabular-nums transition ${
                  Math.abs(radiusKm - r) < 0.01
                    ? 'bg-cyan-400 text-slate-950 font-black'
                    : 'bg-slate-900 border border-slate-700 text-slate-200 hover:border-cyan-400/50'
                }`}
              >
                {r} km
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 min-w-[190px]">
            <input
              type="range"
              min={0.2}
              max={15}
              step={0.1}
              value={Math.min(15, radiusKm)}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              className="flex-1 accent-cyan-400"
            />
            <span className="text-xs font-black text-cyan-300 tabular-nums w-14 text-right">
              {radiusKm.toFixed(1)} km
            </span>
          </div>
        </div>
      )}

      {/* Unsaved Changes Prompt */}
      {showDiscardPrompt && (
        <div className="px-4 py-2.5 bg-amber-500/20 border-b border-amber-400/40 text-xs font-bold flex flex-wrap items-center justify-between gap-2 shrink-0">
          <span className="text-amber-100 flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-amber-300 shrink-0" />
            Save changes to {team.name}&apos;s boundary before closing?
          </span>
          <div className="flex items-center gap-2">
            {canSave && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave(true)}
                className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black"
              >
                {saving ? 'Saving...' : 'Save & Close'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1 rounded-lg bg-rose-500/30 hover:bg-rose-500/45 border border-rose-400/40 text-rose-100 font-bold"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={() => setShowDiscardPrompt(false)}
              className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold"
            >
              Keep Editing
            </button>
          </div>
        </div>
      )}

      {/* Status Banner */}
      {statusMessage && (
        <div
          className={`px-4 py-2 text-xs font-bold flex items-center justify-between gap-2 shrink-0 ${
            statusMessage.type === 'ok'
              ? 'bg-emerald-500/20 border-b border-emerald-500/40 text-emerald-200'
              : 'bg-rose-500/20 border-b border-rose-500/40 text-rose-200'
          }`}
        >
          <span className="flex items-center gap-1.5">
            {statusMessage.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            {statusMessage.text}
          </span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-slate-200 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Map Canvas */}
      <div className={`relative flex-1 min-h-[340px] w-full bg-slate-950 ${canEdit ? 'cursor-crosshair' : ''}`}>
        {!MAPS_API_KEY ? (
          <div className="h-full flex flex-col items-center justify-center p-6 text-center text-slate-300 gap-2">
            <AlertCircle className="w-8 h-8 text-amber-400" />
            <p className="text-sm font-bold">Google Maps API Key Not Configured</p>
          </div>
        ) : (
          <APIProvider apiKey={MAPS_API_KEY} libraries={['marker', 'maps', 'core']}>
            <GoogleMap
              mapId="DEMO_MAP_ID"
              internalUsageAttributionIds={ATTRIBUTION_IDS}
              mapTypeId={mapMode}
              defaultCenter={defaultCenter}
              defaultZoom={13}
              gestureHandling="greedy"
              mapTypeControl={false}
              streetViewControl={false}
              fullscreenControl={false}
              onClick={handleMapClick}
              className="w-full h-full"
            >
              <ClubEditorViewportController
                focusPoints={focusPoints}
                panTarget={panTarget}
                fitTrigger={fitTrigger}
              />

              {/* Outer Board Boundary Reference */}
              {board.boundary?.points && board.boundary.points.length >= 3 && (
                <ReferencePolygon
                  points={board.boundary.points}
                  strokeColor={board.boundary.color || '#10b981'}
                  strokeWeight={3}
                  strokeOpacity={0.9}
                  fillOpacity={0.05}
                  zIndex={3}
                />
              )}

              {/* Other Registered Clubs' Saved Ranges */}
              {otherClubsWithBoundary.map((club) => (
                <React.Fragment key={club.id}>
                  <ReferencePolygon
                    points={club.boundary.points}
                    strokeColor={club.color}
                    strokeWeight={2}
                    strokeOpacity={0.75}
                    fillOpacity={0.14}
                    zIndex={8}
                  />
                  {club.center && (
                    <AdvancedMarker position={club.center} title={club.name} zIndex={18}>
                      <div
                        className="px-2 py-0.5 rounded-md bg-slate-950/90 text-white text-[10px] font-bold border shadow-md whitespace-nowrap"
                        style={{ borderColor: club.color }}
                      >
                        <span
                          className="inline-block w-1.5 h-1.5 rounded-full mr-1"
                          style={{ backgroundColor: club.color }}
                        />
                        {club.name}
                      </div>
                    </AdvancedMarker>
                  )}
                </React.Fragment>
              ))}

              {/* Active Club Boundary */}
              {activePoints.length >= 2 && (
                <ReferencePolygon
                  points={activePoints}
                  strokeColor={color}
                  strokeWeight={3.5}
                  strokeOpacity={1}
                  fillOpacity={0.26}
                  zIndex={25}
                />
              )}

              {/* Active Club Name Label */}
              {activeCenterLabel && mode === 'polygon' && activePoints.length >= 3 && (
                <AdvancedMarker position={activeCenterLabel} zIndex={30}>
                  <div
                    className="px-2.5 py-0.5 rounded-lg bg-slate-950/95 text-white text-[11px] font-black border-2 shadow-xl whitespace-nowrap"
                    style={{ borderColor: color }}
                  >
                    {label.trim() || team.name}
                  </div>
                </AdvancedMarker>
              )}

              {/* Quick Ring Center Pin (draggable) */}
              {mode === 'circle' && circleCenter && (
                <AdvancedMarker
                  position={circleCenter}
                  draggable={canEdit}
                  zIndex={90}
                  title={`Drag to move ${team.name} center`}
                  onDragEnd={(ev) => {
                    const lat = ev?.latLng?.lat?.();
                    const lng = ev?.latLng?.lng?.();
                    if (typeof lat === 'number' && typeof lng === 'number') {
                      setCircleCenter({
                        lat: Number(lat.toFixed(6)),
                        lng: Number(lng.toFixed(6)),
                      });
                    }
                  }}
                >
                  <div
                    className="px-2.5 py-1 rounded-xl border-2 border-white text-slate-950 font-black text-[11px] shadow-xl flex items-center gap-1 cursor-grab active:cursor-grabbing"
                    style={{ backgroundColor: color }}
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>{team.name}</span>
                  </div>
                </AdvancedMarker>
              )}

              {/* Custom Polygon Corner Pins (draggable) */}
              {canEdit &&
                mode === 'polygon' &&
                polygonPoints.map((pt, idx) => (
                  <AdvancedMarker
                    key={`cv-${idx}`}
                    position={pt}
                    draggable
                    zIndex={90}
                    title={`Corner ${idx + 1} — Drag to adjust`}
                    onClick={() => setSelectedVertexIndex(selectedVertexIndex === idx ? null : idx)}
                    onDragEnd={(ev) => {
                      const lat = ev?.latLng?.lat?.();
                      const lng = ev?.latLng?.lng?.();
                      if (typeof lat !== 'number' || typeof lng !== 'number') return;
                      setPolygonPoints((prev) =>
                        prev.map((p, i) =>
                          i === idx
                            ? { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) }
                            : p
                        )
                      );
                    }}
                  >
                    <div
                      className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-[11px] font-black shadow-lg cursor-grab active:cursor-grabbing ${
                        selectedVertexIndex === idx
                          ? 'bg-amber-400 border-white text-slate-950 scale-110'
                          : 'bg-white border-slate-950 text-slate-950'
                      }`}
                    >
                      {idx + 1}
                    </div>
                  </AdvancedMarker>
                ))}
            </GoogleMap>
          </APIProvider>
        )}
      </div>

      {/* Bottom Action & Info Dock */}
      <div className="px-4 py-3 bg-slate-950/95 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-bold tabular-nums">
            Area: <span style={{ color }}>{formatAreaLabel(areaSqKm)}</span>
          </div>
          {boardAlignment === 'inside' && (
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[11px] font-bold">
              Inside Board
            </span>
          )}
          {boardAlignment === 'partial' && (
            <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-200 text-[11px] font-bold">
              Extends Outside Board
            </span>
          )}
          {overlappingClubs.length > 0 && (
            <span
              className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 text-[11px] font-bold"
              title={overlappingClubs.join(', ')}
            >
              Shares area with {overlappingClubs.length} club{overlappingClubs.length === 1 ? '' : 's'} (Allowed)
            </span>
          )}

          {canEdit && (
            <>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Range label (optional)"
                className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 w-40"
              />
              <div className="flex items-center gap-1">
                {CLUB_BOUNDARY_PALETTE.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setColor(c.hex)}
                    title={c.name}
                    className={`w-5 h-5 rounded-full border-2 transition ${
                      color === c.hex ? 'border-white scale-115' : 'border-slate-700 opacity-75'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        {canEdit && (
          <div className="flex flex-wrap items-center gap-2">
            {mode === 'polygon' && selectedVertexIndex !== null && (
              <button
                type="button"
                onClick={() => {
                  setPolygonPoints((prev) => prev.filter((_, i) => i !== selectedVertexIndex));
                  setSelectedVertexIndex(null);
                }}
                className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-bold"
              >
                Remove #{selectedVertexIndex + 1}
              </button>
            )}
            {mode === 'polygon' && (
              <button
                type="button"
                onClick={() => {
                  setPolygonPoints((prev) => prev.slice(0, -1));
                  setSelectedVertexIndex(null);
                }}
                disabled={polygonPoints.length === 0}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-bold text-slate-100 flex items-center gap-1.5"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Undo</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleClear}
              disabled={clearing || (!team.boundary && activePoints.length === 0)}
              className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 disabled:opacity-40 text-xs font-bold text-rose-200 flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{clearing ? 'Clearing...' : 'Clear'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSave(false)}
              disabled={saving || !canSave}
              className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 disabled:opacity-50 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-lg"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Edit3 className="w-3.5 h-3.5" />
              )}
              <span>
                {saving
                  ? 'Saving...'
                  : hasUnsavedChanges
                    ? 'Save Club Boundary'
                    : team.boundary
                      ? 'Saved'
                      : 'Save Club Boundary'}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
