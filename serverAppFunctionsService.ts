import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  AppFunctionCategory,
  AppFunctionRecord,
  AppFunctionsRegistryState,
  AppFunctionsSummary,
  AppFunctionStatus,
} from './src/types/appFunctions';

const DATA_DIR = path.join(process.cwd(), 'data');
const REGISTRY_FILE = path.join(DATA_DIR, 'app_functions_registry.json');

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
      viewTarget: 'workspace',
    },
    {
      id: 'fn_live_match',
      name: 'Live Match Ball-by-Ball Scoring',
      nameUrdu: 'لائیو میچ بال بائی بال اسکورنگ',
      description: 'Official MCC 42-law scorer console, extras matrix, and DLS rain targets.',
      descriptionUrdu: 'گیند بہ گیند اسکورنگ، آؤٹس، ایکسٹراز اور ڈی ایل ایس حساب۔',
      category: 'MATCH_SCORING',
      viewTarget: 'live_match',
    },
    {
      id: 'fn_matches_center',
      name: 'Matches Center & Public Scoreboard',
      nameUrdu: 'میچز سینٹر اور پبلک اسکور بورڈ',
      description: 'Live, upcoming, and completed match listings with public scorecard links.',
      descriptionUrdu: 'لائیو، آنے والے اور مکمل میچز اور عوامی اسکور کارڈ۔',
      category: 'MATCH_SCORING',
      viewTarget: 'matches',
    },
    {
      id: 'fn_tournaments',
      name: 'Tournaments, Leagues & Points Tables',
      nameUrdu: 'ٹورنامنٹس، لیگز اور پوائنٹس ٹیبل',
      description: 'Multi-team pools, fixtures generator, and ICC Net Run Rate standings.',
      descriptionUrdu: 'ٹورنامنٹ پولز، شیڈول اور نیٹ رن ریٹ پوائنٹس ٹیبل۔',
      category: 'COMPETITIONS_BOARDS',
      viewTarget: 'tournaments',
    },
    {
      id: 'fn_team_registration',
      name: 'Team & Squad Registration',
      nameUrdu: 'ٹیم اور اسکواڈ رجسٹریشن',
      description: 'Club team creation, squad rosters, captains, and kit configuration.',
      descriptionUrdu: 'کلب ٹیمز کی رجسٹریشن، اسکواڈ اور کپتان کا انتخاب۔',
      category: 'COMPETITIONS_BOARDS',
      viewTarget: 'modal:register_team',
    },
    {
      id: 'fn_cricket_boards',
      name: 'Cricket Boards & Affiliations',
      nameUrdu: 'کرکٹ بورڈز اور الحاق',
      description: 'Regional and national cricket boards, seasons, officials, and governance.',
      descriptionUrdu: 'علاقائی و قومی کرکٹ بورڈز، سیزنز اور عہدیدار۔',
      category: 'COMPETITIONS_BOARDS',
      viewTarget: 'boards',
    },
    {
      id: 'fn_academy_players',
      name: 'Academy Players & Career Profiles',
      nameUrdu: 'اکیڈمی کھلاڑی اور پروفائلز',
      description: 'Player registry, batting/bowling records, fitness logs, and printable reports.',
      descriptionUrdu: 'کھلاڑیوں کا ریکارڈ، بیٹنگ و بولنگ اسٹیٹس اور فٹنس رپورٹ۔',
      category: 'ACADEMY_COACHING',
      viewTarget: 'players',
    },
    {
      id: 'fn_training_sessions',
      name: 'Training Sessions & Smart Targets',
      nameUrdu: 'ٹریننگ سیشنز اور اسمارٹ ٹارگٹس',
      description: 'Practice schedules, attendance tracking, and custom player KPI targets.',
      descriptionUrdu: 'پریکٹس سیشنز، حاضری اور کھلاڑیوں کے ہدف۔',
      category: 'ACADEMY_COACHING',
      viewTarget: 'sessions',
    },
    {
      id: 'fn_ai_coach',
      name: 'AI Biomechanical Coach & Vision',
      nameUrdu: 'اے آئی بائیو مکینکس کوچ',
      description: 'Bowling action video diagnostics, flaw detection, and correction plans.',
      descriptionUrdu: 'بولنگ ایکشن کی ویڈیو جانچ اور تکنیکی اصلاحی پلان۔',
      category: 'ACADEMY_COACHING',
      viewTarget: 'ai_coach',
    },
    {
      id: 'fn_broadcast_center',
      name: 'Broadcast Center & OBS 60fps Overlays',
      nameUrdu: 'براڈکاسٹ سینٹر اور او بی ایس اوورلے',
      description: 'Transparent 1080p60 scorebugs, lower-thirds, and OBS/vMix stream keys.',
      descriptionUrdu: 'ٹی وی طرز کے لائیو گرافکس، اسکور بگ اور اسٹریمنگ لنکس۔',
      category: 'BROADCAST_REVENUE',
      viewTarget: 'broadcast_center',
    },
    {
      id: 'fn_live_advertising',
      name: 'Live Ad Creative Marketplace',
      nameUrdu: 'لائیو اشتہارات مارکیٹ پلیس',
      description: 'In-match sponsor banners, live broadcast ad slots, and campaign billing.',
      descriptionUrdu: 'میچ کے دوران اسپانسر اشتہارات اور مہم کی بُکنگ۔',
      category: 'BROADCAST_REVENUE',
      viewTarget: 'advertising',
    },
    {
      id: 'fn_payments_billing',
      name: 'Payments, Subscriptions & Checkout',
      nameUrdu: 'پیمنٹس اور سبسکرپشنز',
      description: 'Pro plans, user invoices, wallets, and revenue operations dashboard.',
      descriptionUrdu: 'پرو پلانز، بلنگ، والٹس اور پیمنٹ کنٹرول۔',
      category: 'BROADCAST_REVENUE',
      viewTarget: 'modal:payments',
    },
    {
      id: 'fn_notifications',
      name: 'Notifications & Match Alerts',
      nameUrdu: 'نوٹیفکیشنز اور الرٹس',
      description: 'System announcements, match milestones, and coaching notifications.',
      descriptionUrdu: 'میچ الرٹس، اعلانات اور کوچنگ پیغامات۔',
      category: 'PLATFORM_SECURITY',
      viewTarget: 'modal:notifications',
    },
    {
      id: 'fn_global_themes',
      name: 'Appearance & Global Theme Engine',
      nameUrdu: 'تھیمز اور ظاہری ڈیزائن',
      description: 'Stadium color themes, daylight outdoor mode, and global UI styling.',
      descriptionUrdu: 'ڈارک اور ڈے لائٹ اسٹیڈیم تھیمز اور کلر کنٹرول۔',
      category: 'PLATFORM_SECURITY',
      viewTarget: 'modal:themes',
    },
    {
      id: 'fn_security_center',
      name: 'Security Center & Master RBAC',
      nameUrdu: 'سیکیورٹی سینٹر اور اختیارات',
      description: 'Session monitor, 2FA factors, audit log, and administrator role controls.',
      descriptionUrdu: 'سیکیورٹی آڈٹ، لاگ ان سیشنز اور ایڈمن اختیارات۔',
      category: 'PLATFORM_SECURITY',
      viewTarget: 'modal:security',
      isProtectedCore: true,
    },
    {
      id: 'fn_ai_command_center',
      name: 'AI Command Center & Autonomous Fleet',
      nameUrdu: 'اے آئی کمانڈ سینٹر',
      description: 'Central Intelligence R-01 orchestrator, architecture graph, and diagnostics.',
      descriptionUrdu: 'مرکزی اے آئی کنٹرول روم، روبوٹ فلیٹ اور تشخیص۔',
      category: 'PLATFORM_SECURITY',
      viewTarget: 'ai_command_center',
    },
    {
      id: 'fn_app_functions',
      name: 'App Functions Control Dashboard',
      nameUrdu: 'ایپ فنکشنز کنٹرول ڈیش بورڈ',
      description: 'Master ordered registry to enable, pause, reorder, or delete app functions.',
      descriptionUrdu: 'ایپ کے تمام فنکشنز کو ترتیب سے دیکھنے، بند کرنے یا حذف کرنے کا ڈیش بورڈ۔',
      category: 'PLATFORM_SECURITY',
      viewTarget: 'app_functions',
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
  for (const fn of list) {
    if (fn.status === 'ACTIVE') active++;
    else if (fn.status === 'DISABLED') disabled++;
    else if (fn.status === 'DELETED') deleted++;
  }
  return {
    total: list.length,
    active,
    disabled,
    deleted,
  };
}

export function loadAppFunctionsRegistry(): AppFunctionsRegistryState {
  ensureDataDir();
  if (fs.existsSync(REGISTRY_FILE)) {
    try {
      const raw = fs.readFileSync(REGISTRY_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<AppFunctionsRegistryState>;
      if (Array.isArray(parsed.functions) && parsed.functions.length > 0) {
        const existingIds = new Set(parsed.functions.map((f) => f.id));
        const defaults = buildDefaultAppFunctions();
        const merged = [...parsed.functions];
        // Ensure protected core control dashboard is always present so admin can manage functions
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
    } catch (err) {
      console.error('Failed to parse app_functions_registry.json; seeding defaults:', err);
    }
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
  fs.writeFileSync(REGISTRY_FILE, JSON.stringify(normalized, null, 2), 'utf-8');
  return normalized;
}

export function updateAppFunctionStatus(params: {
  id: string;
  status: Extract<AppFunctionStatus, 'ACTIVE' | 'DISABLED'>;
  actor: string;
  reason?: string;
}): { success: boolean; state: AppFunctionsRegistryState; updated?: AppFunctionRecord; error?: string } {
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
  return { success: true, state: saved, updated };
}

export function softDeleteAppFunction(params: {
  id: string;
  actor: string;
  permanent?: boolean;
}): { success: boolean; state: AppFunctionsRegistryState; error?: string } {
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
    return { success: true, state: saved };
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
  return { success: true, state: saved };
}

export function restoreAppFunction(params: {
  id: string;
  actor: string;
}): { success: boolean; state: AppFunctionsRegistryState; restored?: AppFunctionRecord; error?: string } {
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
  return { success: true, state: saved, restored };
}

export function reorderAppFunction(params: {
  id: string;
  direction: 'UP' | 'DOWN';
}): { success: boolean; state: AppFunctionsRegistryState; error?: string } {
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

export function addCustomAppFunction(params: {
  name: string;
  nameUrdu?: string;
  description: string;
  descriptionUrdu?: string;
  category: AppFunctionCategory;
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

  const created: AppFunctionRecord = {
    id: `fn_custom_${crypto.randomBytes(4).toString('hex')}`,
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
    viewTarget: cleanTarget,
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
