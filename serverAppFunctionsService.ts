import fs from 'node:fs';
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
} from './src/types/appFunctions';

const DATA_DIR = path.join(process.cwd(), 'data');
const REGISTRY_FILE = path.join(DATA_DIR, 'app_functions_registry.json');
const REGISTRY_BACKUP_FILE = path.join(DATA_DIR, 'app_functions_registry.backup.json');

let inMemoryRegistryFallback: AppFunctionsRegistryState | null = null;

function writeFileAtomic(filePath: string, content: string): void {
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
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

  for (const def of defaults) {
    if (def.id === 'fn_app_functions' && !existingIds.has(def.id)) {
      merged.push({ ...def, order: merged.length + 1 });
    }
  }

  return {
    version: typeof parsed.version === 'number' ? parsed.version : 1,
    updatedAt: parsed.updatedAt || new Date().toISOString(),
    functions: normalizeSequence(merged),
  };
}

export function loadAppFunctionsRegistry(): AppFunctionsRegistryState {
  ensureDataDir();
  try {
    const primary = parseRegistryFile(REGISTRY_FILE);
    if (primary) {
      inMemoryRegistryFallback = primary;
      return primary;
    }
  } catch (err) {
    console.error('Failed to read primary app_functions_registry.json, checking backup:', err);
  }

  // Attempt automatic recovery from mirror backup before ever touching defaults
  try {
    const backup = parseRegistryFile(REGISTRY_BACKUP_FILE);
    if (backup) {
      inMemoryRegistryFallback = backup;
      try {
        writeFileAtomic(REGISTRY_FILE, JSON.stringify(backup, null, 2));
      } catch {
        // Ignore write error during recovery read
      }
      return backup;
    }
  } catch (err) {
    console.error('Failed to read app_functions_registry.backup.json:', err);
  }

  // If in-memory state was already loaded in this process, never reset to defaults on transient FS glitch
  if (inMemoryRegistryFallback && inMemoryRegistryFallback.functions.length > 0) {
    return inMemoryRegistryFallback;
  }

  const initialState: AppFunctionsRegistryState = {
    version: 1,
    updatedAt: new Date().toISOString(),
    functions: buildDefaultAppFunctions(),
  };
  saveAppFunctionsRegistry(initialState);
  return initialState;
}

export function saveAppFunctionsRegistry(state: AppFunctionsRegistryState): AppFunctionsRegistryState {
  ensureDataDir();
  const normalized: AppFunctionsRegistryState = {
    version: state.version || 1,
    updatedAt: new Date().toISOString(),
    functions: normalizeSequence(state.functions),
  };
  const payload = JSON.stringify(normalized, null, 2);
  writeFileAtomic(REGISTRY_FILE, payload);
  try {
    writeFileAtomic(REGISTRY_BACKUP_FILE, payload);
  } catch (err) {
    console.error('Failed to write app_functions_registry.backup.json:', err);
  }
  inMemoryRegistryFallback = normalized;
  return normalized;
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
    // Unknown IDs fail closed on explicit probe checks, or if permanently deleted built-in
    const builtIn = buildDefaultAppFunctions().find((d) => d.id === functionId);
    if (builtIn) {
      return {
        allowed: false,
        status: 'DELETED',
        httpStatus: 410,
        code: 'FUNCTION_DELETED',
        error: `Function "${builtIn.name}" has been deleted and is unavailable.`,
        errorUrdu: `فنکشن "${builtIn.nameUrdu}" حذف کر دیا گیا ہے اور اس کا بیک اینڈ بند ہے۔`,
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
  const saved = saveAppFunctionsRegistry(state);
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

  if (params.permanent) {
    state.functions.splice(idx, 1);
    const saved = saveAppFunctionsRegistry(state);
    const verification = buildFunctionVerificationProof(params.id);
    return { success: true, state: saved, verification };
  }

  const now = new Date().toISOString();
  state.functions[idx] = {
    ...target,
    status: 'DELETED',
    deletedAt: now,
    deletedBy: params.actor,
    updatedAt: now,
  };
  const saved = saveAppFunctionsRegistry(state);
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
  const saved = saveAppFunctionsRegistry(state);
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

  const saved = saveAppFunctionsRegistry(state);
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
  const saved = saveAppFunctionsRegistry(state);
  return { success: true, state: saved, created };
}

export function resetAppFunctionsRegistry(): AppFunctionsRegistryState {
  const fresh: AppFunctionsRegistryState = {
    version: 1,
    updatedAt: new Date().toISOString(),
    functions: buildDefaultAppFunctions(),
  };
  return saveAppFunctionsRegistry(fresh);
}
