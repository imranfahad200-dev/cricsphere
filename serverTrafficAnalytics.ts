import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import type { IncomingHttpHeaders } from 'node:http';
import {
  ClientTelemetryHint,
  isPrivateOrLoopbackIp,
  LocationResolutionSource,
  maskIpAddress,
  normalizeClientIp,
  resolveLocationFromRequest,
} from './serverLocationAnalytics';

export type TrafficRangeKey = '7d' | '14d' | '30d';

export interface GeoCoordsInput {
  latitude: number;
  longitude: number;
  accuracyMeters?: number;
}

export interface TrafficVisitorRecord {
  visitorId: string;
  userId?: string;
  userName?: string;
  userRole?: string;
  isAppAdmin: boolean;
  isAuthenticated: boolean;
  currentScreen: string;
  area: string;
  city: string;
  region?: string;
  country: string;
  countryCode: string;
  timezone?: string;
  language?: string;
  deviceType: 'Mobile' | 'Tablet' | 'Desktop' | 'API';
  os: string;
  browser: string;
  ipAddress?: string;
  maskedIp: string;
  source: LocationResolutionSource;
  firstSeenAt: string;
  firstSeenDate: string;
  lastSeenAt: string;
  lastActiveDate: string;
  lastHeartbeatAt: number;
  totalPageViews: number;
  leftAt?: string;
}

export interface DailyAreaStat {
  areaKey: string;
  area: string;
  city: string;
  region?: string;
  country: string;
  countryCode: string;
  source: LocationResolutionSource;
  visitorIds: string[];
  userIds: string[];
  pageViews: number;
}

export interface DailyTrafficBucket {
  date: string; // YYYY-MM-DD (UTC)
  visitorIds: string[];
  userIds: string[];
  guestVisitorIds: string[];
  newVisitorIds: string[];
  returningVisitorIds: string[];
  pageViews: number;
  peakLive: number;
  byArea: Record<string, DailyAreaStat>;
  byScreen: Record<string, number>;
}

interface IpGeoCacheEntry {
  area?: string;
  city: string;
  region?: string;
  country: string;
  countryCode: string;
  timezone?: string;
  fetchedAt: number;
}

interface ReverseGeoCacheEntry {
  area: string;
  city: string;
  region?: string;
  country: string;
  countryCode: string;
  fetchedAt: number;
}

export interface PersistedTrafficStore {
  version: number;
  visitors: Record<string, TrafficVisitorRecord>;
  daily: Record<string, DailyTrafficBucket>;
  ipGeoCache: Record<string, IpGeoCacheEntry>;
  reverseGeoCache: Record<string, ReverseGeoCacheEntry>;
  updatedAt: string;
}

export interface TrafficPingInput {
  visitorId: string;
  screen: string;
  isView?: boolean;
  headers: IncomingHttpHeaders | Record<string, any>;
  rawIp?: string;
  clientHints?: ClientTelemetryHint;
  coords?: GeoCoordsInput;
  authUser?: {
    id: string;
    name: string;
    role?: string;
    isAppAdmin?: boolean;
    normalizedPhone?: string;
  } | null;
}

export interface GrowthMetric {
  current: number;
  previous: number;
  delta: number;
  deltaPct: number | null; // null when previous === 0 (never fabricate fake 100%)
  trend: 'up' | 'down' | 'flat';
}

export interface AreaTrafficSummaryRow {
  key: string;
  area: string;
  city: string;
  region?: string;
  country: string;
  countryCode: string;
  source: LocationResolutionSource;
  liveNow: number;
  currentVisitors: number;
  previousVisitors: number;
  deltaVisitors: number;
  deltaPct: number | null;
  trend: 'up' | 'down' | 'flat';
  signedInUsers: number;
  pageViews: number;
  sharePct: number;
}

export interface DailySeriesPoint {
  date: string;
  label: string;
  uniqueVisitors: number;
  signedInUsers: number;
  guestVisitors: number;
  newVisitors: number;
  returningVisitors: number;
  pageViews: number;
  newSignups: number;
  peakLive: number;
  deltaVisitorsVsPrevDay: number;
}

export interface LiveVisitorItem {
  visitorId: string;
  shortId: string;
  displayName: string;
  isAuthenticated: boolean;
  isAppAdmin: boolean;
  userRole?: string;
  currentScreen: string;
  area: string;
  city: string;
  region?: string;
  country: string;
  countryCode: string;
  timezone?: string;
  deviceType: 'Mobile' | 'Tablet' | 'Desktop' | 'API';
  os: string;
  browser: string;
  maskedIp: string;
  ipAddress?: string;
  source: LocationResolutionSource;
  onlineNow: boolean;
  firstSeenAt: string;
  lastSeenAt: string;
  totalPageViews: number;
}

export interface TrafficOverviewPayload {
  range: TrafficRangeKey;
  rangeDays: number;
  todayDate: string;
  yesterdayDate: string;
  live: {
    activeNowCount: number; // active within 3m and not explicitly left
    onlineSignedInCount: number;
    onlineGuestCount: number;
    peakLiveToday: number;
    active5mCount: number;
    uniqueAreasLive: number;
  };
  today: {
    visitors: GrowthMetric;
    signedInUsers: GrowthMetric;
    guestVisitors: GrowthMetric;
    pageViews: GrowthMetric;
    newSignups: GrowthMetric;
    returningVisitors: number;
    newVisitors: number;
  };
  period: {
    visitors: GrowthMetric;
    signedInUsers: GrowthMetric;
    guestVisitors: GrowthMetric;
    pageViews: GrowthMetric;
    newSignups: GrowthMetric;
    totalRegisteredUsers: number;
    totalDaysWithTraffic: number;
  };
  dailySeries: DailySeriesPoint[];
  byArea: AreaTrafficSummaryRow[];
  byCity: AreaTrafficSummaryRow[];
  byCountry: AreaTrafficSummaryRow[];
  topScreens: Array<{ screen: string; views: number; sharePct: number }>;
  byDevice: Array<{ deviceType: string; os: string; count: number; sharePct: number }>;
  liveVisitors: LiveVisitorItem[];
  recentVisitors: LiveVisitorItem[];
  generatedAt: string;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const TRAFFIC_FILE = path.join(DATA_DIR, 'traffic_analytics.json');
const MAX_DAILY_RETENTION = 90;
const MAX_VISITORS = 2500;
const MAX_IP_CACHE = 500;
const MAX_REVERSE_CACHE = 300;
const IP_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const REVERSE_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const LIVE_NOW_WINDOW_MS = 3 * 60 * 1000; // 3 minutes
const ONLINE_5M_WINDOW_MS = 5 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const SOURCE_PRIORITY: Record<LocationResolutionSource, number> = {
  gps_verified: 6,
  proxy_geo: 5,
  ip_geo: 4,
  timezone_inferred: 3,
  phone_prefix: 2,
  network_ip: 1,
  local_network: 1,
  unknown: 0,
};

function sanitizeText(raw: unknown, maxLen = 80): string {
  return String(raw ?? '')
    .replace(/[<>\r\n\t]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function isValidVisitorId(raw: unknown): raw is string {
  return typeof raw === 'string' && /^[a-zA-Z0-9_-]{12,64}$/.test(raw.trim());
}

export function sanitizeScreenName(raw: unknown): string {
  const clean = String(raw ?? '').trim().slice(0, 48);
  if (/^[a-zA-Z0-9_-]{1,48}$/.test(clean)) return clean;
  return 'home';
}

export function isValidPublicIpForLookup(rawIp?: string): boolean {
  const ip = normalizeClientIp(rawIp);
  if (!ip || net.isIP(ip) === 0) return false;
  return !isPrivateOrLoopbackIp(ip);
}

export function parseSafeCoords(raw: any): GeoCoordsInput | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const lat = Number(raw.latitude);
  const lng = Number(raw.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return undefined;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return undefined;
  // Round to 2 decimals (~1.1 km area precision) for user privacy
  const latitude = Math.round(lat * 100) / 100;
  const longitude = Math.round(lng * 100) / 100;
  const accRaw = Number(raw.accuracyMeters);
  const accuracyMeters = Number.isFinite(accRaw) && accRaw >= 0 ? Math.round(accRaw) : undefined;
  return { latitude, longitude, accuracyMeters };
}

function toUtcDateKey(msOrIso: number | string): string {
  const d = typeof msOrIso === 'number' ? new Date(msOrIso) : new Date(msOrIso);
  if (!Number.isFinite(d.getTime())) return new Date().toISOString().slice(0, 10);
  return d.toISOString().slice(0, 10);
}

function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const base = Date.parse(`${dateKey}T00:00:00.000Z`);
  return new Date(base + deltaDays * DAY_MS).toISOString().slice(0, 10);
}

function formatShortDateLabel(dateKey: string): string {
  const ms = Date.parse(`${dateKey}T00:00:00.000Z`);
  if (!Number.isFinite(ms)) return dateKey;
  return new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function makeGrowthMetric(current: number, previous: number): GrowthMetric {
  const delta = current - previous;
  const deltaPct = previous > 0 ? Math.round((delta / previous) * 1000) / 10 : null;
  const trend: 'up' | 'down' | 'flat' = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
  return { current, previous, delta, deltaPct, trend };
}

function makeAreaKey(area: string, city: string, countryCode: string): string {
  return `${(countryCode || 'UNK').toUpperCase()}__${(city || 'unknown').toLowerCase()}__${(area || city || 'unknown').toLowerCase()}`;
}

function makeCityKey(city: string, countryCode: string): string {
  return `${(countryCode || 'UNK').toUpperCase()}__${(city || 'unknown').toLowerCase()}`;
}

function makeCountryKey(countryCode: string, country: string): string {
  return `${(countryCode || 'UNK').toUpperCase()}__${(country || 'unknown').toLowerCase()}`;
}

function uniquePush(arr: string[], value: string) {
  if (!value) return;
  if (!arr.includes(value)) {
    arr.push(value);
  }
}

class TrafficAnalyticsService {
  private store: PersistedTrafficStore;
  private saveTimer: NodeJS.Timeout | null = null;
  private broadcastTimer: NodeJS.Timeout | null = null;
  private inflightIpLookups = new Set<string>();
  private inflightReverseLookups = new Set<string>();
  private subscribers = new Set<() => void>();

  constructor() {
    this.store = this.loadStore();
  }

  private createEmptyStore(): PersistedTrafficStore {
    return {
      version: 1,
      visitors: {},
      daily: {},
      ipGeoCache: {},
      reverseGeoCache: {},
      updatedAt: new Date().toISOString(),
    };
  }

  private loadStore(): PersistedTrafficStore {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (!fs.existsSync(TRAFFIC_FILE)) {
        return this.createEmptyStore();
      }
      const raw = fs.readFileSync(TRAFFIC_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return {
          version: 1,
          visitors: parsed.visitors && typeof parsed.visitors === 'object' ? parsed.visitors : {},
          daily: parsed.daily && typeof parsed.daily === 'object' ? parsed.daily : {},
          ipGeoCache: parsed.ipGeoCache && typeof parsed.ipGeoCache === 'object' ? parsed.ipGeoCache : {},
          reverseGeoCache:
            parsed.reverseGeoCache && typeof parsed.reverseGeoCache === 'object' ? parsed.reverseGeoCache : {},
          updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
        };
      }
    } catch {
      // Fallback cleanly to empty store if unreadable
    }
    return this.createEmptyStore();
  }

  private pruneStore() {
    const today = toUtcDateKey(Date.now());
    const minDate = addDaysToDateKey(today, -MAX_DAILY_RETENTION);
    for (const dateKey of Object.keys(this.store.daily)) {
      if (dateKey < minDate) {
        delete this.store.daily[dateKey];
      }
    }

    const visitorEntries = Object.entries(this.store.visitors);
    if (visitorEntries.length > MAX_VISITORS) {
      visitorEntries.sort((a, b) => a[1].lastHeartbeatAt - b[1].lastHeartbeatAt);
      const removeCount = visitorEntries.length - MAX_VISITORS;
      for (let i = 0; i < removeCount; i++) {
        delete this.store.visitors[visitorEntries[i][0]];
      }
    }

    const ipEntries = Object.entries(this.store.ipGeoCache);
    if (ipEntries.length > MAX_IP_CACHE) {
      ipEntries.sort((a, b) => a[1].fetchedAt - b[1].fetchedAt);
      for (let i = 0; i < ipEntries.length - MAX_IP_CACHE; i++) {
        delete this.store.ipGeoCache[ipEntries[i][0]];
      }
    }

    const revEntries = Object.entries(this.store.reverseGeoCache);
    if (revEntries.length > MAX_REVERSE_CACHE) {
      revEntries.sort((a, b) => a[1].fetchedAt - b[1].fetchedAt);
      for (let i = 0; i < revEntries.length - MAX_REVERSE_CACHE; i++) {
        delete this.store.reverseGeoCache[revEntries[i][0]];
      }
    }
  }

  private scheduleSave() {
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.flushSave();
    }, 1500);
    if (typeof this.saveTimer.unref === 'function') {
      this.saveTimer.unref();
    }
  }

  public flushSave() {
    try {
      this.pruneStore();
      this.store.updatedAt = new Date().toISOString();
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const tmpPath = path.join(DATA_DIR, `.traffic_analytics.${process.pid}.${Date.now()}.tmp`);
      fs.writeFileSync(tmpPath, JSON.stringify(this.store, null, 2), 'utf-8');
      fs.renameSync(tmpPath, TRAFFIC_FILE);
    } catch {
      // Never crash request flow on transient disk error
    }
  }

  public subscribe(listener: () => void): () => void {
    this.subscribers.add(listener);
    return () => {
      this.subscribers.delete(listener);
    };
  }

  private scheduleBroadcast() {
    if (this.subscribers.size === 0 || this.broadcastTimer) return;
    this.broadcastTimer = setTimeout(() => {
      this.broadcastTimer = null;
      for (const listener of this.subscribers) {
        try {
          listener();
        } catch {
          // ignore broken subscriber
        }
      }
    }, 1200);
    if (typeof this.broadcastTimer.unref === 'function') {
      this.broadcastTimer.unref();
    }
  }

  private ensureDailyBucket(dateKey: string): DailyTrafficBucket {
    if (!this.store.daily[dateKey]) {
      this.store.daily[dateKey] = {
        date: dateKey,
        visitorIds: [],
        userIds: [],
        guestVisitorIds: [],
        newVisitorIds: [],
        returningVisitorIds: [],
        pageViews: 0,
        peakLive: 0,
        byArea: {},
        byScreen: {},
      };
    }
    return this.store.daily[dateKey];
  }

  private countLiveNow(nowMs: number): number {
    let count = 0;
    for (const v of Object.values(this.store.visitors)) {
      if (v.leftAt && Date.parse(v.leftAt) >= v.lastHeartbeatAt) continue;
      if (nowMs - v.lastHeartbeatAt <= LIVE_NOW_WINDOW_MS) {
        count++;
      }
    }
    return count;
  }

  private updateVisitorAreaBucket(
    bucket: DailyTrafficBucket,
    visitor: TrafficVisitorRecord,
    previousAreaKey: string | null,
    countPageView: boolean
  ) {
    const newAreaKey = makeAreaKey(visitor.area, visitor.city, visitor.countryCode);

    // If visitor location upgraded during same day (e.g. from timezone -> ip_geo/gps_verified), move their attribution cleanly
    if (previousAreaKey && previousAreaKey !== newAreaKey && bucket.byArea[previousAreaKey]) {
      const oldStat = bucket.byArea[previousAreaKey];
      oldStat.visitorIds = oldStat.visitorIds.filter((id) => id !== visitor.visitorId);
      if (visitor.userId) {
        oldStat.userIds = oldStat.userIds.filter((id) => id !== visitor.userId);
      }
      if (oldStat.visitorIds.length === 0 && oldStat.pageViews === 0) {
        delete bucket.byArea[previousAreaKey];
      }
    }

    if (!bucket.byArea[newAreaKey]) {
      bucket.byArea[newAreaKey] = {
        areaKey: newAreaKey,
        area: visitor.area || visitor.city || 'Unknown Area',
        city: visitor.city || 'Unknown City',
        region: visitor.region,
        country: visitor.country || 'Unknown',
        countryCode: visitor.countryCode || 'UNK',
        source: visitor.source,
        visitorIds: [],
        userIds: [],
        pageViews: 0,
      };
    }
    const stat = bucket.byArea[newAreaKey];
    if (SOURCE_PRIORITY[visitor.source] >= SOURCE_PRIORITY[stat.source]) {
      stat.source = visitor.source;
      stat.region = visitor.region || stat.region;
    }
    uniquePush(stat.visitorIds, visitor.visitorId);
    if (visitor.isAuthenticated && visitor.userId) {
      uniquePush(stat.userIds, visitor.userId);
    }
    if (countPageView) {
      stat.pageViews += 1;
    }
  }

  private async enrichVisitorByIp(visitorId: string, ip: string, dateKey: string) {
    if (!isValidPublicIpForLookup(ip)) return;
    if (this.inflightIpLookups.has(ip)) return;

    const cached = this.store.ipGeoCache[ip];
    if (cached && Date.now() - cached.fetchedAt < IP_CACHE_TTL_MS) return;

    this.inflightIpLookups.add(ip);
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2500);
      const url = `https://get.geojs.io/v1/ip/geo/${encodeURIComponent(ip)}.json`;
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: 'application/json', 'User-Agent': 'CricSphereAnalytics/1.0' },
      });
      clearTimeout(timer);
      if (!res.ok) return;
      const data: any = await res.json();
      const countryCode = sanitizeText(data?.country_code, 8).toUpperCase();
      const country = sanitizeText(data?.country, 64);
      const region = sanitizeText(data?.region, 64);
      const city = sanitizeText(data?.city, 64);
      const tz = sanitizeText(data?.timezone, 64);
      if (!country || !city) return;

      const entry: IpGeoCacheEntry = {
        area: city,
        city,
        region: region || undefined,
        country,
        countryCode: countryCode || 'INTL',
        timezone: tz || undefined,
        fetchedAt: Date.now(),
      };
      this.store.ipGeoCache[ip] = entry;

      // Apply enrichment to all visitors currently sharing this IP if their source priority is lower
      let changed = false;
      for (const v of Object.values(this.store.visitors)) {
        if (v.ipAddress === ip && SOURCE_PRIORITY[v.source] < SOURCE_PRIORITY.ip_geo) {
          const prevAreaKey = makeAreaKey(v.area, v.city, v.countryCode);
          v.country = entry.country;
          v.countryCode = entry.countryCode;
          v.region = entry.region;
          v.city = entry.city;
          v.area = entry.city;
          v.timezone = v.timezone || entry.timezone;
          v.source = 'ip_geo';
          const bucket = this.store.daily[v.lastActiveDate || dateKey];
          if (bucket) {
            this.updateVisitorAreaBucket(bucket, v, prevAreaKey, false);
          }
          changed = true;
        }
      }
      if (changed) {
        this.scheduleSave();
        this.scheduleBroadcast();
      }
    } catch {
      // Non-fatal; keep existing best-effort location
    } finally {
      this.inflightIpLookups.delete(ip);
    }
  }

  private async enrichVisitorByCoords(visitorId: string, coords: GeoCoordsInput, dateKey: string) {
    const cacheKey = `${coords.latitude.toFixed(2)},${coords.longitude.toFixed(2)}`;
    if (this.inflightReverseLookups.has(cacheKey)) return;

    const cached = this.store.reverseGeoCache[cacheKey];
    if (cached && Date.now() - cached.fetchedAt < REVERSE_CACHE_TTL_MS) return;

    this.inflightReverseLookups.add(cacheKey);
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2500);
      const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
        coords.latitude.toFixed(2)
      )}&longitude=${encodeURIComponent(coords.longitude.toFixed(2))}&localityLanguage=en`;
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: 'application/json', 'User-Agent': 'CricSphereAnalytics/1.0' },
      });
      clearTimeout(timer);
      if (!res.ok) return;
      const data: any = await res.json();
      const country = sanitizeText(data?.countryName, 64);
      const countryCode = sanitizeText(data?.countryCode, 8).toUpperCase();
      const region = sanitizeText(data?.principalSubdivision, 64);
      const city = sanitizeText(data?.city || data?.locality || region || country, 64);
      const area = sanitizeText(data?.locality || data?.city || region || country, 64);
      if (!country || !city) return;

      const entry: ReverseGeoCacheEntry = {
        area: area || city,
        city,
        region: region || undefined,
        country,
        countryCode: countryCode || 'INTL',
        fetchedAt: Date.now(),
      };
      this.store.reverseGeoCache[cacheKey] = entry;

      const v = this.store.visitors[visitorId];
      if (v) {
        const prevAreaKey = makeAreaKey(v.area, v.city, v.countryCode);
        v.area = entry.area;
        v.city = entry.city;
        v.region = entry.region;
        v.country = entry.country;
        v.countryCode = entry.countryCode;
        v.source = 'gps_verified';
        const bucket = this.store.daily[v.lastActiveDate || dateKey];
        if (bucket) {
          this.updateVisitorAreaBucket(bucket, v, prevAreaKey, false);
        }
        this.scheduleSave();
        this.scheduleBroadcast();
      }
    } catch {
      // Non-fatal
    } finally {
      this.inflightReverseLookups.delete(cacheKey);
    }
  }

  public recordPing(input: TrafficPingInput): {
    area: string;
    city: string;
    region?: string;
    country: string;
    countryCode: string;
    source: LocationResolutionSource;
  } {
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const dateKey = toUtcDateKey(nowMs);
    const ip = normalizeClientIp(input.rawIp);

    const baseLoc = resolveLocationFromRequest({
      headers: input.headers,
      rawIp: ip,
      clientHints: input.clientHints,
      normalizedPhone: input.authUser?.normalizedPhone,
      timestamp: nowIso,
    });

    let resolvedArea = baseLoc.city;
    let resolvedCity = baseLoc.city;
    let resolvedRegion = baseLoc.region;
    let resolvedCountry = baseLoc.country;
    let resolvedCountryCode = baseLoc.countryCode;
    let resolvedSource: LocationResolutionSource = baseLoc.source;

    // 1. Check cached reverse-geocoded GPS coordinates (highest accuracy)
    let coordsCacheMiss = false;
    if (input.coords) {
      const cacheKey = `${input.coords.latitude.toFixed(2)},${input.coords.longitude.toFixed(2)}`;
      const cachedRev = this.store.reverseGeoCache[cacheKey];
      if (cachedRev && nowMs - cachedRev.fetchedAt < REVERSE_CACHE_TTL_MS) {
        resolvedArea = cachedRev.area;
        resolvedCity = cachedRev.city;
        resolvedRegion = cachedRev.region;
        resolvedCountry = cachedRev.country;
        resolvedCountryCode = cachedRev.countryCode;
        resolvedSource = 'gps_verified';
      } else {
        coordsCacheMiss = true;
      }
    }

    // 2. Check cached IP geolocation when proxy_geo / gps_verified not available
    let ipCacheMiss = false;
    if (
      SOURCE_PRIORITY[resolvedSource] < SOURCE_PRIORITY.proxy_geo &&
      isValidPublicIpForLookup(ip)
    ) {
      const cachedIp = this.store.ipGeoCache[ip];
      if (cachedIp && nowMs - cachedIp.fetchedAt < IP_CACHE_TTL_MS) {
        resolvedArea = cachedIp.area || cachedIp.city;
        resolvedCity = cachedIp.city;
        resolvedRegion = cachedIp.region || resolvedRegion;
        resolvedCountry = cachedIp.country;
        resolvedCountryCode = cachedIp.countryCode;
        resolvedSource = 'ip_geo';
      } else {
        ipCacheMiss = true;
      }
    }

    const existing = this.store.visitors[input.visitorId];
    const previousAreaKey = existing
      ? makeAreaKey(existing.area, existing.city, existing.countryCode)
      : null;

    // Preserve higher-accuracy previously known location for this visitor if fresh request only gave lower-priority fallback
    const keepExistingLocation =
      existing &&
      SOURCE_PRIORITY[existing.source] > SOURCE_PRIORITY[resolvedSource] &&
      existing.city &&
      existing.city !== 'City Pending Sync' &&
      existing.city !== 'Awaiting Next Visit';

    const finalArea = keepExistingLocation ? existing.area : sanitizeText(resolvedArea, 64) || 'Unknown Area';
    const finalCity = keepExistingLocation ? existing.city : sanitizeText(resolvedCity, 64) || 'Unknown City';
    const finalRegion = keepExistingLocation ? existing.region : resolvedRegion ? sanitizeText(resolvedRegion, 64) : undefined;
    const finalCountry = keepExistingLocation ? existing.country : sanitizeText(resolvedCountry, 64) || 'Unknown';
    const finalCountryCode = keepExistingLocation ? existing.countryCode : resolvedCountryCode || 'UNK';
    const finalSource: LocationResolutionSource = keepExistingLocation ? existing.source : resolvedSource;

    const isViewHit = input.isView !== false;
    const updated: TrafficVisitorRecord = {
      visitorId: input.visitorId,
      userId: input.authUser?.id || (existing?.isAuthenticated ? existing.userId : undefined),
      userName: input.authUser?.name || (existing?.isAuthenticated ? existing.userName : undefined),
      userRole: input.authUser?.role || (existing?.isAuthenticated ? existing.userRole : undefined),
      isAppAdmin: Boolean(input.authUser?.isAppAdmin ?? (existing?.isAuthenticated ? existing.isAppAdmin : false)),
      isAuthenticated: Boolean(input.authUser?.id || existing?.isAuthenticated),
      currentScreen: sanitizeScreenName(input.screen),
      area: finalArea,
      city: finalCity,
      region: finalRegion,
      country: finalCountry,
      countryCode: finalCountryCode,
      timezone: baseLoc.timezone || existing?.timezone,
      language: baseLoc.language || existing?.language,
      deviceType: baseLoc.deviceType === 'API' && existing && existing.deviceType !== 'API' ? existing.deviceType : baseLoc.deviceType,
      os: baseLoc.os === 'Other' && existing?.os ? existing.os : baseLoc.os,
      browser: baseLoc.browser === 'Other' && existing?.browser ? existing.browser : baseLoc.browser,
      ipAddress: ip !== '0.0.0.0' ? ip : existing?.ipAddress,
      maskedIp: maskIpAddress(ip !== '0.0.0.0' ? ip : existing?.ipAddress),
      source: finalSource,
      firstSeenAt: existing?.firstSeenAt || nowIso,
      firstSeenDate: existing?.firstSeenDate || dateKey,
      lastSeenAt: nowIso,
      lastActiveDate: dateKey,
      lastHeartbeatAt: nowMs,
      totalPageViews: (existing?.totalPageViews || 0) + (isViewHit ? 1 : 0),
      leftAt: undefined,
    };

    // If explicitly logged out (authUser === null), clear auth attribution on next ping
    if (input.authUser === null) {
      updated.isAuthenticated = false;
      updated.userId = undefined;
      updated.userName = undefined;
      updated.userRole = undefined;
      updated.isAppAdmin = false;
    }

    this.store.visitors[input.visitorId] = updated;

    const bucket = this.ensureDailyBucket(dateKey);
    uniquePush(bucket.visitorIds, updated.visitorId);
    if (updated.isAuthenticated && updated.userId) {
      uniquePush(bucket.userIds, updated.userId);
      // Remove from guest list if they logged in during the same day
      bucket.guestVisitorIds = bucket.guestVisitorIds.filter((id) => id !== updated.visitorId);
    } else {
      uniquePush(bucket.guestVisitorIds, updated.visitorId);
    }

    if (updated.firstSeenDate === dateKey) {
      uniquePush(bucket.newVisitorIds, updated.visitorId);
    } else {
      uniquePush(bucket.returningVisitorIds, updated.visitorId);
    }

    if (isViewHit) {
      bucket.pageViews += 1;
      bucket.byScreen[updated.currentScreen] = (bucket.byScreen[updated.currentScreen] || 0) + 1;
    }

    this.updateVisitorAreaBucket(bucket, updated, previousAreaKey, isViewHit);

    const liveNow = this.countLiveNow(nowMs);
    if (liveNow > bucket.peakLive) {
      bucket.peakLive = liveNow;
    }

    this.scheduleSave();
    this.scheduleBroadcast();

    // Non-blocking background enrichment for accurate area/city resolution
    if (coordsCacheMiss && input.coords) {
      void this.enrichVisitorByCoords(input.visitorId, input.coords, dateKey);
    } else if (ipCacheMiss) {
      void this.enrichVisitorByIp(input.visitorId, ip, dateKey);
    }

    return {
      area: updated.area,
      city: updated.city,
      region: updated.region,
      country: updated.country,
      countryCode: updated.countryCode,
      source: updated.source,
    };
  }

  public recordLeave(visitorId: string) {
    const existing = this.store.visitors[visitorId];
    if (!existing) return;
    existing.leftAt = new Date().toISOString();
    this.scheduleSave();
    this.scheduleBroadcast();
  }

  public buildOverview(params: {
    range?: string;
    users: Array<{ id: string; createdAt?: string; name?: string; role?: string }>;
    nowMs?: number;
  }): TrafficOverviewPayload {
    const nowMs = params.nowMs ?? Date.now();
    const range: TrafficRangeKey =
      params.range === '14d' || params.range === '30d' ? params.range : '7d';
    const rangeDays = range === '30d' ? 30 : range === '14d' ? 14 : 7;

    const todayDate = toUtcDateKey(nowMs);
    const yesterdayDate = addDaysToDateKey(todayDate, -1);

    // Real account signup counts by UTC date from users.json
    const signupsByDate = new Map<string, number>();
    for (const u of params.users || []) {
      if (!u?.createdAt) continue;
      const dKey = toUtcDateKey(u.createdAt);
      signupsByDate.set(dKey, (signupsByDate.get(dKey) || 0) + 1);
    }

    const currentDateKeys: string[] = [];
    const previousDateKeys: string[] = [];
    for (let i = rangeDays - 1; i >= 0; i--) {
      currentDateKeys.push(addDaysToDateKey(todayDate, -i));
    }
    for (let i = rangeDays * 2 - 1; i >= rangeDays; i--) {
      previousDateKeys.push(addDaysToDateKey(todayDate, -i));
    }

    const todayBucket = this.store.daily[todayDate];
    const yesterdayBucket = this.store.daily[yesterdayDate];

    // Live active visitors (strictly real heartbeats within LIVE_NOW_WINDOW_MS)
    const allVisitors = Object.values(this.store.visitors);
    const liveList: LiveVisitorItem[] = [];
    const recentList: LiveVisitorItem[] = [];
    let onlineSignedInCount = 0;
    let onlineGuestCount = 0;
    let active5mCount = 0;
    const liveAreas = new Set<string>();

    const sortedVisitors = [...allVisitors].sort((a, b) => b.lastHeartbeatAt - a.lastHeartbeatAt);
    for (const v of sortedVisitors) {
      const explicitlyLeft = Boolean(v.leftAt && Date.parse(v.leftAt) >= v.lastHeartbeatAt);
      const ageMs = nowMs - v.lastHeartbeatAt;
      const isOnlineNow = !explicitlyLeft && ageMs <= LIVE_NOW_WINDOW_MS;
      const isActive5m = !explicitlyLeft && ageMs <= ONLINE_5M_WINDOW_MS;

      if (isActive5m) active5mCount++;

      const item: LiveVisitorItem = {
        visitorId: v.visitorId,
        shortId: v.visitorId.slice(-6).toUpperCase(),
        displayName: v.isAuthenticated && v.userName ? v.userName : `Guest #${v.visitorId.slice(-4).toUpperCase()}`,
        isAuthenticated: v.isAuthenticated,
        isAppAdmin: v.isAppAdmin,
        userRole: v.userRole,
        currentScreen: v.currentScreen,
        area: v.area || v.city,
        city: v.city,
        region: v.region,
        country: v.country,
        countryCode: v.countryCode,
        timezone: v.timezone,
        deviceType: v.deviceType,
        os: v.os,
        browser: v.browser,
        maskedIp: v.maskedIp,
        ipAddress: v.ipAddress,
        source: v.source,
        onlineNow: isOnlineNow,
        firstSeenAt: v.firstSeenAt,
        lastSeenAt: v.lastSeenAt,
        totalPageViews: v.totalPageViews,
      };

      if (isOnlineNow) {
        liveList.push(item);
        if (v.isAuthenticated) onlineSignedInCount++;
        else onlineGuestCount++;
        liveAreas.add(makeAreaKey(v.area, v.city, v.countryCode));
      }

      if (recentList.length < 100) {
        recentList.push(item);
      }
    }

    // Period aggregations (current vs previous window)
    const curVisitorsSet = new Set<string>();
    const curUsersSet = new Set<string>();
    const curGuestsSet = new Set<string>();
    let curPageViews = 0;
    let curSignups = 0;

    const prevVisitorsSet = new Set<string>();
    const prevUsersSet = new Set<string>();
    const prevGuestsSet = new Set<string>();
    let prevPageViews = 0;
    let prevSignups = 0;

    const screenCounts = new Map<string, number>();

    type AggLocation = {
      key: string;
      area: string;
      city: string;
      region?: string;
      country: string;
      countryCode: string;
      source: LocationResolutionSource;
      curVisitors: Set<string>;
      prevVisitors: Set<string>;
      curUsers: Set<string>;
      pageViews: number;
      liveNow: number;
    };

    const areaAgg = new Map<string, AggLocation>();
    const cityAgg = new Map<string, AggLocation>();
    const countryAgg = new Map<string, AggLocation>();

    const getOrCreateAgg = (
      map: Map<string, AggLocation>,
      key: string,
      sample: {
        area: string;
        city: string;
        region?: string;
        country: string;
        countryCode: string;
        source: LocationResolutionSource;
      }
    ): AggLocation => {
      let existing = map.get(key);
      if (!existing) {
        existing = {
          key,
          area: sample.area,
          city: sample.city,
          region: sample.region,
          country: sample.country,
          countryCode: sample.countryCode,
          source: sample.source,
          curVisitors: new Set(),
          prevVisitors: new Set(),
          curUsers: new Set(),
          pageViews: 0,
          liveNow: 0,
        };
        map.set(key, existing);
      } else if (SOURCE_PRIORITY[sample.source] > SOURCE_PRIORITY[existing.source]) {
        existing.source = sample.source;
        existing.region = sample.region || existing.region;
      }
      return existing;
    };

    const dailySeries: DailySeriesPoint[] = [];
    let totalDaysWithTraffic = 0;

    for (let i = 0; i < currentDateKeys.length; i++) {
      const dateKey = currentDateKeys[i];
      const bucket = this.store.daily[dateKey];
      const daySignups = signupsByDate.get(dateKey) || 0;
      curSignups += daySignups;

      const uVisitors = bucket ? bucket.visitorIds.length : 0;
      const uUsers = bucket ? bucket.userIds.length : 0;
      const uGuests = bucket ? bucket.guestVisitorIds.length : 0;
      const pViews = bucket ? bucket.pageViews : 0;
      if (bucket && (uVisitors > 0 || pViews > 0)) {
        totalDaysWithTraffic++;
      }

      if (bucket) {
        bucket.visitorIds.forEach((id) => curVisitorsSet.add(id));
        bucket.userIds.forEach((id) => curUsersSet.add(id));
        bucket.guestVisitorIds.forEach((id) => curGuestsSet.add(id));
        curPageViews += bucket.pageViews;

        for (const [scr, count] of Object.entries(bucket.byScreen || {})) {
          screenCounts.set(scr, (screenCounts.get(scr) || 0) + count);
        }

        for (const areaStat of Object.values(bucket.byArea || {})) {
          const aRow = getOrCreateAgg(
            areaAgg,
            makeAreaKey(areaStat.area, areaStat.city, areaStat.countryCode),
            areaStat
          );
          areaStat.visitorIds.forEach((id) => aRow.curVisitors.add(id));
          areaStat.userIds.forEach((id) => aRow.curUsers.add(id));
          aRow.pageViews += areaStat.pageViews;

          const cRow = getOrCreateAgg(
            cityAgg,
            makeCityKey(areaStat.city, areaStat.countryCode),
            { ...areaStat, area: areaStat.city }
          );
          areaStat.visitorIds.forEach((id) => cRow.curVisitors.add(id));
          areaStat.userIds.forEach((id) => cRow.curUsers.add(id));
          cRow.pageViews += areaStat.pageViews;

          const kRow = getOrCreateAgg(
            countryAgg,
            makeCountryKey(areaStat.countryCode, areaStat.country),
            { ...areaStat, area: areaStat.country, city: areaStat.country }
          );
          areaStat.visitorIds.forEach((id) => kRow.curVisitors.add(id));
          areaStat.userIds.forEach((id) => kRow.curUsers.add(id));
          kRow.pageViews += areaStat.pageViews;
        }
      }

      const prevDayKey = addDaysToDateKey(dateKey, -1);
      const prevDayVisitors = this.store.daily[prevDayKey]?.visitorIds.length || 0;

      dailySeries.push({
        date: dateKey,
        label: formatShortDateLabel(dateKey),
        uniqueVisitors: uVisitors,
        signedInUsers: uUsers,
        guestVisitors: uGuests,
        newVisitors: bucket ? bucket.newVisitorIds.length : 0,
        returningVisitors: bucket ? bucket.returningVisitorIds.length : 0,
        pageViews: pViews,
        newSignups: daySignups,
        peakLive: bucket ? bucket.peakLive : 0,
        deltaVisitorsVsPrevDay: uVisitors - prevDayVisitors,
      });
    }

    for (const dateKey of previousDateKeys) {
      const bucket = this.store.daily[dateKey];
      prevSignups += signupsByDate.get(dateKey) || 0;
      if (!bucket) continue;
      bucket.visitorIds.forEach((id) => prevVisitorsSet.add(id));
      bucket.userIds.forEach((id) => prevUsersSet.add(id));
      bucket.guestVisitorIds.forEach((id) => prevGuestsSet.add(id));
      prevPageViews += bucket.pageViews;

      for (const areaStat of Object.values(bucket.byArea || {})) {
        const aRow = getOrCreateAgg(
          areaAgg,
          makeAreaKey(areaStat.area, areaStat.city, areaStat.countryCode),
          areaStat
        );
        areaStat.visitorIds.forEach((id) => aRow.prevVisitors.add(id));

        const cRow = getOrCreateAgg(
          cityAgg,
          makeCityKey(areaStat.city, areaStat.countryCode),
          { ...areaStat, area: areaStat.city }
        );
        areaStat.visitorIds.forEach((id) => cRow.prevVisitors.add(id));

        const kRow = getOrCreateAgg(
          countryAgg,
          makeCountryKey(areaStat.countryCode, areaStat.country),
          { ...areaStat, area: areaStat.country, city: areaStat.country }
        );
        areaStat.visitorIds.forEach((id) => kRow.prevVisitors.add(id));
      }
    }

    // Add real live counts to location rows
    for (const lv of liveList) {
      const aRow = getOrCreateAgg(areaAgg, makeAreaKey(lv.area, lv.city, lv.countryCode), lv);
      aRow.liveNow += 1;
      const cRow = getOrCreateAgg(cityAgg, makeCityKey(lv.city, lv.countryCode), { ...lv, area: lv.city });
      cRow.liveNow += 1;
      const kRow = getOrCreateAgg(countryAgg, makeCountryKey(lv.countryCode, lv.country), {
        ...lv,
        area: lv.country,
        city: lv.country,
      });
      kRow.liveNow += 1;
    }

    const finalizeRows = (map: Map<string, AggLocation>): AreaTrafficSummaryRow[] => {
      const denom = Math.max(1, curVisitorsSet.size);
      return Array.from(map.values())
        .map((r) => {
          const cur = r.curVisitors.size;
          const prev = r.prevVisitors.size;
          const metric = makeGrowthMetric(cur, prev);
          return {
            key: r.key,
            area: r.area,
            city: r.city,
            region: r.region,
            country: r.country,
            countryCode: r.countryCode,
            source: r.source,
            liveNow: r.liveNow,
            currentVisitors: cur,
            previousVisitors: prev,
            deltaVisitors: metric.delta,
            deltaPct: metric.deltaPct,
            trend: metric.trend,
            signedInUsers: r.curUsers.size,
            pageViews: r.pageViews,
            sharePct: Math.round((cur / denom) * 100),
          };
        })
        .filter((r) => r.currentVisitors > 0 || r.previousVisitors > 0 || r.liveNow > 0)
        .sort(
          (a, b) =>
            b.liveNow - a.liveNow ||
            b.currentVisitors - a.currentVisitors ||
            b.pageViews - a.pageViews
        );
    };

    // Device breakdown across period visitors
    const devMap = new Map<string, { deviceType: string; os: string; count: number }>();
    for (const vId of curVisitorsSet) {
      const v = this.store.visitors[vId];
      if (!v) continue;
      const dKey = `${v.deviceType}__${v.os}`;
      const cur = devMap.get(dKey) || { deviceType: v.deviceType, os: v.os, count: 0 };
      cur.count += 1;
      devMap.set(dKey, cur);
    }
    const devDenom = Math.max(1, curVisitorsSet.size);
    const byDevice = Array.from(devMap.values())
      .sort((a, b) => b.count - a.count)
      .map((d) => ({ ...d, sharePct: Math.round((d.count / devDenom) * 100) }));

    // Top screens
    const totalScrViews = Math.max(1, Array.from(screenCounts.values()).reduce((s, n) => s + n, 0));
    const topScreens = Array.from(screenCounts.entries())
      .map(([screen, views]) => ({
        screen,
        views,
        sharePct: Math.round((views / totalScrViews) * 100),
      }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 12);

    return {
      range,
      rangeDays,
      todayDate,
      yesterdayDate,
      live: {
        activeNowCount: liveList.length,
        onlineSignedInCount,
        onlineGuestCount,
        peakLiveToday: Math.max(liveList.length, todayBucket?.peakLive || 0),
        active5mCount,
        uniqueAreasLive: liveAreas.size,
      },
      today: {
        visitors: makeGrowthMetric(todayBucket?.visitorIds.length || 0, yesterdayBucket?.visitorIds.length || 0),
        signedInUsers: makeGrowthMetric(todayBucket?.userIds.length || 0, yesterdayBucket?.userIds.length || 0),
        guestVisitors: makeGrowthMetric(
          todayBucket?.guestVisitorIds.length || 0,
          yesterdayBucket?.guestVisitorIds.length || 0
        ),
        pageViews: makeGrowthMetric(todayBucket?.pageViews || 0, yesterdayBucket?.pageViews || 0),
        newSignups: makeGrowthMetric(signupsByDate.get(todayDate) || 0, signupsByDate.get(yesterdayDate) || 0),
        returningVisitors: todayBucket?.returningVisitorIds.length || 0,
        newVisitors: todayBucket?.newVisitorIds.length || 0,
      },
      period: {
        visitors: makeGrowthMetric(curVisitorsSet.size, prevVisitorsSet.size),
        signedInUsers: makeGrowthMetric(curUsersSet.size, prevUsersSet.size),
        guestVisitors: makeGrowthMetric(curGuestsSet.size, prevGuestsSet.size),
        pageViews: makeGrowthMetric(curPageViews, prevPageViews),
        newSignups: makeGrowthMetric(curSignups, prevSignups),
        totalRegisteredUsers: (params.users || []).length,
        totalDaysWithTraffic,
      },
      dailySeries,
      byArea: finalizeRows(areaAgg),
      byCity: finalizeRows(cityAgg),
      byCountry: finalizeRows(countryAgg),
      topScreens,
      byDevice,
      liveVisitors: liveList,
      recentVisitors: recentList,
      generatedAt: new Date(nowMs).toISOString(),
    };
  }
}

export const trafficAnalytics = new TrafficAnalyticsService();
