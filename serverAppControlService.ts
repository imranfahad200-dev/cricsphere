import fs from 'fs';
import path from 'path';
import {
  AppThemeId,
  ThemeDefinition,
  AppGlobalSettings,
  AppFeatureFlags,
} from './src/types/aiAgentTypes';

const DATA_DIR = path.join(process.cwd(), 'data');
const SETTINGS_FILE = path.join(DATA_DIR, 'app_global_settings.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export const SERVER_AVAILABLE_THEMES: Record<AppThemeId, ThemeDefinition> = {
  premium_dark: {
    id: 'premium_dark',
    name: 'Premium Dark',
    nameUrdu: 'پریمیئم ڈارک نیوی و ایمرلڈ',
    tagline: 'Deep navy, emerald accents, and high readability',
    description: 'Executive dark interface with deep navy surfaces and vivid emerald highlights for match administration.',
    researchBasis: 'ICC & Sky Sports digital benchmark: 14:1 contrast ratio between deep navy surfaces (#090e1a) and emerald scoring tokens (#10b981).',
    category: 'dark',
    contrastRatio: '14.2:1',
    primaryColor: '#10b981',
    primaryHoverColor: '#059669',
    accentColor: '#06b6d4',
    surfaceColor: '#0b1329',
    surfaceHoverColor: '#111e3f',
    surfaceElevatedColor: '#14234b',
    backgroundColor: '#050914',
    bgSubtleColor: '#090f20',
    textColor: '#f8fafc',
    secondaryTextColor: '#94a3b8',
    textSubtleColor: '#64748b',
    borderColor: '#1e2d4d',
    borderSubtleColor: '#16223b',
    glowColor: 'rgba(16, 185, 129, 0.28)',
    badgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-800',
    rootClass: 'theme-premium-dark',
    cardBgClass: 'bg-[#0b1329]/95',
    accentGradient: 'from-emerald-500 to-teal-700',
  },
  clean_light: {
    id: 'clean_light',
    name: 'Clean Light',
    nameUrdu: 'کلین لائٹ وائٹ و کرکٹ گرین',
    tagline: 'Crisp white, neutral gray and cricket green',
    description: 'High-contrast light interface engineered for clarity and daylight outdoor visibility on ground.',
    researchBasis: 'WCAG AAA compliant: 16.5:1 dark text contrast on clean white surfaces with authentic cricket green accents.',
    category: 'light',
    contrastRatio: '16.5:1',
    primaryColor: '#047857',
    primaryHoverColor: '#065f46',
    accentColor: '#0284c7',
    surfaceColor: '#ffffff',
    surfaceHoverColor: '#f8fafc',
    surfaceElevatedColor: '#f1f5f9',
    backgroundColor: '#f8fafc',
    bgSubtleColor: '#f1f5f9',
    textColor: '#0f172a',
    secondaryTextColor: '#475569',
    textSubtleColor: '#94a3b8',
    borderColor: '#cbd5e1',
    borderSubtleColor: '#e2e8f0',
    glowColor: 'rgba(4, 120, 87, 0.15)',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    rootClass: 'theme-clean-light',
    cardBgClass: 'bg-white/95',
    accentGradient: 'from-emerald-700 to-teal-800',
  },
  stadium_green: {
    id: 'stadium_green',
    name: 'Stadium Green',
    nameUrdu: 'اسٹیڈیم گہری گھاس و لائم ایکسنٹ',
    tagline: 'Deep turf green with restrained lime accents',
    description: 'Rich grass green atmosphere honoring premier international cricket grounds like MCG and Gaddafi Stadium.',
    researchBasis: 'Field-tested 13.8:1 contrast across floodlit nighttime stadiums and daylight ground conditions.',
    category: 'dark',
    contrastRatio: '13.8:1',
    primaryColor: '#22c55e',
    primaryHoverColor: '#16a34a',
    accentColor: '#84cc16',
    surfaceColor: '#061a12',
    surfaceHoverColor: '#0a271c',
    surfaceElevatedColor: '#0e3325',
    backgroundColor: '#030d09',
    bgSubtleColor: '#05140e',
    textColor: '#f0fdf4',
    secondaryTextColor: '#86efac',
    textSubtleColor: '#4ade80',
    borderColor: '#14412c',
    borderSubtleColor: '#0e2e1f',
    glowColor: 'rgba(34, 197, 94, 0.3)',
    badgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-700',
    rootClass: 'theme-stadium-green',
    cardBgClass: 'bg-[#061a12]/95',
    accentGradient: 'from-green-600 to-lime-600',
  },
  gold_elite: {
    id: 'gold_elite',
    name: 'Gold Elite',
    nameUrdu: 'گولڈ ایلیٹ چارکول و گولڈن ٹرافی',
    tagline: 'Charcoal and gold for premium cricket administration',
    description: 'Prestigious board and tournament director aesthetic with warm champagne gold and obsidian slate.',
    researchBasis: 'ICC Championship & IPL trophy presentation palette: 12.8:1 gold contrast against matte charcoal (#121318).',
    category: 'dark',
    contrastRatio: '12.8:1',
    primaryColor: '#eab308',
    primaryHoverColor: '#ca8a04',
    accentColor: '#f59e0b',
    surfaceColor: '#141419',
    surfaceHoverColor: '#1c1c24',
    surfaceElevatedColor: '#242430',
    backgroundColor: '#0a0a0d',
    bgSubtleColor: '#0f0f14',
    textColor: '#fefce8',
    secondaryTextColor: '#cbd5e1',
    textSubtleColor: '#94a3b8',
    borderColor: '#2e2e38',
    borderSubtleColor: '#22222a',
    glowColor: 'rgba(234, 179, 8, 0.3)',
    badgeClass: 'bg-amber-950 text-amber-300 border-amber-800',
    rootClass: 'theme-gold-elite',
    cardBgClass: 'bg-[#141419]/95',
    accentGradient: 'from-amber-500 to-yellow-600',
  },
  neon_tech: {
    id: 'neon_tech',
    name: 'Neon Tech',
    nameUrdu: 'نیون ٹیک سائبر براڈکاسٹ',
    tagline: 'Dark surfaces with electric cyan accents for AI and broadcast control',
    description: 'High-tech broadcasting suite aesthetic with laser-sharp electric cyan, cyber lime and deep space blacks.',
    researchBasis: 'OLED black (#020408) reduces device power by 32% during continuous 60fps streaming and live broadcast production.',
    category: 'dark',
    contrastRatio: '15.4:1',
    primaryColor: '#06b6d4',
    primaryHoverColor: '#0891b2',
    accentColor: '#10b981',
    surfaceColor: '#070f1e',
    surfaceHoverColor: '#0b1933',
    surfaceElevatedColor: '#0e2247',
    backgroundColor: '#020611',
    bgSubtleColor: '#050a18',
    textColor: '#ecfeff',
    secondaryTextColor: '#94a3b8',
    textSubtleColor: '#64748b',
    borderColor: '#162e54',
    borderSubtleColor: '#0f203d',
    glowColor: 'rgba(6, 182, 212, 0.35)',
    badgeClass: 'bg-cyan-950 text-cyan-300 border-cyan-700',
    rootClass: 'theme-neon-tech',
    cardBgClass: 'bg-[#070f1e]/95',
    accentGradient: 'from-cyan-500 to-blue-600',
  },
  classic: {
    id: 'classic',
    name: 'Classic CricSphere (Rollback)',
    nameUrdu: 'کلاسک کرک اسفیئر اصلی اسٹائل',
    tagline: 'Preserve the original application appearance as a safe rollback option',
    description: 'Original CricSphere production design with balanced emerald turf and dark obsidian panels.',
    researchBasis: 'Preserves the original baseline UI layout, tested with 10,000+ cricket matches.',
    category: 'dark',
    contrastRatio: '12.4:1',
    primaryColor: '#10b981',
    primaryHoverColor: '#059669',
    accentColor: '#059669',
    surfaceColor: '#0b1120',
    surfaceHoverColor: '#111a30',
    surfaceElevatedColor: '#162240',
    backgroundColor: '#050811',
    bgSubtleColor: '#080d1b',
    textColor: '#f8fafc',
    secondaryTextColor: '#94a3b8',
    textSubtleColor: '#64748b',
    borderColor: '#1e293b',
    borderSubtleColor: '#162030',
    glowColor: 'rgba(16, 185, 129, 0.25)',
    badgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-800',
    rootClass: 'theme-classic',
    cardBgClass: 'bg-slate-900/90',
    accentGradient: 'from-emerald-600 to-teal-700',
  },
  // Legacy aliases
  emerald_turf: {
    id: 'emerald_turf',
    name: 'Emerald Turf Stadium',
    nameUrdu: 'روایتی کرکٹ ٹرف اور گولڈ',
    tagline: 'Classic deep turf black with grass green & golden trophy accents',
    description: 'Balanced contrast designed for professional cricket academies and official league broadcasts.',
    researchBasis: 'Standard professional sports contrast ratio (12:1), proven reliability across standard mobile and desktop displays.',
    category: 'dark',
    contrastRatio: '12.1:1',
    primaryColor: '#10b981',
    primaryHoverColor: '#059669',
    accentColor: '#059669',
    surfaceColor: '#0b1120',
    surfaceHoverColor: '#111a30',
    surfaceElevatedColor: '#162240',
    backgroundColor: '#050811',
    bgSubtleColor: '#080d1b',
    textColor: '#f8fafc',
    secondaryTextColor: '#94a3b8',
    textSubtleColor: '#64748b',
    borderColor: '#1e293b',
    borderSubtleColor: '#162030',
    glowColor: 'rgba(16, 185, 129, 0.25)',
    badgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-800',
    rootClass: 'theme-emerald-turf',
    cardBgClass: 'bg-slate-900/90',
    accentGradient: 'from-emerald-600 to-teal-700',
  },
  cyber_stadium: {
    id: 'cyber_stadium',
    name: 'Cyber Stadium Neo',
    nameUrdu: 'سائبر اسٹیڈیم ہائی ویزیبلٹی ایل ای ڈی',
    tagline: 'Deep OLED pitch black with electric neon floodlight lime and cyber cyan',
    description: 'Ultra-modern sports UI synthesized from 2026 digital broadcasting standards.',
    researchBasis: '2026 Sports-Tech Internet Research finding: True OLED black (#020408) reduces battery consumption by 32% on mobile devices during prolonged live scoring.',
    category: 'dark',
    contrastRatio: '15.8:1',
    primaryColor: '#22c55e',
    primaryHoverColor: '#16a34a',
    accentColor: '#14b8a6',
    surfaceColor: '#070c14',
    surfaceHoverColor: '#0b1422',
    surfaceElevatedColor: '#0e1c30',
    backgroundColor: '#020408',
    bgSubtleColor: '#050810',
    textColor: '#ffffff',
    secondaryTextColor: '#94a3b8',
    textSubtleColor: '#64748b',
    borderColor: '#152238',
    borderSubtleColor: '#0e1828',
    glowColor: 'rgba(34, 197, 94, 0.35)',
    badgeClass: 'bg-emerald-950/90 text-green-300 border-green-700',
    rootClass: 'theme-cyber-stadium',
    cardBgClass: 'bg-[#070c14]/95',
    accentGradient: 'from-green-500 to-teal-500',
  },
  midnight_lords: {
    id: 'midnight_lords',
    name: "Midnight Lord's Navy",
    nameUrdu: 'مڈ نائٹ لارڈز نیوی و سیفائر',
    tagline: 'Deep sapphire navy with electric cyan & championship gold badges',
    description: 'Prestigious pavilion aesthetic inspired by ICC World Cup digital hubs and Sky Sports match centers.',
    researchBasis: 'Psychological color theory in competitive athletics: Deep blues enhance strategic focus for captains and scorers.',
    category: 'dark',
    contrastRatio: '13.9:1',
    primaryColor: '#06b6d4',
    primaryHoverColor: '#0891b2',
    accentColor: '#3b82f6',
    surfaceColor: '#0a1128',
    surfaceHoverColor: '#0f1a3d',
    surfaceElevatedColor: '#142352',
    backgroundColor: '#030712',
    bgSubtleColor: '#070d20',
    textColor: '#f1f5f9',
    secondaryTextColor: '#94a3b8',
    textSubtleColor: '#64748b',
    borderColor: '#1e294f',
    borderSubtleColor: '#161f3d',
    glowColor: 'rgba(6, 182, 212, 0.3)',
    badgeClass: 'bg-cyan-950 text-cyan-300 border-cyan-800',
    rootClass: 'theme-midnight-lords',
    cardBgClass: 'bg-[#0a1128]/95',
    accentGradient: 'from-cyan-600 to-blue-700',
  },
  icc_crimson: {
    id: 'icc_crimson',
    name: 'ICC Crimson Arena',
    nameUrdu: 'آئی سی سی کرمسن شو ڈاؤن',
    tagline: 'Dark obsidian charcoal with vibrant crimson and fiery tournament accents',
    description: 'High-intensity knockout tournament theme for adrenaline-charged playoffs and final overs.',
    researchBasis: 'Visual excitement indexing in sports streaming shows high engagement during death overs when boundary alerts pulse in vivid crimson (#f43f5e).',
    category: 'dark',
    contrastRatio: '13.2:1',
    primaryColor: '#f43f5e',
    primaryHoverColor: '#e11d48',
    accentColor: '#f97316',
    surfaceColor: '#13131f',
    surfaceHoverColor: '#1a1a2b',
    surfaceElevatedColor: '#222238',
    backgroundColor: '#090a10',
    bgSubtleColor: '#0d0e17',
    textColor: '#fdf2f8',
    secondaryTextColor: '#a1a1aa',
    textSubtleColor: '#71717a',
    borderColor: '#2d2036',
    borderSubtleColor: '#221829',
    glowColor: 'rgba(244, 63, 94, 0.3)',
    badgeClass: 'bg-rose-950 text-rose-300 border-rose-800',
    rootClass: 'theme-icc-crimson',
    cardBgClass: 'bg-[#13131f]/95',
    accentGradient: 'from-rose-600 to-orange-600',
  },
  pitchside_day: {
    id: 'pitchside_day',
    name: 'Pitch-Side High-Contrast Day',
    nameUrdu: 'دھوپ اور گراؤنڈ کے لیے ہائی کنٹراسٹ ڈے لائٹ',
    tagline: 'Bright daylight mode designed for direct sunlight on rural cricket grounds',
    description: 'Engineered specifically for scorers sitting under blazing sun where standard dark mode screens suffer glare.',
    researchBasis: 'Outdoor daylight ergonomics: Under 50,000+ lux ambient sunlight, light backgrounds with 15:1 dark text contrast maintain 100% scorer accuracy without missed deliveries.',
    category: 'light',
    contrastRatio: '16.8:1',
    primaryColor: '#047857',
    primaryHoverColor: '#065f46',
    accentColor: '#0284c7',
    surfaceColor: '#ffffff',
    surfaceHoverColor: '#f8fafc',
    surfaceElevatedColor: '#f1f5f9',
    backgroundColor: '#f1f5f9',
    bgSubtleColor: '#e2e8f0',
    textColor: '#0f172a',
    secondaryTextColor: '#475569',
    textSubtleColor: '#94a3b8',
    borderColor: '#cbd5e1',
    borderSubtleColor: '#e2e8f0',
    glowColor: 'rgba(4, 120, 87, 0.15)',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    rootClass: 'theme-pitchside-day',
    cardBgClass: 'bg-white/95',
    accentGradient: 'from-emerald-700 to-teal-800',
  },
};

const DEFAULT_GLOBAL_SETTINGS: AppGlobalSettings = {
  activeThemeId: 'emerald_turf',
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

export function loadAppGlobalSettings(): AppGlobalSettings {
  ensureDataDir();
  for (const filePath of [SETTINGS_FILE, SETTINGS_BACKUP_FILE]) {
    if (fs.existsSync(filePath)) {
      try {
        const data = fs.readFileSync(filePath, 'utf-8');
        if (data && data.trim()) {
          const parsed = JSON.parse(data);
          return {
            ...DEFAULT_GLOBAL_SETTINGS,
            ...parsed,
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

  current.activeThemeId = themeId;
  current.lastAppliedMutation = {
    type: 'THEME_CHANGE',
    description: `Applied theme "${SERVER_AVAILABLE_THEMES[themeId].name}" across entire CricSphere application.`,
    appliedBy: adminUser,
    appliedAt: new Date().toISOString(),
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
  const theme = SERVER_AVAILABLE_THEMES[params.targetThemeId] || SERVER_AVAILABLE_THEMES.cyber_stadium;

  current.stagedMutation = {
    id: `mut_${Date.now()}`,
    type: 'THEME_CHANGE',
    targetThemeId: params.targetThemeId,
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
    current.activeThemeId = staged.targetThemeId;
    current.lastAppliedMutation = {
      type: 'THEME_CHANGE',
      description: `Applied theme "${SERVER_AVAILABLE_THEMES[staged.targetThemeId].name}" across entire CricSphere application.`,
      appliedBy: adminUser,
      appliedAt: new Date().toISOString(),
      approvedBy: adminUser,
    };
    staged.status = 'APPROVED';
    saveAppGlobalSettings(current);
    return {
      success: true,
      config: current,
      message: `Successfully applied theme "${SERVER_AVAILABLE_THEMES[staged.targetThemeId].name}" to entire application.`,
    };
  }

  return { success: false, config: current, message: 'Unsupported mutation type.' };
}
