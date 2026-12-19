import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import { loadLinkedClubs, linkedClubsBus } from './serverLinkedClubsService';
import type {
  AppUpdateAccentHue,
  AppUpdateCategory,
  AppUpdateEntry,
  AppUpdatesFeedPayload,
  AppUpdatesWsEvent,
} from './src/types/appUpdatesTypes';
import type { LinkedClubWsEvent } from './src/types/linkedClubTypes';

const DATA_DIR = path.join(process.cwd(), 'data');
const UPDATES_FEED_FILE = path.join(DATA_DIR, 'app_updates_feed.json');
const MATCHES_FILE = path.join(DATA_DIR, 'cricket_matches.json');
const TOURNAMENTS_FILE = path.join(DATA_DIR, 'cricket_tournaments.json');
const BOARDS_FILE = path.join(DATA_DIR, 'cricket_boards.json');
const MAX_STORED_UPDATES = 120;

export const updatesFeedBus = new EventEmitter();
updatesFeedBus.setMaxListeners(100);

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function writeFileAtomic(filePath: string, content: string): void {
  ensureDataDir();
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 7)}.tmp`;
  fs.writeFileSync(tmpPath, content, 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

function safeReadJsonArray(filePath: string): any[] {
  if (!fs.existsSync(filePath)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function buildSeedFeatureReleases(baseMs = Date.now()): AppUpdateEntry[] {
  return [
    {
      id: 'feat_linked_clubs_mirror',
      title: 'Linked Clubs Live Mirror',
      summary: 'Paste any external club URL to mirror matches, squads, standings, and real-time updates automatically.',
      category: 'NEW_FEATURE',
      viewTarget: 'linked_clubs',
      timestamp: new Date(baseMs - 4 * 60 * 1000).toISOString(),
      accentHue: 'cyan',
    },
    {
      id: 'feat_board_season_rankings',
      title: 'Board Season Official Rankings',
      summary: 'Interactive Team, Batter, Bowler, All-Rounder & Wicketkeeper standings with pose emblems inside Boards.',
      category: 'RANKINGS_BOARD',
      viewTarget: 'boards',
      timestamp: new Date(baseMs - 22 * 60 * 1000).toISOString(),
      accentHue: 'amber',
    },
    {
      id: 'feat_studio_contrast_upgrade',
      title: 'Studio Stadium Theme & High-Contrast UI',
      summary: 'Refined emerald-slate contrast surfaces across Home, Matches, Tournaments, and Academy pages.',
      category: 'SYSTEM_UPGRADE',
      viewTarget: 'workspace',
      timestamp: new Date(baseMs - 46 * 60 * 1000).toISOString(),
      accentHue: 'emerald',
    },
    {
      id: 'feat_live_match_co_scorer',
      title: 'Real-Time Match Center & Live Scorer',
      summary: 'Track live ball-by-ball scorecards, instant shareable links, and synchronized scorer rooms.',
      category: 'MATCH_UPDATE',
      viewTarget: 'matches',
      timestamp: new Date(baseMs - 3 * 60 * 60 * 1000).toISOString(),
      accentHue: 'rose',
    },
    {
      id: 'feat_sponsor_ad_marketplace',
      title: 'Sponsor & Live Ad Marketplace',
      summary: 'Book on-screen broadcast banners and live stadium sponsor slots directly from Matches or More.',
      category: 'NEW_FEATURE',
      viewTarget: 'advertising',
      timestamp: new Date(baseMs - 7 * 60 * 60 * 1000).toISOString(),
      accentHue: 'indigo',
    },
  ];
}

function loadStoredUpdates(): AppUpdateEntry[] {
  ensureDataDir();
  if (!fs.existsSync(UPDATES_FEED_FILE)) {
    const seeded = buildSeedFeatureReleases();
    writeFileAtomic(UPDATES_FEED_FILE, JSON.stringify(seeded, null, 2));
    return seeded;
  }
  const existing = safeReadJsonArray(UPDATES_FEED_FILE) as AppUpdateEntry[];
  if (existing.length === 0) {
    const seeded = buildSeedFeatureReleases();
    writeFileAtomic(UPDATES_FEED_FILE, JSON.stringify(seeded, null, 2));
    return seeded;
  }
  return existing;
}

function saveStoredUpdates(entries: AppUpdateEntry[]): void {
  writeFileAtomic(UPDATES_FEED_FILE, JSON.stringify(entries.slice(0, MAX_STORED_UPDATES), null, 2));
}

export function buildAggregatedUpdatesFeed(options?: {
  includeAdmin?: boolean;
  nowMs?: number;
}): AppUpdatesFeedPayload {
  const nowMs = options?.nowMs ?? Date.now();
  const includeAdmin = Boolean(options?.includeAdmin);

  const byId = new Map<string, AppUpdateEntry>();

  // 1. Stored feature releases & explicit platform updates
  for (const item of loadStoredUpdates()) {
    if (item && item.id && item.timestamp) {
      byId.set(item.id, item);
    }
  }

  // 2. Real-time updates from Linked Clubs mirrors
  for (const club of loadLinkedClubs()) {
    for (const evt of club.updatesFeed || []) {
      const entryId = `lc_${club.id}_${evt.id}`;
      byId.set(entryId, {
        id: entryId,
        title: `${club.clubName} (${club.domain})`,
        summary: evt.summary,
        category: 'CLUB_MIRROR',
        viewTarget: 'linked_clubs',
        timestamp: evt.timestamp,
        accentHue: 'cyan',
      });
    }
  }

  // 3. Recent Cricket Matches (last 24h)
  const oneDayAgoMs = nowMs - 24 * 60 * 60 * 1000;
  for (const m of safeReadJsonArray(MATCHES_FILE)) {
    const tsRaw = m?.lastUpdated || m?.updatedAt || m?.createdAt;
    if (!tsRaw) continue;
    const ms = Date.parse(tsRaw);
    if (!Number.isFinite(ms) || ms < oneDayAgoMs) continue;
    const teamA = m?.teamA?.name || m?.teamAName || 'Team A';
    const teamB = m?.teamB?.name || m?.teamBName || 'Team B';
    const entryId = `match_${m.id}_${ms}`;
    byId.set(entryId, {
      id: entryId,
      title: `${teamA} vs ${teamB}`,
      summary: m.status === 'Live' ? 'Live match telemetry & ball-by-ball scorecard active.' : `Match status: ${m.status || 'Scheduled'}`,
      category: 'MATCH_UPDATE',
      viewTarget: m.status === 'Live' ? 'live_match' : 'matches',
      matchId: m.id,
      timestamp: new Date(ms).toISOString(),
      accentHue: 'rose',
    });
  }

  // 4. Recent Boards & Tournaments (last 24h)
  for (const b of safeReadJsonArray(BOARDS_FILE)) {
    const tsRaw = b?.updatedAt || b?.createdAt;
    if (!tsRaw) continue;
    const ms = Date.parse(tsRaw);
    if (!Number.isFinite(ms) || ms < oneDayAgoMs) continue;
    const entryId = `board_${b.id}_${ms}`;
    byId.set(entryId, {
      id: entryId,
      title: `${b.name || 'Cricket Board'} Updated`,
      summary: 'View latest registered teams, season rankings, and official fixtures.',
      category: 'RANKINGS_BOARD',
      viewTarget: b.id ? 'board_dashboard' : 'boards',
      boardId: b.id || null,
      timestamp: new Date(ms).toISOString(),
      accentHue: 'amber',
    });
  }

  for (const t of safeReadJsonArray(TOURNAMENTS_FILE)) {
    const tsRaw = t?.updatedAt || t?.createdAt;
    if (!tsRaw) continue;
    const ms = Date.parse(tsRaw);
    if (!Number.isFinite(ms) || ms < oneDayAgoMs) continue;
    const entryId = `tourn_${t.id}_${ms}`;
    byId.set(entryId, {
      id: entryId,
      title: `${t.name || 'Tournament'} Schedule`,
      summary: 'Updated tournament fixtures, pools, and points standings.',
      category: 'TOURNAMENT',
      viewTarget: 'tournaments',
      timestamp: new Date(ms).toISOString(),
      accentHue: 'emerald',
    });
  }

  const filtered = Array.from(byId.values())
    .filter((item) => includeAdmin || !item.adminOnly)
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));

  const oneHourAgoMs = nowMs - 60 * 60 * 1000;
  const lastHourCount = filtered.filter((item) => {
    const ms = Date.parse(item.timestamp);
    return Number.isFinite(ms) && ms >= oneHourAgoMs && ms <= nowMs + 60_000;
  }).length;

  const lastDayCount = filtered.filter((item) => {
    const ms = Date.parse(item.timestamp);
    return Number.isFinite(ms) && ms >= oneDayAgoMs && ms <= nowMs + 60_000;
  }).length;

  return {
    items: filtered.slice(0, 40),
    lastHourCount,
    lastDayCount,
    latestTimestamp: filtered[0]?.timestamp || null,
    serverTime: new Date(nowMs).toISOString(),
  };
}

export function recordPlatformUpdate(input: {
  id?: string;
  title: string;
  summary: string;
  category: AppUpdateCategory;
  viewTarget: string;
  boardId?: string | null;
  matchId?: string | null;
  accentHue?: AppUpdateAccentHue;
  adminOnly?: boolean;
}): AppUpdateEntry {
  const existing = loadStoredUpdates();
  const entry: AppUpdateEntry = {
    id: input.id || `upd_${crypto.randomBytes(5).toString('hex')}`,
    title: String(input.title).slice(0, 120),
    summary: String(input.summary).slice(0, 220),
    category: input.category,
    viewTarget: input.viewTarget,
    boardId: input.boardId ?? null,
    matchId: input.matchId ?? null,
    timestamp: new Date().toISOString(),
    accentHue: input.accentHue || 'cyan',
    adminOnly: Boolean(input.adminOnly),
  };

  const next = [entry, ...existing.filter((e) => e.id !== entry.id)].slice(0, MAX_STORED_UPDATES);
  saveStoredUpdates(next);

  const event: AppUpdatesWsEvent = {
    type: 'UPDATES_CHANGED',
    payload: buildAggregatedUpdatesFeed({ includeAdmin: !entry.adminOnly }),
    newestEntry: entry,
  };
  updatesFeedBus.emit('event', event);
  return entry;
}

let linkedClubsListenerAttached = false;
export function initUpdatesFeedRealtimeBridge(): void {
  loadStoredUpdates();
  if (linkedClubsListenerAttached) return;
  linkedClubsListenerAttached = true;

  linkedClubsBus.on('event', (lcEvent: LinkedClubWsEvent) => {
    if (lcEvent.type === 'LINKED_CLUB_LINKED' || lcEvent.type === 'LINKED_CLUB_UPDATED') {
      const club = lcEvent.club;
      const latestSummary =
        lcEvent.type === 'LINKED_CLUB_UPDATED' && lcEvent.newUpdates[0]?.summary
          ? lcEvent.newUpdates[0].summary
          : `Live mirror connected for ${club.clubName}`;

      const newestEntry: AppUpdateEntry = {
        id: `lc_live_${club.id}_${Date.now()}`,
        title: `${club.clubName} Live Update`,
        summary: latestSummary,
        category: 'CLUB_MIRROR',
        viewTarget: 'linked_clubs',
        timestamp: new Date().toISOString(),
        accentHue: 'cyan',
      };

      const event: AppUpdatesWsEvent = {
        type: 'UPDATES_CHANGED',
        payload: buildAggregatedUpdatesFeed({ includeAdmin: false }),
        newestEntry,
      };
      updatesFeedBus.emit('event', event);
    }
  });
}
