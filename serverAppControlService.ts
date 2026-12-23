import fs from 'fs';
import path from 'path';
import {
  AppThemeId,
  ThemeDefinition,
  AppGlobalSettings,
} from './src/types/aiAgentTypes';

const DATA_DIR = path.join(process.cwd(), 'data');
const SETTINGS_FILE = path.join(DATA_DIR, 'app_global_settings.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export const DEFAULT_SERVER_THEME_ID: AppThemeId = 'obsidian_arena';

export const SERVER_AVAILABLE_THEMES: Record<AppThemeId, ThemeDefinition> = {
  obsidian_arena: {
    id: 'obsidian_arena',
    name: 'Obsidian Arena',
    nameUrdu: 'اوبسیڈین ایرینا (جدید ڈارک)',
    tagline: 'Sleek broadcast obsidian with electric mint & sky contrast',
    description:
      'High-contrast dark sports interface built for night scoring, live broadcast hubs, and effortless readability.',
    researchBasis:
      'Balanced deep obsidian surfaces (#070B12) paired with crisp alabaster ink (#F8FAFC) deliver 15.8:1 legibility with zero eye strain.',
    designStyle: 'Broadcast Glass',
    category: 'dark',
    contrastRatio: '15.8:1',
    primaryColor: '#10b981',
    primaryHoverColor: '#059669',
    primaryTextColor: '#04120c',
    accentColor: '#38bdf8',
    surfaceColor: '#0f1623',
    surfaceHoverColor: '#162033',
    surfaceElevatedColor: '#172133',
    backgroundColor: '#070b12',
    bgSubtleColor: '#0b111d',
    textColor: '#f8fafc',
    secondaryTextColor: '#cbd5e1',
    textSubtleColor: '#94a3b8',
    borderColor: '#253349',
    borderSubtleColor: '#1a2638',
    glowColor: 'rgba(16, 185, 129, 0.16)',
    badgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-700',
    rootClass: 'theme-obsidian-arena',
    cardBgClass: 'bg-[#0f1623]',
    accentGradient: 'from-emerald-500 to-cyan-500',
    radiusCard: '18px',
    radiusControl: '12px',
  },
  crisp_daylight: {
    id: 'crisp_daylight',
    name: 'Crisp Daylight',
    nameUrdu: 'کرسپ ڈے لائٹ (روشن سفید)',
    tagline: 'Pure white paper studio with forest green & ink-black labels',
    description:
      'Ultra-clear daylight interface designed for outdoor cricket grounds and bright screens where dark mode disappears.',
    researchBasis:
      '16.9:1 ink-on-paper contrast ratio (#0F172A on #FFFFFF) with deep forest-green action buttons ensures every tab and label stays sharp under sunlight.',
    designStyle: 'Studio Minimal',
    category: 'light',
    contrastRatio: '16.9:1',
    primaryColor: '#047857',
    primaryHoverColor: '#065f46',
    primaryTextColor: '#ffffff',
    accentColor: '#0369a1',
    surfaceColor: '#ffffff',
    surfaceHoverColor: '#f1f5f9',
    surfaceElevatedColor: '#f8fafc',
    backgroundColor: '#eef2f6',
    bgSubtleColor: '#e2e8f0',
    textColor: '#0f172a',
    secondaryTextColor: '#334155',
    textSubtleColor: '#475569',
    borderColor: '#cbd5e1',
    borderSubtleColor: '#dce3ec',
    glowColor: 'rgba(4, 120, 87, 0.08)',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    rootClass: 'theme-crisp-daylight',
    cardBgClass: 'bg-white',
    accentGradient: 'from-emerald-700 to-teal-700',
    radiusCard: '12px',
    radiusControl: '8px',
  },
  lords_pavilion: {
    id: 'lords_pavilion',
    name: 'Pavilion Cream',
    nameUrdu: 'پویلین کریم (کلاسک ورثہ)',
    tagline: 'Warm ivory broadsheet with heritage maroon & espresso ink',
    description:
      'Refined members-club editorial design with warm paper surfaces, crisp hairline frames, and timeless cricket maroon accents.',
    researchBasis:
      'Warm ivory background (#F6F1E7) reduces blue-light glare during long tournament days while preserving 14.9:1 espresso-ink contrast.',
    designStyle: 'Editorial Framed',
    category: 'light',
    contrastRatio: '14.9:1',
    primaryColor: '#881337',
    primaryHoverColor: '#9f1239',
    primaryTextColor: '#fffdf9',
    accentColor: '#14532d',
    surfaceColor: '#fffdf9',
    surfaceHoverColor: '#f4eee2',
    surfaceElevatedColor: '#f7f2e8',
    backgroundColor: '#efe9dc',
    bgSubtleColor: '#e5dccb',
    textColor: '#1c1917',
    secondaryTextColor: '#44403c',
    textSubtleColor: '#57534e',
    borderColor: '#cfc3ae',
    borderSubtleColor: '#dfd6c5',
    glowColor: 'rgba(136, 19, 55, 0.07)',
    badgeClass: 'bg-rose-50 text-rose-900 border-rose-300',
    rootClass: 'theme-lords-pavilion',
    cardBgClass: 'bg-[#fffdf9]',
    accentGradient: 'from-rose-900 to-red-800',
    radiusCard: '8px',
    radiusControl: '6px',
    fontDisplayStyle: "'Georgia', 'Outfit', serif",
  },
  glacier_sport: {
    id: 'glacier_sport',
    name: 'Glacier Sport',
    nameUrdu: 'گلیشیئر سپورٹ (جدید آئس بلو)',
    tagline: 'Cool airy ice-blue surfaces with electric cobalt & teal tabs',
    description:
      'Fresh modern sports-platform layout featuring frosted white panels, sharp cobalt active navigation, and razor-clean tables.',
    researchBasis:
      'Cool sky canvas (#EBF3FA) separated from crisp white cards creates instant depth hierarchy with 15.6:1 navy-ink legibility.',
    designStyle: 'Athletic Frosted',
    category: 'light',
    contrastRatio: '15.6:1',
    primaryColor: '#1d4ed8',
    primaryHoverColor: '#1e40af',
    primaryTextColor: '#ffffff',
    accentColor: '#0d9488',
    surfaceColor: '#ffffff',
    surfaceHoverColor: '#eff6ff',
    surfaceElevatedColor: '#f4f8fc',
    backgroundColor: '#e8f0f8',
    bgSubtleColor: '#d7e5f2',
    textColor: '#0b192c',
    secondaryTextColor: '#243b53',
    textSubtleColor: '#486581',
    borderColor: '#b5cbe0',
    borderSubtleColor: '#cddceb',
    glowColor: 'rgba(29, 78, 216, 0.09)',
    badgeClass: 'bg-blue-50 text-blue-900 border-blue-300',
    rootClass: 'theme-glacier-sport',
    cardBgClass: 'bg-white',
    accentGradient: 'from-blue-700 to-cyan-600',
    radiusCard: '20px',
    radiusControl: '14px',
  },
  royal_championship: {
    id: 'royal_championship',
    name: 'Royal Championship',
    nameUrdu: 'رائل چیمپئن شپ (چارکول و گولڈ)',
    tagline: 'Matte velvet charcoal trimmed in luminous championship gold',
    description:
      'Stately trophy-night theme crafted for cricket boards, leagues, and executive match hubs with unmistakable warmth.',
    researchBasis:
      'High-luminance champagne gold (#F5B301) and warm ivory ink (#FAF7F2) over matte charcoal (#151319) achieve 14.4:1 contrast.',
    designStyle: 'Luxury Framed',
    category: 'dark',
    contrastRatio: '14.4:1',
    primaryColor: '#f5b301',
    primaryHoverColor: '#d99b00',
    primaryTextColor: '#120f08',
    accentColor: '#f59e0b',
    surfaceColor: '#16141b',
    surfaceHoverColor: '#201d27',
    surfaceElevatedColor: '#211e29',
    backgroundColor: '#0b0a0e',
    bgSubtleColor: '#110f15',
    textColor: '#faf7f2',
    secondaryTextColor: '#dcd4c6',
    textSubtleColor: '#b2a898',
    borderColor: '#3a3345',
    borderSubtleColor: '#272230',
    glowColor: 'rgba(245, 179, 1, 0.14)',
    badgeClass: 'bg-amber-950 text-amber-200 border-amber-700',
    rootClass: 'theme-royal-championship',
    cardBgClass: 'bg-[#16141b]',
    accentGradient: 'from-amber-400 to-yellow-500',
    radiusCard: '10px',
    radiusControl: '8px',
  },
  turf_horizon: {
    id: 'turf_horizon',
    name: 'Turf Horizon',
    nameUrdu: 'ٹرف ہورائزن (اسٹیڈیم گرین)',
    tagline: 'Nocturnal stadium turf with floodlight lime & gold accents',
    description:
      'Immersive deep-grass theme honoring iconic floodlit cricket grounds, featuring rounded athletic geometry and mint-white readability.',
    researchBasis:
      'Pure mint-white text (#F0FDF4) and soft sage secondary labels (#CBEAD8) against deep emerald turf (#0A2218) provide 14.8:1 night clarity.',
    designStyle: 'Stadium Curved',
    category: 'dark',
    contrastRatio: '14.8:1',
    primaryColor: '#34d399',
    primaryHoverColor: '#10b981',
    primaryTextColor: '#03150e',
    accentColor: '#fbbf24',
    surfaceColor: '#0a2218',
    surfaceHoverColor: '#103224',
    surfaceElevatedColor: '#113426',
    backgroundColor: '#04120c',
    bgSubtleColor: '#071a12',
    textColor: '#f0fdf4',
    secondaryTextColor: '#cbead8',
    textSubtleColor: '#8fd0ae',
    borderColor: '#1f533e',
    borderSubtleColor: '#143829',
    glowColor: 'rgba(52, 211, 153, 0.18)',
    badgeClass: 'bg-emerald-950 text-emerald-200 border-emerald-600',
    rootClass: 'theme-turf-horizon',
    cardBgClass: 'bg-[#0a2218]',
    accentGradient: 'from-emerald-400 to-lime-400',
    radiusCard: '24px',
    radiusControl: '9999px',
  },
};

const DEFAULT_GLOBAL_SETTINGS: AppGlobalSettings = {
  activeThemeId: DEFAULT_SERVER_THEME_ID,
  featureFlags: {
    aiBallByBallCommentary: true,
    autoDlsCalculation: true,
    alphaOverlay60fps: true,
    highContrastDayMode: false,
    soundEffects: true,
    hapticFeedback: true,
  },
  globalAnnouncement: undefined,
  updatedAt: new Date().toISOString(),
};

const SETTINGS_BACKUP_FILE = path.join(DATA_DIR, 'app_global_settings.backup.json');

function normalizeServerThemeId(raw?: string | null): AppThemeId {
  if (raw && raw in SERVER_AVAILABLE_THEMES) {
    return raw as AppThemeId;
  }
  return DEFAULT_SERVER_THEME_ID;
}

export function loadAppGlobalSettings(): AppGlobalSettings {
  ensureDataDir();
  for (const filePath of [SETTINGS_FILE, SETTINGS_BACKUP_FILE]) {
    if (fs.existsSync(filePath)) {
      try {
        const data = fs.readFileSync(filePath, 'utf-8');
        if (data && data.trim()) {
          const parsed = JSON.parse(data);
          const activeThemeId = normalizeServerThemeId(parsed?.activeThemeId);
          return {
            ...DEFAULT_GLOBAL_SETTINGS,
            ...parsed,
            activeThemeId,
            featureFlags: {
              ...DEFAULT_GLOBAL_SETTINGS.featureFlags,
              ...(parsed?.featureFlags || {}),
            },
          };
        }
      } catch {
        // try next fallback
      }
    }
  }
  saveAppGlobalSettings(DEFAULT_GLOBAL_SETTINGS);
  return DEFAULT_GLOBAL_SETTINGS;
}

export function saveAppGlobalSettings(settings: AppGlobalSettings) {
  ensureDataDir();
  try {
    const payload = JSON.stringify(
      {
        ...settings,
        updatedAt: new Date().toISOString(),
      },
      null,
      2
    );
    const tmpFile = `${SETTINGS_FILE}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpFile, payload, 'utf-8');
    fs.renameSync(tmpFile, SETTINGS_FILE);
    const tmpBackup = `${SETTINGS_BACKUP_FILE}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpBackup, payload, 'utf-8');
    fs.renameSync(tmpBackup, SETTINGS_BACKUP_FILE);
  } catch (err) {
    console.error('Failed to save app global settings:', err);
  }
}

export function updateAppTheme(themeId: AppThemeId, adminUser: string = 'Super Admin'): AppGlobalSettings {
  const current = loadAppGlobalSettings();
  if (!SERVER_AVAILABLE_THEMES[themeId]) {
    throw new Error(`Invalid theme ID: ${themeId}`);
  }

  const nowIso = new Date().toISOString();
  current.activeThemeId = themeId;
  current.lastKnownGoodThemeId = themeId;
  current.isExplicitTheme = true;
  current.themeUpdatedAt = nowIso;
  current.lastAppliedMutation = {
    type: 'THEME_CHANGE',
    description: `Applied theme "${SERVER_AVAILABLE_THEMES[themeId].name}" across entire CricSphere application.`,
    appliedBy: adminUser,
    appliedAt: nowIso,
    appliedAtTimestamp: Date.now(),
    approvedBy: adminUser,
  };

  if (current.stagedMutation && current.stagedMutation.targetThemeId === themeId) {
    current.stagedMutation.status = 'APPROVED';
  }

  saveAppGlobalSettings(current);
  return current;
}

export function stageThemeChangeMutation(params: {
  targetThemeId: AppThemeId;
  title: string;
  researchSummary: string;
  approvalTicketId?: string;
}): AppGlobalSettings {
  const current = loadAppGlobalSettings();
  const safeId = normalizeServerThemeId(params.targetThemeId);
  const theme = SERVER_AVAILABLE_THEMES[safeId];

  current.stagedMutation = {
    id: `mut_${Date.now()}`,
    type: 'THEME_CHANGE',
    targetThemeId: safeId,
    title: params.title || `App-Wide Theme Mutation: ${theme.name}`,
    researchSummary: params.researchSummary,
    recommendedThemeName: theme.name,
    status: 'STAGED',
    proposedAt: new Date().toISOString(),
    approvalTicketId: params.approvalTicketId,
  };

  saveAppGlobalSettings(current);
  return current;
}

export function applyStagedMutation(adminUser: string): { success: boolean; config: AppGlobalSettings; message: string } {
  const current = loadAppGlobalSettings();
  if (!current.stagedMutation) {
    return { success: false, config: current, message: 'No staged mutation currently waiting for approval.' };
  }

  const staged = current.stagedMutation;
  if (staged.type === 'THEME_CHANGE' && staged.targetThemeId) {
    const safeId = normalizeServerThemeId(staged.targetThemeId);
    const nowIso = new Date().toISOString();
    current.activeThemeId = safeId;
    current.lastKnownGoodThemeId = safeId;
    current.isExplicitTheme = true;
    current.themeUpdatedAt = nowIso;
    current.lastAppliedMutation = {
      type: 'THEME_CHANGE',
      description: `Applied theme "${SERVER_AVAILABLE_THEMES[safeId].name}" across entire CricSphere application.`,
      appliedBy: adminUser,
      appliedAt: nowIso,
      appliedAtTimestamp: Date.now(),
      approvedBy: adminUser,
    };
    staged.status = 'APPROVED';
    saveAppGlobalSettings(current);
    return {
      success: true,
      config: current,
      message: `Successfully applied theme "${SERVER_AVAILABLE_THEMES[safeId].name}" to entire application.`,
    };
  }

  return { success: false, config: current, message: 'Unsupported mutation type.' };
}
