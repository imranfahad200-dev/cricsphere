import { Player } from '../types';

export interface LatLng {
  lat: number;
  lng: number;
}

const PROTECTED_PLACEHOLDERS = new Set(['protected', 'hidden', 'n/a', 'na', 'none', 'null', 'undefined']);

function isMeaningfulText(val?: string | null): boolean {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  return !PROTECTED_PLACEHOLDERS.has(trimmed.toLowerCase());
}

export function isHttpUrl(val?: string | null): boolean {
  if (!val) return false;
  try {
    const parsed = new URL(val.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isMapsUrl(val?: string | null): boolean {
  if (!isHttpUrl(val)) return false;
  try {
    const host = new URL(val!.trim()).hostname.toLowerCase();
    return (
      host.includes('google.com') ||
      host.includes('goo.gl') ||
      host.includes('maps.app.goo.gl') ||
      host.includes('share.google') ||
      host.includes('maps.google') ||
      host.includes('google.')
    );
  } catch {
    return false;
  }
}

export function parseLatLngFromInput(input?: string | null): LatLng | null {
  if (!input) return null;
  const raw = input.trim();

  // Direct "lat, lng" format (e.g. "33.6844, 73.0479")
  const directMatch = raw.match(/^(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (directMatch) {
    const lat = Number(directMatch[1]);
    const lng = Number(directMatch[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng };
  }

  // Google Maps / WhatsApp shared URL patterns: ?q=lat,lng, query=lat,lng, ll=lat,lng, @lat,lng
  const urlPatterns = [
    /[?&](?:q|query|ll|destination)=(-?\d{1,2}(?:\.\d+)?)(?:%2C|,)\s*(-?\d{1,3}(?:\.\d+)?)/i,
    /@(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)/,
    /!3d(-?\d{1,2}(?:\.\d+)?)!4d(-?\d{1,3}(?:\.\d+)?)/,
  ];

  for (const regex of urlPatterns) {
    const match = raw.match(regex);
    if (match) {
      const lat = Number(match[1]);
      const lng = Number(match[2]);
      if (isValidLatLng(lat, lng)) return { lat, lng };
    }
  }

  return null;
}

export function isValidLatLng(lat?: number, lng?: number): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function buildGoogleMapsUrl(
  labelOrUrl?: string | null,
  lat?: number,
  lng?: number
): string | null {
  if (labelOrUrl && isMapsUrl(labelOrUrl)) {
    return labelOrUrl.trim();
  }

  if (isValidLatLng(lat, lng)) {
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  }

  const parsedFromText = parseLatLngFromInput(labelOrUrl);
  if (parsedFromText) {
    return `https://www.google.com/maps/search/?api=1&query=${parsedFromText.lat},${parsedFromText.lng}`;
  }

  if (labelOrUrl && isHttpUrl(labelOrUrl)) {
    return labelOrUrl.trim();
  }

  if (isMeaningfulText(labelOrUrl)) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(labelOrUrl!.trim())}`;
  }

  return null;
}

export function getPlayerMapUrl(player?: Partial<Player> | null): string | null {
  if (!player) return null;
  if (player.homeLocationMapUrl && isHttpUrl(player.homeLocationMapUrl)) {
    return player.homeLocationMapUrl.trim();
  }
  if (isValidLatLng(player.homeLat, player.homeLng)) {
    return `https://www.google.com/maps/search/?api=1&query=${player.homeLat},${player.homeLng}`;
  }
  if (isMeaningfulText(player.homeLocationLabel)) {
    return buildGoogleMapsUrl(player.homeLocationLabel);
  }
  if (isMeaningfulText(player.address)) {
    return buildGoogleMapsUrl(player.address);
  }
  return null;
}

export function getPlayerLocationLabel(player?: Partial<Player> | null): string {
  if (!player) return '';
  if (isMeaningfulText(player.homeLocationLabel) && !isHttpUrl(player.homeLocationLabel)) {
    return player.homeLocationLabel!.trim();
  }
  if (isMeaningfulText(player.address) && !isHttpUrl(player.address)) {
    return player.address!.trim();
  }
  if (isValidLatLng(player.homeLat, player.homeLng)) {
    return `${player.homeLat!.toFixed(5)}, ${player.homeLng!.toFixed(5)}`;
  }
  if (player.homeLocationMapUrl && isHttpUrl(player.homeLocationMapUrl)) {
    return 'Pinned Location';
  }
  return '';
}

export function formatLocationPayload(params: {
  label?: string;
  mapUrl?: string;
  lat?: number;
  lng?: number;
}): {
  homeLocationLabel: string;
  homeLocationMapUrl: string;
  homeLat?: number;
  homeLng?: number;
  address: string;
} {
  let cleanLabel = (params.label || '').trim();
  let cleanUrl = (params.mapUrl || '').trim();
  let lat = isValidLatLng(params.lat, params.lng) ? params.lat : undefined;
  let lng = isValidLatLng(params.lat, params.lng) ? params.lng : undefined;

  // If a WhatsApp / Google Maps URL was pasted straight into the address box
  if (!cleanUrl && isHttpUrl(cleanLabel)) {
    cleanUrl = cleanLabel;
    cleanLabel = '';
  }

  // Extract coordinates when available
  if (lat === undefined || lng === undefined) {
    const parsed = parseLatLngFromInput(cleanUrl) || parseLatLngFromInput(cleanLabel);
    if (parsed) {
      lat = parsed.lat;
      lng = parsed.lng;
    }
  }

  const finalUrl = buildGoogleMapsUrl(cleanUrl || cleanLabel, lat, lng) || '';
  const finalLabel = cleanLabel || (lat !== undefined && lng !== undefined ? `${lat.toFixed(5)}, ${lng.toFixed(5)}` : cleanUrl ? 'Pinned Location' : '');

  return {
    homeLocationLabel: finalLabel,
    homeLocationMapUrl: finalUrl,
    homeLat: lat,
    homeLng: lng,
    address: finalLabel,
  };
}

export function getPlayerCoords(player?: Partial<Player> | null): LatLng | null {
  if (!player) return null;
  if (isValidLatLng(player.homeLat, player.homeLng)) {
    return { lat: player.homeLat!, lng: player.homeLng! };
  }
  const parsed =
    parseLatLngFromInput(player.homeLocationMapUrl) ||
    parseLatLngFromInput(player.homeLocationLabel) ||
    parseLatLngFromInput(player.address);
  return parsed || null;
}

export function getTeamCoords(team?: { location?: string; locationMapUrl?: string; locationLat?: number; locationLng?: number } | null): LatLng | null {
  if (!team) return null;
  if (isValidLatLng(team.locationLat, team.locationLng)) {
    return { lat: team.locationLat!, lng: team.locationLng! };
  }
  const parsed =
    parseLatLngFromInput(team.locationMapUrl) ||
    parseLatLngFromInput(team.location);
  return parsed || null;
}

export function getTeamMapUrl(team?: { location?: string; locationMapUrl?: string; locationLat?: number; locationLng?: number } | null, fallbackCity?: string): string | null {
  if (!team) return null;
  if (team.locationMapUrl && isHttpUrl(team.locationMapUrl)) {
    return team.locationMapUrl.trim();
  }
  if (isValidLatLng(team.locationLat, team.locationLng)) {
    return `https://www.google.com/maps/search/?api=1&query=${team.locationLat},${team.locationLng}`;
  }
  const text = (team.location || fallbackCity || '').trim();
  if (isMeaningfulText(text)) {
    return buildGoogleMapsUrl(text);
  }
  return null;
}

/** Compute real geodesic polygon area in square kilometers using spherical excess approximation. */
export function calculatePolygonAreaSqKm(points?: LatLng[] | null): number {
  if (!Array.isArray(points) || points.length < 3) return 0;
  const earthRadiusKm = 6371.0088;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  let sum = 0;
  const len = points.length;
  for (let i = 0; i < len; i++) {
    const p1 = points[i];
    const p2 = points[(i + 1) % len];
    if (!isValidLatLng(p1?.lat, p1?.lng) || !isValidLatLng(p2?.lat, p2?.lng)) continue;
    sum += toRad(p2.lng - p1.lng) * (2 + Math.sin(toRad(p1.lat)) + Math.sin(toRad(p2.lat)));
  }
  const area = Math.abs((sum * earthRadiusKm * earthRadiusKm) / 2);
  return Number(area.toFixed(2));
}

export function getPolygonCenter(points?: LatLng[] | null): LatLng | null {
  if (!Array.isArray(points) || points.length === 0) return null;
  let latSum = 0;
  let lngSum = 0;
  let count = 0;
  for (const p of points) {
    if (isValidLatLng(p?.lat, p?.lng)) {
      latSum += p.lat;
      lngSum += p.lng;
      count++;
    }
  }
  if (count === 0) return null;
  return { lat: latSum / count, lng: lngSum / count };
}

export function formatAreaLabel(areaSqKm?: number): string {
  if (typeof areaSqKm !== 'number' || !Number.isFinite(areaSqKm) || areaSqKm <= 0) return '—';
  if (areaSqKm < 0.1) {
    const sqM = Math.round(areaSqKm * 1_000_000);
    return `${sqM.toLocaleString()} m²`;
  }
  return `${areaSqKm.toLocaleString(undefined, { maximumFractionDigits: 2 })} km²`;
}

export const CLUB_BOUNDARY_PALETTE = [
  { hex: '#06b6d4', name: 'Cyan' },
  { hex: '#f59e0b', name: 'Amber' },
  { hex: '#f43f5e', name: 'Rose' },
  { hex: '#a855f7', name: 'Purple' },
  { hex: '#3b82f6', name: 'Blue' },
  { hex: '#ec4899', name: 'Pink' },
  { hex: '#84cc16', name: 'Lime' },
  { hex: '#fb923c', name: 'Orange' },
  { hex: '#14b8a6', name: 'Teal' },
  { hex: '#eab308', name: 'Yellow' },
];

export function getDefaultClubColor(index: number): string {
  const safeIdx = Math.abs(Math.floor(index)) % CLUB_BOUNDARY_PALETTE.length;
  return CLUB_BOUNDARY_PALETTE[safeIdx].hex;
}

/** Generate exact real-world geodesic circle ring vertices around a center coordinate. */
export function generateCirclePolygonPoints(
  center: LatLng,
  radiusKm: number,
  segments = 36
): LatLng[] {
  if (!isValidLatLng(center?.lat, center?.lng) || !Number.isFinite(radiusKm) || radiusKm <= 0) {
    return [];
  }
  const earthRadiusKm = 6371.0088;
  const latRad = (center.lat * Math.PI) / 180;
  const lngRad = (center.lng * Math.PI) / 180;
  const angularDist = radiusKm / earthRadiusKm;
  const count = Math.max(12, Math.min(72, segments));
  const points: LatLng[] = [];

  for (let i = 0; i < count; i++) {
    const bearing = (2 * Math.PI * i) / count;
    const pLat = Math.asin(
      Math.sin(latRad) * Math.cos(angularDist) +
        Math.cos(latRad) * Math.sin(angularDist) * Math.cos(bearing)
    );
    const pLng =
      lngRad +
      Math.atan2(
        Math.sin(bearing) * Math.sin(angularDist) * Math.cos(latRad),
        Math.cos(angularDist) - Math.sin(latRad) * Math.sin(pLat)
      );
    points.push({
      lat: Number(((pLat * 180) / Math.PI).toFixed(6)),
      lng: Number(((pLng * 180) / Math.PI).toFixed(6)),
    });
  }
  return points;
}

/** Ray-casting point-in-polygon test for informational boundary status checks. */
export function isPointInPolygon(point: LatLng, polygon?: LatLng[] | null): boolean {
  if (!isValidLatLng(point?.lat, point?.lng) || !Array.isArray(polygon) || polygon.length < 3) {
    return false;
  }
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].lng;
    const yi = polygon[i].lat;
    const xj = polygon[j].lng;
    const yj = polygon[j].lat;
    const intersects =
      yi > point.lat !== yj > point.lat &&
      point.lng < ((xj - xi) * (point.lat - yi)) / (yj - yi || 1e-12) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

/** Check if a target polygon shares area with other club polygons (informational only). */
export function findOverlappingClubNames(
  targetPoints: LatLng[],
  otherClubs: { name: string; points: LatLng[] }[]
): string[] {
  if (!Array.isArray(targetPoints) || targetPoints.length < 3) return [];
  const targetCenter = getPolygonCenter(targetPoints);
  const overlaps: string[] = [];

  for (const club of otherClubs) {
    if (!club.points || club.points.length < 3) continue;
    const clubCenter = getPolygonCenter(club.points);
    const anyTargetInside = targetPoints.some((pt) => isPointInPolygon(pt, club.points));
    const anyOtherInside = club.points.some((pt) => isPointInPolygon(pt, targetPoints));
    const centerInside =
      (targetCenter && isPointInPolygon(targetCenter, club.points)) ||
      (clubCenter && isPointInPolygon(clubCenter, targetPoints));

    if (anyTargetInside || anyOtherInside || centerInside) {
      overlaps.push(club.name);
    }
  }
  return overlaps;
}
