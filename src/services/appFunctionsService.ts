import {
  AppFunctionCategory,
  AppFunctionRecord,
  AppFunctionsSummary,
  AppFunctionStatus,
} from '../types/appFunctions';
import { authService } from './authService';

type FunctionsListener = (functions: AppFunctionRecord[], summary: AppFunctionsSummary) => void;

const STORAGE_CACHE_KEY = 'cricsphere_app_functions_cache';

const DEFAULT_FALLBACK_FUNCTIONS: AppFunctionRecord[] = [
  {
    id: 'fn_home_workspace',
    order: 1,
    name: 'Home Command Workspace',
    nameUrdu: 'ہوم کمانڈ ورک اسپیس',
    description: 'Central landing dashboard with live match radar and quick actions.',
    descriptionUrdu: 'مرکزی ہوم ڈیش بورڈ، لائیو میچز اور فوری ایکشنز۔',
    category: 'MATCH_SCORING',
    viewTarget: 'workspace',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_live_match',
    order: 2,
    name: 'Live Match Ball-by-Ball Scoring',
    nameUrdu: 'لائیو میچ بال بائی بال اسکورنگ',
    description: 'Official MCC 42-law scorer console, extras matrix, and DLS rain targets.',
    descriptionUrdu: 'گیند بہ گیند اسکورنگ، آؤٹس، ایکسٹراز اور ڈی ایل ایس حساب۔',
    category: 'MATCH_SCORING',
    viewTarget: 'live_match',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_matches_center',
    order: 3,
    name: 'Matches Center & Public Scoreboard',
    nameUrdu: 'میچز سینٹر اور پبلک اسکور بورڈ',
    description: 'Live, upcoming, and completed match listings with public scorecard links.',
    descriptionUrdu: 'لائیو، آنے والے اور مکمل میچز اور عوامی اسکور کارڈ۔',
    category: 'MATCH_SCORING',
    viewTarget: 'matches',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_tournaments',
    order: 4,
    name: 'Tournaments, Leagues & Points Tables',
    nameUrdu: 'ٹورنامنٹس، لیگز اور پوائنٹس ٹیبل',
    description: 'Multi-team pools, fixtures generator, and ICC Net Run Rate standings.',
    descriptionUrdu: 'ٹورنامنٹ پولز، شیڈول اور نیٹ رن ریٹ پوائنٹس ٹیبل۔',
    category: 'COMPETITIONS_BOARDS',
    viewTarget: 'tournaments',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_team_registration',
    order: 5,
    name: 'Team & Squad Registration',
    nameUrdu: 'ٹیم اور اسکواڈ رجسٹریشن',
    description: 'Club team creation, squad rosters, captains, and kit configuration.',
    descriptionUrdu: 'کلب ٹیمز کی رجسٹریشن، اسکواڈ اور کپتان کا انتخاب۔',
    category: 'COMPETITIONS_BOARDS',
    viewTarget: 'modal:register_team',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_cricket_boards',
    order: 6,
    name: 'Cricket Boards & Affiliations',
    nameUrdu: 'کرکٹ بورڈز اور الحاق',
    description: 'Regional and national cricket boards, seasons, officials, and governance.',
    descriptionUrdu: 'علاقائی و قومی کرکٹ بورڈز، سیزنز اور عہدیدار۔',
    category: 'COMPETITIONS_BOARDS',
    viewTarget: 'boards',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_academy_players',
    order: 7,
    name: 'Academy Players & Career Profiles',
    nameUrdu: 'اکیڈمی کھلاڑی اور پروفائلز',
    description: 'Player registry, batting/bowling records, fitness logs, and printable reports.',
    descriptionUrdu: 'کھلاڑیوں کا ریکارڈ، بیٹنگ و بولنگ اسٹیٹس اور فٹنس رپورٹ۔',
    category: 'ACADEMY_COACHING',
    viewTarget: 'players',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_training_sessions',
    order: 8,
    name: 'Training Sessions & Smart Targets',
    nameUrdu: 'ٹریننگ سیشنز اور اسمارٹ ٹارگٹس',
    description: 'Practice schedules, attendance tracking, and custom player KPI targets.',
    descriptionUrdu: 'پریکٹس سیشنز، حاضری اور کھلاڑیوں کے ہدف۔',
    category: 'ACADEMY_COACHING',
    viewTarget: 'sessions',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_ai_coach',
    order: 9,
    name: 'AI Biomechanical Coach & Vision',
    nameUrdu: 'اے آئی بائیو مکینکس کوچ',
    description: 'Bowling action video diagnostics, flaw detection, and correction plans.',
    descriptionUrdu: 'بولنگ ایکشن کی ویڈیو جانچ اور تکنیکی اصلاحی پلان۔',
    category: 'ACADEMY_COACHING',
    viewTarget: 'ai_coach',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_broadcast_center',
    order: 10,
    name: 'Broadcast Center & OBS 60fps Overlays',
    nameUrdu: 'براڈکاسٹ سینٹر اور او بی ایس اوورلے',
    description: 'Transparent 1080p60 scorebugs, lower-thirds, and OBS/vMix stream keys.',
    descriptionUrdu: 'ٹی وی طرز کے لائیو گرافکس، اسکور بگ اور اسٹریمنگ لنکس۔',
    category: 'BROADCAST_REVENUE',
    viewTarget: 'broadcast_center',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_live_advertising',
    order: 11,
    name: 'Live Ad Creative Marketplace',
    nameUrdu: 'لائیو اشتہارات مارکیٹ پلیس',
    description: 'In-match sponsor banners, live broadcast ad slots, and campaign billing.',
    descriptionUrdu: 'میچ کے دوران اسپانسر اشتہارات اور مہم کی بُکنگ۔',
    category: 'BROADCAST_REVENUE',
    viewTarget: 'advertising',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_payments_billing',
    order: 12,
    name: 'Payments, Subscriptions & Checkout',
    nameUrdu: 'پیمنٹس اور سبسکرپشنز',
    description: 'Pro plans, user invoices, wallets, and revenue operations dashboard.',
    descriptionUrdu: 'پرو پلانز، بلنگ، والٹس اور پیمنٹ کنٹرول۔',
    category: 'BROADCAST_REVENUE',
    viewTarget: 'modal:payments',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_notifications',
    order: 13,
    name: 'Notifications & Match Alerts',
    nameUrdu: 'نوٹیفکیشنز اور الرٹس',
    description: 'System announcements, match milestones, and coaching notifications.',
    descriptionUrdu: 'میچ الرٹس، اعلانات اور کوچنگ پیغامات۔',
    category: 'PLATFORM_SECURITY',
    viewTarget: 'modal:notifications',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_global_themes',
    order: 14,
    name: 'Appearance & Global Theme Engine',
    nameUrdu: 'تھیمز اور ظاہری ڈیزائن',
    description: 'Stadium color themes, daylight outdoor mode, and global UI styling.',
    descriptionUrdu: 'ڈارک اور ڈے لائٹ اسٹیڈیم تھیمز اور کلر کنٹرول۔',
    category: 'PLATFORM_SECURITY',
    viewTarget: 'modal:themes',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_security_center',
    order: 15,
    name: 'Security Center & Master RBAC',
    nameUrdu: 'سیکیورٹی سینٹر اور اختیارات',
    description: 'Session monitor, 2FA factors, audit log, and administrator role controls.',
    descriptionUrdu: 'سیکیورٹی آڈٹ، لاگ ان سیشنز اور ایڈمن اختیارات۔',
    category: 'PLATFORM_SECURITY',
    viewTarget: 'modal:security',
    status: 'ACTIVE',
    isProtectedCore: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_ai_command_center',
    order: 16,
    name: 'AI Command Center & Autonomous Fleet',
    nameUrdu: 'اے آئی کمانڈ سینٹر',
    description: 'Central Intelligence R-01 orchestrator, architecture graph, and diagnostics.',
    descriptionUrdu: 'مرکزی اے آئی کنٹرول روم، روبوٹ فلیٹ اور تشخیص۔',
    category: 'PLATFORM_SECURITY',
    viewTarget: 'ai_command_center',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_app_functions',
    order: 17,
    name: 'App Functions Control Dashboard',
    nameUrdu: 'ایپ فنکشنز کنٹرول ڈیش بورڈ',
    description: 'Master ordered registry to enable, pause, reorder, or delete app functions.',
    descriptionUrdu: 'ایپ کے تمام فنکشنز کو ترتیب سے دیکھنے، بند کرنے یا حذف کرنے کا ڈیش بورڈ۔',
    category: 'PLATFORM_SECURITY',
    viewTarget: 'app_functions',
    status: 'ACTIVE',
    isProtectedCore: true,
    updatedAt: new Date().toISOString(),
  },
];

function buildAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = authService.getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function summarize(list: AppFunctionRecord[]): AppFunctionsSummary {
  return {
    total: list.length,
    active: list.filter((f) => f.status === 'ACTIVE').length,
    disabled: list.filter((f) => f.status === 'DISABLED').length,
    deleted: list.filter((f) => f.status === 'DELETED').length,
  };
}

class AppFunctionsService {
  private functions: AppFunctionRecord[] = DEFAULT_FALLBACK_FUNCTIONS;
  private listeners: FunctionsListener[] = [];

  constructor() {
    this.loadCache();
  }

  private loadCache() {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
    try {
      const cached = localStorage.getItem(STORAGE_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as AppFunctionRecord[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.functions = parsed;
        }
      }
    } catch {
      // ignore invalid cache
    }
  }

  private saveCache(list: AppFunctionRecord[]) {
    this.functions = [...list].sort((a, b) => a.order - b.order);
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify(this.functions));
      } catch {
        // ignore storage quota errors
      }
    }
    this.notify();
  }

  private notify() {
    const summary = this.getSummary();
    const copy = this.getFunctions();
    this.listeners.forEach((cb) => cb(copy, summary));
  }

  public subscribe(cb: FunctionsListener): () => void {
    this.listeners.push(cb);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== cb);
    };
  }

  public getFunctions(): AppFunctionRecord[] {
    return [...this.functions].sort((a, b) => a.order - b.order);
  }

  public getSummary(): AppFunctionsSummary {
    return summarize(this.functions);
  }

  public getFunctionByViewTarget(target: string): AppFunctionRecord | undefined {
    const normalizedTarget = target === 'competitions' ? 'tournaments'
      : target === 'dashboard' || target === 'home' ? 'workspace'
      : target === 'ai_command' ? 'ai_command_center'
      : target === 'broadcast' ? 'broadcast_center'
      : target === 'plans' ? 'sessions'
      : target === 'my_cricket' || target === 'player_detail' ? 'players'
      : target === 'public_scoreboard' ? 'matches'
      : target === 'board_dashboard' ? 'boards'
      : target;

    return this.functions.find(
      (f) => f.viewTarget === normalizedTarget || f.viewTarget === target,
    );
  }

  public isTargetEnabled(target: string): {
    allowed: boolean;
    status: AppFunctionStatus;
    record?: AppFunctionRecord;
  } {
    if (target === 'app_functions' || target === 'modal:security') {
      const rec = this.getFunctionByViewTarget(target);
      return { allowed: true, status: 'ACTIVE', record: rec };
    }
    const rec = this.getFunctionByViewTarget(target);
    if (!rec) {
      return { allowed: true, status: 'ACTIVE' };
    }
    return {
      allowed: rec.status === 'ACTIVE',
      status: rec.status,
      record: rec,
    };
  }

  public async fetchFunctions(): Promise<AppFunctionRecord[]> {
    const res = await fetch('/api/app/functions');
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error || 'Failed to load app functions registry');
    }
    this.saveCache(json.functions);
    return this.getFunctions();
  }

  public async setFunctionStatus(
    id: string,
    status: 'ACTIVE' | 'DISABLED',
    reason?: string,
  ): Promise<AppFunctionRecord[]> {
    const res = await fetch(`/api/app/functions/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: buildAuthHeaders(),
      body: JSON.stringify({ status, reason }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error || 'Failed to update function status');
    }
    this.saveCache(json.functions);
    return this.getFunctions();
  }

  public async deleteFunction(id: string, permanent = false): Promise<AppFunctionRecord[]> {
    const url = permanent
      ? `/api/app/functions/${encodeURIComponent(id)}?permanent=true`
      : `/api/app/functions/${encodeURIComponent(id)}`;
    const res = await fetch(url, {
      method: 'DELETE',
      headers: buildAuthHeaders(),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error || 'Failed to delete function');
    }
    this.saveCache(json.functions);
    return this.getFunctions();
  }

  public async restoreFunction(id: string): Promise<AppFunctionRecord[]> {
    const res = await fetch(`/api/app/functions/${encodeURIComponent(id)}/restore`, {
      method: 'POST',
      headers: buildAuthHeaders(),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error || 'Failed to restore function');
    }
    this.saveCache(json.functions);
    return this.getFunctions();
  }

  public async reorderFunction(id: string, direction: 'UP' | 'DOWN'): Promise<AppFunctionRecord[]> {
    const res = await fetch('/api/app/functions/reorder', {
      method: 'POST',
      headers: buildAuthHeaders(),
      body: JSON.stringify({ id, direction }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error || 'Failed to reorder function');
    }
    this.saveCache(json.functions);
    return this.getFunctions();
  }

  public async addCustomFunction(payload: {
    name: string;
    nameUrdu?: string;
    description: string;
    descriptionUrdu?: string;
    category: AppFunctionCategory;
    viewTarget?: string;
  }): Promise<AppFunctionRecord[]> {
    const res = await fetch('/api/app/functions', {
      method: 'POST',
      headers: buildAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error || 'Failed to add custom function');
    }
    this.saveCache(json.functions);
    return this.getFunctions();
  }

  public async resetToDefaults(): Promise<AppFunctionRecord[]> {
    const res = await fetch('/api/app/functions/reset', {
      method: 'POST',
      headers: buildAuthHeaders(),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error || 'Failed to reset app functions');
    }
    this.saveCache(json.functions);
    return this.getFunctions();
  }
}

export const appFunctionsService = new AppFunctionsService();
