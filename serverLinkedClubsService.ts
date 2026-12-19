import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import { validatePublicUrl } from './serverResearchService';
import type {
  LinkedClubMatchRecord,
  LinkedClubMirror,
  LinkedClubPlayerRecord,
  LinkedClubSourcePlatform,
  LinkedClubStandingRecord,
  LinkedClubTeamRecord,
  LinkedClubTeamSummaryStats,
  LinkedClubUpdateEvent,
  LinkedClubWsEvent,
} from './src/types/linkedClubTypes';

const DATA_DIR = path.join(process.cwd(), 'data');
const LINKED_CLUBS_FILE = path.join(DATA_DIR, 'linked_clubs.json');
const LINKED_CLUBS_BACKUP_FILE = path.join(DATA_DIR, 'linked_clubs.backup.json');
const SAFE_APPLET_KEY = (process.env.APPLET_ID || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
const TMP_LINKED_CLUBS_FILE = path.join(os.tmpdir(), `cricsphere_linked_clubs_${SAFE_APPLET_KEY}.json`);
const MAX_RESPONSE_BYTES = 3 * 1024 * 1024; // 3MB cap per upstream fetch
const MAX_SCRIPT_INSPECT_BYTES = 600 * 1024; // 600KB cap for SPA bundle endpoint discovery
const FETCH_TIMEOUT_MS = 10000;
const SUB_FETCH_TIMEOUT_MS = 5500;
const MAX_REDIRECTS = 5;
const MAX_UPDATES_FEED = 100;

interface LinkedClubsLedger {
  version: number;
  updatedAt: string;
  mutationSeq: number;
  unlinkedIds: Record<string, string>;
  clubs: LinkedClubMirror[];
}

let inMemoryLedgerFallback: LinkedClubsLedger | null = null;

export const linkedClubsBus = new EventEmitter();
linkedClubsBus.setMaxListeners(100);

const inFlightSyncs = new Set<string>();
let watcherInterval: NodeJS.Timeout | null = null;
const knownSelfHosts = new Set<string>();

export function registerSelfHost(hostOrUrl?: string | null): void {
  const raw = String(hostOrUrl || '').trim();
  if (!raw) return;
  try {
    const parsed = raw.includes('://') ? new URL(raw) : new URL(`https://${raw}`);
    const hostname = parsed.hostname.toLowerCase();
    if (hostname && hostname !== 'localhost' && !hostname.startsWith('127.')) {
      knownSelfHosts.add(hostname);
    }
  } catch {
    // ignore malformed host string
  }
}

if (process.env.APP_URL) {
  registerSelfHost(process.env.APP_URL);
}

function isKnownSelfHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (knownSelfHosts.has(h)) return true;
  // Support matching sibling Cloud Run preview host (ais-dev-* <-> ais-pre-*) of same applet hash
  if (knownSelfHosts.size > 0 && /^ais-(?:dev|pre)-/.test(h)) {
    const norm = h.replace(/^ais-(?:dev|pre)-/, 'ais-APP-');
    for (const known of knownSelfHosts) {
      if (known.replace(/^ais-(?:dev|pre)-/, 'ais-APP-') === norm) {
        return true;
      }
    }
  }
  return false;
}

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

function normalizeClubsArray(raw: any): LinkedClubMirror[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((c) => c && typeof c === 'object' && typeof c.id === 'string' && typeof c.sourceUrl === 'string')
    .map((c) => ({
      ...c,
      readOnlyMirror: true as const,
      matches: Array.isArray(c.matches) ? c.matches : [],
      players: Array.isArray(c.players) ? c.players : [],
      teams: Array.isArray(c.teams) ? c.teams : [],
      standings: Array.isArray(c.standings) ? c.standings : [],
      updatesFeed: Array.isArray(c.updatesFeed) ? c.updatesFeed : [],
      sourceHighlights: Array.isArray(c.sourceHighlights) ? c.sourceHighlights : [],
    }));
}

function readClubsArrayFromFile(filePath: string): LinkedClubMirror[] | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf-8').trim();
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return normalizeClubsArray(parsed);
    if (parsed && typeof parsed === 'object' && Array.isArray(parsed.clubs)) {
      return normalizeClubsArray(parsed.clubs);
    }
    return null;
  } catch {
    return null;
  }
}

function readLedgerFromFile(filePath: string): LinkedClubsLedger | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf-8').trim();
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    if (Array.isArray(parsed)) {
      return {
        version: 1,
        updatedAt: new Date(0).toISOString(),
        mutationSeq: 0,
        unlinkedIds: {},
        clubs: normalizeClubsArray(parsed),
      };
    }
    return {
      version: Number(parsed.version) || 1,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date(0).toISOString(),
      mutationSeq: Number(parsed.mutationSeq) || 0,
      unlinkedIds: parsed.unlinkedIds && typeof parsed.unlinkedIds === 'object' ? { ...parsed.unlinkedIds } : {},
      clubs: normalizeClubsArray(parsed.clubs),
    };
  } catch {
    return null;
  }
}

function persistLedger(ledger: LinkedClubsLedger): void {
  inMemoryLedgerFallback = ledger;
  try {
    writeFileAtomic(LINKED_CLUBS_FILE, JSON.stringify(ledger.clubs, null, 2));
  } catch {
    // ignore primary write failure; backup/tmp still persisted below
  }
  try {
    writeFileAtomic(LINKED_CLUBS_BACKUP_FILE, JSON.stringify(ledger, null, 2));
  } catch {
    // ignore backup write error
  }
  try {
    const tmpPath = `${TMP_LINKED_CLUBS_FILE}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(ledger, null, 2), 'utf-8');
    fs.renameSync(tmpPath, TMP_LINKED_CLUBS_FILE);
  } catch {
    // ignore tmp write error
  }
}

function loadLinkedClubsLedger(): LinkedClubsLedger {
  ensureDataDir();
  const primaryClubs = readClubsArrayFromFile(LINKED_CLUBS_FILE);
  const backupLedger = readLedgerFromFile(LINKED_CLUBS_BACKUP_FILE);
  const tmpLedger = readLedgerFromFile(TMP_LINKED_CLUBS_FILE);
  const memLedger = inMemoryLedgerFallback;

  // Merge all known explicit admin-unlink tombstones so an intentionally removed club stays removed
  const mergedUnlinked: Record<string, string> = {
    ...(backupLedger?.unlinkedIds || {}),
    ...(tmpLedger?.unlinkedIds || {}),
    ...(memLedger?.unlinkedIds || {}),
  };

  // Pick the most authoritative non-empty recovery ledger if primary was wiped/corrupted by an update seed
  const candidates = [tmpLedger, backupLedger, memLedger].filter(Boolean) as LinkedClubsLedger[];
  candidates.sort((a, b) => {
    const tDiff = new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime();
    if (tDiff !== 0) return tDiff;
    return (b.mutationSeq || 0) - (a.mutationSeq || 0);
  });
  const bestLedger = candidates[0] || null;

  let resolvedClubs: LinkedClubMirror[];
  let needsAutoHeal = false;

  if (primaryClubs && primaryClubs.length > 0) {
    // Primary has clubs — keep all of them (unless explicitly tombstoned by admin unlink)
    resolvedClubs = primaryClubs.filter((c) => !mergedUnlinked[c.id]);
    // If backup/tmp ledger is newer and has additional non-unlinked clubs, merge them safely
    if (bestLedger && bestLedger.clubs.length > 0) {
      const seenIds = new Set(resolvedClubs.map((c) => c.id));
      const seenUrls = new Set(resolvedClubs.map((c) => c.sourceUrl.toLowerCase()));
      for (const lc of bestLedger.clubs) {
        if (mergedUnlinked[lc.id]) continue;
        if (!seenIds.has(lc.id) && !seenUrls.has(lc.sourceUrl.toLowerCase())) {
          resolvedClubs.push(lc);
          seenIds.add(lc.id);
          seenUrls.add(lc.sourceUrl.toLowerCase());
          needsAutoHeal = true;
        }
      }
    }
  } else if (bestLedger && bestLedger.clubs.some((c) => !mergedUnlinked[c.id])) {
    // Primary was missing, corrupted, or reset to [] during an update/restart — auto-restore from backup/tmp!
    resolvedClubs = bestLedger.clubs.filter((c) => !mergedUnlinked[c.id]);
    needsAutoHeal = true;
  } else {
    resolvedClubs = primaryClubs || [];
  }

  const ledger: LinkedClubsLedger = {
    version: 1,
    updatedAt: bestLedger?.updatedAt || new Date().toISOString(),
    mutationSeq: bestLedger?.mutationSeq || 0,
    unlinkedIds: mergedUnlinked,
    clubs: resolvedClubs,
  };

  if (needsAutoHeal) {
    persistLedger(ledger);
  } else {
    inMemoryLedgerFallback = ledger;
  }

  return ledger;
}

export function loadLinkedClubs(): LinkedClubMirror[] {
  return loadLinkedClubsLedger().clubs;
}

function saveLinkedClubs(
  clubs: LinkedClubMirror[],
  opts?: { markUnlinkedId?: string; clearUnlinkedId?: string }
): void {
  const prev = inMemoryLedgerFallback || readLedgerFromFile(LINKED_CLUBS_BACKUP_FILE) || readLedgerFromFile(TMP_LINKED_CLUBS_FILE);
  const nextUnlinked: Record<string, string> = { ...(prev?.unlinkedIds || {}) };
  if (opts?.markUnlinkedId) {
    nextUnlinked[opts.markUnlinkedId] = new Date().toISOString();
  }
  if (opts?.clearUnlinkedId) {
    delete nextUnlinked[opts.clearUnlinkedId];
  }
  // Keep tombstone map bounded (last 200 explicit admin unlinks)
  const keys = Object.keys(nextUnlinked);
  if (keys.length > 200) {
    keys
      .sort((a, b) => new Date(nextUnlinked[a]).getTime() - new Date(nextUnlinked[b]).getTime())
      .slice(0, keys.length - 200)
      .forEach((k) => delete nextUnlinked[k]);
  }
  const ledger: LinkedClubsLedger = {
    version: 1,
    updatedAt: new Date().toISOString(),
    mutationSeq: (prev?.mutationSeq || 0) + 1,
    unlinkedIds: nextUnlinked,
    clubs: normalizeClubsArray(clubs),
  };
  persistLedger(ledger);
}

export function getLinkedClubById(id: string): LinkedClubMirror | null {
  const cleanId = String(id || '').trim();
  if (!cleanId) return null;
  return loadLinkedClubs().find((c) => c.id === cleanId) || null;
}

// Strict SSRF validation extending validatePublicUrl
export function validateExternalClubUrl(inputUrl: string): {
  valid: boolean;
  reason?: string;
  parsedUrl?: URL;
} {
  const trimmed = String(inputUrl || '').trim();
  if (!trimmed) {
    return { valid: false, reason: 'Please paste a valid club URL starting with https:// or http://' };
  }
  if (trimmed.length > 1500) {
    return { valid: false, reason: 'Club URL exceeds maximum allowed length.' };
  }

  const baseCheck = validatePublicUrl(trimmed);
  if (!baseCheck.valid || !baseCheck.parsedUrl) {
    return baseCheck;
  }

  const host = baseCheck.parsedUrl.hostname.toLowerCase();
  if (
    host.startsWith('fc') ||
    host.startsWith('fd') ||
    host.startsWith('fe80') ||
    host === '[::1]' ||
    host === '[::]' ||
    /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(host) ||
    /^127\./.test(host)
  ) {
    return {
      valid: false,
      reason: 'Private, loopback, or internal network addresses are blocked.',
    };
  }

  return baseCheck;
}

export function detectClubSourcePlatform(url: URL, explicitHint?: LinkedClubSourcePlatform): LinkedClubSourcePlatform {
  if (explicitHint) return explicitHint;
  const host = url.hostname.toLowerCase();
  const full = url.href.toLowerCase();
  if (
    url.searchParams.get('boardId') ||
    url.searchParams.get('clubId') && full.includes('ais-') ||
    full.includes('/api/boards/') ||
    full.includes('shareboard=true')
  ) {
    return 'CRICSPHERE_REMOTE';
  }
  if (host.includes('cricclubs')) return 'CRICCLUBS';
  if (host.includes('cricheroes')) return 'CRICHEROES';
  if (host.includes('play-cricket')) return 'PLAY_CRICKET';
  if (url.pathname.endsWith('.json') || url.pathname.includes('/api/')) return 'JSON_FEED';
  return 'EXTERNAL_WEB';
}

export function resolveClubFetchUrl(parsedUrl: URL): {
  fetchUrl: string;
  platform: LinkedClubSourcePlatform;
  externalClubId?: string;
} {
  const boardId = parsedUrl.searchParams.get('boardId');
  if (boardId && /^[a-zA-Z0-9_-]{3,80}$/.test(boardId)) {
    const target = `${parsedUrl.origin}/api/boards/${encodeURIComponent(boardId)}/public`;
    return {
      fetchUrl: target,
      platform: 'CRICSPHERE_REMOTE',
      externalClubId: boardId,
    };
  }
  const boardPathMatch = parsedUrl.pathname.match(/\/boards\/([a-zA-Z0-9_-]{3,80})(?:\/public)?$/i);
  if (boardPathMatch && boardPathMatch[1]) {
    const target = `${parsedUrl.origin}/api/boards/${encodeURIComponent(boardPathMatch[1])}/public`;
    return {
      fetchUrl: target,
      platform: 'CRICSPHERE_REMOTE',
      externalClubId: boardPathMatch[1],
    };
  }

  const clubId = parsedUrl.searchParams.get('clubId') ||
    (parsedUrl.pathname.match(/\/clubs?\/([a-zA-Z0-9_-]{1,80})/i) || [])[1];

  return {
    fetchUrl: parsedUrl.href,
    platform: detectClubSourcePlatform(parsedUrl),
    externalClubId: clubId,
  };
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec) || 32))
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(html: string): string {
  return decodeHtmlEntities(
    String(html || '')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  );
}

function cleanStr(val: unknown, maxLen = 240): string | undefined {
  if (typeof val !== 'string' && typeof val !== 'number') return undefined;
  const s = decodeHtmlEntities(String(val)).slice(0, maxLen).trim();
  return s ? s : undefined;
}

function cleanNum(val: unknown): number | undefined {
  if (val === null || val === undefined || val === '') return undefined;
  if (typeof val === 'number') return Number.isFinite(val) ? val : undefined;
  const cleaned = String(val).replace(/[,%]/g, '').trim();
  if (!cleaned || !/^-?\d+(?:\.\d+)?$/.test(cleaned)) return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : undefined;
}

function resolveMaybeRelativeUrl(maybeUrl: string | undefined, baseUrl: URL): string | undefined {
  if (!maybeUrl) return undefined;
  const trimmed = maybeUrl.trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('javascript:')) return undefined;
  try {
    const resolved = new URL(trimmed, baseUrl);
    if (resolved.protocol === 'http:' || resolved.protocol === 'https:') {
      return resolved.href;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function normalizeMatchStatus(raw: unknown): LinkedClubMatchRecord['status'] {
  const s = String(raw || '').toLowerCase();
  if (!s) return 'Unknown';
  if (s.includes('live') || s.includes('progress') || s.includes('innings') || s.includes('toss') || s.includes('opt to')) return 'Live';
  if (s.includes('complete') || s.includes('won') || s.includes('beat') || s.includes('finished') || s.includes('result') || s.includes('abandon') || s.includes('tied') || s.includes('draw')) {
    return 'Completed';
  }
  if (s.includes('fixture') || s.includes('upcoming') || s.includes('schedul')) return 'Fixture';
  return 'Unknown';
}

function formatInningsScore(scoreObj: any): string | undefined {
  if (!scoreObj && scoreObj !== 0) return undefined;
  if (typeof scoreObj === 'string' || typeof scoreObj === 'number') return cleanStr(scoreObj, 60);
  if (typeof scoreObj === 'object') {
    const runs = cleanNum(scoreObj.runs ?? scoreObj.score ?? scoreObj.totalRuns ?? scoreObj.total);
    const wkts = cleanNum(scoreObj.wickets ?? scoreObj.wkts ?? scoreObj.loss);
    const overs = cleanStr(scoreObj.overs ?? scoreObj.overText ?? scoreObj.oversPlayed, 24);
    if (runs !== undefined) {
      const wktPart = wkts !== undefined ? `/${wkts}` : '';
      const ovPart = overs ? ` (${overs} ov)` : '';
      return `${runs}${wktPart}${ovPart}`;
    }
  }
  return undefined;
}

function normalizeMatchItem(item: any, idx: number, baseUrl: URL): LinkedClubMatchRecord | null {
  if (!item || typeof item !== 'object') return null;
  const teamAObj = item.teamA || item.homeTeam || item.team1 || item.team_a || item.teamOne || {};
  const teamBObj = item.teamB || item.awayTeam || item.team2 || item.team_b || item.teamTwo || {};
  const teamA =
    cleanStr(
      typeof teamAObj === 'string'
        ? teamAObj
        : teamAObj.name || teamAObj.teamName || item.teamAName || item.homeTeamName || item.team1Name || item.home_team_name,
      100
    ) ||
    cleanStr(item.title, 80);

  const teamB = cleanStr(
    typeof teamBObj === 'string'
      ? teamBObj
      : teamBObj.name || teamBObj.teamName || item.teamBName || item.awayTeamName || item.team2Name || item.away_team_name,
    100
  );

  if (!teamA && !teamB && !item.matchTitle && !item.match_id) return null;

  const resolvedTeamA = teamA || 'Team A';
  const resolvedTeamB = teamB || 'Team B';
  const title = cleanStr(item.title || item.matchTitle || item.matchName || item.name, 140) || `${resolvedTeamA} vs ${resolvedTeamB}`;

  let scoreA = formatInningsScore(
    item.scoreA ?? item.teamAScore ?? item.homeScore ?? item.team1Score ?? item.team_a_score ?? teamAObj?.score
  );
  let scoreB = formatInningsScore(
    item.scoreB ?? item.teamBScore ?? item.awayScore ?? item.team2Score ?? item.team_b_score ?? teamBObj?.score
  );

  if (!scoreA && teamAObj && typeof teamAObj === 'object' && teamAObj.runs !== undefined) {
    scoreA = formatInningsScore(teamAObj);
  }
  if (!scoreB && teamBObj && typeof teamBObj === 'object' && teamBObj.runs !== undefined) {
    scoreB = formatInningsScore(teamBObj);
  }

  if (Array.isArray(item.innings) && item.innings.length > 0) {
    const inn1 = item.innings[0];
    const inn2 = item.innings[1];
    if (!scoreA && inn1) {
      scoreA = `${inn1.runs ?? 0}/${inn1.wickets ?? 0} (${inn1.overs ?? inn1.balls ?? 0})`;
    }
    if (!scoreB && inn2) {
      scoreB = `${inn2.runs ?? 0}/${inn2.wickets ?? 0} (${inn2.overs ?? inn2.balls ?? 0})`;
    }
  }

  return {
    id: cleanStr(item.id || item.matchId || item.match_id || item.fixtureId, 80) || `m_${idx + 1}`,
    title,
    format: cleanStr(item.format || item.matchFormat || item.oversFormat || item.matchType, 40),
    status: normalizeMatchStatus(item.status || item.matchStatus || item.state || item.resultText || item.winBy),
    teamA: resolvedTeamA,
    teamB: resolvedTeamB,
    scoreA,
    scoreB,
    resultText: cleanStr(item.resultText || item.result || item.winBy || item.statusText || item.summary, 180),
    venue: cleanStr(item.venue || item.ground || item.groundName || item.location?.name || item.location, 120),
    dateText: cleanStr(item.dateText || item.date || item.matchDate || item.startDate || item.scheduledAt || item.startTime, 60),
    competition: cleanStr(item.competition || item.tournamentName || item.seriesName || item.league || item.series, 100),
    externalUrl: resolveMaybeRelativeUrl(item.url || item.externalUrl || item.scorecardUrl || item.matchUrl, baseUrl),
  };
}

function normalizePlayerItem(item: any, idx: number, baseUrl: URL, fallbackTeamName?: string): LinkedClubPlayerRecord | null {
  if (!item || typeof item !== 'object') return null;
  const name = cleanStr(
    item.name || item.fullName || item.playerName || item.displayName || item.athleteName ||
      (item.firstName && item.lastName ? `${item.firstName} ${item.lastName}` : undefined),
    100
  );
  if (!name) return null;
  const stats = item.stats || item.careerStats || item.batting || item.performance || {};
  const bowlStats = item.bowling || stats;
  return {
    id: cleanStr(item.id || item.playerId || item.player_id, 80) || `p_${idx + 1}`,
    name,
    role: cleanStr(item.role || item.playingRole || item.position || item.specialty || item.playerType, 60),
    teamName: cleanStr(item.teamName || item.team || item.clubName || fallbackTeamName, 80),
    battingStyle: cleanStr(item.battingStyle || item.batStyle || item.battingHand, 50),
    bowlingStyle: cleanStr(item.bowlingStyle || item.bowlStyle || item.bowlingArm, 50),
    matches: cleanNum(item.matches ?? item.mat ?? stats.matches ?? stats.played),
    runs: cleanNum(item.runs ?? item.totalRuns ?? stats.runs ?? stats.totalRuns),
    wickets: cleanNum(item.wickets ?? item.wkts ?? bowlStats.wickets ?? stats.wickets),
    average: cleanNum(item.average ?? item.batAvg ?? stats.average ?? stats.battingAverage),
    strikeRate: cleanNum(item.strikeRate ?? item.sr ?? stats.strikeRate),
    economy: cleanNum(item.economy ?? item.econ ?? bowlStats.economy ?? stats.economy),
    highScore: cleanStr(item.highScore ?? item.hs ?? stats.highScore, 24),
    bestBowling: cleanStr(item.bestBowling ?? item.bbi ?? bowlStats.bestBowling ?? stats.bestBowling, 24),
    catches: cleanNum(item.catches ?? stats.catches ?? item.fielding?.catches),
    caughtBehind: cleanNum(item.caughtBehind ?? stats.caughtBehind ?? item.fielding?.caughtBehind),
    stumpings: cleanNum(item.stumpings ?? stats.stumpings ?? item.fielding?.stumpings),
    runOuts: cleanNum(item.runOuts ?? item.run_outs ?? stats.runOuts ?? item.fielding?.runOuts),
    totalDismissals: cleanNum(item.totalDismissals ?? stats.totalDismissals ?? item.fielding?.totalDismissals),
    photoUrl: resolveMaybeRelativeUrl(item.photoUrl || item.avatarUrl || item.profileImage || item.image, baseUrl),
  };
}

function normalizeTeamItem(item: any, idx: number, baseUrl: URL): LinkedClubTeamRecord | null {
  if (typeof item === 'string') {
    const name = cleanStr(item, 100);
    return name ? { id: `t_${idx + 1}`, name } : null;
  }
  if (!item || typeof item !== 'object') return null;
  const name = cleanStr(item.name || item.teamName || item.clubName || item.title, 100);
  if (!name) return null;
  return {
    id: cleanStr(item.id || item.teamId || item.team_id, 80) || `t_${idx + 1}`,
    name,
    shortName: cleanStr(item.shortName || item.code || item.abbr, 16),
    division: cleanStr(item.division || item.pool || item.group || item.grade, 60),
    captain: cleanStr(item.captain || item.captainName, 80),
    playersCount: cleanNum(item.playersCount ?? item.memberCount ?? (Array.isArray(item.players) ? item.players.length : undefined)),
    logoUrl: resolveMaybeRelativeUrl(item.logoUrl || item.logo || item.badgeUrl || item.teamLogo, baseUrl),
  };
}

function normalizeStandingItem(item: any, idx: number): LinkedClubStandingRecord | null {
  if (!item || typeof item !== 'object') return null;
  const teamName = cleanStr(item.teamName || item.team?.name || item.team || item.clubName || item.name, 100);
  if (!teamName) return null;
  return {
    id: cleanStr(item.id || item.teamId, 80) || `st_${idx + 1}`,
    teamName,
    competition: cleanStr(item.competition || item.division || item.pool || item.groupName || item.league, 80),
    played: cleanNum(item.played ?? item.matches ?? item.mat ?? item.p),
    won: cleanNum(item.won ?? item.wins ?? item.w),
    lost: cleanNum(item.lost ?? item.losses ?? item.l),
    tied: cleanNum(item.tied ?? item.ties ?? item.t),
    noResult: cleanNum(item.noResult ?? item.nr ?? item.abandoned),
    points: cleanNum(item.points ?? item.pts ?? item.totalPoints),
    nrr: cleanStr(item.nrr ?? item.netRunRate ?? item.net_run_rate, 20),
    position: cleanNum(item.position ?? item.rank ?? item.pos) ?? idx + 1,
  };
}

export interface ExtractedClubSnapshot {
  platform: LinkedClubSourcePlatform;
  clubName: string;
  shortName?: string;
  city?: string;
  country?: string;
  season?: string;
  affiliation?: string;
  description?: string;
  logoUrl?: string;
  bannerUrl?: string;
  externalClubId?: string;
  teamStats?: LinkedClubTeamSummaryStats | null;
  matches: LinkedClubMatchRecord[];
  players: LinkedClubPlayerRecord[];
  teams: LinkedClubTeamRecord[];
  standings: LinkedClubStandingRecord[];
  sourceHighlights?: string[];
  diagnosticHint?: string | null;
  discoveredPagesCount?: number;
}

function dedupeMatches(list: LinkedClubMatchRecord[]): LinkedClubMatchRecord[] {
  const seen = new Set<string>();
  const out: LinkedClubMatchRecord[] = [];
  for (const m of list) {
    const sig = `${m.teamA.toLowerCase()}|${m.teamB.toLowerCase()}|${(m.dateText || m.scoreA || m.title).toLowerCase()}`;
    const idKey = m.id && !m.id.startsWith('m_') ? `id:${m.id}` : sig;
    if (seen.has(idKey) || seen.has(sig)) continue;
    seen.add(idKey);
    seen.add(sig);
    out.push(m);
  }
  return out;
}

function dedupePlayers(list: LinkedClubPlayerRecord[]): LinkedClubPlayerRecord[] {
  const map = new Map<string, LinkedClubPlayerRecord>();
  for (const p of list) {
    const key = `${p.name.toLowerCase()}|${(p.teamName || '').toLowerCase()}`;
    const prev = map.get(key);
    if (!prev) {
      map.set(key, p);
    } else {
      map.set(key, {
        ...prev,
        role: prev.role || p.role,
        teamName: prev.teamName || p.teamName,
        battingStyle: prev.battingStyle || p.battingStyle,
        bowlingStyle: prev.bowlingStyle || p.bowlingStyle,
        matches: prev.matches ?? p.matches,
        innings: prev.innings ?? p.innings,
        notOuts: prev.notOuts ?? p.notOuts,
        runs: prev.runs ?? p.runs,
        ballsFaced: prev.ballsFaced ?? p.ballsFaced,
        fours: prev.fours ?? p.fours,
        sixes: prev.sixes ?? p.sixes,
        fifties: prev.fifties ?? p.fifties,
        hundreds: prev.hundreds ?? p.hundreds,
        wickets: prev.wickets ?? p.wickets,
        overs: prev.overs ?? p.overs,
        maidens: prev.maidens ?? p.maidens,
        runsConceded: prev.runsConceded ?? p.runsConceded,
        average: prev.average ?? p.average,
        strikeRate: prev.strikeRate ?? p.strikeRate,
        bowlingAverage: prev.bowlingAverage ?? p.bowlingAverage,
        bowlingStrikeRate: prev.bowlingStrikeRate ?? p.bowlingStrikeRate,
        economy: prev.economy ?? p.economy,
        highScore: prev.highScore ?? p.highScore,
        bestBowling: prev.bestBowling ?? p.bestBowling,
        twoPlusWickets: prev.twoPlusWickets ?? p.twoPlusWickets,
        fivePlusWickets: prev.fivePlusWickets ?? p.fivePlusWickets,
        catches: prev.catches ?? p.catches,
        caughtBehind: prev.caughtBehind ?? p.caughtBehind,
        stumpings: prev.stumpings ?? p.stumpings,
        runOuts: prev.runOuts ?? p.runOuts,
        totalDismissals: prev.totalDismissals ?? p.totalDismissals,
        isWicketKeeper: prev.isWicketKeeper ?? p.isWicketKeeper,
        jerseyNumber: prev.jerseyNumber ?? p.jerseyNumber,
        city: prev.city || p.city,
        country: prev.country || p.country,
        photoUrl: prev.photoUrl || p.photoUrl,
      });
    }
  }
  return Array.from(map.values());
}

function dedupeTeams(list: LinkedClubTeamRecord[]): LinkedClubTeamRecord[] {
  const seen = new Set<string>();
  const out: LinkedClubTeamRecord[] = [];
  for (const t of list) {
    const key = t.name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t);
  }
  return out;
}

function dedupeStandings(list: LinkedClubStandingRecord[]): LinkedClubStandingRecord[] {
  const seen = new Set<string>();
  const out: LinkedClubStandingRecord[] = [];
  for (const s of list) {
    const key = `${s.teamName.toLowerCase()}|${(s.competition || '').toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
  }
  return out;
}

function isProbablyMatchObj(obj: any): boolean {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  return Boolean(
    (obj.teamA || obj.homeTeam || obj.team1 || obj.teamAName || obj.team1Name) &&
    (obj.teamB || obj.awayTeam || obj.team2 || obj.teamBName || obj.team2Name)
  );
}

function isProbablyPlayerObj(obj: any): boolean {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  const hasName = Boolean(obj.playerName || obj.athleteName || obj.fullName || obj.name);
  const hasPlayerCue = Boolean(
    obj.role || obj.playingRole || obj.battingStyle || obj.bowlingStyle ||
    obj.runs !== undefined || obj.wickets !== undefined || obj.strikeRate !== undefined || obj.matches !== undefined
  );
  return hasName && hasPlayerCue && !isProbablyMatchObj(obj);
}

function isProbablyStandingObj(obj: any): boolean {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  const hasTeam = Boolean(obj.teamName || obj.team?.name || obj.clubName || obj.name);
  return hasTeam && (obj.points !== undefined || obj.pts !== undefined || obj.won !== undefined || obj.nrr !== undefined || obj.netRunRate !== undefined);
}

export function extractFromJsonPayload(rawJson: any, baseUrl: URL): ExtractedClubSnapshot {
  const root = rawJson?.data && typeof rawJson.data === 'object' ? rawJson.data : rawJson;
  const isCricSphereBoard = Boolean(root?.board && (Array.isArray(root?.teams) || Array.isArray(root?.players)));

  const matches: LinkedClubMatchRecord[] = [];
  const players: LinkedClubPlayerRecord[] = [];
  const teams: LinkedClubTeamRecord[] = [];
  const standings: LinkedClubStandingRecord[] = [];
  const teamLookup = new Map<string, string>();
  const highlights: string[] = [];

  let clubName = '';
  let shortName: string | undefined;
  let city: string | undefined;
  let country: string | undefined;
  let season: string | undefined;
  let affiliation: string | undefined;
  let description: string | undefined;
  let logoUrl: string | undefined;
  let externalClubId: string | undefined;

  const absorbMetaObj = (obj: any) => {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return;
    if (!clubName) {
      const candidate = cleanStr(obj.clubName || obj.boardName || obj.name || obj.title, 120);
      if (candidate && candidate.toLowerCase() !== 'ok' && candidate.toLowerCase() !== 'success') {
        clubName = candidate;
      }
    }
    shortName = shortName || cleanStr(obj.shortName || obj.code || obj.acronym, 16);
    city = city || cleanStr(obj.city || obj.region || obj.location, 80);
    country = country || cleanStr(obj.country, 60);
    season = season || cleanStr(obj.season || obj.currentSeason, 60);
    affiliation = affiliation || cleanStr(obj.affiliation || obj.parentBoard || obj.league, 100);
    description = description || cleanStr(obj.description || obj.bio || obj.about, 320);
    logoUrl = logoUrl || resolveMaybeRelativeUrl(obj.logoUrl || obj.logo || obj.badge, baseUrl);
    externalClubId = externalClubId || cleanStr(obj.clubId || obj.boardId || obj.id, 80);
  };

  // Absorb prioritized top-level meta first
  absorbMetaObj(root?.board || root?.club || root?.clubDetails || root?.clubInfo || root?.organization || root?.profile || root);

  const visited = new WeakSet<object>();
  let nodesVisited = 0;

  const walkJson = (node: any, keyHint: string, depth: number, inheritedTeam?: string) => {
    if (!node || typeof node !== 'object' || depth > 6 || nodesVisited > 1500) return;
    if (visited.has(node)) return;
    visited.add(node);
    nodesVisited += 1;

    if (Array.isArray(node)) {
      const lowerHint = keyHint.toLowerCase();
      const isMatchKey = /match|fixture|result|game|schedule|live|upcoming|completed|past|recent/.test(lowerHint);
      const isPlayerKey = /player|roster|squad|member|athlete|batter|batsm|bowler|scorer|wicket/.test(lowerHint);
      const isTeamKey = /team|club/.test(lowerHint) && !/standing|table|ranking/.test(lowerHint);
      const isStandingKey = /standing|point|table|ladder|ranking|leaderboard/.test(lowerHint);

      for (let i = 0; i < Math.min(node.length, 250); i++) {
        const item = node[i];
        if (isStandingKey || isProbablyStandingObj(item)) {
          const st = normalizeStandingItem(item, standings.length);
          if (st) standings.push(st);
        }
        if (isMatchKey || isProbablyMatchObj(item)) {
          const m = normalizeMatchItem(item, matches.length, baseUrl);
          if (m) matches.push(m);
        }
        if (isPlayerKey || isProbablyPlayerObj(item)) {
          const p = normalizePlayerItem(item, players.length, baseUrl, inheritedTeam);
          if (p) players.push(p);
        }
        if (isTeamKey) {
          const tm = normalizeTeamItem(item, teams.length, baseUrl);
          if (tm) {
            teams.push(tm);
            if (item && typeof item === 'object' && item.id) {
              teamLookup.set(String(item.id), tm.name);
            }
            if (item && typeof item === 'object' && (Array.isArray(item.players) || Array.isArray(item.squad))) {
              walkJson(item.players || item.squad, 'players', depth + 1, tm.name);
            }
          }
        }

        // Continue descending into sub-containers (e.g., tournaments[].matches, seasons[].teams, pools[].teams)
        if (item && typeof item === 'object') {
          const nextTeam =
            typeof item.name === 'string' && isTeamKey ? item.name : inheritedTeam;
          walkJson(item, keyHint, depth + 1, nextTeam);
        }
      }
      return;
    }

    // Object branch
    const lowerObjHint = keyHint.toLowerCase();
    if (/club|board|organization|profile|summary|details|info/.test(lowerObjHint)) {
      absorbMetaObj(node);
    }

    if (Array.isArray(node.seasons) && node.seasons[0]?.name && !season) {
      season = cleanStr(node.seasons[0].name, 60);
    }

    for (const [k, v] of Object.entries(node)) {
      if (v && typeof v === 'object') {
        walkJson(v, k, depth + 1, inheritedTeam);
      }
    }
  };

  walkJson(root, Array.isArray(root) ? 'rootList' : 'root', 0);

  // Backfill team names from lookup
  const finalPlayers = dedupePlayers(
    players.map((p) => {
      if (!p.teamName && (p as any).teamId && teamLookup.has(String((p as any).teamId))) {
        return { ...p, teamName: teamLookup.get(String((p as any).teamId)) };
      }
      return p;
    })
  ).slice(0, 300);

  const finalMatches = dedupeMatches(matches).slice(0, 150);
  const finalTeams = dedupeTeams(teams).slice(0, 100);
  const finalStandings = dedupeStandings(standings).slice(0, 80);

  if (description) highlights.push(description);

  return {
    platform: isCricSphereBoard ? 'CRICSPHERE_REMOTE' : 'JSON_FEED',
    clubName: clubName || baseUrl.hostname,
    shortName,
    city,
    country,
    season,
    affiliation,
    description,
    logoUrl,
    externalClubId,
    matches: finalMatches,
    players: finalPlayers,
    teams: finalTeams,
    standings: finalStandings,
    sourceHighlights: highlights.slice(0, 8),
  };
}

function extractMetaContent(html: string, attrName: string, attrVal: string): string | undefined {
  const regex = new RegExp(
    `<meta[^>]*${attrName}\\s*=\\s*["']${attrVal}["'][^>]*content\\s*=\\s*["']([^"']+)["'][^>]*>|<meta[^>]*content\\s*=\\s*["']([^"']+)["'][^>]*${attrName}\\s*=\\s*["']${attrVal}["'][^>]*>`,
    'i'
  );
  const m = html.match(regex);
  return cleanStr(m?.[1] || m?.[2], 320);
}

function extractBalancedJsonObject(str: string, startIndex: number): string | null {
  const startChar = str[startIndex];
  if (startChar !== '{' && startChar !== '[') return null;
  const endChar = startChar === '{' ? '}' : ']';
  let depth = 0;
  let inString = false;
  let escaped = false;
  const limit = Math.min(str.length, startIndex + 500_000);
  for (let i = startIndex; i < limit; i++) {
    const ch = str[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
      continue;
    }
    if (ch === startChar) depth += 1;
    else if (ch === endChar) {
      depth -= 1;
      if (depth === 0) {
        return str.slice(startIndex, i + 1);
      }
    }
  }
  return null;
}

function extractHtmlTables(html: string): Array<{ headers: string[]; rows: string[][] }> {
  const tables: Array<{ headers: string[]; rows: string[][] }> = [];
  const tableRegex = /<table[\s\S]*?>([\s\S]*?)<\/table>/gi;
  let tableMatch: RegExpExecArray | null;
  while ((tableMatch = tableRegex.exec(html)) !== null && tables.length < 20) {
    const inner = tableMatch[1];
    const trRegex = /<tr[\s\S]*?>([\s\S]*?)<\/tr>/gi;
    const rawRows: string[][] = [];
    let trMatch: RegExpExecArray | null;
    while ((trMatch = trRegex.exec(inner)) !== null && rawRows.length < 150) {
      const rowHtml = trMatch[1];
      const cells: string[] = [];
      const cellRegex = /<(?:th|td)[\s\S]*?>([\s\S]*?)<\/(?:th|td)>/gi;
      let cellMatch: RegExpExecArray | null;
      while ((cellMatch = cellRegex.exec(rowHtml)) !== null && cells.length < 25) {
        cells.push(stripTags(cellMatch[1]));
      }
      if (cells.length >= 2) {
        rawRows.push(cells);
      }
    }
    if (rawRows.length >= 2) {
      const headers = rawRows[0].map((h) => h.toLowerCase());
      const rows = rawRows.slice(1);
      tables.push({ headers, rows });
    }
  }
  return tables;
}

// Parse modern non-table HTML match cards / lists / headings
function extractModernHtmlCards(html: string, baseUrl: URL): {
  matches: LinkedClubMatchRecord[];
  highlights: string[];
} {
  const matches: LinkedClubMatchRecord[] = [];
  const highlights: string[] = [];

  // Normalize block boundaries to newlines so visible text lines preserve card boundaries cleanly
  const blockText = decodeHtmlEntities(
    String(html || '')
      .replace(/<script[\s\S]*?<\/script>/gi, '\n')
      .replace(/<style[\s\S]*?<\/style>/gi, '\n')
      .replace(/<\/(?:div|li|article|section|p|tr|h[1-6])>/gi, '\n')
      .replace(/<br\s*\/?>/gi, ' | ')
      .replace(/<[^>]+>/g, ' ')
  );

  // Extract individual block lines/cards
  const lines = String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, '\n')
    .replace(/<style[\s\S]*?<\/style>/gi, '\n')
    .replace(/<\/(?:div|li|article|section|p|tr|h1|h2|h3|h4)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, ' · ')
    .replace(/<[^>]+>/g, ' ')
    .split(/\n+/)
    .map((l) => decodeHtmlEntities(l))
    .filter((l) => l.length >= 6 && l.length <= 260);

  // Detect "Team A vs Team B" pattern in card lines / sliding 3-line windows
  for (let i = 0; i < lines.length && matches.length < 40; i++) {
    const line = lines[i];
    const vsMatch = line.match(
      /^([A-Za-z0-9 &.'()-]{2,48}?)\s+(?:vs\.?|v)\s+([A-Za-z0-9 &.'()-]{2,48}?)(?:\s*[-–|·]\s*(.+))?$/i
    );
    if (vsMatch) {
      const teamA = vsMatch[1].trim();
      const teamB = vsMatch[2].trim();
      // Reject UI navigation/marketing phrases
      if (/login|sign|privacy|terms|cookie|home|about|contact/i.test(teamA + teamB)) continue;
      const windowText = [line, lines[i + 1] || '', lines[i + 2] || ''].join(' · ');
      const scores = windowText.match(/\b\d{1,3}\s*\/\s*\d{1,2}(?:\s*\([\d.]+\s*(?:ov|overs)?\))?|\b\d{1,3}\s*-\s*\d{1,2}(?:\s*\([\d.]+\))?/gi) || [];
      const resultMatch = windowText.match(/\b([A-Za-z0-9 &.'()-]{2,40}\s+won by\s+[^·|]{3,40}|Match (?:tied|drawn|abandoned))/i);
      matches.push({
        id: `m_card_${matches.length + 1}`,
        title: `${teamA} vs ${teamB}`,
        teamA,
        teamB,
        scoreA: scores[0],
        scoreB: scores[1],
        status: normalizeMatchStatus(windowText),
        resultText: resultMatch?.[1] ? cleanStr(resultMatch[1], 140) : undefined,
        externalUrl: baseUrl.href,
      });
    }
  }

  // Capture readable highlights from meaningful lines if non-empty
  for (const l of lines) {
    if (highlights.length >= 8) break;
    if (
      l.length >= 24 &&
      l.length <= 180 &&
      /(cricket|club|match|win|won|wicket|runs|overs|league|tournament|season|captain|squad)/i.test(l) &&
      !/cookie|javascript|enable js|privacy policy/i.test(l) &&
      !highlights.includes(l)
    ) {
      highlights.push(l);
    }
  }

  void blockText;
  return { matches, highlights };
}

export function extractFromHtmlDocument(html: string, baseUrl: URL): ExtractedClubSnapshot {
  let platform: LinkedClubSourcePlatform = detectClubSourcePlatform(baseUrl);
  let clubName =
    extractMetaContent(html, 'property', 'og:title') ||
    extractMetaContent(html, 'name', 'twitter:title') ||
    cleanStr(stripTags((html.match(/<title[\s\S]*?>([\s\S]*?)<\/title>/i) || [])[1] || ''), 120) ||
    baseUrl.hostname;
  let description =
    extractMetaContent(html, 'property', 'og:description') ||
    extractMetaContent(html, 'name', 'description');
  let logoUrl = resolveMaybeRelativeUrl(
    extractMetaContent(html, 'property', 'og:image') || extractMetaContent(html, 'name', 'twitter:image'),
    baseUrl
  );
  let city: string | undefined;
  let country: string | undefined;
  let season: string | undefined;
  let affiliation: string | undefined;
  let shortName: string | undefined;
  let externalClubId: string | undefined;

  let matches: LinkedClubMatchRecord[] = [];
  let players: LinkedClubPlayerRecord[] = [];
  let teams: LinkedClubTeamRecord[] = [];
  let standings: LinkedClubStandingRecord[] = [];
  const highlights: string[] = [];

  const mergeExtracted = (extracted: ExtractedClubSnapshot) => {
    if (extracted.clubName && extracted.clubName !== baseUrl.hostname) {
      if (clubName === baseUrl.hostname || extracted.clubName.length > 2) {
        clubName = extracted.clubName;
      }
    }
    shortName = shortName || extracted.shortName;
    city = city || extracted.city;
    country = country || extracted.country;
    season = season || extracted.season;
    affiliation = affiliation || extracted.affiliation;
    description = description || extracted.description;
    logoUrl = logoUrl || extracted.logoUrl;
    externalClubId = externalClubId || extracted.externalClubId;
    matches.push(...extracted.matches);
    players.push(...extracted.players);
    teams.push(...extracted.teams);
    standings.push(...extracted.standings);
  };

  // 1. Parse JSON-LD Schema.org blocks (prefer SportsTeam/SportsOrganization over platform HQ Organization)
  const ldJsonRegex = /<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let foundSpecificSportsTeam = false;
  let ldMatch: RegExpExecArray | null;
  while ((ldMatch = ldJsonRegex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(ldMatch[1].trim());
      const items = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.['@graph'])
        ? parsed['@graph']
        : [parsed];
      for (const item of items) {
        if (!item || typeof item !== 'object') continue;
        const typeStr = String(item['@type'] || '').toLowerCase();
        const isSportsTeam = typeStr.includes('sportsteam') || typeStr.includes('sportsorganization');
        const isGenericOrg = typeStr === 'organization' || typeStr.endsWith(':organization');
        if (isSportsTeam || (isGenericOrg && !foundSpecificSportsTeam)) {
          if (isSportsTeam) {
            foundSpecificSportsTeam = true;
            platform = platform === 'EXTERNAL_WEB' ? 'SCHEMA_ORG_SITE' : platform;
            clubName = cleanStr(item.name, 120) || clubName;
            description = cleanStr(item.description, 320) || description;
            logoUrl = resolveMaybeRelativeUrl(typeof item.logo === 'string' ? item.logo : item.logo?.url || item.image, baseUrl) || logoUrl;
            const rawLoc = typeof item.location === 'string'
              ? item.location
              : item.location?.address?.addressLocality || item.address?.addressLocality;
            city = cleanStr(rawLoc, 80) || city;
            country = cleanStr(item.location?.address?.addressCountry || item.address?.addressCountry, 60) || country;
            affiliation = cleanStr(item.memberOf?.name || item.parentOrganization?.name, 100) || affiliation;
          } else {
            // Only fill missing metadata from generic Organization (never overwrite SportsTeam fields!)
            if (!clubName || clubName === baseUrl.hostname) clubName = cleanStr(item.name, 120) || clubName;
            if (!description) description = cleanStr(item.description, 320) || description;
            if (!logoUrl) logoUrl = resolveMaybeRelativeUrl(typeof item.logo === 'string' ? item.logo : item.logo?.url || item.image, baseUrl) || logoUrl;
          }

          const athletes = Array.isArray(item.athlete)
            ? item.athlete
            : Array.isArray(item.member)
            ? item.member
            : [];
          for (const ath of athletes) {
            const p = normalizePlayerItem(ath, players.length, baseUrl);
            if (p) players.push(p);
          }
          const subTeams = Array.isArray(item.subOrganization) ? item.subOrganization : [];
          for (const st of subTeams) {
            const tm = normalizeTeamItem(st, teams.length, baseUrl);
            if (tm) teams.push(tm);
          }
        } else if (typeStr.includes('sportsevent') || typeStr.includes('event')) {
          const m = normalizeMatchItem(
            {
              id: item.identifier || item['@id'],
              title: item.name,
              teamA: item.homeTeam || item.competitor?.[0],
              teamB: item.awayTeam || item.competitor?.[1],
              status: item.eventStatus,
              venue: item.location?.name,
              dateText: item.startDate,
              description: item.description,
              url: item.url,
            },
            matches.length,
            baseUrl
          );
          if (m) matches.push(m);
        }
      }
    } catch {
      // ignore malformed ld+json block
    }
  }

  // 2. Parse __NEXT_DATA__ and any <script type="application/json"> islands
  const jsonScriptRegex = /<script[^>]*(?:id\s*=\s*["'](__NEXT_DATA__|__NUXT_DATA__)["']|type\s*=\s*["']application\/json["'])[^>]*>([\s\S]*?)<\/script>/gi;
  let jsScriptMatch: RegExpExecArray | null;
  while ((jsScriptMatch = jsonScriptRegex.exec(html)) !== null) {
    try {
      const payload = JSON.parse(jsScriptMatch[2].trim());
      const rootPayload = payload?.props?.pageProps || payload?.props || payload;
      mergeExtracted(extractFromJsonPayload(rootPayload, baseUrl));
    } catch {
      // ignore non-JSON or malformed block
    }
  }

  // 3. Parse global SSR hydration assignments (window.__INITIAL_STATE__, __NUXT__, __DATA__, etc.)
  const globalAssignRegex = /(?:window\.)?(?:__INITIAL_STATE__|__PRELOADED_STATE__|__APP_DATA__|__DATA__|__SSR_DATA__|__NUXT__|__remixContext)\s*=\s*(\{|\[)/g;
  let assignMatch: RegExpExecArray | null;
  while ((assignMatch = globalAssignRegex.exec(html)) !== null) {
    const startIdx = assignMatch.index + assignMatch[0].length - 1;
    const rawBlock = extractBalancedJsonObject(html, startIdx);
    if (rawBlock) {
      try {
        const parsed = JSON.parse(rawBlock);
        mergeExtracted(extractFromJsonPayload(parsed, baseUrl));
      } catch {
        // ignore
      }
    }
  }

  // 4. Parse Next.js App Router RSC Flight Chunks (self.__next_f.push([...]))
  const rscRegex = /self\.__next_f\.push\(\[\s*\d+\s*,\s*"([\s\S]*?)"\s*\]\)/g;
  let rscMatch: RegExpExecArray | null;
  while ((rscMatch = rscRegex.exec(html)) !== null) {
    try {
      const decodedChunk = JSON.parse(`"${rscMatch[1]}"`);
      if (typeof decodedChunk !== 'string' || !/(matches|players|standings|teams|fixtures|club)/i.test(decodedChunk)) {
        continue;
      }
      const keyNeedle = /"(?:matches|fixtures|results|players|squad|roster|standings|pointsTable|teams|club|clubDetails)"\s*:\s*(?:\{|\[)/g;
      let kn: RegExpExecArray | null;
      while ((kn = keyNeedle.exec(decodedChunk)) !== null) {
        // Backtrack to enclosing '{' if possible
        let openIdx = decodedChunk.lastIndexOf('{', kn.index);
        if (openIdx < 0) openIdx = kn.index + kn[0].length - 1;
        const candidateJson = extractBalancedJsonObject(decodedChunk, openIdx);
        if (candidateJson) {
          try {
            const parsed = JSON.parse(candidateJson);
            mergeExtracted(extractFromJsonPayload(parsed, baseUrl));
          } catch {
            // ignore
          }
        }
      }
    } catch {
      // ignore unparseable flight chunk
    }
  }

  // 5. Parse structured HTML tables (Standings / Squad / Matches)
  const tables = extractHtmlTables(html);
  for (const tbl of tables) {
    const joined = tbl.headers.join(' | ');
    const teamIdx = tbl.headers.findIndex((h) => /\b(team|club|squad|side|franchise)\b/.test(h));
    const ptsIdx = tbl.headers.findIndex((h) => /\b(pts|points)\b/.test(h));
    const playedIdx = tbl.headers.findIndex((h) => /^(p|pld|played|mat|m|matches)$/.test(h));
    const wonIdx = tbl.headers.findIndex((h) => /^(w|won|wins)$/.test(h));
    const lostIdx = tbl.headers.findIndex((h) => /^(l|lost|losses)$/.test(h));
    const nrrIdx = tbl.headers.findIndex((h) => /\b(nrr|run rate|net)\b/.test(h));

    if (teamIdx >= 0 && (ptsIdx >= 0 || wonIdx >= 0 || nrrIdx >= 0) && /pts|won|played|nrr|points/.test(joined)) {
      for (const row of tbl.rows) {
        const tName = cleanStr(row[teamIdx], 100);
        if (!tName) continue;
        standings.push({
          id: `st_tbl_${standings.length + 1}`,
          teamName: tName,
          played: playedIdx >= 0 ? cleanNum(row[playedIdx]) : undefined,
          won: wonIdx >= 0 ? cleanNum(row[wonIdx]) : undefined,
          lost: lostIdx >= 0 ? cleanNum(row[lostIdx]) : undefined,
          points: ptsIdx >= 0 ? cleanNum(row[ptsIdx]) : undefined,
          nrr: nrrIdx >= 0 ? cleanStr(row[nrrIdx], 20) : undefined,
          position: standings.length + 1,
        });
      }
      continue;
    }

    const playerIdx = tbl.headers.findIndex((h) => /\b(player|batsman|batter|bowler|name|athlete|cricketer)\b/.test(h));
    const runsIdx = tbl.headers.findIndex((h) => /\b(runs|r|total runs)\b/.test(h));
    const wktsIdx = tbl.headers.findIndex((h) => /\b(wkts|wickets|w)\b/.test(h));
    const roleIdx = tbl.headers.findIndex((h) => /\b(role|style|type|pos|category)\b/.test(h));
    const avgIdx = tbl.headers.findIndex((h) => /\b(avg|average)\b/.test(h));
    const srIdx = tbl.headers.findIndex((h) => /\b(sr|strike)\b/.test(h));

    if (playerIdx >= 0) {
      for (const row of tbl.rows) {
        const pName = cleanStr(row[playerIdx], 100);
        if (!pName) continue;
        players.push({
          id: `ply_tbl_${players.length + 1}`,
          name: pName,
          role: roleIdx >= 0 ? cleanStr(row[roleIdx], 60) : undefined,
          matches: playedIdx >= 0 ? cleanNum(row[playedIdx]) : undefined,
          runs: runsIdx >= 0 ? cleanNum(row[runsIdx]) : undefined,
          wickets: wktsIdx >= 0 ? cleanNum(row[wktsIdx]) : undefined,
          average: avgIdx >= 0 ? cleanNum(row[avgIdx]) : undefined,
          strikeRate: srIdx >= 0 ? cleanNum(row[srIdx]) : undefined,
        });
      }
      continue;
    }

    const matchIdx = tbl.headers.findIndex((h) => /\b(match|fixture|teams|contest|opponent)\b/.test(h));
    const scoreIdx = tbl.headers.findIndex((h) => /\b(score|result|status|outcome)\b/.test(h));
    const venueIdx = tbl.headers.findIndex((h) => /\b(venue|ground|location)\b/.test(h));
    const dateIdx = tbl.headers.findIndex((h) => /\b(date|time|when|scheduled)\b/.test(h));
    if (matchIdx >= 0 && (scoreIdx >= 0 || venueIdx >= 0 || dateIdx >= 0)) {
      for (const row of tbl.rows) {
        const rawMatch = cleanStr(row[matchIdx], 140);
        if (!rawMatch) continue;
        const vsParts = rawMatch.split(/\s+(?:vs\.?|v)\s+/i);
        const teamA = vsParts[0]?.trim() || rawMatch;
        const teamB = vsParts[1]?.trim() || 'Opponent';
        const resultText = scoreIdx >= 0 ? cleanStr(row[scoreIdx], 160) : undefined;
        matches.push({
          id: `m_tbl_${matches.length + 1}`,
          title: rawMatch,
          teamA,
          teamB,
          status: normalizeMatchStatus(resultText || rawMatch),
          resultText,
          venue: venueIdx >= 0 ? cleanStr(row[venueIdx], 100) : undefined,
          dateText: dateIdx >= 0 ? cleanStr(row[dateIdx], 60) : undefined,
        });
      }
    }
  }

  // 6. Modern div/card/list fallback if tables/JSON didn't capture matches cleanly
  const cardData = extractModernHtmlCards(html, baseUrl);
  if (matches.length === 0 && cardData.matches.length > 0) {
    matches.push(...cardData.matches);
  }
  highlights.push(...cardData.highlights);
  if (description && !highlights.includes(description)) {
    highlights.unshift(description);
  }

  return {
    platform,
    clubName: cleanStr(clubName, 120) || baseUrl.hostname,
    shortName,
    city,
    country,
    season,
    affiliation,
    description,
    logoUrl,
    externalClubId,
    matches: dedupeMatches(matches).slice(0, 150),
    players: dedupePlayers(players).slice(0, 300),
    teams: dedupeTeams(teams).slice(0, 100),
    standings: dedupeStandings(standings).slice(0, 80),
    sourceHighlights: highlights.slice(0, 8),
  };
}

export function computeMirrorContentHash(snapshot: ExtractedClubSnapshot): string {
  const canonical = {
    clubName: snapshot.clubName,
    shortName: snapshot.shortName || null,
    city: snapshot.city || null,
    country: snapshot.country || null,
    season: snapshot.season || null,
    affiliation: snapshot.affiliation || null,
    description: snapshot.description || null,
    logoUrl: snapshot.logoUrl || null,
    teamStats: snapshot.teamStats || null,
    matches: snapshot.matches,
    players: snapshot.players,
    teams: snapshot.teams,
    standings: snapshot.standings,
  };
  return crypto.createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
}

export function buildDiffUpdateEvents(
  prev: LinkedClubMirror | null,
  nextSnapshot: ExtractedClubSnapshot,
  timestamp: string
): LinkedClubUpdateEvent[] {
  if (!prev) {
    return [
      {
        id: `upd_${crypto.randomBytes(5).toString('hex')}`,
        timestamp,
        category: 'SYNC',
        summary: `Initial mirror synced from ${nextSnapshot.clubName} (${nextSnapshot.matches.length} matches, ${nextSnapshot.players.length} players, ${nextSnapshot.standings.length} standings)`,
        changedFields: ['profile', 'matches', 'players', 'teams', 'standings'],
      },
    ];
  }

  const events: LinkedClubUpdateEvent[] = [];

  if (
    prev.clubName !== nextSnapshot.clubName ||
    prev.description !== nextSnapshot.description ||
    prev.season !== nextSnapshot.season ||
    prev.logoUrl !== nextSnapshot.logoUrl
  ) {
    events.push({
      id: `upd_${crypto.randomBytes(5).toString('hex')}`,
      timestamp,
      category: 'PROFILE',
      summary: `Club profile metadata updated from source (${nextSnapshot.clubName})`,
      changedFields: ['clubName', 'description', 'season', 'logoUrl'],
    });
  }

  if (JSON.stringify(prev.matches) !== JSON.stringify(nextSnapshot.matches)) {
    const prevMap = new Map(prev.matches.map((m) => [m.id, m]));
    const changedTitles: string[] = [];
    for (const m of nextSnapshot.matches) {
      const old = prevMap.get(m.id);
      if (!old || JSON.stringify(old) !== JSON.stringify(m)) {
        changedTitles.push(`${m.teamA} vs ${m.teamB}${m.scoreA ? ` (${m.scoreA})` : ''}`);
      }
    }
    const detail = changedTitles.length > 0 ? `: ${changedTitles.slice(0, 2).join(' · ')}` : '';
    events.push({
      id: `upd_${crypto.randomBytes(5).toString('hex')}`,
      timestamp,
      category: 'MATCHES',
      summary: `Matches updated (${nextSnapshot.matches.length} total${detail})`,
      changedFields: ['matches'],
    });
  }

  if (JSON.stringify(prev.players) !== JSON.stringify(nextSnapshot.players)) {
    const delta = nextSnapshot.players.length - prev.players.length;
    const deltaNote = delta > 0 ? ` (+${delta} added)` : delta < 0 ? ` (${delta} removed)` : ' (stats/roster modified)';
    events.push({
      id: `upd_${crypto.randomBytes(5).toString('hex')}`,
      timestamp,
      category: 'PLAYERS',
      summary: `Squad & player records updated — ${nextSnapshot.players.length} players${deltaNote}`,
      changedFields: ['players'],
    });
  }

  if (JSON.stringify(prev.standings) !== JSON.stringify(nextSnapshot.standings)) {
    events.push({
      id: `upd_${crypto.randomBytes(5).toString('hex')}`,
      timestamp,
      category: 'STANDINGS',
      summary: `Standings table updated (${nextSnapshot.standings.length} ranked teams)`,
      changedFields: ['standings'],
    });
  }

  if (JSON.stringify(prev.teams) !== JSON.stringify(nextSnapshot.teams)) {
    events.push({
      id: `upd_${crypto.randomBytes(5).toString('hex')}`,
      timestamp,
      category: 'TEAMS',
      summary: `Registered teams updated (${nextSnapshot.teams.length} teams)`,
      changedFields: ['teams'],
    });
  }

  return events;
}

function isAuthOrBotGate(finalUrl: URL, html: string): string | null {
  const host = finalUrl.hostname.toLowerCase();
  if (
    host.includes('accounts.google.com') ||
    host.includes('login.microsoftonline.com') ||
    host.includes('auth0.com')
  ) {
    return 'The source club URL redirected to a sign-in page. Enable public sharing or paste a public club link/JSON feed.';
  }
  const lowerHtml = html.slice(0, 6000).toLowerCase();
  if (
    lowerHtml.includes('<title>just a moment...</title>') ||
    lowerHtml.includes('cf-browser-verification') ||
    lowerHtml.includes('enable javascript and cookies to continue')
  ) {
    return 'The external website blocked automated sync behind a bot-protection check.';
  }
  if (
    /<title>\s*(sign in|log in|login|access denied|unauthorized)/i.test(lowerHtml) &&
    !/cricket|club|match|team/i.test(lowerHtml)
  ) {
    return 'The source URL returned a login screen instead of public club records.';
  }
  return null;
}

async function fetchExternalResource(
  targetUrl: string,
  etag?: string,
  lastModified?: string,
  timeoutMs = FETCH_TIMEOUT_MS,
  maxBytes = MAX_RESPONSE_BYTES
): Promise<{
  notModified: boolean;
  statusCode: number;
  contentType: string;
  bodyText: string;
  finalUrl: URL;
  etag?: string;
  lastModified?: string;
  latencyMs: number;
}> {
  const start = Date.now();
  let currentUrl = targetUrl;
  let cookieJar = '';

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const urlCheck = validateExternalClubUrl(currentUrl);
    if (!urlCheck.valid || !urlCheck.parsedUrl) {
      throw new Error(urlCheck.reason || 'External URL failed security validation.');
    }

    // Safe local bypass ONLY for verified self-hosted CricSphere board/public endpoints
    // (avoids hitting Cloud Run IAP redirect when copying links from this same app instance)
    let actualFetchTarget = urlCheck.parsedUrl.href;
    if (
      isKnownSelfHost(urlCheck.parsedUrl.hostname) &&
      /^\/api\/(?:boards|matches|players|teams|tournaments)/.test(urlCheck.parsedUrl.pathname)
    ) {
      const localPort = process.env.PORT || '3000';
      actualFetchTarget = `http://127.0.0.1:${localPort}${urlCheck.parsedUrl.pathname}${urlCheck.parsedUrl.search}`;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const headers: Record<string, string> = {
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'application/json, text/html, application/xhtml+xml, */*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      };
      if (etag) headers['If-None-Match'] = etag;
      if (lastModified) headers['If-Modified-Since'] = lastModified;
      if (cookieJar) headers.Cookie = cookieJar;

      const response = await fetch(actualFetchTarget, {
        method: 'GET',
        headers,
        redirect: 'manual',
        signal: controller.signal,
      });

      const setCookie = response.headers.get('set-cookie');
      if (setCookie) {
        const kv = setCookie.split(';')[0]?.trim();
        if (kv) cookieJar = cookieJar ? `${cookieJar}; ${kv}` : kv;
      }

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          throw new Error(`Upstream redirected (${response.status}) without Location header.`);
        }
        const nextUrl = new URL(location, urlCheck.parsedUrl);
        if (
          nextUrl.hostname.toLowerCase().includes('accounts.google.com') ||
          nextUrl.hostname.toLowerCase().includes('login.microsoftonline.com')
        ) {
          // If this was a self-host share URL redirecting to IAP on HTML, let caller fall back cleanly
          return {
            notModified: false,
            statusCode: 401,
            contentType: 'text/html',
            bodyText: '<title>Sign in</title>',
            finalUrl: nextUrl,
            latencyMs: Date.now() - start,
          };
        }
        currentUrl = nextUrl.href;
        continue;
      }

      if (response.status === 304) {
        return {
          notModified: true,
          statusCode: 304,
          contentType: response.headers.get('content-type') || '',
          bodyText: '',
          finalUrl: urlCheck.parsedUrl,
          etag: response.headers.get('etag') || etag,
          lastModified: response.headers.get('last-modified') || lastModified,
          latencyMs: Date.now() - start,
        };
      }

      if (!response.ok) {
        throw new Error(`Source URL returned HTTP ${response.status} (${response.statusText || 'Error'})`);
      }

      const reader = response.body?.getReader();
      let bodyText = '';
      if (reader) {
        const chunks: Uint8Array[] = [];
        let totalBytes = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            totalBytes += value.byteLength;
            if (totalBytes > maxBytes) {
              await reader.cancel().catch(() => {});
              break;
            }
            chunks.push(value);
          }
        }
        bodyText = Buffer.concat(chunks).toString('utf-8');
      } else {
        bodyText = (await response.text()).slice(0, maxBytes);
      }

      return {
        notModified: false,
        statusCode: response.status,
        contentType: (response.headers.get('content-type') || '').toLowerCase(),
        bodyText,
        finalUrl: urlCheck.parsedUrl,
        etag: response.headers.get('etag') || undefined,
        lastModified: response.headers.get('last-modified') || undefined,
        latencyMs: Date.now() - start,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error('Too many redirects while fetching external club URL.');
}

function parseSnapshotFromResponse(
  bodyText: string,
  contentType: string,
  finalUrl: URL,
  platformHint: LinkedClubSourcePlatform
): ExtractedClubSnapshot {
  const trimmed = bodyText.trim();
  const looksLikeJson =
    contentType.includes('application/json') ||
    contentType.includes('+json') ||
    trimmed.startsWith('{') ||
    trimmed.startsWith('[');

  if (looksLikeJson) {
    try {
      const parsed = JSON.parse(trimmed);
      const snap = extractFromJsonPayload(parsed, finalUrl);
      if (platformHint === 'CRICSPHERE_REMOTE') {
        snap.platform = 'CRICSPHERE_REMOTE';
      }
      return snap;
    } catch {
      // Fall through to HTML parser
    }
  }

  return extractFromHtmlDocument(bodyText, finalUrl);
}

function mergeSnapshots(primary: ExtractedClubSnapshot, secondary: ExtractedClubSnapshot): ExtractedClubSnapshot {
  return {
    ...primary,
    clubName:
      primary.clubName && !primary.clubName.includes('.')
        ? primary.clubName
        : secondary.clubName || primary.clubName,
    shortName: primary.shortName || secondary.shortName,
    city: primary.city || secondary.city,
    country: primary.country || secondary.country,
    season: primary.season || secondary.season,
    affiliation: primary.affiliation || secondary.affiliation,
    description: primary.description || secondary.description,
    logoUrl: primary.logoUrl || secondary.logoUrl,
    externalClubId: primary.externalClubId || secondary.externalClubId,
    matches: dedupeMatches([...primary.matches, ...secondary.matches]).slice(0, 150),
    players: dedupePlayers([...primary.players, ...secondary.players]).slice(0, 300),
    teams: dedupeTeams([...primary.teams, ...secondary.teams]).slice(0, 100),
    standings: dedupeStandings([...primary.standings, ...secondary.standings]).slice(0, 80),
    sourceHighlights: Array.from(
      new Set([...(primary.sourceHighlights || []), ...(secondary.sourceHighlights || [])])
    ).slice(0, 8),
  };
}

function discoverCandidateSubUrls(html: string, sourceUrl: URL, finalUrl: URL, platform: LinkedClubSourcePlatform): {
  subUrls: string[];
  bundleUrls: string[];
  isSpaShell: boolean;
} {
  const candidates = new Set<string>();
  const bundleUrls: string[] = [];

  const isSpaShell =
    /<div[^>]*id=["'](?:root|app|__next)["'][^>]*>\s*<\/div>/i.test(html) ||
    stripTags(html).length < 220;

  // 1. High-signal same-origin HTML anchor links (avoid global portal index pages on team detail URLs)
  const isSpecificTeamPage = /\/(?:team-details|club-profile|clubs?|teams?)\/[^/]+/i.test(finalUrl.pathname);
  const anchorRegex = /<a[^>]+href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let am: RegExpExecArray | null;
  while ((am = anchorRegex.exec(html)) !== null && candidates.size < 14) {
    const rawHref = am[1].trim();
    const linkText = stripTags(am[2]).toLowerCase();
    if (!rawHref || rawHref.startsWith('javascript:') || rawHref.startsWith('mailto:')) continue;
    if (isSpecificTeamPage && /^\/?(?:match-central|teams|matches|live-scores|home|tournaments)\/?$/i.test(rawHref)) {
      continue;
    }
    if (/match|fixture|result|player|squad|roster|team|standing|points|table|leaderboard/i.test(`${rawHref} ${linkText}`)) {
      const abs = resolveMaybeRelativeUrl(rawHref, finalUrl);
      if (abs && new URL(abs).origin === finalUrl.origin && abs !== finalUrl.href) {
        candidates.add(abs);
      }
    }
  }

  // 2. Platform-specific sibling endpoints (CricClubs, Play-Cricket, CricSphere)
  const clubId = sourceUrl.searchParams.get('clubId') ||
    (sourceUrl.pathname.match(/\/clubs?\/([a-zA-Z0-9_-]{1,80})/i) || [])[1];
  const teamId = sourceUrl.searchParams.get('teamId') ||
    (sourceUrl.pathname.match(/\/teams?\/([a-zA-Z0-9_-]{1,80})/i) || [])[1];
  const tournamentId = sourceUrl.searchParams.get('tournamentId') ||
    (sourceUrl.pathname.match(/\/tournaments?\/([a-zA-Z0-9_-]{1,80})/i) || [])[1];

  if (platform === 'CRICCLUBS' && clubId) {
    const baseDir = finalUrl.href.replace(/\/[^/]*$/, '/');
    for (const page of [
      `viewMatches.do?clubId=${encodeURIComponent(clubId)}`,
      `listMatches.do?clubId=${encodeURIComponent(clubId)}`,
      `viewPlayers.do?clubId=${encodeURIComponent(clubId)}`,
      `viewTeams.do?clubId=${encodeURIComponent(clubId)}`,
      `pointsTable.do?clubId=${encodeURIComponent(clubId)}`,
    ]) {
      const abs = resolveMaybeRelativeUrl(page, new URL(baseDir));
      if (abs) candidates.add(abs);
    }
  }

  if (platform === 'PLAY_CRICKET') {
    for (const p of ['/website/results', '/website/fixtures', '/website/tables', '/website/player_stats']) {
      candidates.add(`${finalUrl.origin}${p}`);
    }
  }

  if (clubId) {
    candidates.add(`${finalUrl.origin}/api/clubs/${encodeURIComponent(clubId)}`);
    candidates.add(`${finalUrl.origin}/api/clubs/${encodeURIComponent(clubId)}/public`);
    candidates.add(`${finalUrl.origin}/api/boards/${encodeURIComponent(clubId)}/public`);
  }
  if (teamId) {
    candidates.add(`${finalUrl.origin}/api/teams/${encodeURIComponent(teamId)}`);
    candidates.add(`${finalUrl.origin}/api/teams`);
  }
  if (tournamentId) {
    candidates.add(`${finalUrl.origin}/api/tournaments/${encodeURIComponent(tournamentId)}`);
  }

  // 3. Inline script / HTML API endpoint hints (/api/...)
  const inlineApiRegex = /["'](\/api\/[a-zA-Z0-9_/?=&-]{2,90})["']/g;
  let im: RegExpExecArray | null;
  while ((im = inlineApiRegex.exec(html)) !== null && candidates.size < 18) {
    const p = im[1];
    if (!/login|auth|logout|admin|token|otp|delete/i.test(p)) {
      candidates.add(`${finalUrl.origin}${p}`);
    }
  }

  // 4. Generic public cricket API paths when facing a client-side SPA shell
  if (isSpaShell || candidates.size === 0) {
    for (const p of ['/api/clubs', '/api/boards', '/api/teams', '/api/matches', '/api/players', '/api/tournaments']) {
      candidates.add(`${finalUrl.origin}${p}`);
    }
  }

  // 5. Same-origin module script bundles to inspect if SPA shell still returns 0 records
  const scriptSrcRegex = /<script[^>]+src\s*=\s*["']([^"']+\.js(?:\?[^"']*)?)["']/gi;
  let sm: RegExpExecArray | null;
  while ((sm = scriptSrcRegex.exec(html)) !== null && bundleUrls.length < 2) {
    const abs = resolveMaybeRelativeUrl(sm[1], finalUrl);
    if (abs && new URL(abs).origin === finalUrl.origin) {
      bundleUrls.push(abs);
    }
  }

  return {
    subUrls: Array.from(candidates).slice(0, 6),
    bundleUrls,
    isSpaShell,
  };
}

function decodeRscFlightStream(html: string): string {
  const re = /self\.__next_f\.push\(\[\s*\d+\s*,\s*"([\s\S]*?)"\s*\]\)/g;
  const parts: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    try {
      parts.push(JSON.parse(`"${m[1]}"`));
    } catch {
      // skip malformed chunk
    }
  }
  return parts.join('');
}

function extractJsonValueByNeedle(source: string, needle: string, offsetFromNeedle = 0): any | null {
  const idx = source.indexOf(needle);
  if (idx < 0) return null;
  const start = idx + offsetFromNeedle;
  const raw = extractBalancedJsonObject(source, start);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function formatCrickslabInnings(innings: any): string | undefined {
  if (!Array.isArray(innings) || innings.length === 0) return undefined;
  const parts = innings
    .map((inn: any) => {
      const runs = cleanNum(inn?.totalRuns);
      const wkts = cleanNum(inn?.totalWickets);
      const ov = cleanStr(inn?.totalOvers, 16);
      if (runs === undefined && wkts === undefined) return '';
      const wktPart = wkts !== undefined ? `/${wkts}` : '';
      const ovPart = ov ? ` (${ov} ov)` : '';
      return `${runs ?? 0}${wktPart}${ovPart}`;
    })
    .filter(Boolean);
  return parts.length > 0 ? parts.join(' & ') : undefined;
}

function mapCrickslabMatch(item: any, baseUrl: URL): LinkedClubMatchRecord | null {
  if (!item || typeof item !== 'object') return null;
  const teamA = cleanStr(item?.firstTeam?.title, 120);
  const teamB = cleanStr(item?.secondTeam?.title, 120);
  if (!teamA && !teamB) return null;

  const scoreA = formatCrickslabInnings(item?.firstTeam?.innings);
  const scoreB = formatCrickslabInnings(item?.secondTeam?.innings);
  const statusTitle = cleanStr(item?.status?.title || item?.status?.displayTitle, 40) || '';
  let status: LinkedClubMatchRecord['status'] = 'Unknown';
  if (/live|progress|toss|innings/i.test(statusTitle)) status = 'Live';
  else if (/complete|result|finish|abandon|tie|draw/i.test(statusTitle)) status = 'Completed';
  else if (/upcoming|schedul|fixture/i.test(statusTitle)) status = 'Fixture';
  else status = normalizeMatchStatus(statusTitle || item?.result?.line);

  const resultLine = cleanStr(item?.result?.line || item?.matchResult?.description, 180);
  const formatName =
    cleanStr(item?.matchFormat?.name || item?.firstTeam?.innings?.[0]?.inningType?.name, 40) ||
    cleanStr(item?.match_type, 40);
  const compTitle = cleanStr(item?.competition?.title || item?.competition?.name, 140);
  const venue = cleanStr(item?.ground?.title || item?.location, 140);
  const dateText = cleanStr(item?.scheduledDateTime || item?.scheduledDate || item?.starts_at, 80);
  const tossText = cleanStr(item?.toss, 160);
  const pomName = cleanStr(item?.manOfTheMatch?.name, 100);
  const pomSummary = Array.isArray(item?.manOfTheMatch?.performanceSummary)
    ? item.manOfTheMatch.performanceSummary
        .map((s: any) => (s?.key && s?.value ? `${s.key}: ${String(s.value).replace(/\s+/g, ' ').trim()}` : ''))
        .filter(Boolean)
        .join(' · ')
    : undefined;

  return {
    id: cleanStr(item.id, 60) || `m_${teamA}_${teamB}`,
    title: `${teamA || 'Team A'} vs ${teamB || 'Team B'}`,
    format: formatName,
    status,
    teamA: teamA || 'Team A',
    teamB: teamB || 'Team B',
    scoreA,
    scoreB,
    resultText: resultLine,
    venue,
    dateText,
    competition: compTitle,
    tossText,
    playerOfMatch: pomName,
    playerOfMatchSummary: cleanStr(pomSummary, 220),
    externalUrl: resolveMaybeRelativeUrl(item?.summary_view_url || item?.report_view_url, baseUrl),
  };
}

function buildCrickslabTeamSnapshotFromPages(params: {
  teamId: string;
  teamSlug: string;
  originUrl: URL;
  overviewHtml?: string;
  matchesHtml?: string;
  playersHtml?: string;
  leaderboardHtml?: string;
  fallbackHtml?: string;
}): ExtractedClubSnapshot | null {
  const streams = [
    params.overviewHtml ? decodeRscFlightStream(params.overviewHtml) : '',
    params.matchesHtml ? decodeRscFlightStream(params.matchesHtml) : '',
    params.playersHtml ? decodeRscFlightStream(params.playersHtml) : '',
    params.leaderboardHtml ? decodeRscFlightStream(params.leaderboardHtml) : '',
    params.fallbackHtml ? decodeRscFlightStream(params.fallbackHtml) : '',
  ].filter(Boolean);

  if (streams.length === 0) return null;

  let teamDetail: any = null;
  for (const st of streams) {
    const found = extractJsonValueByNeedle(st, '"teamDetailResponse":{', '"teamDetailResponse":'.length);
    if (found && (found.title || found.displayTitle)) {
      teamDetail = found;
      break;
    }
  }

  if (!teamDetail) return null;

  const clubName = cleanStr(teamDetail.displayTitle || teamDetail.title, 120) || params.teamSlug.replace(/-/g, ' ');
  const pinLoc = teamDetail.pinLocation || {};
  const city = cleanStr(pinLoc.fullText || teamDetail.location || pinLoc.city, 120);
  let country = cleanStr(pinLoc.country || teamDetail.country, 60);
  const logoUrl = resolveMaybeRelativeUrl(teamDetail.logo, params.originUrl);
  const bannerUrl = resolveMaybeRelativeUrl(teamDetail.banner, params.originUrl);

  const rawStats = teamDetail.stats || {};
  const teamStats: LinkedClubTeamSummaryStats = {
    totalMatches: cleanNum(rawStats.totalMatches ?? rawStats.matchPlayed),
    totalWin: cleanNum(rawStats.totalWin),
    totalLose: cleanNum(rawStats.totalLose),
    totalDraws: cleanNum(rawStats.totalDraws),
    totalTie: cleanNum(rawStats.totalTie),
    totalNoResult: cleanNum(rawStats.totalNoResult),
    totalRuns: cleanNum(rawStats.totalRuns),
    playerCount: cleanNum(teamDetail.playerCount),
    followerCount: cleanNum(teamDetail.followerCount),
    visitCount: cleanNum(teamDetail.visitCount),
  };

  // Extract matches from /matches (preferred) or /overview teamsMatch
  let rawMatches: any[] = [];
  let matchesTotalFromMeta: number | undefined;
  const matchesStream = params.matchesHtml ? decodeRscFlightStream(params.matchesHtml) : '';
  if (matchesStream) {
    const matchesObj = extractJsonValueByNeedle(matchesStream, `{"teamId":"${params.teamId}","initialData":[`);
    if (matchesObj && Array.isArray(matchesObj.initialData)) {
      rawMatches = matchesObj.initialData;
      matchesTotalFromMeta = cleanNum(matchesObj?.initialMeta?.total);
    }
  }
  if (rawMatches.length === 0 && params.overviewHtml) {
    const ovStream = decodeRscFlightStream(params.overviewHtml);
    const arr = extractJsonValueByNeedle(ovStream, '"teamsMatch":[', '"teamsMatch":'.length);
    if (Array.isArray(arr)) {
      rawMatches = arr;
    }
  }
  const matches = dedupeMatches(
    rawMatches.map((m) => mapCrickslabMatch(m, params.originUrl)).filter(Boolean) as LinkedClubMatchRecord[]
  ).slice(0, 150);

  if (matchesTotalFromMeta !== undefined) {
    teamStats.matchesShown = matches.length;
    teamStats.totalMatches = teamStats.totalMatches ?? matchesTotalFromMeta;
  }

  // Build metadata enrichment lookup from /players + match Man of the Match objects
  const metaById = new Map<string, any>();
  const metaByName = new Map<string, any>();
  const playersStream = params.playersHtml ? decodeRscFlightStream(params.playersHtml) : '';
  if (playersStream) {
    const pObj = extractJsonValueByNeedle(playersStream, `{"teamId":"${params.teamId}","initialData":{"data":[`);
    if (pObj && Array.isArray(pObj?.initialData?.data)) {
      for (const p of pObj.initialData.data) {
        if (!p || typeof p !== 'object') continue;
        if (p.id !== undefined) metaById.set(String(p.id), p);
        if (p.name) metaByName.set(String(p.name).trim().toLowerCase(), p);
        if (!country && p?.country?.name) {
          country = cleanStr(p.country.name, 60);
        }
      }
    }
  }
  for (const m of rawMatches) {
    const motm = m?.manOfTheMatch;
    if (!motm || typeof motm !== 'object') continue;
    const keyName = String(motm.name || '').trim().toLowerCase();
    const enrich = {
      playerType: motm.playerType,
      isWicketKeeper: motm.isWicketKeeper,
      photo: motm.avatar,
    };
    if (motm.id !== undefined && !metaById.has(String(motm.id))) metaById.set(String(motm.id), enrich);
    if (keyName && !metaByName.has(keyName)) metaByName.set(keyName, enrich);
  }

  // Extract ALL players from /leaderboard (preferred) or /overview teamTopPlayers
  let rawLeaderboard: any[] = [];
  const lbStream = params.leaderboardHtml ? decodeRscFlightStream(params.leaderboardHtml) : '';
  if (lbStream) {
    const lbObj = extractJsonValueByNeedle(lbStream, '{"data":[{"id":');
    if (lbObj && Array.isArray(lbObj.data)) {
      rawLeaderboard = lbObj.data;
    }
  }
  if (rawLeaderboard.length === 0 && params.overviewHtml) {
    const ovStream = decodeRscFlightStream(params.overviewHtml);
    const tpArr = extractJsonValueByNeedle(ovStream, '"teamTopPlayers":[', '"teamTopPlayers":'.length);
    if (Array.isArray(tpArr)) {
      rawLeaderboard = tpArr;
    }
  }

  const players: LinkedClubPlayerRecord[] = rawLeaderboard
    .map((item: any, idx: number): LinkedClubPlayerRecord | null => {
      const name = cleanStr(item?.name, 100);
      if (!name) return null;
      const meta =
        (item?.id !== undefined ? metaById.get(String(item.id)) : undefined) ||
        metaByName.get(name.toLowerCase()) ||
        {};
      const bat = item?.summary?.battingSummary?.[0] || {};
      const bowl = item?.summary?.bowlingSummary?.[0] || {};
      const batMat = cleanNum(bat.matchesCount) ?? 0;
      const bowlMat = cleanNum(bowl.matchesCount) ?? 0;
      const matCount = Math.max(batMat, bowlMat);
      const runs = cleanNum(bat.totalRuns);
      const wkts = cleanNum(bowl.totalWickets);
      const hsRaw = bat.highestRuns !== null && bat.highestRuns !== undefined ? String(bat.highestRuns) : undefined;
      const bbiRaw = bowl.bestBowlingInnings && bowl.bestBowlingInnings !== 0 && bowl.bestBowlingInnings !== '0'
        ? cleanStr(bowl.bestBowlingInnings, 24)
        : undefined;
      const batStyleRaw = cleanStr(meta?.battingType?.name, 50);
      const bowlStyleRaw = cleanStr(meta?.bowlingType?.name, 50);
      const roleTitle = cleanStr(meta?.playerType?.title, 60);

      return {
        id: cleanStr(item.id, 60) || `p_${idx + 1}`,
        name,
        role: roleTitle,
        teamName: clubName,
        battingStyle: batStyleRaw && batStyleRaw !== 'NA' && batStyleRaw !== 'N/A' ? batStyleRaw : undefined,
        bowlingStyle: bowlStyleRaw && bowlStyleRaw !== 'NA' && bowlStyleRaw !== 'N/A' ? bowlStyleRaw : undefined,
        matches: matCount > 0 ? matCount : 0,
        innings: cleanNum(bat.inningsCount),
        notOuts: cleanNum(bat.notOutCount),
        runs,
        ballsFaced: cleanNum(bat.deliveries),
        fours: cleanNum(bat.fours),
        sixes: cleanNum(bat.sixes),
        fifties: cleanNum(bat.fifties),
        hundreds: cleanNum(bat.hundreds),
        wickets: wkts,
        overs: cleanStr(bowl.totalOvers, 20),
        maidens: cleanNum(bowl.totalMaidens),
        runsConceded: cleanNum(bowl.totalRuns),
        average: cleanNum(bat.battingAverage ?? bat.averageRuns),
        strikeRate: cleanNum(bat.strikeRate),
        bowlingAverage: cleanNum(bowl.bowlingAverage),
        bowlingStrikeRate: cleanNum(bowl.strikeRate),
        economy: cleanNum(bowl.economyRate),
        highScore: hsRaw,
        bestBowling: bbiRaw,
        twoPlusWickets: cleanNum(bowl.twoAndMoreWickets),
        fivePlusWickets: cleanNum(bowl.fiveAndMoreWickets),
        isWicketKeeper: Boolean(meta?.isWicketKeeper),
        jerseyNumber: cleanStr(item?.jersey_number ?? meta?.jersey_number, 12),
        city: cleanStr(meta?.city?.name, 60),
        country: cleanStr(meta?.country?.name, 60),
        photoUrl: resolveMaybeRelativeUrl(item?.photo || meta?.photo, params.originUrl),
      };
    })
    .filter(Boolean) as LinkedClubPlayerRecord[];

  // Sort active performers first (by runs desc, then wickets desc), then squad members alphabetically
  players.sort((a, b) => {
    const scoreA = (a.runs || 0) + (a.wickets || 0) * 20;
    const scoreB = (b.runs || 0) + (b.wickets || 0) * 20;
    if (scoreB !== scoreA) return scoreB - scoreA;
    if ((b.matches || 0) !== (a.matches || 0)) return (b.matches || 0) - (a.matches || 0);
    return a.name.localeCompare(b.name);
  });

  // Extract primary competition / season cleanly from latest match
  const latestCompetition = matches.find((m) => m.competition)?.competition;
  const seasonMatch = latestCompetition?.match(/20\d{2}(?:-\d{2,4})?/);
  const season = seasonMatch ? seasonMatch[0] : undefined;

  // Club's own team initials from matches if present
  let shortName: string | undefined;
  for (const m of rawMatches) {
    if (String(m?.firstTeam?.id) === String(params.teamId) && m?.firstTeam?.initials) {
      shortName = cleanStr(m.firstTeam.initials, 16);
      break;
    }
    if (String(m?.secondTeam?.id) === String(params.teamId) && m?.secondTeam?.initials) {
      shortName = cleanStr(m.secondTeam.initials, 16);
      break;
    }
  }

  const teams: LinkedClubTeamRecord[] = [
    {
      id: String(params.teamId),
      name: clubName,
      shortName,
      division: latestCompetition,
      playersCount: teamStats.playerCount ?? players.length,
      logoUrl,
    },
  ];

  // Build factual highlights strictly from verified club records
  const highlights: string[] = [];
  if (teamStats.totalMatches !== undefined) {
    highlights.push(
      `Official Record: ${teamStats.totalMatches} Matches · ${teamStats.totalWin ?? 0} Wins · ${teamStats.totalLose ?? 0} Losses · ${teamStats.totalRuns ?? 0} Total Runs`
    );
  }
  if (city) {
    highlights.push(`Home Region: ${[city, country].filter(Boolean).join(', ')}`);
  }
  if (latestCompetition) {
    highlights.push(`Latest Competition: ${latestCompetition}`);
  }
  const topBatter = players.find((p) => (p.runs || 0) > 0);
  if (topBatter) {
    highlights.push(
      `Top Run Scorer: ${topBatter.name} (${topBatter.runs} runs in ${topBatter.matches || 0} matches, HS ${topBatter.highScore || '—'}, Avg ${topBatter.average ?? '—'})`
    );
  }
  const topBowler = [...players].sort((a, b) => (b.wickets || 0) - (a.wickets || 0))[0];
  if (topBowler && (topBowler.wickets || 0) > 0) {
    highlights.push(
      `Top Wicket Taker: ${topBowler.name} (${topBowler.wickets} wkts in ${topBowler.overs || '—'} ov, Econ ${topBowler.economy ?? '—'})`
    );
  }
  if (matchesTotalFromMeta && matchesTotalFromMeta > matches.length) {
    highlights.push(
      `Public match feed publishes the latest ${matches.length} of ${matchesTotalFromMeta} total matches.`
    );
  }

  const descriptionParts: string[] = [];
  if (city) descriptionParts.push(`Based in ${[city, country].filter(Boolean).join(', ')}.`);
  if (teamStats.totalMatches !== undefined) {
    descriptionParts.push(
      `Played ${teamStats.totalMatches} matches (${teamStats.totalWin ?? 0}W, ${teamStats.totalLose ?? 0}L, ${teamStats.totalRuns ?? 0} runs) with a squad of ${teamStats.playerCount ?? players.length} players.`
    );
  }

  return {
    platform: 'EXTERNAL_WEB',
    clubName,
    shortName,
    city,
    country,
    season,
    affiliation: latestCompetition,
    description: descriptionParts.join(' ') || undefined,
    logoUrl,
    bannerUrl,
    externalClubId: String(params.teamId),
    teamStats,
    matches,
    players: players.slice(0, 300),
    teams,
    standings: [],
    sourceHighlights: highlights.slice(0, 8),
    diagnosticHint: null,
  };
}

interface CompiledFieldingEntry {
  id?: string;
  name: string;
  catches: number;
  caughtBehind: number;
  stumpings: number;
  runOuts: number;
  totalDismissals: number;
}

function extractFieldingStatsFromMatchSummaries(params: {
  teamId: string;
  summaryHtmlList: string[];
}): { byId: Map<string, CompiledFieldingEntry>; byName: Map<string, CompiledFieldingEntry>; compiledMatches: number } {
  const byId = new Map<string, CompiledFieldingEntry>();
  const byName = new Map<string, CompiledFieldingEntry>();
  let compiledMatches = 0;

  for (const html of params.summaryHtmlList) {
    if (!html) continue;
    const stream = decodeRscFlightStream(html);
    if (!stream) continue;
    const inningsArr = extractJsonValueByNeedle(stream, '"data":[{"inningId":', '"data":'.length);
    if (!Array.isArray(inningsArr) || inningsArr.length === 0) continue;

    let sawOpponentInning = false;
    for (const inn of inningsArr) {
      const battingTeam = inn?.battingTeam;
      if (!battingTeam || !Array.isArray(battingTeam.battingSummary)) continue;
      // Only count dismissals taken while the target team is fielding
      if (String(battingTeam.teamId) === String(params.teamId)) continue;
      sawOpponentInning = true;

      for (const batter of battingTeam.battingSummary) {
        const dismissal = batter?.dismissal;
        if (!dismissal || typeof dismissal !== 'object') continue;
        const kind = String(dismissal.kind || '').toLowerCase();
        const fielder = dismissal.fielder;
        if (!fielder || !fielder.name) continue;
        const fielderName = cleanStr(
          typeof fielder.name === 'string' ? fielder.name : fielder.name.full || fielder.name.short,
          100
        );
        if (!fielderName) continue;

        const fielderId = fielder.id !== undefined && fielder.id !== null ? String(fielder.id) : undefined;
        const nameKey = fielderName.toLowerCase();

        let entry = (fielderId ? byId.get(fielderId) : undefined) || byName.get(nameKey);
        if (!entry) {
          entry = {
            id: fielderId,
            name: fielderName,
            catches: 0,
            caughtBehind: 0,
            stumpings: 0,
            runOuts: 0,
            totalDismissals: 0,
          };
          if (fielderId) byId.set(fielderId, entry);
          byName.set(nameKey, entry);
        }

        if (kind === 'caught' || kind === 'caught_and_bowled' || kind === 'caught_behind') {
          entry.catches += 1;
          if (kind === 'caught_behind') entry.caughtBehind += 1;
          entry.totalDismissals += 1;
        } else if (kind === 'stumped') {
          entry.stumpings += 1;
          entry.totalDismissals += 1;
        } else if (kind === 'run_out' || kind === 'runout') {
          entry.runOuts += 1;
          entry.totalDismissals += 1;
        }
      }
    }

    if (sawOpponentInning) {
      compiledMatches += 1;
    }
  }

  return { byId, byName, compiledMatches };
}

async function fetchDeepClubSnapshot(params: {
  sourceUrl: URL;
  resolvedFetchUrl: string;
  platformHint: LinkedClubSourcePlatform;
  etag?: string;
  lastModified?: string;
}): Promise<{
  notModified: boolean;
  snapshot?: ExtractedClubSnapshot;
  etag?: string;
  lastModified?: string;
  latencyMs: number;
}> {
  const primary = await fetchExternalResource(params.resolvedFetchUrl, params.etag, params.lastModified);
  if (primary.notModified) {
    return {
      notModified: true,
      etag: primary.etag,
      lastModified: primary.lastModified,
      latencyMs: primary.latencyMs,
    };
  }

  // Dedicated high-accuracy RSC team extractor for Next.js team-details routes
  // (e.g. OneLink redirects -> /match-central/team-details/{id}/{slug}/...)
  const teamDetailsMatch = primary.finalUrl.pathname.match(
    /^\/match-central\/team-details\/(\d+)\/([^/?#]+)/i
  );
  if (teamDetailsMatch && primary.statusCode === 200) {
    const teamId = teamDetailsMatch[1];
    const teamSlug = teamDetailsMatch[2];
    const teamBase = `${primary.finalUrl.origin}/match-central/team-details/${teamId}/${teamSlug}`;
    const isCurrent = (suffix: string) =>
      primary.finalUrl.pathname.toLowerCase().endsWith(`/${suffix}`);

    const [ovRes, matchRes, plyRes, lbRes] = await Promise.allSettled([
      isCurrent('overview')
        ? Promise.resolve(primary)
        : fetchExternalResource(`${teamBase}/overview`, undefined, undefined, SUB_FETCH_TIMEOUT_MS, MAX_RESPONSE_BYTES),
      isCurrent('matches')
        ? Promise.resolve(primary)
        : fetchExternalResource(`${teamBase}/matches`, undefined, undefined, SUB_FETCH_TIMEOUT_MS, MAX_RESPONSE_BYTES),
      isCurrent('players')
        ? Promise.resolve(primary)
        : fetchExternalResource(`${teamBase}/players`, undefined, undefined, SUB_FETCH_TIMEOUT_MS, MAX_RESPONSE_BYTES),
      isCurrent('leaderboard')
        ? Promise.resolve(primary)
        : fetchExternalResource(`${teamBase}/leaderboard`, undefined, undefined, SUB_FETCH_TIMEOUT_MS, MAX_RESPONSE_BYTES),
    ]);

    const readOkHtml = (res: PromiseSettledResult<any>) =>
      res.status === 'fulfilled' && res.value?.statusCode === 200 ? String(res.value.bodyText || '') : undefined;

    const structuredSnapshot = buildCrickslabTeamSnapshotFromPages({
      teamId,
      teamSlug,
      originUrl: primary.finalUrl,
      overviewHtml: readOkHtml(ovRes),
      matchesHtml: readOkHtml(matchRes),
      playersHtml: readOkHtml(plyRes),
      leaderboardHtml: readOkHtml(lbRes),
      fallbackHtml: primary.bodyText,
    });

    if (structuredSnapshot) {
      // Compile real fielding stats (catches, caught behind, stumpings, run-outs)
      // from the team's publicly published match summary scorecards.
      const matchHtmlSource = readOkHtml(matchRes) || readOkHtml(ovRes) || '';
      const summaryUriSet = new Set<string>();
      if (matchHtmlSource) {
        const mStream = decodeRscFlightStream(matchHtmlSource);
        const uriMatches = mStream.match(/match-central\/matches\/summary\/[^"\\]+/g) || [];
        for (const u of uriMatches) {
          if (summaryUriSet.size >= 12) break;
          summaryUriSet.add(`${primary.finalUrl.origin}/${u}`);
        }
      }

      let extraPagesCount = 0;
      if (summaryUriSet.size > 0) {
        const summaryResults = await Promise.allSettled(
          Array.from(summaryUriSet).map((u) =>
            fetchExternalResource(u, undefined, undefined, SUB_FETCH_TIMEOUT_MS, MAX_RESPONSE_BYTES)
          )
        );
        const summaryHtmlList = summaryResults
          .map((r) => (r.status === 'fulfilled' && r.value?.statusCode === 200 ? String(r.value.bodyText || '') : ''))
          .filter(Boolean);
        extraPagesCount = summaryHtmlList.length;

        if (summaryHtmlList.length > 0) {
          const fielding = extractFieldingStatsFromMatchSummaries({
            teamId,
            summaryHtmlList,
          });
          if (fielding.compiledMatches > 0) {
            const matchedKeys = new Set<string>();
            for (const p of structuredSnapshot.players) {
              const f =
                fielding.byId.get(String(p.id)) ||
                fielding.byName.get(p.name.trim().toLowerCase());
              if (f) {
                p.catches = f.catches;
                p.caughtBehind = f.caughtBehind;
                p.stumpings = f.stumpings;
                p.runOuts = f.runOuts;
                p.totalDismissals = f.totalDismissals;
                if (f.id) matchedKeys.add(`id:${f.id}`);
                matchedKeys.add(`nm:${f.name.toLowerCase()}`);
              }
            }
            // Include any fielder present in match scorecards who wasn't in leaderboard page
            for (const f of fielding.byName.values()) {
              if ((f.id && matchedKeys.has(`id:${f.id}`)) || matchedKeys.has(`nm:${f.name.toLowerCase()}`)) continue;
              if (f.totalDismissals <= 0) continue;
              structuredSnapshot.players.push({
                id: f.id || `pf_${f.name.toLowerCase().replace(/\s+/g, '_')}`,
                name: f.name,
                teamName: structuredSnapshot.clubName,
                catches: f.catches,
                caughtBehind: f.caughtBehind,
                stumpings: f.stumpings,
                runOuts: f.runOuts,
                totalDismissals: f.totalDismissals,
              });
            }
            if (structuredSnapshot.teamStats) {
              structuredSnapshot.teamStats.fieldingMatchesCompiled = fielding.compiledMatches;
            }
            const topFielder = [...structuredSnapshot.players]
              .filter((p) => (p.catches || 0) > 0)
              .sort((a, b) => (b.catches || 0) - (a.catches || 0) || (b.totalDismissals || 0) - (a.totalDismissals || 0))[0];
            if (topFielder) {
              structuredSnapshot.sourceHighlights = [
                ...(structuredSnapshot.sourceHighlights || []).slice(0, 7),
                `Top Fielder (from ${fielding.compiledMatches} scorecards): ${topFielder.name} (${topFielder.catches} catches, ${topFielder.stumpings ?? 0} st, ${topFielder.runOuts ?? 0} RO)`,
              ];
            }
          }
        }
      }

      structuredSnapshot.discoveredPagesCount =
        [ovRes, matchRes, plyRes, lbRes].filter(
          (r) => r.status === 'fulfilled' && r.value?.statusCode === 200
        ).length + extraPagesCount;
      return {
        notModified: false,
        snapshot: structuredSnapshot,
        etag: primary.etag,
        lastModified: primary.lastModified,
        latencyMs: primary.latencyMs,
      };
    }
  }

  // Check for auth/login wall on the primary response
  const gateMessage = primary.statusCode === 401 ? 'Source requires login on the original app.' : isAuthOrBotGate(primary.finalUrl, primary.bodyText);

  // If the primary HTML hit IAP auth wall on a self-host share link, try probing same-host public APIs
  let snapshot: ExtractedClubSnapshot;
  if (gateMessage && isKnownSelfHost(params.sourceUrl.hostname)) {
    snapshot = {
      platform: 'CRICSPHERE_REMOTE',
      clubName: params.sourceUrl.hostname,
      matches: [],
      players: [],
      teams: [],
      standings: [],
      sourceHighlights: [],
    };
  } else {
    snapshot = parseSnapshotFromResponse(
      primary.bodyText,
      primary.contentType,
      primary.finalUrl,
      params.platformHint
    );
  }

  let discoveredPagesCount = 1;
  const totalRecords = (s: ExtractedClubSnapshot) =>
    s.matches.length + s.players.length + s.teams.length + s.standings.length;

  const isHtmlPrimary =
    primary.contentType.includes('text/html') ||
    primary.bodyText.trim().startsWith('<');

  if (isHtmlPrimary) {
    const discovery = discoverCandidateSubUrls(
      primary.bodyText,
      params.sourceUrl,
      primary.finalUrl,
      snapshot.platform
    );

    // Follow discovered sub-pages / JSON APIs when primary HTML doesn't have rich multi-tab data yet
    if (discovery.subUrls.length > 0 && (totalRecords(snapshot) < 3 || snapshot.matches.length === 0 || snapshot.players.length === 0 || snapshot.standings.length === 0)) {
      const subResults = await Promise.allSettled(
        discovery.subUrls.map((u) => fetchExternalResource(u, undefined, undefined, SUB_FETCH_TIMEOUT_MS, MAX_RESPONSE_BYTES))
      );
      for (const r of subResults) {
        if (r.status === 'fulfilled' && !r.value.notModified && r.value.statusCode === 200) {
          discoveredPagesCount += 1;
          const subSnap = parseSnapshotFromResponse(
            r.value.bodyText,
            r.value.contentType,
            r.value.finalUrl,
            snapshot.platform
          );
          snapshot = mergeSnapshots(snapshot, subSnap);
        }
      }
    }

    // If still 0 records on a React/Vite/SPA shell, inspect primary JS bundle for `/api/...` routes
    if (totalRecords(snapshot) === 0 && discovery.bundleUrls.length > 0 && !gateMessage) {
      const discoveredApis = new Set<string>();
      for (const bUrl of discovery.bundleUrls.slice(0, 2)) {
        try {
          const jsRes = await fetchExternalResource(bUrl, undefined, undefined, 4000, MAX_SCRIPT_INSPECT_BYTES);
          if (jsRes.statusCode === 200 && jsRes.bodyText) {
            const apiMatches = jsRes.bodyText.matchAll(/["'](\/api\/[a-zA-Z0-9_/?=&-]{2,70})["']/g);
            for (const m of apiMatches) {
              const p = m[1];
              if (!/login|auth|logout|admin|token|otp|password|upload|delete|ws\b/i.test(p) && !p.includes('${')) {
                discoveredApis.add(`${primary.finalUrl.origin}${p}`);
              }
              if (discoveredApis.size >= 5) break;
            }
          }
        } catch {
          // ignore bundle fetch failure
        }
      }

      if (discoveredApis.size > 0) {
        const apiResults = await Promise.allSettled(
          Array.from(discoveredApis).map((u) => fetchExternalResource(u, undefined, undefined, SUB_FETCH_TIMEOUT_MS, MAX_RESPONSE_BYTES))
        );
        for (const r of apiResults) {
          if (r.status === 'fulfilled' && !r.value.notModified && r.value.statusCode === 200) {
            discoveredPagesCount += 1;
            const apiSnap = parseSnapshotFromResponse(
              r.value.bodyText,
              r.value.contentType,
              r.value.finalUrl,
              snapshot.platform
            );
            snapshot = mergeSnapshots(snapshot, apiSnap);
          }
        }
      }
    }

    if (totalRecords(snapshot) === 0) {
      if (gateMessage) {
        snapshot.diagnosticHint = gateMessage;
      } else if (discovery.isSpaShell) {
        snapshot.diagnosticHint =
          'This club page loads its data via private client-side scripts or requires sign-in on the source app. Link a public club page, shared board URL, or JSON feed URL to display full records.';
      } else {
        snapshot.diagnosticHint =
          'Connected to the external page, but no structured matches, players, teams, or standings tables were exposed on this URL.';
      }
    } else {
      snapshot.diagnosticHint = null;
    }
  } else if (totalRecords(snapshot) === 0 && gateMessage) {
    snapshot.diagnosticHint = gateMessage;
  } else {
    snapshot.diagnosticHint = null;
  }

  snapshot.discoveredPagesCount = discoveredPagesCount;
  return {
    notModified: false,
    snapshot,
    etag: primary.etag,
    lastModified: primary.lastModified,
    latencyMs: primary.latencyMs,
  };
}

function buildCounts(snapshot: Pick<ExtractedClubSnapshot, 'matches' | 'players' | 'teams' | 'standings'>) {
  return {
    matches: snapshot.matches.length,
    liveMatches: snapshot.matches.filter((m) => m.status === 'Live').length,
    players: snapshot.players.length,
    teams: snapshot.teams.length,
    standings: snapshot.standings.length,
  };
}

function emitWsEvent(event: LinkedClubWsEvent): void {
  linkedClubsBus.emit('event', event);
}

export async function linkExternalClubUrl(params: {
  sourceUrl: string;
  syncIntervalSec?: number;
  linkedByUserId?: string | null;
}): Promise<{ club: LinkedClubMirror; created: boolean }> {
  const check = validateExternalClubUrl(params.sourceUrl);
  if (!check.valid || !check.parsedUrl) {
    throw new Error(check.reason || 'Invalid club URL.');
  }

  const parsedSource = check.parsedUrl;
  const resolved = resolveClubFetchUrl(parsedSource);
  const existingClubs = loadLinkedClubs();

  const existingIdx = existingClubs.findIndex(
    (c) =>
      c.sourceUrl.toLowerCase() === parsedSource.href.toLowerCase() ||
      c.resolvedFetchUrl.toLowerCase() === resolved.fetchUrl.toLowerCase()
  );

  if (existingIdx >= 0) {
    const syncRes = await syncLinkedClubById(existingClubs[existingIdx].id, true);
    return { club: syncRes.club, created: false };
  }

  const deepResult = await fetchDeepClubSnapshot({
    sourceUrl: parsedSource,
    resolvedFetchUrl: resolved.fetchUrl,
    platformHint: resolved.platform,
  });

  if (!deepResult.snapshot) {
    throw new Error('Unable to extract club snapshot from source URL.');
  }

  const snapshot = deepResult.snapshot;
  const now = new Date().toISOString();
  const contentHash = computeMirrorContentHash(snapshot);
  const initialEvents = buildDiffUpdateEvents(null, snapshot, now);
  const boundedInterval = Math.min(300, Math.max(10, Number(params.syncIntervalSec) || 15));

  const newClub: LinkedClubMirror = {
    id: `lclub_${crypto.randomBytes(6).toString('hex')}`,
    sourceUrl: parsedSource.href,
    resolvedFetchUrl: resolved.fetchUrl,
    normalizedOrigin: parsedSource.origin,
    domain: parsedSource.hostname.replace(/^www\./, ''),
    platform: snapshot.platform || resolved.platform,
    clubName: snapshot.clubName,
    shortName: snapshot.shortName,
    city: snapshot.city,
    country: snapshot.country,
    season: snapshot.season,
    affiliation: snapshot.affiliation,
    description: snapshot.description,
    logoUrl: snapshot.logoUrl,
    bannerUrl: snapshot.bannerUrl,
    externalClubId: snapshot.externalClubId || resolved.externalClubId,
    syncStatus: 'SYNCED',
    syncIntervalSec: boundedInterval,
    autoSyncEnabled: true,
    readOnlyMirror: true,
    contentHash,
    etag: deepResult.etag,
    lastModified: deepResult.lastModified,
    lastCheckedAt: now,
    lastUpdatedFromSourceAt: now,
    lastSyncLatencyMs: deepResult.latencyMs,
    lastError: null,
    linkedByUserId: params.linkedByUserId || null,
    counts: buildCounts(snapshot),
    teamStats: snapshot.teamStats || null,
    matches: snapshot.matches,
    players: snapshot.players,
    teams: snapshot.teams,
    standings: snapshot.standings,
    updatesFeed: initialEvents,
    sourceHighlights: snapshot.sourceHighlights || [],
    diagnosticHint: snapshot.diagnosticHint || null,
    discoveredPagesCount: snapshot.discoveredPagesCount || 1,
  };

  const latestBeforeSave = loadLinkedClubs();
  const alreadyExists = latestBeforeSave.find(
    (c) =>
      c.sourceUrl.toLowerCase() === parsedSource.href.toLowerCase() ||
      c.resolvedFetchUrl.toLowerCase() === resolved.fetchUrl.toLowerCase()
  );
  if (alreadyExists) {
    return { club: alreadyExists, created: false };
  }
  const nextList = [newClub, ...latestBeforeSave];
  saveLinkedClubs(nextList, { clearUnlinkedId: newClub.id });

  emitWsEvent({
    type: 'LINKED_CLUB_LINKED',
    club: newClub,
    serverTime: now,
  });

  return { club: newClub, created: true };
}

export async function syncLinkedClubById(
  clubId: string,
  ignoreConditionalHeaders = false
): Promise<{ changed: boolean; club: LinkedClubMirror; newUpdates: LinkedClubUpdateEvent[] }> {
  const cleanId = String(clubId || '').trim();
  if (!cleanId) throw new Error('Club ID is required.');
  if (inFlightSyncs.has(cleanId)) {
    const current = getLinkedClubById(cleanId);
    if (!current) throw new Error('Linked club not found.');
    return { changed: false, club: current, newUpdates: [] };
  }

  inFlightSyncs.add(cleanId);
  try {
    const clubs = loadLinkedClubs();
    const idx = clubs.findIndex((c) => c.id === cleanId);
    if (idx < 0) {
      throw new Error('Linked club not found.');
    }
    const existing = clubs[idx];
    const now = new Date().toISOString();

    try {
      const sourceParsed = new URL(existing.sourceUrl);
      const deepResult = await fetchDeepClubSnapshot({
        sourceUrl: sourceParsed,
        resolvedFetchUrl: existing.resolvedFetchUrl,
        platformHint: existing.platform,
        etag: ignoreConditionalHeaders ? undefined : existing.etag,
        lastModified: ignoreConditionalHeaders ? undefined : existing.lastModified,
      });

      if (deepResult.notModified || !deepResult.snapshot) {
        const freshClubs = loadLinkedClubs();
        const freshIdx = freshClubs.findIndex((c) => c.id === cleanId);
        const base = freshIdx >= 0 ? freshClubs[freshIdx] : existing;
        const untouched: LinkedClubMirror = {
          ...base,
          syncStatus: 'UNCHANGED',
          lastCheckedAt: now,
          lastSyncLatencyMs: deepResult.latencyMs,
          lastError: null,
          readOnlyMirror: true,
        };
        if (freshIdx >= 0) {
          freshClubs[freshIdx] = untouched;
          saveLinkedClubs(freshClubs);
        }
        emitWsEvent({
          type: 'LINKED_CLUB_CHECKED',
          club: untouched,
          changed: false,
          serverTime: now,
        });
        return { changed: false, club: untouched, newUpdates: [] };
      }

      const snapshot = deepResult.snapshot;
      const nextHash = computeMirrorContentHash(snapshot);

      if (nextHash === existing.contentHash) {
        const freshClubs = loadLinkedClubs();
        const freshIdx = freshClubs.findIndex((c) => c.id === cleanId);
        const base = freshIdx >= 0 ? freshClubs[freshIdx] : existing;
        const untouched: LinkedClubMirror = {
          ...base,
          syncStatus: 'UNCHANGED',
          etag: deepResult.etag || base.etag,
          lastModified: deepResult.lastModified || base.lastModified,
          lastCheckedAt: now,
          lastSyncLatencyMs: deepResult.latencyMs,
          lastError: null,
          diagnosticHint: snapshot.diagnosticHint ?? base.diagnosticHint ?? null,
          discoveredPagesCount: snapshot.discoveredPagesCount ?? base.discoveredPagesCount,
          readOnlyMirror: true,
        };
        if (freshIdx >= 0) {
          freshClubs[freshIdx] = untouched;
          saveLinkedClubs(freshClubs);
        }
        emitWsEvent({
          type: 'LINKED_CLUB_CHECKED',
          club: untouched,
          changed: false,
          serverTime: now,
        });
        return { changed: false, club: untouched, newUpdates: [] };
      }

      const diffEvents = buildDiffUpdateEvents(existing, snapshot, now);
      const updatedFeed = [...diffEvents, ...existing.updatesFeed].slice(0, MAX_UPDATES_FEED);

      const updatedClub: LinkedClubMirror = {
        ...existing,
        platform: snapshot.platform || existing.platform,
        clubName: snapshot.clubName || existing.clubName,
        shortName: snapshot.shortName ?? existing.shortName,
        city: snapshot.city ?? existing.city,
        country: snapshot.country ?? existing.country,
        season: snapshot.season ?? existing.season,
        affiliation: snapshot.affiliation ?? existing.affiliation,
        description: snapshot.description ?? existing.description,
        logoUrl: snapshot.logoUrl ?? existing.logoUrl,
        bannerUrl: snapshot.bannerUrl ?? existing.bannerUrl,
        externalClubId: snapshot.externalClubId ?? existing.externalClubId,
        syncStatus: 'SYNCED',
        readOnlyMirror: true,
        contentHash: nextHash,
        etag: deepResult.etag,
        lastModified: deepResult.lastModified,
        lastCheckedAt: now,
        lastUpdatedFromSourceAt: now,
        lastSyncLatencyMs: deepResult.latencyMs,
        lastError: null,
        counts: buildCounts(snapshot),
        teamStats: snapshot.teamStats ?? existing.teamStats ?? null,
        matches: snapshot.matches,
        players: snapshot.players,
        teams: snapshot.teams,
        standings: snapshot.standings,
        updatesFeed: updatedFeed,
        sourceHighlights: snapshot.sourceHighlights || existing.sourceHighlights || [],
        diagnosticHint: snapshot.diagnosticHint ?? null,
        discoveredPagesCount: snapshot.discoveredPagesCount ?? existing.discoveredPagesCount,
      };

      const freshClubs = loadLinkedClubs();
      const freshIdx = freshClubs.findIndex((c) => c.id === cleanId);
      if (freshIdx >= 0) {
        freshClubs[freshIdx] = updatedClub;
        saveLinkedClubs(freshClubs);
      }

      emitWsEvent({
        type: 'LINKED_CLUB_UPDATED',
        club: updatedClub,
        newUpdates: diffEvents,
        serverTime: now,
      });

      return { changed: true, club: updatedClub, newUpdates: diffEvents };
    } catch (err: any) {
      const errMsg =
        err?.name === 'AbortError'
          ? 'Timed out waiting for external source app.'
          : err?.message || 'Unable to sync with external club source.';
      const freshClubs = loadLinkedClubs();
      const freshIdx = freshClubs.findIndex((c) => c.id === cleanId);
      let erroredClub = existing;
      if (freshIdx >= 0) {
        erroredClub = {
          ...freshClubs[freshIdx],
          syncStatus: 'ERROR',
          lastCheckedAt: now,
          lastError: errMsg,
          readOnlyMirror: true,
        };
        freshClubs[freshIdx] = erroredClub;
        saveLinkedClubs(freshClubs);
      }

      emitWsEvent({
        type: 'LINKED_CLUB_ERROR',
        clubId: cleanId,
        error: errMsg,
        club: erroredClub,
        serverTime: now,
      });

      throw new Error(errMsg);
    }
  } finally {
    inFlightSyncs.delete(cleanId);
  }
}

export function updateLinkedClubSettings(
  clubId: string,
  settings: { autoSyncEnabled?: boolean; syncIntervalSec?: number }
): LinkedClubMirror {
  const clubs = loadLinkedClubs();
  const idx = clubs.findIndex((c) => c.id === clubId);
  if (idx < 0) throw new Error('Linked club not found.');

  const current = clubs[idx];
  const nextAuto = typeof settings.autoSyncEnabled === 'boolean' ? settings.autoSyncEnabled : current.autoSyncEnabled;
  const nextInterval =
    settings.syncIntervalSec !== undefined
      ? Math.min(300, Math.max(10, Math.round(Number(settings.syncIntervalSec) || 15)))
      : current.syncIntervalSec;

  const updated: LinkedClubMirror = {
    ...current,
    autoSyncEnabled: nextAuto,
    syncIntervalSec: nextInterval,
    readOnlyMirror: true,
  };
  clubs[idx] = updated;
  saveLinkedClubs(clubs);

  emitWsEvent({
    type: 'LINKED_CLUB_CHECKED',
    club: updated,
    changed: false,
    serverTime: new Date().toISOString(),
  });

  return updated;
}

export function removeLinkedClub(clubId: string): boolean {
  const clubs = loadLinkedClubs();
  const next = clubs.filter((c) => c.id !== clubId);
  if (next.length === clubs.length) return false;
  saveLinkedClubs(next, { markUnlinkedId: clubId });
  emitWsEvent({
    type: 'LINKED_CLUB_REMOVED',
    clubId,
    serverTime: new Date().toISOString(),
  });
  return true;
}

export function startLinkedClubsWatcher(): void {
  if (watcherInterval) return;
  watcherInterval = setInterval(() => {
    const clubs = loadLinkedClubs();
    if (clubs.length === 0) return;
    const nowMs = Date.now();
    for (const club of clubs) {
      if (!club.autoSyncEnabled) continue;
      if (inFlightSyncs.has(club.id)) continue;
      const lastMs = new Date(club.lastCheckedAt || 0).getTime();
      const dueMs = Math.max(10, club.syncIntervalSec || 15) * 1000;
      if (Number.isNaN(lastMs) || nowMs - lastMs >= dueMs) {
        void syncLinkedClubById(club.id).catch(() => {
          // Error already persisted and broadcast over linkedClubsBus
        });
      }
    }
  }, 4000);
}
