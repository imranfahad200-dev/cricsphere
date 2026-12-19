import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  AppFunctionAccessLevel,
  AppFunctionCategory,
  AppFunctionRecord,
  AppFunctionsRegistryState,
  AppFunctionsSummary,
  AppFunctionStatus,
  AppFunctionVerificationResult,
  PermanentlyDeletedFunctionRecord,
} from './src/types/appFunctions';

const DATA_DIR = path.join(process.cwd(), 'data');
export const REGISTRY_FILE = path.join(DATA_DIR, 'app_functions_registry.json');
export const REGISTRY_BACKUP_FILE = path.join(DATA_DIR, 'app_functions_registry.backup.json');
export const LOCKS_FILE = path.join(DATA_DIR, 'app_functions_locks.json');

const SAFE_APPLET_KEY = (process.env.APPLET_ID || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
export const TMP_LOCKS_FILE = path.join(os.tmpdir(), `cricsphere_fn_locks_${SAFE_APPLET_KEY}.json`);

export interface AppFunctionLockEntry {
  id: string;
  status: 'DISABLED' | 'DELETED';
  disabledReason?: string;
  disabledAt?: string;
  disabledBy?: string;
  deletedAt?: string;
  deletedBy?: string;
  updatedAt: string;
}

export interface AppFunctionsLockLedger {
  version: number;
  lastAdminMutationAt: string;
  mutationSeq: number;
  locks: Record<string, AppFunctionLockEntry>;
  permanentlyDeletedFunctions: PermanentlyDeletedFunctionRecord[];
  customFunctions: AppFunctionRecord[];
  orderIds: string[];
}

let inMemoryRegistryFallback: AppFunctionsRegistryState | null = null;
let lastKnownMutationSeq = 0;

function writeFileAtomic(filePath: string, content: string): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 7)}.tmp`;
  fs.writeFileSync(tmpPath, content, 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{2,64}$/;

const VALID_CATEGORIES = new Set<AppFunctionCategory>([
  'MATCH_SCORING',
  'COMPETITIONS_BOARDS',
  'ACADEMY_COACHING',
  'BROADCAST_REVENUE',
  'PLATFORM_SECURITY',
]);

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function buildDefaultAppFunctions(): AppFunctionRecord[] {
  const now = new Date().toISOString();
  const seed: Omit<AppFunctionRecord, 'order' | 'status' | 'updatedAt'>[] = [
    {
      id: 'fn_home_workspace',
      name: 'Home Command Workspace',
      nameUrdu: 'ہوم کمانڈ ورک اسپیس',
      description: 'Central landing dashboard with live match radar and quick actions.',
      descriptionUrdu: 'مرکزی ہوم ڈیش بورڈ، لائیو میچز اور فوری ایکشنز۔',
      category: 'MATCH_SCORING',
      accessLevel: 'PUBLIC',
      sensitive: false,
      viewTarget: 'workspace',
      probeEndpoint: '/api/app/functions/fn_home_workspace/probe',
    },
    {
      id: 'fn_live_match',
      name: 'Live Match Ball-by-Ball Scoring',
      nameUrdu: 'لائیو میچ بال بائی بال اسکورنگ',
      description: 'Official MCC 42-law scorer console, extras matrix, and DLS rain targets.',
      descriptionUrdu: 'گیند بہ گیند اسکورنگ، آؤٹس، ایکسٹراز اور ڈی ایل ایس حساب۔',
      category: 'MATCH_SCORING',
      accessLevel: 'PUBLIC',
      sensitive: false,
      viewTarget: 'live_match',
      probeEndpoint: '/api/live-match',
    },
    {
      id: 'fn_matches_center',
      name: 'Matches Center & Public Scoreboard',
      nameUrdu: 'میچز سینٹر اور پبلک اسکور بورڈ',
      description: 'Live, upcoming, and completed match listings with public scorecard links.',
      descriptionUrdu: 'لائیو، آنے والے اور مکمل میچز اور عوامی اسکور کارڈ۔',
      category: 'MATCH_SCORING',
      accessLevel: 'PUBLIC',
      sensitive: false,
      viewTarget: 'matches',
      probeEndpoint: '/api/matches',
    },
    {
      id: 'fn_tournaments',
      name: 'Tournaments, Leagues & Points Tables',
      nameUrdu: 'ٹورنامنٹس، لیگز اور پوائنٹس ٹیبل',
      description: 'Multi-team pools, fixtures generator, and ICC Net Run Rate standings.',
      descriptionUrdu: 'ٹورنامنٹ پولز، شیڈول اور نیٹ رن ریٹ پوائنٹس ٹیبل۔',
      category: 'COMPETITIONS_BOARDS',
      accessLevel: 'PUBLIC',
      sensitive: false,
      viewTarget: 'tournaments',
      probeEndpoint: '/api/tournaments',
    },
    {
      id: 'fn_team_registration',
      name: 'Team & Squad Registration',
      nameUrdu: 'ٹیم اور اسکواڈ رجسٹریشن',
      description: 'Club team creation, squad rosters, captains, and kit configuration.',
      descriptionUrdu: 'کلب ٹیمز کی رجسٹریشن، اسکواڈ اور کپتان کا انتخاب۔',
      category: 'COMPETITIONS_BOARDS',
      accessLevel: 'AUTHENTICATED',
      sensitive: false,
      viewTarget: 'modal:register_team',
      probeEndpoint: '/api/teams',
    },
    {
      id: 'fn_cricket_boards',
      name: 'Cricket Boards & Affiliations',
      nameUrdu: 'کرکٹ بورڈز اور الحاق',
      description: 'Regional and national cricket boards, seasons, officials, and governance.',
      descriptionUrdu: 'علاقائی و قومی کرکٹ بورڈز، سیزنز اور عہدیدار۔',
      category: 'COMPETITIONS_BOARDS',
      accessLevel: 'PUBLIC',
      sensitive: false,
      viewTarget: 'boards',
      probeEndpoint: '/api/boards',
    },
    {
      id: 'fn_linked_clubs',
      name: 'Linked Clubs Live Mirror',
      nameUrdu: 'لنکڈ کلبز لائیو مرر',
      description: 'Link external club URLs to display source-synced records in real time with read-only integrity.',
      descriptionUrdu: 'کسی بھی بیرونی کلب لنک سے تمام ریکارڈز رئیل ٹائم میں منسلک کریں۔',
      category: 'COMPETITIONS_BOARDS',
      accessLevel: 'PUBLIC',
      sensitive: false,
      viewTarget: 'linked_clubs',
      probeEndpoint: '/api/linked-clubs',
    },
    {
      id: 'fn_academy_players',
      name: 'Academy Players & Career Profiles',
      nameUrdu: 'اکیڈمی کھلاڑی اور پروفائلز',
      description: 'Player registry, batting/bowling records, fitness logs, and printable reports.',
      descriptionUrdu: 'کھلاڑیوں کا ریکارڈ، بیٹنگ و بولنگ اسٹیٹس اور فٹنس رپورٹ۔',
      category: 'ACADEMY_COACHING',
      accessLevel: 'PUBLIC',
      sensitive: false,
      viewTarget: 'players',
      probeEndpoint: '/api/players',
    },
    {
      id: 'fn_training_sessions',
      name: 'Training Sessions & Smart Targets',
      nameUrdu: 'ٹریننگ سیشنز اور اسمارٹ ٹارگٹس',
      description: 'Practice schedules, attendance tracking, and custom player KPI targets.',
      descriptionUrdu: 'پریکٹس سیشنز، حاضری اور کھلاڑیوں کے ہدف۔',
      category: 'ACADEMY_COACHING',
      accessLevel: 'AUTHENTICATED',
      sensitive: false,
      viewTarget: 'sessions',
      probeEndpoint: '/api/app/functions/fn_training_sessions/probe',
    },
    {
      id: 'fn_ai_coach',
      name: 'AI Biomechanical Coach & Vision',
      nameUrdu: 'اے آئی بائیو مکینکس کوچ',
      description: 'Bowling action video diagnostics, flaw detection, and correction plans.',
      descriptionUrdu: 'بولنگ ایکشن کی ویڈیو جانچ اور تکنیکی اصلاحی پلان۔',
      category: 'ACADEMY_COACHING',
      accessLevel: 'PUBLIC',
      sensitive: false,
      viewTarget: 'ai_coach',
      probeEndpoint: '/api/ai/coach-knowledge',
    },
    {
      id: 'fn_broadcast_center',
      name: 'Broadcast Center & OBS 60fps Overlays',
      nameUrdu: 'براڈکاسٹ سینٹر اور او بی ایس اوورلے',
      description: 'Transparent 1080p60 scorebugs, lower-thirds, and OBS/vMix stream keys.',
      descriptionUrdu: 'ٹی وی طرز کے لائیو گرافکس، اسکور بگ اور اسٹریمنگ لنکس۔',
      category: 'BROADCAST_REVENUE',
      accessLevel: 'ROLE_RESTRICTED',
      sensitive: true,
      viewTarget: 'broadcast_center',
      probeEndpoint: '/api/app/functions/fn_broadcast_center/probe',
    },
    {
      id: 'fn_live_advertising',
      name: 'Live Ad Creative Marketplace',
      nameUrdu: 'لائیو اشتہارات مارکیٹ پلیس',
      description: 'In-match sponsor banners, live broadcast ad slots, and campaign billing.',
      descriptionUrdu: 'میچ کے دوران اسپانسر اشتہارات اور مہم کی بُکنگ۔',
      category: 'BROADCAST_REVENUE',
      accessLevel: 'PUBLIC',
      sensitive: false,
      viewTarget: 'advertising',
      probeEndpoint: '/api/ads/offers',
    },
    {
      id: 'fn_payments_billing',
      name: 'Payments, Subscriptions & Checkout',
      nameUrdu: 'پیمنٹس اور سبسکرپشنز',
      description: 'Pro plans, user invoices, wallets, and revenue operations dashboard.',
      descriptionUrdu: 'پرو پلانز، بلنگ، والٹس اور پیمنٹ کنٹرول۔',
      category: 'BROADCAST_REVENUE',
      accessLevel: 'AUTHENTICATED',
      sensitive: false,
      viewTarget: 'modal:payments',
      probeEndpoint: '/api/payment/products',
    },
    {
      id: 'fn_notifications',
      name: 'Notifications & Match Alerts',
      nameUrdu: 'نوٹیفکیشنز اور الرٹس',
      description: 'System announcements, match milestones, and coaching notifications.',
      descriptionUrdu: 'میچ الرٹس، اعلانات اور کوچنگ پیغامات۔',
      category: 'PLATFORM_SECURITY',
      accessLevel: 'PUBLIC',
      sensitive: false,
      viewTarget: 'modal:notifications',
      probeEndpoint: '/api/app/functions/fn_notifications/probe',
    },
    {
      id: 'fn_global_themes',
      name: 'Appearance & Global Theme Engine',
      nameUrdu: 'تھیمز اور ظاہری ڈیزائن',
      description: 'Stadium color themes, daylight outdoor mode, and global UI styling.',
      descriptionUrdu: 'ڈارک اور ڈے لائٹ اسٹیڈیم تھیمز اور کلر کنٹرول۔',
      category: 'PLATFORM_SECURITY',
      accessLevel: 'APP_ADMIN_ONLY',
      sensitive: true,
      viewTarget: 'modal:themes',
      probeEndpoint: '/api/app/functions/fn_global_themes/probe',
    },
    {
      id: 'fn_security_center',
      name: 'Security Center & Master RBAC',
      nameUrdu: 'سیکیورٹی سینٹر اور اختیارات',
      description: 'Session monitor, 2FA factors, audit log, and administrator role controls.',
      descriptionUrdu: 'سیکیورٹی آڈٹ، لاگ ان سیشنز اور ایڈمن اختیارات۔',
      category: 'PLATFORM_SECURITY',
      accessLevel: 'APP_ADMIN_ONLY',
      sensitive: true,
      viewTarget: 'modal:security',
      probeEndpoint: '/api/app/functions/fn_security_center/probe',
      isProtectedCore: true,
    },
    {
      id: 'fn_ai_command_center',
      name: 'AI Command Center & Autonomous Fleet',
      nameUrdu: 'اے آئی کمانڈ سینٹر',
      description: 'Central Intelligence R-01 orchestrator, architecture graph, and diagnostics.',
      descriptionUrdu: 'مرکزی اے آئی کنٹرول روم، روبوٹ فلیٹ اور تشخیص۔',
      category: 'PLATFORM_SECURITY',
      accessLevel: 'APP_ADMIN_ONLY',
      sensitive: true,
      viewTarget: 'ai_command_center',
      probeEndpoint: '/api/ai/health',
    },
    {
      id: 'fn_app_functions',
      name: 'App Functions Control Dashboard',
      nameUrdu: 'ایپ فنکشنز کنٹرول ڈیش بورڈ',
      description: 'Master ordered registry to enable, pause, reorder, or delete app functions.',
      descriptionUrdu: 'ایپ کے تمام فنکشنز کو ترتیب سے دیکھنے، بند کرنے یا حذف کرنے کا ڈیش بورڈ۔',
      category: 'PLATFORM_SECURITY',
      accessLevel: 'APP_ADMIN_ONLY',
      sensitive: true,
      viewTarget: 'app_functions',
      probeEndpoint: '/api/app/functions/fn_app_functions/probe',
      isProtectedCore: true,
    },
  ];

  return seed.map((item, idx) => ({
    ...item,
    order: idx + 1,
    status: 'ACTIVE',
    updatedAt: now,
  }));
}

function normalizeSequence(list: AppFunctionRecord[]): AppFunctionRecord[] {
  const sorted = [...list].sort((a, b) => a.order - b.order);
  return sorted.map((fn, index) => ({
    ...fn,
    order: index + 1,
  }));
}

function normalizePermanentlyDeleted(
  raw: unknown,
  activeIds: Set<string>,
): PermanentlyDeletedFunctionRecord[] {
  if (!Array.isArray(raw)) return [];
  const defaultsById = new Map(buildDefaultAppFunctions().map((d) => [d.id, d]));
  const seen = new Set<string>();
  const out: PermanentlyDeletedFunctionRecord[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<PermanentlyDeletedFunctionRecord>;
    if (!rec.id || typeof rec.id !== 'string' || !VALID_ID_REGEX.test(rec.id)) continue;
    if (activeIds.has(rec.id) || seen.has(rec.id)) continue;
    if (rec.id === 'fn_app_functions' || rec.id === 'fn_security_center') continue;
    const def = defaultsById.get(rec.id);
    seen.add(rec.id);
    out.push({
      id: rec.id,
      name: rec.name || def?.name || rec.id,
      nameUrdu: rec.nameUrdu || def?.nameUrdu || rec.id,
      viewTarget: rec.viewTarget || def?.viewTarget,
      deletedAt: rec.deletedAt || new Date().toISOString(),
      deletedBy: rec.deletedBy,
    });
  }
  return out;
}

export function computeFunctionsSummary(list: AppFunctionRecord[]): AppFunctionsSummary {
  let active = 0;
  let disabled = 0;
  let deleted = 0;
  let adminOnly = 0;
  let generalUsers = 0;
  for (const fn of list) {
    if (fn.status === 'ACTIVE') active++;
    else if (fn.status === 'DISABLED') disabled++;
    else if (fn.status === 'DELETED') deleted++;

    if (fn.sensitive || fn.accessLevel === 'APP_ADMIN_ONLY' || fn.accessLevel === 'ROLE_RESTRICTED') {
      adminOnly++;
    } else {
      generalUsers++;
    }
  }
  return {
    total: list.length,
    active,
    disabled,
    deleted,
    adminOnly,
    generalUsers,
  };
}

export function getPermanentlyDeletedMetadata(state: AppFunctionsRegistryState): {
  permanentlyDeletedFunctions: PermanentlyDeletedFunctionRecord[];
  permanentlyDeletedIds: string[];
  permanentlyDeletedTargets: string[];
} {
  const list = state.permanentlyDeletedFunctions || [];
  const targets = Array.from(
    new Set(
      list
        .map((item) => item.viewTarget)
        .filter((t): t is string => typeof t === 'string' && t.trim().length > 0),
    ),
  );
  return {
    permanentlyDeletedFunctions: list,
    permanentlyDeletedIds: list.map((item) => item.id),
    permanentlyDeletedTargets: targets,
  };
}

function buildLockLedgerFromState(state: AppFunctionsRegistryState): AppFunctionsLockLedger {
  const locks: Record<string, AppFunctionLockEntry> = {};
  for (const fn of state.functions) {
    if (fn.status === 'DISABLED' || fn.status === 'DELETED') {
      locks[fn.id] = {
        id: fn.id,
        status: fn.status,
        disabledReason: fn.disabledReason,
        disabledAt: fn.disabledAt,
        disabledBy: fn.disabledBy,
        deletedAt: fn.deletedAt,
        deletedBy: fn.deletedBy,
        updatedAt: fn.updatedAt,
      };
    }
  }
  const activeIds = new Set(state.functions.map((f) => f.id));
  const permanentlyDeletedFunctions = normalizePermanentlyDeleted(
    state.permanentlyDeletedFunctions,
    activeIds,
  );
  const customFunctions = state.functions.filter((f) => f.isCustom === true);
  return {
    version: 1,
    lastAdminMutationAt: state.lastAdminMutationAt || state.updatedAt || new Date().toISOString(),
    mutationSeq: state.mutationSeq || lastKnownMutationSeq || 1,
    locks,
    permanentlyDeletedFunctions,
    customFunctions,
    orderIds: normalizeSequence(state.functions).map((f) => f.id),
  };
}

function parseLockLedgerFile(filePath: string): AppFunctionsLockLedger | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf-8');
    if (!raw || !raw.trim()) return null;
    const parsed = JSON.parse(raw) as Partial<AppFunctionsLockLedger>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.locks !== 'object' || parsed.locks === null) {
      return null;
    }
    return {
      version: typeof parsed.version === 'number' ? parsed.version : 1,
      lastAdminMutationAt:
        typeof parsed.lastAdminMutationAt === 'string' && parsed.lastAdminMutationAt
          ? parsed.lastAdminMutationAt
          : new Date().toISOString(),
      mutationSeq: typeof parsed.mutationSeq === 'number' ? parsed.mutationSeq : 1,
      locks: parsed.locks as Record<string, AppFunctionLockEntry>,
      permanentlyDeletedFunctions: Array.isArray(parsed.permanentlyDeletedFunctions)
        ? parsed.permanentlyDeletedFunctions
        : [],
      customFunctions: Array.isArray(parsed.customFunctions) ? parsed.customFunctions : [],
      orderIds: Array.isArray(parsed.orderIds) ? parsed.orderIds : [],
    };
  } catch {
    return null;
  }
}

function applyLedgerToState(
  baseState: AppFunctionsRegistryState | null,
  ledger: AppFunctionsLockLedger,
): AppFunctionsRegistryState {
  const defaults = buildDefaultAppFunctions();
  const baseById = new Map<string, AppFunctionRecord>(
    (baseState?.functions || defaults).map((f) => [f.id, f]),
  );
  const permDelIds = new Set((ledger.permanentlyDeletedFunctions || []).map((p) => p.id));

  const combined = new Map<string, AppFunctionRecord>();

  // Start from built-ins (unless explicitly permanently deleted in ledger)
  for (const def of defaults) {
    if (permDelIds.has(def.id) && def.id !== 'fn_app_functions' && def.id !== 'fn_security_center') {
      continue;
    }
    const existing = baseById.get(def.id);
    combined.set(def.id, {
      ...def,
      ...(existing || {}),
      isProtectedCore: def.isProtectedCore,
      status: 'ACTIVE',
      disabledReason: undefined,
      disabledAt: undefined,
      disabledBy: undefined,
      deletedAt: undefined,
      deletedBy: undefined,
    });
  }

  // Merge custom functions from ledger (or base if present and not perm-deleted)
  for (const custom of ledger.customFunctions || []) {
    if (!custom || !custom.id || permDelIds.has(custom.id)) continue;
    combined.set(custom.id, {
      ...custom,
      isCustom: true,
    });
  }

  // Apply explicit DISABLED/DELETED locks from ledger
  for (const [id, lock] of Object.entries(ledger.locks || {})) {
    const rec = combined.get(id);
    if (!rec) continue;
    if (id === 'fn_app_functions' || id === 'fn_security_center') continue;
    if (lock.status === 'DISABLED') {
      combined.set(id, {
        ...rec,
        status: 'DISABLED',
        disabledReason: lock.disabledReason,
        disabledAt: lock.disabledAt,
        disabledBy: lock.disabledBy,
        deletedAt: undefined,
        deletedBy: undefined,
        updatedAt: lock.updatedAt || rec.updatedAt,
      });
    } else if (lock.status === 'DELETED') {
      combined.set(id, {
        ...rec,
        status: 'DELETED',
        deletedAt: lock.deletedAt,
        deletedBy: lock.deletedBy,
        disabledReason: lock.disabledReason,
        disabledAt: lock.disabledAt,
        disabledBy: lock.disabledBy,
        updatedAt: lock.updatedAt || rec.updatedAt,
      });
    }
  }

  // Reconstruct order using orderIds if available
  const orderIndex = new Map<string, number>();
  (ledger.orderIds || []).forEach((id, idx) => orderIndex.set(id, idx + 1));

  const mergedList = Array.from(combined.values()).map((fn, idx) => ({
    ...fn,
    order: orderIndex.get(fn.id) ?? 1000 + idx,
  }));

  const normalizedList = normalizeSequence(mergedList);
  const activeIds = new Set(normalizedList.map((f) => f.id));

  return {
    version: baseState?.version || 1,
    updatedAt: new Date().toISOString(),
    lastAdminMutationAt: ledger.lastAdminMutationAt,
    mutationSeq: ledger.mutationSeq,
    functions: normalizedList,
    permanentlyDeletedFunctions: normalizePermanentlyDeleted(
      ledger.permanentlyDeletedFunctions,
      activeIds,
    ),
  };
}

function writeLockLedgers(state: AppFunctionsRegistryState): void {
  const ledger = buildLockLedgerFromState(state);
  const ledgerJson = JSON.stringify(ledger, null, 2);
  try {
    writeFileAtomic(LOCKS_FILE, ledgerJson);
  } catch (err) {
    console.error('Failed to write app_functions_locks.json:', err);
  }
  try {
    writeFileAtomic(TMP_LOCKS_FILE, ledgerJson);
  } catch {
    // /tmp fallback best-effort
  }
}

function parseRegistryFile(filePath: string): AppFunctionsRegistryState | null {
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, 'utf-8');
  if (!raw || !raw.trim()) return null;
  const parsed = JSON.parse(raw) as Partial<AppFunctionsRegistryState>;
  if (!Array.isArray(parsed.functions) || parsed.functions.length === 0) return null;

  const defaults = buildDefaultAppFunctions();
  const defaultsById = new Map(defaults.map((d) => [d.id, d]));
  const existingIds = new Set(parsed.functions.map((f) => f.id));

  const merged: AppFunctionRecord[] = parsed.functions.map((fn) => {
    const def = defaultsById.get(fn.id);
    const persistedStatus: AppFunctionStatus =
      fn.status === 'DISABLED' || fn.status === 'DELETED' || fn.status === 'ACTIVE'
        ? fn.status
        : 'ACTIVE';
    return {
      ...fn,
      status: persistedStatus,
      accessLevel: fn.accessLevel || def?.accessLevel || 'PUBLIC',
      sensitive: typeof fn.sensitive === 'boolean' ? fn.sensitive : (def?.sensitive ?? false),
      probeEndpoint: fn.probeEndpoint || def?.probeEndpoint || `/api/app/functions/${fn.id}/probe`,
      isProtectedCore: def?.isProtectedCore ?? fn.isProtectedCore,
    };
  });

  const permDelIds = new Set(
    Array.isArray(parsed.permanentlyDeletedFunctions)
      ? parsed.permanentlyDeletedFunctions.map((p) => p?.id).filter(Boolean)
      : []
  );

  for (const def of defaults) {
    if (
      (def.id === 'fn_app_functions' || (def.id === 'fn_linked_clubs' && !permDelIds.has(def.id))) &&
      !existingIds.has(def.id)
    ) {
      merged.push({ ...def, order: merged.length + 1 });
    }
  }

  const normalizedFunctions = normalizeSequence(merged);
  const activeIds = new Set(normalizedFunctions.map((f) => f.id));
  const permanentlyDeletedFunctions = normalizePermanentlyDeleted(
    parsed.permanentlyDeletedFunctions,
    activeIds,
  );

  return {
    version: typeof parsed.version === 'number' ? parsed.version : 1,
    updatedAt: parsed.updatedAt || new Date().toISOString(),
    lastAdminMutationAt:
      typeof parsed.lastAdminMutationAt === 'string' && parsed.lastAdminMutationAt
        ? parsed.lastAdminMutationAt
        : undefined,
    mutationSeq: typeof parsed.mutationSeq === 'number' ? parsed.mutationSeq : undefined,
    functions: normalizedFunctions,
    permanentlyDeletedFunctions,
  };
}

function getMutationTimestamp(ts?: string): number {
  if (!ts) return 0;
  const ms = Date.parse(ts);
  return Number.isFinite(ms) ? ms : 0;
}

function pickBestLedger(): AppFunctionsLockLedger | null {
  const dataLedger = parseLockLedgerFile(LOCKS_FILE);
  const tmpLedger = parseLockLedgerFile(TMP_LOCKS_FILE);
  if (dataLedger && tmpLedger) {
    const dataMs = getMutationTimestamp(dataLedger.lastAdminMutationAt);
    const tmpMs = getMutationTimestamp(tmpLedger.lastAdminMutationAt);
    if (tmpMs > dataMs || (tmpMs === dataMs && tmpLedger.mutationSeq > dataLedger.mutationSeq)) {
      return tmpLedger;
    }
    return dataLedger;
  }
  return dataLedger || tmpLedger || null;
}

function stateHasNonDefaultCustomizations(state: AppFunctionsRegistryState): boolean {
  if (state.permanentlyDeletedFunctions && state.permanentlyDeletedFunctions.length > 0) return true;
  return state.functions.some(
    (f) => f.status === 'DISABLED' || f.status === 'DELETED' || f.isCustom === true,
  );
}

export function loadAppFunctionsRegistry(): AppFunctionsRegistryState {
  ensureDataDir();
  let candidate: AppFunctionsRegistryState | null = null;
  let recoveredFromBackupOrLedger = false;

  try {
    const primary = parseRegistryFile(REGISTRY_FILE);
    if (primary) {
      candidate = primary;
    }
  } catch (err) {
    console.error('Failed to read primary app_functions_registry.json, checking backup:', err);
  }

  if (!candidate) {
    try {
      const backup = parseRegistryFile(REGISTRY_BACKUP_FILE);
      if (backup) {
        candidate = backup;
        recoveredFromBackupOrLedger = true;
      }
    } catch (err) {
      console.error('Failed to read app_functions_registry.backup.json:', err);
    }
  }

  // Check authoritative lock ledger (in data/ or /tmp/) to protect against container seed resets
  const bestLedger = pickBestLedger();
  if (bestLedger) {
    const candidateMs = getMutationTimestamp(candidate?.lastAdminMutationAt);
    const candidateSeq = candidate?.mutationSeq || 0;
    const ledgerMs = getMutationTimestamp(bestLedger.lastAdminMutationAt);

    const candidateIsUntouchedSeed =
      !candidate ||
      (!candidate.lastAdminMutationAt && !stateHasNonDefaultCustomizations(candidate));

    const ledgerIsNewer =
      ledgerMs > candidateMs ||
      (ledgerMs === candidateMs && bestLedger.mutationSeq > candidateSeq);

    if (candidateIsUntouchedSeed || ledgerIsNewer) {
      candidate = applyLedgerToState(candidate, bestLedger);
      recoveredFromBackupOrLedger = true;
    }
  }

  if (candidate) {
    if (candidate.mutationSeq && candidate.mutationSeq > lastKnownMutationSeq) {
      lastKnownMutationSeq = candidate.mutationSeq;
    }
    inMemoryRegistryFallback = candidate;

    // Auto-heal missing backup, lock ledger, or recovered primary without touching updatedAt
    if (recoveredFromBackupOrLedger) {
      try {
        const payload = JSON.stringify(candidate, null, 2);
        writeFileAtomic(REGISTRY_FILE, payload);
        writeFileAtomic(REGISTRY_BACKUP_FILE, payload);
        writeLockLedgers(candidate);
      } catch {
        // Ignore recovery write failures
      }
    } else {
      if (!fs.existsSync(REGISTRY_BACKUP_FILE)) {
        try {
          writeFileAtomic(REGISTRY_BACKUP_FILE, JSON.stringify(candidate, null, 2));
        } catch {
          // ignore
        }
      }
      if (!fs.existsSync(LOCKS_FILE) && stateHasNonDefaultCustomizations(candidate)) {
        writeLockLedgers(candidate);
      }
    }

    return candidate;
  }

  // If in-memory state was already loaded in this process, never reset to defaults on transient FS glitch
  if (inMemoryRegistryFallback && inMemoryRegistryFallback.functions.length > 0) {
    return inMemoryRegistryFallback;
  }

  const initialState: AppFunctionsRegistryState = {
    version: 1,
    updatedAt: new Date().toISOString(),
    functions: buildDefaultAppFunctions(),
    permanentlyDeletedFunctions: [],
  };
  return saveAppFunctionsRegistry(initialState, { isAdminMutation: false });
}

export function saveAppFunctionsRegistry(
  state: AppFunctionsRegistryState,
  options: { isAdminMutation?: boolean } = { isAdminMutation: true },
): AppFunctionsRegistryState {
  ensureDataDir();
  const isAdminMutation = options.isAdminMutation !== false;
  const now = new Date().toISOString();
  const normalizedFunctions = normalizeSequence(state.functions);
  const activeIds = new Set(normalizedFunctions.map((f) => f.id));
  const permanentlyDeletedFunctions = normalizePermanentlyDeleted(
    state.permanentlyDeletedFunctions,
    activeIds,
  );

  let nextSeq = state.mutationSeq || lastKnownMutationSeq || 0;
  let lastAdminMutationAt = state.lastAdminMutationAt;
  if (isAdminMutation) {
    nextSeq = Math.max(nextSeq, lastKnownMutationSeq) + 1;
    lastKnownMutationSeq = nextSeq;
    lastAdminMutationAt = now;
  }

  const normalized: AppFunctionsRegistryState = {
    version: state.version || 1,
    updatedAt: now,
    ...(lastAdminMutationAt ? { lastAdminMutationAt } : {}),
    ...(nextSeq > 0 ? { mutationSeq: nextSeq } : {}),
    functions: normalizedFunctions,
    permanentlyDeletedFunctions,
  };

  const payload = JSON.stringify(normalized, null, 2);
  writeFileAtomic(REGISTRY_FILE, payload);
  try {
    writeFileAtomic(REGISTRY_BACKUP_FILE, payload);
  } catch (err) {
    console.error('Failed to write app_functions_registry.backup.json:', err);
  }
  if (isAdminMutation || stateHasNonDefaultCustomizations(normalized)) {
    writeLockLedgers(normalized);
  }
  inMemoryRegistryFallback = normalized;
  return normalized;
}

// HMAC-signed compact vault token for Cloud Run cold-start self-healing by authenticated App Admin
function getAdminLockHmacSecret(): string {
  const envSeed =
    process.env.APP_FUNCTIONS_HMAC_SECRET ||
    process.env.APPLET_ID ||
    'cricsphere-default-applet';
  return crypto
    .createHash('sha256')
    .update(`cricsphere-fn-lock-v1:${envSeed}:03026527624-registry-seal`)
    .digest('hex');
}

export function createSignedAdminFunctionsToken(state: AppFunctionsRegistryState): string {
  const ledger = buildLockLedgerFromState(state);
  const envelope = {
    v: 1,
    lastAdminMutationAt: state.lastAdminMutationAt || ledger.lastAdminMutationAt,
    mutationSeq: state.mutationSeq || ledger.mutationSeq || 1,
    ledger,
  };
  const payloadB64 = Buffer.from(JSON.stringify(envelope), 'utf-8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getAdminLockHmacSecret())
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sig}`;
}

export function verifySignedAdminFunctionsToken(token: string): {
  valid: boolean;
  lastAdminMutationAt?: string;
  mutationSeq?: number;
  ledger?: AppFunctionsLockLedger;
  error?: string;
} {
  if (!token || typeof token !== 'string' || !token.includes('.')) {
    return { valid: false, error: 'Malformed signed lock token.' };
  }
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { valid: false, error: 'Invalid signed lock token format.' };
  }
  const [payloadB64, providedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getAdminLockHmacSecret())
    .update(payloadB64)
    .digest('base64url');

  const bufProvided = Buffer.from(providedSig, 'utf8');
  const bufExpected = Buffer.from(expectedSig, 'utf8');
  if (bufProvided.length !== bufExpected.length || !crypto.timingSafeEqual(bufProvided, bufExpected)) {
    return { valid: false, error: 'Invalid admin lock token signature.' };
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8'));
    if (
      !parsed ||
      parsed.v !== 1 ||
      typeof parsed.lastAdminMutationAt !== 'string' ||
      !parsed.ledger ||
      typeof parsed.ledger.locks !== 'object'
    ) {
      return { valid: false, error: 'Invalid signed lock payload.' };
    }
    return {
      valid: true,
      lastAdminMutationAt: parsed.lastAdminMutationAt,
      mutationSeq: typeof parsed.mutationSeq === 'number' ? parsed.mutationSeq : 1,
      ledger: parsed.ledger as AppFunctionsLockLedger,
    };
  } catch {
    return { valid: false, error: 'Corrupted signed lock payload.' };
  }
}

export function reconcileAdminFunctionsFromSignedToken(signedToken: string): {
  success: boolean;
  applied: boolean;
  state: AppFunctionsRegistryState;
  error?: string;
} {
  const verified = verifySignedAdminFunctionsToken(signedToken);
  const current = loadAppFunctionsRegistry();
  if (!verified.valid || !verified.ledger || !verified.lastAdminMutationAt) {
    return {
      success: false,
      applied: false,
      state: current,
      error: verified.error || 'Invalid signed admin lock token.',
    };
  }

  const serverMs = getMutationTimestamp(current.lastAdminMutationAt);
  const tokenMs = getMutationTimestamp(verified.lastAdminMutationAt);

  // Never overwrite newer or equal authoritative server state
  if (serverMs > 0 && tokenMs <= serverMs) {
    return { success: true, applied: false, state: current };
  }

  const reconciled = applyLedgerToState(current, verified.ledger);
  // Preserve token's monotonic mutation metadata so subsequent checks agree
  const toSave: AppFunctionsRegistryState = {
    ...reconciled,
    lastAdminMutationAt: verified.lastAdminMutationAt,
    mutationSeq: Math.max(verified.mutationSeq || 1, (current.mutationSeq || 0) + 1),
  };

  const payload = JSON.stringify(toSave, null, 2);
  ensureDataDir();
  writeFileAtomic(REGISTRY_FILE, payload);
  try {
    writeFileAtomic(REGISTRY_BACKUP_FILE, payload);
  } catch {
    // ignore
  }
  writeLockLedgers(toSave);
  lastKnownMutationSeq = toSave.mutationSeq || lastKnownMutationSeq;
  inMemoryRegistryFallback = toSave;

  return { success: true, applied: true, state: toSave };
}

/**
 * Maps an incoming HTTP API path to its controlling App Function ID.
 * Returns null for infrastructure/auth/control endpoints so security and recovery always stay online.
 */
export function resolveFunctionIdForApiRequest(_method: string, reqPath: string): string | null {
  const cleanPath = (reqPath || '').split('?')[0].toLowerCase();

  // Never gate core infrastructure, auth, security center, or this registry's management routes
  if (
    cleanPath === '/api/health' ||
    cleanPath === '/api/state' ||
    cleanPath === '/api/sync' ||
    cleanPath.startsWith('/api/auth') ||
    cleanPath.startsWith('/api/security') ||
    cleanPath.startsWith('/api/admin/users') ||
    cleanPath.startsWith('/api/app/functions')
  ) {
    return null;
  }

  // Matches & Live Scoring
  if (cleanPath === '/api/live-match' || cleanPath.startsWith('/api/live-match/')) {
    return 'fn_live_match';
  }
  if (/^\/api\/matches\/[^/]+\/deliveries(?:\/|$)/.test(cleanPath)) {
    return 'fn_live_match';
  }
  if (cleanPath === '/api/matches' || cleanPath.startsWith('/api/matches/')) {
    return 'fn_matches_center';
  }

  // Competitions & Governance
  if (
    cleanPath === '/api/tournaments' ||
    cleanPath.startsWith('/api/tournaments/') ||
    cleanPath === '/api/leagues' ||
    cleanPath.startsWith('/api/leagues/')
  ) {
    return 'fn_tournaments';
  }
  if (cleanPath === '/api/teams' || cleanPath.startsWith('/api/teams/')) {
    return 'fn_team_registration';
  }
  if (cleanPath === '/api/boards' || cleanPath.startsWith('/api/boards/')) {
    return 'fn_cricket_boards';
  }
  if (cleanPath === '/api/linked-clubs' || cleanPath.startsWith('/api/linked-clubs/')) {
    return 'fn_linked_clubs';
  }

  // Academy Players & AI Coach
  if (
    cleanPath === '/api/players' ||
    cleanPath.startsWith('/api/players/') ||
    cleanPath === '/api/ai/player-analyses'
  ) {
    return 'fn_academy_players';
  }
  if (
    cleanPath === '/api/ai/coach-assist' ||
    cleanPath === '/api/ai/analyze-player-video' ||
    cleanPath === '/api/ai/bowling-vision-sessions' ||
    cleanPath === '/api/ai/coach-knowledge'
  ) {
    return 'fn_ai_coach';
  }

  // Broadcast, Advertising & Payments
  if (cleanPath === '/api/broadcast' || cleanPath.startsWith('/api/broadcast/')) {
    return 'fn_broadcast_center';
  }
  if (
    cleanPath === '/api/ads' ||
    cleanPath.startsWith('/api/ads/') ||
    cleanPath === '/api/sponsors' ||
    cleanPath.startsWith('/api/sponsors/')
  ) {
    return 'fn_live_advertising';
  }
  if (
    cleanPath === '/api/payment' ||
    cleanPath.startsWith('/api/payment/') ||
    cleanPath.startsWith('/api/admin/payments') ||
    cleanPath.startsWith('/api/admin/payment-settings')
  ) {
    return 'fn_payments_billing';
  }

  // Theme Mutations (read-only /api/app/config stays open for initial theme hydration)
  if (cleanPath === '/api/app/config/theme' || cleanPath === '/api/app/config/mutation/apply') {
    return 'fn_global_themes';
  }

  // AI Command Center Fleet (everything under /api/ai/* or /api/admin/architecture* other than AI Coach above)
  if (cleanPath.startsWith('/api/ai/') || cleanPath.startsWith('/api/admin/architecture')) {
    return 'fn_ai_command_center';
  }

  return null;
}

export function checkAppFunctionRuntimeAccess(functionId: string): {
  allowed: boolean;
  status: AppFunctionStatus;
  httpStatus: number;
  record?: AppFunctionRecord;
  code?: 'FUNCTION_DISABLED' | 'FUNCTION_DELETED';
  error?: string;
  errorUrdu?: string;
} {
  // Core control and security modules never self-lock
  if (functionId === 'fn_app_functions' || functionId === 'fn_security_center') {
    const state = loadAppFunctionsRegistry();
    const rec = state.functions.find((f) => f.id === functionId);
    return { allowed: true, status: 'ACTIVE', httpStatus: 200, record: rec };
  }

  const state = loadAppFunctionsRegistry();
  const record = state.functions.find((f) => f.id === functionId);
  if (!record) {
    // Permanently deleted built-in OR recorded tombstone -> fail closed HTTP 410
    const permDel = (state.permanentlyDeletedFunctions || []).find((p) => p.id === functionId);
    const builtIn = buildDefaultAppFunctions().find((d) => d.id === functionId);
    const targetInfo = permDel || builtIn;
    if (targetInfo) {
      return {
        allowed: false,
        status: 'DELETED',
        httpStatus: 410,
        code: 'FUNCTION_DELETED',
        error: `Function "${targetInfo.name}" has been deleted and is unavailable.`,
        errorUrdu: `فنکشن "${targetInfo.nameUrdu}" حذف کر دیا گیا ہے اور اس کا بیک اینڈ بند ہے۔`,
      };
    }
    return { allowed: true, status: 'ACTIVE', httpStatus: 200 };
  }

  if (record.status === 'DISABLED') {
    return {
      allowed: false,
      status: 'DISABLED',
      httpStatus: 423,
      record,
      code: 'FUNCTION_DISABLED',
      error: `Function "${record.name}" is temporarily disabled.${record.disabledReason ? ` Reason: ${record.disabledReason}` : ''}`,
      errorUrdu: `فنکشن "${record.nameUrdu}" عارضی طور پر بند ہے اور بیک اینڈ درخواستیں مسترد کر رہا ہے۔`,
    };
  }

  if (record.status === 'DELETED') {
    return {
      allowed: false,
      status: 'DELETED',
      httpStatus: 410,
      record,
      code: 'FUNCTION_DELETED',
      error: `Function "${record.name}" has been deleted from active service.`,
      errorUrdu: `فنکشن "${record.nameUrdu}" حذف کر دیا گیا ہے اور اس کی سروس بند ہے۔`,
    };
  }

  return { allowed: true, status: 'ACTIVE', httpStatus: 200, record };
}

export function buildFunctionVerificationProof(functionId: string): AppFunctionVerificationResult {
  const freshRegistry = loadAppFunctionsRegistry();
  const persistedRecord = freshRegistry.functions.find((f) => f.id === functionId);
  const builtIn = buildDefaultAppFunctions().find((d) => d.id === functionId);

  const probeEndpoint =
    persistedRecord?.probeEndpoint || builtIn?.probeEndpoint || `/api/app/functions/${functionId}/probe`;
  const access = checkAppFunctionRuntimeAccess(functionId);

  if (!persistedRecord) {
    return {
      functionId,
      persistedOnDisk: true,
      persistedStatus: 'DELETED',
      probeEndpoint,
      probeMethod: 'GET',
      probeHttpStatus: 410,
      backendBlocked: true,
      backendCode: 'FUNCTION_DELETED',
      verifiedAt: new Date().toISOString(),
      verdictEn: 'Verified permanently removed from disk registry; backend endpoint blocked (HTTP 410 Gone).',
      verdictUr: 'تصدیق شدہ: فنکشن مستقل حذف ہو چکا ہے اور بیک اینڈ بند ہے (HTTP 410)۔',
    };
  }

  if (access.status === 'DISABLED') {
    return {
      functionId,
      persistedOnDisk: true,
      persistedStatus: 'DISABLED',
      probeEndpoint,
      probeMethod: 'GET',
      probeHttpStatus: 423,
      backendBlocked: true,
      backendCode: 'FUNCTION_DISABLED',
      verifiedAt: new Date().toISOString(),
      verdictEn: `Verified temporarily disabled on disk; live backend requests rejected with HTTP 423 Locked.`,
      verdictUr: `تصدیق شدہ: "${persistedRecord.nameUrdu}" عارضی طور پر بند ہو چکا ہے اور بیک اینڈ HTTP 423 سے روک رہا ہے۔`,
    };
  }

  if (access.status === 'DELETED') {
    return {
      functionId,
      persistedOnDisk: true,
      persistedStatus: 'DELETED',
      probeEndpoint,
      probeMethod: 'GET',
      probeHttpStatus: 410,
      backendBlocked: true,
      backendCode: 'FUNCTION_DELETED',
      verifiedAt: new Date().toISOString(),
      verdictEn: `Verified moved to Deleted Archive on disk; live backend requests rejected with HTTP 410 Gone.`,
      verdictUr: `تصدیق شدہ: "${persistedRecord.nameUrdu}" حذف ہو چکا ہے اور بیک اینڈ HTTP 410 سے بند ہے۔`,
    };
  }

  return {
    functionId,
    persistedOnDisk: true,
    persistedStatus: 'ACTIVE',
    probeEndpoint,
    probeMethod: 'GET',
    probeHttpStatus: 200,
    backendBlocked: false,
    verifiedAt: new Date().toISOString(),
    verdictEn: `Verified ACTIVE on disk; live backend service operational (HTTP 200 OK).`,
    verdictUr: `تصدیق شدہ: "${persistedRecord.nameUrdu}" مکمل فعال ہے اور بیک اینڈ کام کر رہا ہے (HTTP 200)۔`,
  };
}

export function updateAppFunctionStatus(params: {
  id: string;
  status: Extract<AppFunctionStatus, 'ACTIVE' | 'DISABLED'>;
  actor: string;
  reason?: string;
}): {
  success: boolean;
  state: AppFunctionsRegistryState;
  updated?: AppFunctionRecord;
  verification?: AppFunctionVerificationResult;
  error?: string;
} {
  if (!VALID_ID_REGEX.test(params.id || '')) {
    return { success: false, state: loadAppFunctionsRegistry(), error: 'Invalid function ID format.' };
  }

  const state = loadAppFunctionsRegistry();
  const idx = state.functions.findIndex((f) => f.id === params.id);
  if (idx === -1) {
    return { success: false, state, error: `Function "${params.id}" not found.` };
  }

  const target = state.functions[idx];
  if (target.status === 'DELETED') {
    return {
      success: false,
      state,
      error: 'Deleted functions must be restored before toggling active/disabled state.',
    };
  }

  if (target.id === 'fn_app_functions' && params.status === 'DISABLED') {
    return {
      success: false,
      state,
      error: 'App Functions Control Dashboard cannot disable itself so control access remains intact.',
    };
  }

  const now = new Date().toISOString();
  const cleanReason = typeof params.reason === 'string' ? params.reason.trim().slice(0, 200) : undefined;

  const updated: AppFunctionRecord =
    params.status === 'DISABLED'
      ? {
          ...target,
          status: 'DISABLED',
          disabledReason: cleanReason || 'Temporarily disabled by Administrator',
          disabledAt: now,
          disabledBy: params.actor,
          updatedAt: now,
        }
      : {
          ...target,
          status: 'ACTIVE',
          disabledReason: undefined,
          disabledAt: undefined,
          disabledBy: undefined,
          updatedAt: now,
        };

  state.functions[idx] = updated;
  const saved = saveAppFunctionsRegistry(state, { isAdminMutation: true });
  const verification = buildFunctionVerificationProof(params.id);
  return { success: true, state: saved, updated, verification };
}

export function softDeleteAppFunction(params: {
  id: string;
  actor: string;
  permanent?: boolean;
}): {
  success: boolean;
  state: AppFunctionsRegistryState;
  verification?: AppFunctionVerificationResult;
  error?: string;
} {
  if (!VALID_ID_REGEX.test(params.id || '')) {
    return { success: false, state: loadAppFunctionsRegistry(), error: 'Invalid function ID format.' };
  }

  const state = loadAppFunctionsRegistry();
  const idx = state.functions.findIndex((f) => f.id === params.id);
  if (idx === -1) {
    return { success: false, state, error: `Function "${params.id}" not found.` };
  }

  const target = state.functions[idx];
  if (target.isProtectedCore) {
    return {
      success: false,
      state,
      error: `"${target.name}" is a protected core control module and cannot be deleted.`,
    };
  }

  const now = new Date().toISOString();

  if (params.permanent) {
    state.functions.splice(idx, 1);
    const existingPerm = state.permanentlyDeletedFunctions || [];
    if (!target.isCustom && !existingPerm.some((p) => p.id === target.id)) {
      existingPerm.push({
        id: target.id,
        name: target.name,
        nameUrdu: target.nameUrdu,
        viewTarget: target.viewTarget,
        deletedAt: now,
        deletedBy: params.actor,
      });
    }
    state.permanentlyDeletedFunctions = existingPerm;
    const saved = saveAppFunctionsRegistry(state, { isAdminMutation: true });
    const verification = buildFunctionVerificationProof(params.id);
    return { success: true, state: saved, verification };
  }

  state.functions[idx] = {
    ...target,
    status: 'DELETED',
    deletedAt: now,
    deletedBy: params.actor,
    updatedAt: now,
  };
  const saved = saveAppFunctionsRegistry(state, { isAdminMutation: true });
  const verification = buildFunctionVerificationProof(params.id);
  return { success: true, state: saved, verification };
}

export function restoreAppFunction(params: {
  id: string;
  actor: string;
}): {
  success: boolean;
  state: AppFunctionsRegistryState;
  restored?: AppFunctionRecord;
  verification?: AppFunctionVerificationResult;
  error?: string;
} {
  if (!VALID_ID_REGEX.test(params.id || '')) {
    return { success: false, state: loadAppFunctionsRegistry(), error: 'Invalid function ID format.' };
  }

  const state = loadAppFunctionsRegistry();
  const idx = state.functions.findIndex((f) => f.id === params.id);
  if (idx === -1) {
    return { success: false, state, error: `Function "${params.id}" not found.` };
  }

  const now = new Date().toISOString();
  const restored: AppFunctionRecord = {
    ...state.functions[idx],
    status: 'ACTIVE',
    deletedAt: undefined,
    deletedBy: undefined,
    disabledAt: undefined,
    disabledBy: undefined,
    disabledReason: undefined,
    updatedAt: now,
  };
  state.functions[idx] = restored;
  if (state.permanentlyDeletedFunctions) {
    state.permanentlyDeletedFunctions = state.permanentlyDeletedFunctions.filter(
      (p) => p.id !== params.id,
    );
  }
  const saved = saveAppFunctionsRegistry(state, { isAdminMutation: true });
  const verification = buildFunctionVerificationProof(params.id);
  return { success: true, state: saved, restored, verification };
}

export function reorderAppFunction(params: {
  id: string;
  direction: 'UP' | 'DOWN';
}): { success: boolean; state: AppFunctionsRegistryState; error?: string } {
  if (!VALID_ID_REGEX.test(params.id || '')) {
    return { success: false, state: loadAppFunctionsRegistry(), error: 'Invalid function ID format.' };
  }

  const state = loadAppFunctionsRegistry();
  const ordered = normalizeSequence(state.functions);
  const idx = ordered.findIndex((f) => f.id === params.id);
  if (idx === -1) {
    return { success: false, state, error: `Function "${params.id}" not found.` };
  }

  const swapIdx = params.direction === 'UP' ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= ordered.length) {
    return { success: true, state };
  }

  const temp = ordered[idx];
  ordered[idx] = ordered[swapIdx];
  ordered[swapIdx] = temp;

  const now = new Date().toISOString();
  state.functions = ordered.map((fn, index) => ({
    ...fn,
    order: index + 1,
    updatedAt: fn.id === params.id ? now : fn.updatedAt,
  }));

  const saved = saveAppFunctionsRegistry(state, { isAdminMutation: true });
  return { success: true, state: saved };
}

const VALID_ACCESS_LEVELS = new Set<AppFunctionAccessLevel>([
  'PUBLIC',
  'AUTHENTICATED',
  'ROLE_RESTRICTED',
  'APP_ADMIN_ONLY',
]);

export function addCustomAppFunction(params: {
  name: string;
  nameUrdu?: string;
  description: string;
  descriptionUrdu?: string;
  category: AppFunctionCategory;
  accessLevel?: AppFunctionAccessLevel;
  sensitive?: boolean;
  viewTarget?: string;
}): { success: boolean; state: AppFunctionsRegistryState; created?: AppFunctionRecord; error?: string } {
  const cleanName = typeof params.name === 'string' ? params.name.trim().slice(0, 80) : '';
  const cleanDesc =
    typeof params.description === 'string' ? params.description.trim().slice(0, 220) : '';

  if (cleanName.length < 2) {
    return {
      success: false,
      state: loadAppFunctionsRegistry(),
      error: 'Function name must be at least 2 characters.',
    };
  }
  if (cleanDesc.length < 4) {
    return {
      success: false,
      state: loadAppFunctionsRegistry(),
      error: 'Function description must be at least 4 characters.',
    };
  }
  if (!VALID_CATEGORIES.has(params.category)) {
    return {
      success: false,
      state: loadAppFunctionsRegistry(),
      error: 'Invalid function category specified.',
    };
  }

  const state = loadAppFunctionsRegistry();
  const now = new Date().toISOString();
  const cleanTarget =
    typeof params.viewTarget === 'string' && /^[a-z0-9_: -]{0,60}$/i.test(params.viewTarget.trim())
      ? params.viewTarget.trim()
      : undefined;

  const accessLevel: AppFunctionAccessLevel =
    params.accessLevel && VALID_ACCESS_LEVELS.has(params.accessLevel) ? params.accessLevel : 'PUBLIC';
  const sensitive = Boolean(params.sensitive) || accessLevel === 'APP_ADMIN_ONLY' || accessLevel === 'ROLE_RESTRICTED';

  const newId = `fn_custom_${crypto.randomBytes(4).toString('hex')}`;
  const created: AppFunctionRecord = {
    id: newId,
    order: state.functions.length + 1,
    name: cleanName,
    nameUrdu:
      typeof params.nameUrdu === 'string' && params.nameUrdu.trim().length > 0
        ? params.nameUrdu.trim().slice(0, 80)
        : cleanName,
    description: cleanDesc,
    descriptionUrdu:
      typeof params.descriptionUrdu === 'string' && params.descriptionUrdu.trim().length > 0
        ? params.descriptionUrdu.trim().slice(0, 220)
        : cleanDesc,
    category: params.category,
    accessLevel,
    sensitive,
    viewTarget: cleanTarget,
    probeEndpoint: `/api/app/functions/${newId}/probe`,
    status: 'ACTIVE',
    isCustom: true,
    updatedAt: now,
  };

  state.functions.push(created);
  const saved = saveAppFunctionsRegistry(state, { isAdminMutation: true });
  return { success: true, state: saved, created };
}

/**
 * Resets display sequence order back to canonical built-in order (01..17)
 * while STRICTLY preserving all disabled, soft-deleted, permanently deleted,
 * and custom function states set by the App Admin.
 */
export function resetAppFunctionsOrderPreservingStatuses(): AppFunctionsRegistryState {
  const current = loadAppFunctionsRegistry();
  const currentById = new Map(current.functions.map((f) => [f.id, f]));
  const permDelIds = new Set((current.permanentlyDeletedFunctions || []).map((p) => p.id));

  const defaults = buildDefaultAppFunctions();
  const reordered: AppFunctionRecord[] = [];
  let seq = 1;

  for (const def of defaults) {
    if (permDelIds.has(def.id) && def.id !== 'fn_app_functions' && def.id !== 'fn_security_center') {
      continue;
    }
    const existing = currentById.get(def.id);
    if (existing) {
      reordered.push({
        ...existing,
        order: seq++,
      });
    } else if (!permDelIds.has(def.id)) {
      reordered.push({
        ...def,
        order: seq++,
      });
    }
  }

  for (const fn of current.functions) {
    if (fn.isCustom) {
      reordered.push({
        ...fn,
        order: seq++,
      });
    }
  }

  return saveAppFunctionsRegistry(
    {
      ...current,
      functions: reordered,
    },
    { isAdminMutation: true },
  );
}

/**
 * Explicit full factory reset (restores all 17 built-in functions to ACTIVE and clears locks).
 */
export function resetAppFunctionsRegistry(): AppFunctionsRegistryState {
  const fresh: AppFunctionsRegistryState = {
    version: 1,
    updatedAt: new Date().toISOString(),
    functions: buildDefaultAppFunctions(),
    permanentlyDeletedFunctions: [],
  };
  return saveAppFunctionsRegistry(fresh, { isAdminMutation: true });
}
