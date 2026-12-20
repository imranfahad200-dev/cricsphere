import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { BoardBoundary, BoardBoundaryPoint, CricketBoard, TournamentTeam } from '../../types';
import {
  LatLng,
  calculatePolygonAreaSqKm,
  formatAreaLabel,
  getDefaultClubColor,
  getPolygonCenter,
  getTeamCoords,
} from '../../utils/locationUtils';
import { boardService } from '../../services/boardService';
import {
  MapPin,
  Maximize2,
  X,
  Undo2,
  Trash2,
  Save,
  Search,
  Navigation,
  Shield,
  Layers,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Edit3,
  Lock,
} from 'lucide-react';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';
const ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

const BOUNDARY_COLORS = [
  { hex: '#10b981', name: 'Emerald' },
  { hex: '#06b6d4', name: 'Cyan' },
  { hex: '#f59e0b', name: 'Amber' },
  { hex: '#f43f5e', name: 'Rose' },
  { hex: '#6366f1', name: 'Indigo' },
];

type MapMode = 'roadmap' | 'satellite' | 'hybrid';

function PolygonLayer({
  points,
  color,
  editable,
}: {
  points: BoardBoundaryPoint[];
  color: string;
  editable?: boolean;
}) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const polygonRef = useRef<any>(null);

  useEffect(() => {
    if (!map || !mapsLib?.Polygon) return;

    if (!polygonRef.current) {
      polygonRef.current = new mapsLib.Polygon({
        map,
        paths: points,
        strokeColor: color,
        strokeOpacity: 0.95,
        strokeWeight: editable ? 3 : 2.5,
        fillColor: color,
        fillOpacity: editable ? 0.22 : 0.18,
        clickable: false,
        zIndex: 10,
      });
    } else {
      polygonRef.current.setOptions({
        paths: points,
        strokeColor: color,
        fillColor: color,
        strokeWeight: editable ? 3 : 2.5,
        fillOpacity: editable ? 0.22 : 0.18,
      });
      polygonRef.current.setMap(points.length >= 2 ? map : null);
    }
  }, [map, mapsLib, points, color, editable]);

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

function BoundaryViewportController({
  points,
  clubCoords,
  panTarget,
  fitTrigger,
}: {
  points: BoardBoundaryPoint[];
  clubCoords: LatLng[];
  panTarget: { coords: LatLng; zoom: number; nonce: number } | null;
  fitTrigger: number;
}) {
  const map = useMap();
  const coreLib = useMapsLibrary('core');
  const didInitialFitRef = useRef(false);
  const lastHandledFitTriggerRef = useRef(fitTrigger);

  useEffect(() => {
    if (!map || !panTarget) return;
    map.panTo(panTarget.coords);
    map.setZoom(panTarget.zoom);
  }, [map, panTarget]);

  useEffect(() => {
    if (!map || !coreLib?.LatLngBounds) return;
    const triggerIncremented = fitTrigger !== lastHandledFitTriggerRef.current;
    if (didInitialFitRef.current && !triggerIncremented) return;

    const allPoints = points.length >= 2 ? points : clubCoords;
    if (allPoints.length === 0) return;

    if (allPoints.length === 1) {
      map.panTo(allPoints[0]);
      map.setZoom(13);
      didInitialFitRef.current = true;
      lastHandledFitTriggerRef.current = fitTrigger;
      return;
    }

    const bounds = new coreLib.LatLngBounds();
    allPoints.forEach((pt) => bounds.extend(pt));
    map.fitBounds(bounds, { top: 48, right: 48, bottom: 48, left: 48 });
    didInitialFitRef.current = true;
    lastHandledFitTriggerRef.current = fitTrigger;
  }, [map, coreLib, points, clubCoords, fitTrigger]);

  return null;
}

/* ==================== FRONT-PAGE COMPACT BOUNDARY CARD ==================== */
interface BoardBoundaryFrontCardProps {
  board: CricketBoard;
  teams: TournamentTeam[];
  boundary?: BoardBoundary;
  canEditBoundary: boolean;
  editRole?: 'APP_ADMIN' | 'BOARD_OFFICIAL' | null;
  onOpenFullMap: (startInEditMode: boolean) => void;
}

export const BoardBoundaryFrontCard: React.FC<BoardBoundaryFrontCardProps> = ({
  board,
  teams,
  boundary,
  canEditBoundary,
  editRole,
  onOpenFullMap,
}) => {
  const [mapMode, setMapMode] = useState<MapMode>('hybrid');
  const [showClubRanges, setShowClubRanges] = useState(true);
  const hasBoundary = Boolean(boundary && boundary.points && boundary.points.length >= 3);

  const clubPins = useMemo(
    () =>
      teams
        .map((t) => ({ id: t.id, name: t.name, coords: getTeamCoords(t) }))
        .filter((item): item is { id: string; name: string; coords: LatLng } => Boolean(item.coords)),
    [teams]
  );

  const clubBoundaries = useMemo(
    () =>
      teams
        .filter((t) => t.boundary?.points && t.boundary.points.length >= 3)
        .map((t, idx) => ({
          id: t.id,
          name: t.name,
          points: t.boundary!.points,
          color: t.boundary!.color || getDefaultClubColor(idx),
          areaSqKm: t.boundary!.areaSqKm || calculatePolygonAreaSqKm(t.boundary!.points),
          center: getPolygonCenter(t.boundary!.points),
        })),
    [teams]
  );

  // If no boundary is defined yet and user cannot edit, keep front page clean
  if (!hasBoundary && !canEditBoundary) {
    return null;
  }

  const areaSqKm = hasBoundary
    ? boundary!.areaSqKm || calculatePolygonAreaSqKm(boundary!.points)
    : 0;
  const center =
    (hasBoundary ? getPolygonCenter(boundary!.points) : null) ||
    (clubPins.length > 0 ? clubPins[0].coords : { lat: 30.3753, lng: 69.3451 });
  const strokeColor = boundary?.color || '#10b981';

  return (
    <div className="bg-slate-900/95 border border-emerald-500/30 rounded-3xl overflow-hidden shadow-[0_14px_38px_rgba(2,6,23,0.55)]">
      {/* Header Row */}
      <div className="px-4 sm:px-5 py-3.5 bg-slate-950/85 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-300 shrink-0">
            <MapPin className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-black text-white truncate">
                {boundary?.label || `${board.name} Official Boundary`}
              </h3>
              {hasBoundary ? (
                <span className="px-2 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 text-[10px] font-black tabular-nums">
                  {formatAreaLabel(areaSqKm)}
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-400/30 text-amber-300 text-[10px] font-bold">
                  Not Set Yet
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 truncate mt-0.5">
              {hasBoundary
                ? `${boundary!.points.length} boundary points • Updated by ${
                    boundary!.updatedByRole === 'BOARD_OFFICIAL' ? 'Board Official' : 'App Admin'
                  }${boundary!.updatedByName ? ` (${boundary!.updatedByName})` : ''}`
                : 'Mark the real geographic area of this cricket board on Google Maps so clubs and players see its official jurisdiction.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {hasBoundary && clubBoundaries.length > 0 && (
            <button
              type="button"
              onClick={() => setShowClubRanges((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition ${
                showClubRanges
                  ? 'bg-cyan-500/20 border-cyan-400/45 text-cyan-200'
                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
              }`}
            >
              Club Ranges ({clubBoundaries.length})
            </button>
          )}
          {hasBoundary && (
            <div className="flex items-center gap-0.5 bg-slate-900 p-0.5 rounded-lg border border-slate-800">
              {(['roadmap', 'hybrid'] as MapMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setMapMode(mode)}
                  className={`px-2 py-1 rounded-md text-[10px] font-bold transition ${
                    mapMode === mode
                      ? 'bg-emerald-500 text-slate-950 font-black'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {mode === 'roadmap' ? 'Map' : 'Satellite'}
                </button>
              ))}
            </div>
          )}

          {hasBoundary && (
            <button
              type="button"
              onClick={() => onOpenFullMap(false)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-100 flex items-center gap-1.5 transition"
            >
              <Maximize2 className="w-3.5 h-3.5 text-cyan-300" />
              <span>Full Map</span>
            </button>
          )}

          {canEditBoundary && (
            <button
              type="button"
              onClick={() => onOpenFullMap(true)}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-md transition"
              title={editRole === 'BOARD_OFFICIAL' ? 'Board Official Boundary Access' : 'App Admin Boundary Access'}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{hasBoundary ? 'Edit Boundary' : 'Set Boundary on Map'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Preview Map Canvas (only rendered when boundary exists) */}
      {hasBoundary && (
        <div className="relative h-[240px] sm:h-[290px] w-full bg-slate-950">
          {!MAPS_API_KEY ? (
            <div className="h-full flex flex-col items-center justify-center p-4 text-center text-xs text-slate-400 gap-2">
              <AlertCircle className="w-6 h-6 text-amber-400" />
              <span>Google Maps preview unavailable (API key missing).</span>
            </div>
          ) : (
            <APIProvider apiKey={MAPS_API_KEY} libraries={['marker', 'maps', 'core']}>
              <GoogleMap
                mapId="DEMO_MAP_ID"
                internalUsageAttributionIds={ATTRIBUTION_IDS}
                mapTypeId={mapMode}
                defaultCenter={center}
                defaultZoom={11}
                gestureHandling="cooperative"
                mapTypeControl={false}
                streetViewControl={false}
                fullscreenControl={false}
                className="w-full h-full"
              >
                <PolygonLayer points={boundary!.points} color={strokeColor} />
                {showClubRanges &&
                  clubBoundaries.map((cb) => (
                    <React.Fragment key={cb.id}>
                      <PolygonLayer points={cb.points} color={cb.color} />
                      {cb.center && (
                        <AdvancedMarker position={cb.center} title={cb.name} zIndex={32}>
                          <div
                            className="px-1.5 py-0.5 rounded-md bg-slate-950/90 text-white text-[9px] font-bold border shadow whitespace-nowrap flex items-center gap-1"
                            style={{ borderColor: cb.color }}
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full inline-block"
                              style={{ backgroundColor: cb.color }}
                            />
                            <span className="max-w-[90px] truncate">{cb.name}</span>
                          </div>
                        </AdvancedMarker>
                      )}
                    </React.Fragment>
                  ))}
                <BoundaryViewportController
                  points={boundary!.points}
                  clubCoords={clubPins.map((c) => c.coords)}
                  panTarget={null}
                  fitTrigger={0}
                />
                {clubPins.map((club) => (
                  <AdvancedMarker key={club.id} position={club.coords} title={club.name} zIndex={40}>
                    <div className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-950/90 border border-emerald-400 text-white shadow-lg">
                      <Shield className="w-3 h-3 text-emerald-400" />
                      <span className="text-[10px] font-bold max-w-[90px] truncate">{club.name}</span>
                    </div>
                  </AdvancedMarker>
                ))}
              </GoogleMap>
            </APIProvider>
          )}
        </div>
      )}
    </div>
  );
};

/* ==================== FULL-SCREEN INTERACTIVE BOUNDARY EDITOR / VIEWER ==================== */
interface BoardBoundaryEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  board: CricketBoard;
  teams: TournamentTeam[];
  initialBoundary?: BoardBoundary;
  canEditBoundary: boolean;
  startInEditMode?: boolean;
  editRole?: 'APP_ADMIN' | 'BOARD_OFFICIAL' | null;
  officialRole?: string | null;
  onBoundarySaved: (boundary: BoardBoundary | undefined) => void;
}

export const BoardBoundaryEditorModal: React.FC<BoardBoundaryEditorModalProps> = ({
  isOpen,
  onClose,
  board,
  teams,
  initialBoundary,
  canEditBoundary,
  startInEditMode = false,
  editRole,
  officialRole,
  onBoundarySaved,
}) => {
  const [editMode, setEditMode] = useState(canEditBoundary && startInEditMode);
  const [points, setPoints] = useState<BoardBoundaryPoint[]>(initialBoundary?.points || []);
  const [color, setColor] = useState(initialBoundary?.color || '#10b981');
  const [label, setLabel] = useState(initialBoundary?.label || '');
  const [selectedVertexIndex, setSelectedVertexIndex] = useState<number | null>(null);
  const [mapMode, setMapMode] = useState<MapMode>('hybrid');

  const [searchText, setSearchText] = useState('');
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [panTarget, setPanTarget] = useState<{ coords: LatLng; zoom: number; nonce: number } | null>(null);
  const [fitTrigger, setFitTrigger] = useState(0);

  const [showDiscardPrompt, setShowDiscardPrompt] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() =>
    JSON.stringify({
      points: initialBoundary?.points || [],
      color: initialBoundary?.color || '#10b981',
      label: initialBoundary?.label || '',
    })
  );

  const initialAutoCenteredRef = useRef(false);
  const wasOpenRef = useRef(false);
  const loadedBoardIdRef = useRef<string | null>(null);

  // Only initialize drawing state when modal transitions from closed -> open (or switches board).
  // Never wipe drawn points when parent re-renders or when initialBoundary updates after saving.
  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      return;
    }
    const boardChanged = loadedBoardIdRef.current !== board.id;
    if (wasOpenRef.current && !boardChanged) return;

    wasOpenRef.current = true;
    loadedBoardIdRef.current = board.id;

    const initPts = initialBoundary?.points || [];
    const initColor = initialBoundary?.color || '#10b981';
    const initLabel = initialBoundary?.label || '';

    setPoints(initPts);
    setColor(initColor);
    setLabel(initLabel);
    setSavedSnapshot(JSON.stringify({ points: initPts, color: initColor, label: initLabel }));
    setSelectedVertexIndex(null);
    setEditMode(canEditBoundary && startInEditMode);
    setStatusMessage(null);
    setShowDiscardPrompt(false);
    setFitTrigger((n) => n + 1);
    initialAutoCenteredRef.current = false;
  }, [isOpen, board.id, initialBoundary, canEditBoundary, startInEditMode]);

  const clubPins = useMemo(
    () =>
      teams
        .map((t) => ({ id: t.id, name: t.name, coords: getTeamCoords(t) }))
        .filter((item): item is { id: string; name: string; coords: LatLng } => Boolean(item.coords)),
    [teams]
  );

  const clubBoundaries = useMemo(
    () =>
      teams
        .filter((t) => t.boundary?.points && t.boundary.points.length >= 3)
        .map((t, idx) => ({
          id: t.id,
          name: t.name,
          points: t.boundary!.points,
          color: t.boundary!.color || getDefaultClubColor(idx),
          center: getPolygonCenter(t.boundary!.points),
        })),
    [teams]
  );

  // If no boundary and no club pins exist yet, auto-center once to the board's city via our Geocoding v4 proxy
  useEffect(() => {
    if (!isOpen || !MAPS_API_KEY || initialAutoCenteredRef.current) return;
    if (points.length > 0 || clubPins.length > 0) {
      initialAutoCenteredRef.current = true;
      return;
    }
    const boardQuery = [board.city, board.region, board.country].filter(Boolean).join(', ');
    if (!boardQuery) return;
    initialAutoCenteredRef.current = true;

    let cancelled = false;
    fetch('/api/maps/geocode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ address: boardQuery }),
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
          setPanTarget({ coords: { lat: data.lat, lng: data.lng }, zoom: 12, nonce: Date.now() });
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [isOpen, board.city, board.region, board.country, points.length, clubPins.length]);

  if (!isOpen) return null;

  const areaSqKm = calculatePolygonAreaSqKm(points);
  const currentSnapshot = JSON.stringify({ points, color, label });
  const hasUnsavedChanges = canEditBoundary && currentSnapshot !== savedSnapshot;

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
        setStatusMessage({ type: 'err', text: 'Location not found. Try adding city or district name.' });
        return;
      }
      setPanTarget({ coords: { lat: data.lat, lng: data.lng }, zoom: 13, nonce: Date.now() });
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
        setPanTarget({
          coords: { lat: pos.coords.latitude, lng: pos.coords.longitude },
          zoom: 14,
          nonce: Date.now(),
        });
      },
      () => {
        setStatusMessage({ type: 'err', text: 'Location permission denied. Allow GPS to center the map.' });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleMapClick = (ev: any) => {
    if (!editMode || !canEditBoundary) return;
    const raw = ev?.detail?.latLng ?? ev?.latLng;
    if (!raw) return;
    const lat = typeof raw.lat === 'function' ? raw.lat() : raw.lat;
    const lng = typeof raw.lng === 'function' ? raw.lng() : raw.lng;
    if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      return;
    }
    setPoints((prev) => [
      ...prev,
      { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) },
    ]);
    setSelectedVertexIndex(null);
    setStatusMessage(null);
    setShowDiscardPrompt(false);
  };

  const handleVertexDragEnd = (idx: number, ev: any) => {
    const lat = ev?.latLng?.lat?.();
    const lng = ev?.latLng?.lng?.();
    if (typeof lat !== 'number' || typeof lng !== 'number') return;
    setPoints((prev) =>
      prev.map((pt, i) =>
        i === idx ? { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) } : pt
      )
    );
    setShowDiscardPrompt(false);
  };

  const handleUndo = () => {
    setPoints((prev) => prev.slice(0, -1));
    setSelectedVertexIndex(null);
  };

  const handleRemoveVertex = (idx: number) => {
    setPoints((prev) => prev.filter((_, i) => i !== idx));
    setSelectedVertexIndex(null);
  };

  const handleSave = async (closeAfterSave = false): Promise<boolean> => {
    if (points.length < 3) {
      setStatusMessage({ type: 'err', text: 'Click at least 3 points on the map to form a boundary.' });
      return false;
    }
    setSaving(true);
    setStatusMessage(null);
    const result = await boardService.saveBoardBoundary(board.id, {
      points,
      label: label.trim() || undefined,
      color,
    });
    setSaving(false);
    if (result.error || !result.boundary) {
      setStatusMessage({ type: 'err', text: result.error || 'Could not save boundary.' });
      return false;
    }
    const savedPts = result.boundary.points || points;
    const savedColor = result.boundary.color || color;
    const savedLabel = result.boundary.label || '';
    setPoints(savedPts);
    setColor(savedColor);
    setLabel(savedLabel);
    setSavedSnapshot(JSON.stringify({ points: savedPts, color: savedColor, label: savedLabel }));
    onBoundarySaved(result.boundary);
    setShowDiscardPrompt(false);
    setEditMode(false);
    setStatusMessage({
      type: 'ok',
      text: `Boundary saved (${formatAreaLabel(result.boundary.areaSqKm || calculatePolygonAreaSqKm(savedPts))}) and visible on the board front page!`,
    });
    if (closeAfterSave) {
      onClose();
    }
    return true;
  };

  const handleRequestClose = () => {
    if (hasUnsavedChanges && points.length > 0 && !saving) {
      setShowDiscardPrompt(true);
      return;
    }
    onClose();
  };

  const handleClearSaved = async () => {
    if (!initialBoundary) {
      setPoints([]);
      setSelectedVertexIndex(null);
      setShowDiscardPrompt(false);
      return;
    }
    if (!window.confirm('Remove the saved boundary from this Cricket Board?')) return;
    setClearing(true);
    const res = await boardService.clearBoardBoundary(board.id);
    setClearing(false);
    if (!res.success) {
      setStatusMessage({ type: 'err', text: res.error || 'Failed to remove boundary.' });
      return;
    }
    setPoints([]);
    setSelectedVertexIndex(null);
    setShowDiscardPrompt(false);
    setSavedSnapshot(JSON.stringify({ points: [], color, label: '' }));
    onBoundarySaved(undefined);
    setStatusMessage({ type: 'ok', text: 'Boundary cleared.' });
  };

  const defaultCenter: LatLng =
    getPolygonCenter(points) ||
    (clubPins.length > 0 ? clubPins[0].coords : { lat: 30.3753, lng: 69.3451 });

  return (
    <div className="fixed inset-0 h-[100dvh] z-[80] bg-slate-950 flex flex-col overflow-hidden">
      {/* Top Bar */}
      <div className="px-4 py-3 bg-slate-950/95 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-black text-white truncate">
                {board.name} — Jurisdiction Boundary Map
              </h2>
              {canEditBoundary ? (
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
              {editMode
                ? 'Tap anywhere on the map to add corners. Drag numbered pins to adjust the exact boundary.'
                : 'Showing the official saved geographic boundary of this Cricket Board.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {canEditBoundary && hasUnsavedChanges && points.length >= 3 && (
            <button
              type="button"
              onClick={() => void handleSave(false)}
              disabled={saving}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 disabled:opacity-50 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-lg transition"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{saving ? 'Saving...' : 'Save'}</span>
            </button>
          )}
          {canEditBoundary && (
            <button
              type="button"
              onClick={() => setEditMode((m) => !m)}
              className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition ${
                editMode
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-800 hover:bg-slate-700 border border-emerald-400/40 text-emerald-300'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{editMode ? 'Drawing Active' : 'Edit Boundary'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleRequestClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white transition"
            aria-label="Close boundary map"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Controls Strip */}
      <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
        {/* Search & Locate */}
        <form onSubmit={handleSearchArea} className="flex items-center gap-1.5 flex-1 min-w-[220px] max-w-md">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Jump to city, town, or area..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white shrink-0"
          >
            {searching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Go'}
          </button>
          <button
            type="button"
            onClick={handleMyGps}
            title="Jump to my current GPS"
            className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 shrink-0"
          >
            <Navigation className="w-4 h-4" />
          </button>
        </form>

        {/* Map View & Fit */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-0.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
            {(['roadmap', 'satellite', 'hybrid'] as MapMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setMapMode(mode)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize transition flex items-center gap-1 ${
                  mapMode === mode
                    ? 'bg-emerald-500 text-slate-950 font-black'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {mode === 'hybrid' && <Layers className="w-3 h-3" />}
                <span>{mode === 'roadmap' ? 'Map' : mode}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setFitTrigger((n) => n + 1)}
            disabled={points.length === 0 && clubPins.length === 0}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-bold text-slate-100 flex items-center gap-1.5"
          >
            <Maximize2 className="w-3.5 h-3.5 text-cyan-300" />
            <span>Fit</span>
          </button>
        </div>
      </div>

      {/* Unsaved Changes Prompt */}
      {showDiscardPrompt && (
        <div className="px-4 py-2.5 bg-amber-500/20 border-b border-amber-400/40 text-xs font-bold flex flex-wrap items-center justify-between gap-2 shrink-0">
          <span className="text-amber-100 flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-amber-300 shrink-0" />
            You have unsaved boundary changes ({points.length} points). Save before closing?
          </span>
          <div className="flex items-center gap-2">
            {points.length >= 3 && (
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

      {/* Status Toast */}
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

      {/* Full Interactive Map Area */}
      <div className={`relative flex-1 min-h-[360px] w-full bg-slate-950 ${editMode ? 'cursor-crosshair' : ''}`}>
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
              defaultZoom={points.length > 0 ? 12 : 10}
              gestureHandling="greedy"
              mapTypeControl={false}
              streetViewControl={false}
              fullscreenControl={false}
              onClick={handleMapClick}
              className="w-full h-full"
            >
              <PolygonLayer points={points} color={color} editable={editMode} />
              {clubBoundaries.map((cb) => (
                <React.Fragment key={`cb-${cb.id}`}>
                  <PolygonLayer points={cb.points} color={cb.color} />
                  {cb.center && (
                    <AdvancedMarker position={cb.center} title={`${cb.name} Range`} zIndex={16}>
                      <div
                        className="px-2 py-0.5 rounded-md bg-slate-950/90 text-white text-[10px] font-bold border shadow whitespace-nowrap flex items-center gap-1"
                        style={{ borderColor: cb.color }}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full inline-block"
                          style={{ backgroundColor: cb.color }}
                        />
                        <span className="max-w-[100px] truncate">{cb.name}</span>
                      </div>
                    </AdvancedMarker>
                  )}
                </React.Fragment>
              ))}
              <BoundaryViewportController
                points={points}
                clubCoords={clubPins.map((c) => c.coords)}
                panTarget={panTarget}
                fitTrigger={fitTrigger}
              />

              {/* Context Club Pins */}
              {clubPins.map((club) => (
                <AdvancedMarker key={club.id} position={club.coords} title={club.name} zIndex={20}>
                  <div className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-950/90 border border-emerald-400/80 text-white shadow-lg">
                    <Shield className="w-3 h-3 text-emerald-400" />
                    <span className="text-[10px] font-bold max-w-[100px] truncate">{club.name}</span>
                  </div>
                </AdvancedMarker>
              ))}

              {/* Editable Vertex Handles */}
              {editMode &&
                points.map((pt, idx) => (
                  <AdvancedMarker
                    key={`v-${idx}`}
                    position={pt}
                    draggable
                    zIndex={80}
                    title={`Point ${idx + 1} — Drag to adjust`}
                    onClick={() => setSelectedVertexIndex(selectedVertexIndex === idx ? null : idx)}
                    onDragEnd={(ev) => handleVertexDragEnd(idx, ev)}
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

      {/* Bottom Action Dock */}
      <div className="px-4 py-3 bg-slate-950/95 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-bold tabular-nums">
            Points: <span className="text-emerald-300">{points.length}</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-bold tabular-nums">
            Area: <span className="text-cyan-300">{formatAreaLabel(areaSqKm)}</span>
          </div>
          {canEditBoundary && hasUnsavedChanges && points.length > 0 && points.length < 3 && (
            <span className="text-[11px] text-amber-300 font-semibold">
              Add {3 - points.length} more point{3 - points.length === 1 ? '' : 's'} to save
            </span>
          )}
          {canEditBoundary && hasUnsavedChanges && points.length >= 3 && (
            <span className="text-[11px] text-emerald-300 font-bold">
              Unsaved boundary ready — click Save Boundary
            </span>
          )}

          {(editMode || hasUnsavedChanges) && canEditBoundary && (
            <>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Optional label (e.g. Vehari Zone)"
                className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400 w-44"
              />
              <div className="flex items-center gap-1.5">
                {BOUNDARY_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setColor(c.hex)}
                    title={c.name}
                    className={`w-6 h-6 rounded-full border-2 transition ${
                      color === c.hex ? 'border-white scale-110' : 'border-slate-700 opacity-75'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        {canEditBoundary && (editMode || hasUnsavedChanges) && (
          <div className="flex flex-wrap items-center gap-2">
            {selectedVertexIndex !== null && (
              <button
                type="button"
                onClick={() => handleRemoveVertex(selectedVertexIndex)}
                className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-bold"
              >
                Remove Point #{selectedVertexIndex + 1}
              </button>
            )}
            <button
              type="button"
              onClick={handleUndo}
              disabled={points.length === 0}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-bold text-slate-100 flex items-center gap-1.5"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={handleClearSaved}
              disabled={clearing || (points.length === 0 && !initialBoundary)}
              className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 disabled:opacity-40 text-xs font-bold text-rose-200 flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{clearing ? 'Clearing...' : 'Clear'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSave(false)}
              disabled={saving || points.length < 3}
              className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 disabled:opacity-50 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-lg"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{saving ? 'Saving...' : hasUnsavedChanges ? 'Save Boundary' : 'Saved'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
