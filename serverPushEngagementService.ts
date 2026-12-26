import fs from 'fs';
import path from 'path';
import * as webpush from 'web-push';

const DATA_DIR = path.join(process.cwd(), 'data');
const VAPID_FILE = path.join(DATA_DIR, 'web-push-config.json');
const SUBS_FILE = path.join(DATA_DIR, 'push-subscriptions.json');

interface VapidConfig {
  publicKey: string;
  privateKey: string;
  subject: string;
  createdAt: string;
}

export interface StoredPushSubscription {
  id: string;
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  userId?: string;
  userName?: string;
  enabled: boolean;
  timezoneOffsetMin: number; // JS getTimezoneOffset() value (e.g. Pakistan UTC+5 => -300)
  lastDigestDate?: string; // YYYY-MM-DD in user's local timezone
  createdAt: string;
  updatedAt: string;
}

export interface DailyEngagementDigest {
  id: string;
  dateKey: string;
  category: 'live_match' | 'player_stats' | 'tournament' | 'feature';
  title: string;
  body: string;
  targetView: string;
  playerId?: string;
  matchId?: string;
  ctaLabel: string;
  createdAt: string;
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

let cachedVapid: VapidConfig | null = null;

export function getOrCreateVapidConfig(): VapidConfig {
  if (cachedVapid) return cachedVapid;
  ensureDataDir();

  // Prefer env vars if provided by deployment environment
  const envPublic = process.env.VAPID_PUBLIC_KEY?.trim();
  const envPrivate = process.env.VAPID_PRIVATE_KEY?.trim();
  const envSubject = process.env.VAPID_SUBJECT?.trim() || 'mailto:support@cricsphere.app';

  if (envPublic && envPrivate) {
    cachedVapid = {
      publicKey: envPublic,
      privateKey: envPrivate,
      subject: envSubject,
      createdAt: new Date().toISOString(),
    };
    webpush.setVapidDetails(cachedVapid.subject, cachedVapid.publicKey, cachedVapid.privateKey);
    return cachedVapid;
  }

  try {
    if (fs.existsSync(VAPID_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(VAPID_FILE, 'utf-8')) as VapidConfig;
      if (parsed?.publicKey && parsed?.privateKey) {
        cachedVapid = {
          ...parsed,
          subject: parsed.subject || envSubject,
        };
        webpush.setVapidDetails(cachedVapid.subject, cachedVapid.publicKey, cachedVapid.privateKey);
        return cachedVapid;
      }
    }
  } catch {
    // Regenerate below if unreadable
  }

  const keys = webpush.generateVAPIDKeys();
  cachedVapid = {
    publicKey: keys.publicKey,
    privateKey: keys.privateKey,
    subject: envSubject,
    createdAt: new Date().toISOString(),
  };
  try {
    fs.writeFileSync(VAPID_FILE, JSON.stringify(cachedVapid, null, 2), 'utf-8');
  } catch {
    // Non-fatal in read-only environments
  }
  webpush.setVapidDetails(cachedVapid.subject, cachedVapid.publicKey, cachedVapid.privateKey);
  return cachedVapid;
}

export function getPublicVapidKey(): string {
  return getOrCreateVapidConfig().publicKey;
}

function loadSubscriptions(): StoredPushSubscription[] {
  ensureDataDir();
  try {
    if (!fs.existsSync(SUBS_FILE)) return [];
    const raw = JSON.parse(fs.readFileSync(SUBS_FILE, 'utf-8'));
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function saveSubscriptions(subs: StoredPushSubscription[]): void {
  ensureDataDir();
  try {
    fs.writeFileSync(SUBS_FILE, JSON.stringify(subs.slice(0, 5000), null, 2), 'utf-8');
  } catch {
    // Non-fatal
  }
}

function isSafePushEndpoint(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol === 'https:') return true;
    if (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function subscriptionIdFromEndpoint(endpoint: string): string {
  let hash = 5381;
  for (let i = 0; i < endpoint.length; i++) {
    hash = ((hash << 5) + hash + endpoint.charCodeAt(i)) >>> 0;
  }
  return `sub_${hash.toString(36)}_${endpoint.length}`;
}

export function upsertPushSubscription(params: {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  userId?: string;
  userName?: string;
  enabled?: boolean;
  timezoneOffsetMin?: number;
}): { ok: boolean; error?: string; subscription?: StoredPushSubscription } {
  const endpoint = String(params.endpoint || '').trim();
  const p256dh = String(params.keys?.p256dh || '').trim();
  const auth = String(params.keys?.auth || '').trim();

  if (!endpoint || !isSafePushEndpoint(endpoint) || endpoint.length > 2048) {
    return { ok: false, error: 'Invalid push endpoint URL.' };
  }
  if (!p256dh || !auth || p256dh.length > 512 || auth.length > 256) {
    return { ok: false, error: 'Invalid push encryption keys.' };
  }

  const now = new Date().toISOString();
  const id = subscriptionIdFromEndpoint(endpoint);
  const subs = loadSubscriptions();
  const tzOffset =
    typeof params.timezoneOffsetMin === 'number' && Number.isFinite(params.timezoneOffsetMin)
      ? Math.max(-840, Math.min(840, Math.round(params.timezoneOffsetMin)))
      : 0;

  const existingIdx = subs.findIndex((s) => s.endpoint === endpoint || s.id === id);
  const record: StoredPushSubscription = {
    id,
    endpoint,
    keys: { p256dh, auth },
    userId: params.userId || (existingIdx >= 0 ? subs[existingIdx].userId : undefined),
    userName: params.userName || (existingIdx >= 0 ? subs[existingIdx].userName : undefined),
    enabled: typeof params.enabled === 'boolean' ? params.enabled : true,
    timezoneOffsetMin: tzOffset,
    lastDigestDate: existingIdx >= 0 ? subs[existingIdx].lastDigestDate : undefined,
    createdAt: existingIdx >= 0 ? subs[existingIdx].createdAt : now,
    updatedAt: now,
  };

  if (existingIdx >= 0) {
    subs[existingIdx] = record;
  } else {
    subs.push(record);
  }
  saveSubscriptions(subs);
  return { ok: true, subscription: record };
}

export function removePushSubscription(endpoint: string): boolean {
  const clean = String(endpoint || '').trim();
  if (!clean) return false;
  const subs = loadSubscriptions();
  const next = subs.filter((s) => s.endpoint !== clean);
  if (next.length !== subs.length) {
    saveSubscriptions(next);
    return true;
  }
  return false;
}

export function getPushStats(): { activeSubscribers: number } {
  const subs = loadSubscriptions();
  return {
    activeSubscribers: subs.filter((s) => s.enabled).length,
  };
}

function localDateParts(date: Date, timezoneOffsetMin: number): { dateKey: string; hour: number } {
  // JS timezoneOffsetMin = UTC - Local in minutes (so Local = UTC - offset)
  const localMs = date.getTime() - timezoneOffsetMin * 60_000;
  const local = new Date(localMs);
  const y = local.getUTCFullYear();
  const m = String(local.getUTCMonth() + 1).padStart(2, '0');
  const d = String(local.getUTCDate()).padStart(2, '0');
  return {
    dateKey: `${y}-${m}-${d}`,
    hour: local.getUTCHours(),
  };
}

function getDayOfYearIndex(dateKey: string): number {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return 0;
  const dt = Date.UTC(parts[0], parts[1] - 1, parts[2]);
  return Math.floor(dt / 86_400_000);
}

const FEATURE_SPOTLIGHTS: Array<{
  title: string;
  body: string;
  targetView: string;
  ctaLabel: string;
}> = [
  {
    title: 'Try 6 New Broadcast Graphics Packages',
    body: 'Switch between Apex, Imperial Gold, Daylight, Emerald, Firestorm, and Monaco — each with its own animations and wording.',
    targetView: 'broadcast_center',
    ctaLabel: 'Open Broadcast Center',
  },
  {
    title: '3D Flipping Scorecard Is Live',
    body: 'Display crisp batting and bowling cards that flip smoothly every 10 seconds during live matches and innings breaks.',
    targetView: 'matches',
    ctaLabel: 'Explore Matches',
  },
  {
    title: 'Check Player Form & Match Records',
    body: 'Open your roster to inspect strike rates, bowling economy, milestones, and career highlights in one tap.',
    targetView: 'my_cricket',
    ctaLabel: 'View Players',
  },
  {
    title: 'Ball-by-Ball Pro Scoring Ready Offline',
    body: 'Score every delivery smoothly even on slow ground internet — updates sync automatically once you reconnect.',
    targetView: 'matches',
    ctaLabel: 'Start Scoring',
  },
  {
    title: 'Explore Tournaments, Points & Fixtures',
    body: 'Follow active leagues, net run rates, top performers, and upcoming fixtures from your dashboard.',
    targetView: 'tournaments',
    ctaLabel: 'View Leagues',
  },
  {
    title: 'Manage Boards & Official Badges',
    body: 'Check verified board officials, committee assignments, and active tournament updates across CricSphere.',
    targetView: 'workspace',
    ctaLabel: 'Open Home',
  },
];

export function buildDailyDigest(params: {
  matches: any[];
  tournaments: any[];
  boards: any[];
  players: any[];
  dateKey?: string;
}): DailyEngagementDigest {
  const now = new Date();
  const dateKey =
    params.dateKey ||
    `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(
      now.getUTCDate()
    ).padStart(2, '0')}`;
  const dayIdx = getDayOfYearIndex(dateKey);

  const liveMatches = (params.matches || []).filter(
    (m) => String(m?.status || '').toLowerCase() === 'live'
  );
  const activeTournaments = (params.tournaments || []).filter(
    (t) => t && t.name && String(t.status || '').toLowerCase() !== 'deleted'
  );
  const realPlayers = (params.players || []).filter(
    (p) => p && (p.fullName || p.name) && String(p.fullName || p.name).trim().length > 1
  );

  // Prioritize real live matches first when happening, else rotate between real players, tournaments, and app features.
  const slot = dayIdx % 4;

  if (slot === 0 && liveMatches.length > 0) {
    const m = liveMatches[dayIdx % liveMatches.length];
    const teamA = m?.teamA?.shortName || m?.teamA?.name || 'Team A';
    const teamB = m?.teamB?.shortName || m?.teamB?.name || 'Team B';
    const titleText = `Live Now: ${teamA} vs ${teamB}`;
    return {
      id: `daily-${dateKey}-live`,
      dateKey,
      category: 'live_match',
      title: titleText,
      body: 'Ball-by-ball updates and live broadcast scorecards are running right now. Tap to follow every over!',
      targetView: 'live_match',
      matchId: String(m.id || ''),
      ctaLabel: 'Watch Live Score',
      createdAt: now.toISOString(),
    };
  }

  if ((slot === 1 || slot === 0) && realPlayers.length > 0) {
    const p = realPlayers[dayIdx % realPlayers.length];
    const pName = String(p.fullName || p.name || 'Player').trim();
    const roleHint = p.role ? ` (${String(p.role).replace(/_/g, ' ')})` : '';
    return {
      id: `daily-${dateKey}-player`,
      dateKey,
      category: 'player_stats',
      title: `Stats Spotlight: ${pName}`,
      body: `Check ${pName}${roleHint}'s latest career numbers, match form, and scoring breakdown on CricSphere.`,
      targetView: 'my_cricket',
      playerId: String(p.id || ''),
      ctaLabel: 'Inspect Stats',
      createdAt: now.toISOString(),
    };
  }

  if (slot === 2 && activeTournaments.length > 0) {
    const t = activeTournaments[dayIdx % activeTournaments.length];
    return {
      id: `daily-${dateKey}-tourn`,
      dateKey,
      category: 'tournament',
      title: `League Check-In: ${String(t.name).trim()}`,
      body: 'New standings, fixture updates, and squad stats are waiting. Open CricSphere to stay ahead!',
      targetView: 'tournaments',
      ctaLabel: 'View League',
      createdAt: now.toISOString(),
    };
  }

  const feature = FEATURE_SPOTLIGHTS[dayIdx % FEATURE_SPOTLIGHTS.length];
  return {
    id: `daily-${dateKey}-feat`,
    dateKey,
    category: 'feature',
    title: feature.title,
    body: feature.body,
    targetView: feature.targetView,
    ctaLabel: feature.ctaLabel,
    createdAt: now.toISOString(),
  };
}

let schedulerTimer: NodeJS.Timeout | null = null;
let schedulerRunning = false;

export function startDailyPushScheduler(getData: () => {
  matches: any[];
  tournaments: any[];
  boards: any[];
  players: any[];
}): void {
  if (schedulerTimer) return;

  // Ensure VAPID keys exist on startup
  try {
    getOrCreateVapidConfig();
  } catch {
    return;
  }

  const tick = async () => {
    if (schedulerRunning) return;
    schedulerRunning = true;
    try {
      const subs = loadSubscriptions();
      if (subs.length === 0) return;

      const now = new Date();
      let dirty = false;
      const toRemove = new Set<string>();
      const dataSnapshot = getData();

      for (const sub of subs) {
        if (!sub.enabled) continue;
        const { dateKey, hour } = localDateParts(now, sub.timezoneOffsetMin || 0);

        // Polite anti-annoyance rule: only daytime (09:00–20:59 local) & max 1 digest per local calendar day
        if (hour < 9 || hour >= 21) continue;
        if (sub.lastDigestDate === dateKey) continue;

        const digest = buildDailyDigest({ ...dataSnapshot, dateKey });
        const payload = JSON.stringify({
          title: digest.title,
          body: digest.body,
          tag: 'cricsphere-daily-digest',
          dateKey: digest.dateKey,
          targetView: digest.targetView,
          playerId: digest.playerId || null,
          matchId: digest.matchId || null,
          url: digest.matchId
            ? `/?notifyView=live_match&matchId=${encodeURIComponent(digest.matchId)}`
            : digest.playerId
            ? `/?notifyView=my_cricket&playerId=${encodeURIComponent(digest.playerId)}`
            : `/?notifyView=${encodeURIComponent(digest.targetView)}`,
        });

        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: sub.keys,
            },
            payload,
            {
              TTL: 60 * 60 * 6, // 6 hours
              urgency: 'normal',
            }
          );
          sub.lastDigestDate = dateKey;
          sub.updatedAt = new Date().toISOString();
          dirty = true;
        } catch (err: any) {
          const statusCode = Number(err?.statusCode || 0);
          if (statusCode === 404 || statusCode === 410) {
            toRemove.add(sub.id);
            dirty = true;
          }
        }
      }

      if (dirty) {
        const cleaned = toRemove.size > 0 ? subs.filter((s) => !toRemove.has(s.id)) : subs;
        saveSubscriptions(cleaned);
      }
    } finally {
      schedulerRunning = false;
    }
  };

  // Run first polite check 2 minutes after boot, then every 15 minutes
  setTimeout(() => void tick(), 2 * 60_000);
  schedulerTimer = setInterval(() => void tick(), 15 * 60_000);
  schedulerTimer.unref?.();
}
