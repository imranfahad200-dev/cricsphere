/**
 * CricSphere Intelligent Command Decision Engine
 * Stage 1 - Part 1: Multilingual Natural Language Classifier & Entity Extractor
 *
 * Supported Languages:
 *  1. English
 *  2. Urdu Script (اردو رسم الخط)
 *  3. Roman Urdu
 *  4. Mixed Urdu-English Technical Syntax
 *
 * Principles:
 *  - Action-Verb Precedence: Action verbs take precedence over topic nouns.
 *  - Source Mode Decoupled from Intent Category.
 *  - Multilingual Entity & Quantity Extraction.
 *  - Specialist Agent Selection with Lead + Supporting Fleet.
 *  - Legacy Domain Scope Backward Compatibility.
 */

import { AgentId } from './src/types/aiAgentTypes';

// ==========================================
// 1. TYPE DEFINITIONS
// ==========================================

export type CommandIntentCategory =
  | 'APP_INTERNAL'
  | 'EXTERNAL_RESEARCH'
  | 'HYBRID'
  | 'ANALYSIS'
  | 'DEVELOPMENT'
  | 'TESTING'
  | 'MAINTENANCE'
  | 'NEEDS_CLARIFICATION';

export type CommandSourceMode = 'APP_INTERNAL' | 'EXTERNAL' | 'HYBRID';

export type DetectedLanguage = 'URDU_SCRIPT' | 'ROMAN_URDU' | 'ENGLISH' | 'MIXED';

export type LegacyDomainScope =
  | 'CRICKET_RULES'
  | 'LIVE_SCORING'
  | 'INTERNET_RESEARCH'
  | 'SYSTEM_HEALTH'
  | 'CODE_DEV'
  | 'SECURITY'
  | 'APP_CONTROL_THEME'
  | 'APP_CONTROL_SHARE_MATCH'
  | 'APP_CONTROL_BROADCAST_SHARE'
  | 'APP_CONTROL_BROADCAST_THEME'
  | 'APP_CONTROL_OFFICIAL_GRAPHIC'
  | 'APP_CONTROL_EVENT_GRAPHIC';

export interface ExtractedEntities {
  targetModule: string | null;
  action: string | null;
  outcome: string | null;
  constraints: string[];
  quantity: number | null;
  researchScope: string | null;
  rawEntities: string[];
}

export interface AgentAssignment {
  leadAgent: AgentId;
  supportingAgents: AgentId[];
  rationale: string;
}

export interface CommandObjective {
  id: string;
  description: string;
  priority: number;
  category: CommandIntentCategory;
  targetModule?: string;
  actionVerb?: string;
}

export interface PlanStep {
  stepNumber: number;
  title: string;
  agent: AgentId;
  description: string;
  tool?: string;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export interface CapabilityGap {
  requested: string;
  reason: string;
  suggestedCapability?: string;
}

export interface StructuredInterpretationOutput {
  originalCommand: string;
  interpretedIntent: string;
  intentConfidence: number;
  languageDetected: DetectedLanguage;
  objectives: CommandObjective[];
  taskClassification: CommandIntentCategory[];
  requiredCapabilities: string[];
  proposedAgents: AgentId[];
  proposedTools: string[];
  executionPlan: PlanStep[];
  dependencies: string[];
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  approvalRequirements: {
    required: boolean;
    level: 'NONE' | 'LEVEL_1_AUTO' | 'LEVEL_2_ADMIN' | 'LEVEL_3_SUPER_ADMIN';
    reason: string;
  };
  clarificationRequired: boolean;
  clarificationQuestion: string | null;
  capabilityGaps: CapabilityGap[];
  fallbackStatus: 'REAL_MODEL' | 'FALLBACK_INTERPRETER' | 'NOT_VERIFIED';
  contextMemoryUpdated?: boolean;
  resolvedContext?: {
    inferredMatchId?: string;
    previousModule?: string;
    previousCommand?: string;
  };
}

export interface UnifiedCapability {
  capabilityId: string;
  name: string;
  description: string;
  inputSchema: Record<string, any>;
  outputSchema: Record<string, any>;
  responsibleAgent: AgentId;
  requiredPermission: 'PUBLIC' | 'USER' | 'ADMIN' | 'SUPER_ADMIN';
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  sideEffectClassification: 'NONE_READ_ONLY' | 'STAGED_MUTATION' | 'DIRECT_RUNTIME_MUTATION' | 'EXTERNAL_NETWORK';
  approvalRequirement: 'NONE' | 'LEVEL_1_AUTO' | 'LEVEL_2_ADMIN' | 'LEVEL_3_SUPER_ADMIN';
  availabilityStatus: 'AVAILABLE' | 'CONDITIONAL' | 'DEPRECATED';
}

export interface GovernanceCheckResult {
  authorized: boolean;
  userRole: string;
  userId: string;
  reason?: string;
  securityViolation?: boolean;
  attemptedPrivilegeEscalation?: boolean;
}

export interface SelfImprovementProposal {
  proposalId: string;
  problemDescription: string;
  proposedImprovement: string;
  supportingEvidence: string;
  expectedImpact: string;
  regressionTestSpecs: string[];
  status: 'AWAITING_APPROVAL' | 'REJECTED' | 'APPROVED';
  requiresApproval: true;
  submittedAt: string;
}

export interface CommandClassificationResult {
  rawCommand: string;
  normalizedCommand: string;
  language: DetectedLanguage;
  intentCategory: CommandIntentCategory;
  sourceMode: CommandSourceMode;
  confidence: number;
  requiresClarification: boolean;
  clarificationPrompt?: string;
  entities: ExtractedEntities;
  agentAssignment: AgentAssignment;
  legacyDomainScope: LegacyDomainScope;
  secondaryIntents: CommandIntentCategory[];
  executionPlanSummary: string;
  structuredInterpretation?: StructuredInterpretationOutput;
}

// ==========================================
// 2. MULTILINGUAL DICTIONARIES & PATTERNS
// ==========================================

// Number word dictionaries
const URDU_NUMERAL_WORDS: Record<string, number> = {
  'ایک': 1, 'دو': 2, 'تین': 3, 'چار': 4, 'پانچ': 5,
  'چھ': 6, 'سات': 7, 'آٹھ': 8, 'نو': 9, 'دس': 10,
  'گیارہ': 11, 'بارہ': 12, 'تیرہ': 13, 'چودہ': 14, 'پندرہ': 15,
  'سولہ': 16, 'سترہ': 17, 'اٹھارہ': 18, 'انیس': 19, 'بیس': 20,
  'پچیس': 25, 'پچاس': 50, 'سو': 100
};

const ROMAN_URDU_NUMERAL_WORDS: Record<string, number> = {
  'ek': 1, 'aik': 1, 'do': 2, 'teen': 3, 'char': 4, 'chaar': 4,
  'paanch': 5, 'panch': 5, 'chhay': 6, 'che': 6, 'saat': 7, 'aath': 8,
  'nau': 9, 'nou': 9, 'das': 10, 'gyarah': 11, 'barah': 12,
  'bees': 20, 'pachees': 25, 'pachaas': 50, 'so': 100
};

const ENGLISH_NUMERAL_WORDS: Record<string, number> = {
  'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
  'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
  'eleven': 11, 'twelve': 12, 'twenty': 20, 'fifty': 50, 'hundred': 100
};

// Known modules in CricSphere
const KNOWN_MODULES: Array<{ id: string; patterns: RegExp[] }> = [
  {
    id: 'player_profiles',
    patterns: [
      /player\s*profile/i,
      /کھلاڑیوں\s*(کے|کا|کی)?\s*پروفائل/u,
      /پروفائل/u,
      /khilari(yon)?\s*(ke|ka|ki)?\s*profile/i,
      /player\s*fitness/i,
      /فٹنس/u,
      /fitness/i
    ]
  },
  {
    id: 'scoring_engine',
    patterns: [
      /scoring\s*engine/i,
      /scoring/i,
      /سکورنگ\s*انجن/u,
      /سکورنگ/u,
      /score\s*engine/i,
      /score/i
    ]
  },
  {
    id: 'bowling_vision',
    patterns: [
      /bowling\s*vision/i,
      /bowling\s*analysis/i,
      /بالنگ\s*ویژن/u,
      /بالنگ\s*تجزیہ/u,
      /ball\s*tracking/i,
      /hawk-?eye/i
    ]
  },
  {
    id: 'dls_system',
    patterns: [
      /dls/i,
      /duckworth\s*lewis/i,
      /ڈک\s*ورتھ/u,
      /ڈی\s*ایل\s*ایس/u,
      /rain\s*rule/i
    ]
  },
  {
    id: 'tournament_standings',
    patterns: [
      /standings/i,
      /points\s*table/i,
      /پوائنٹس\s*ٹیبل/u,
      /ٹورنامنٹ/u,
      /tournament/i,
      /nrr/i,
      /net\s*run\s*rate/i
    ]
  },
  {
    id: 'broadcast_overlay',
    patterns: [
      /broadcast/i,
      /overlay/i,
      /scorebug/i,
      /براڈکاسٹ/u,
      /اوورلے/u,
      /obs/i,
      /streaming/i,
      /اسٹریمنگ/u
    ]
  },
  {
    id: 'theme_customizer',
    patterns: [
      /theme/i,
      /تھیم/u,
      /رنگ/u,
      /dark\s*mode/i,
      /light\s*mode/i,
      /look\s*and\s*feel/i
    ]
  },
  {
    id: 'auth_security',
    patterns: [
      /security/i,
      /auth/i,
      /rbac/i,
      /سیکیورٹی/u,
      /پاسورڈ/u,
      /login/i,
      /permission/i
    ]
  },
  {
    id: 'sync_offline',
    patterns: [
      /sync/i,
      /offline/i,
      /آف\s*لائن/u,
      /syncing/i,
      /database/i,
      /ڈیٹا\s*بیس/u
    ]
  }
];

// Action verb markers across 3 language categories
const VERB_MARKERS = {
  // RESEARCH
  RESEARCH_URDU: [
    /تحقیق\s*(کرو|کریں|کرنا)/u,
    /سرچ\s*(کرو|کریں|کرنا)/u,
    /معلومات\s*(نکالو|اکٹھی\s*کرو|حاصل\s*کرو)/u,
    /گوگل\s*(پر|پہ)?\s*(تحقیق|سرچ|تلاش|دیکھو)/u,
    /(?<!غلطیاں\s*)تلاش\s*(کرو|کریں)/u
  ],
  RESEARCH_ROMAN: [
    /(tehqeeq|tahqeeq)\s*(karo|karein|karna)/i,
    /search\s*(karo|karein)/i,
    /(maloomat|info)\s*(nikalo|ikathi\s*karo)/i,
    /research\s*(karo|karein)/i,
    /google\s*(par|pe)?\s*(search|dekho|karo|research)/i
  ],
  RESEARCH_EN: [
    /\bresearch\b/i,
    /\bsearch\s*(google|web|internet|for)\b/i,
    /\bsearch\b/i,
    /\binvestigate\s*(market|competitors|platforms|web)\b/i,
    /\bexplore\s*(web|market|alternatives)\b/i,
    /\bfind\s*out\b/i,
    /\bstudy\b/i,
    /\bbenchmark\b/i,
    /\bcompare\s*market\b/i
  ],

  // DEVELOPMENT / BUILD
  DEVELOPMENT_URDU: [
    /بناؤ/u,
    /بنائیں/u,
    /تخلیق\s*(کرو|کریں)/u,
    /شامل\s*(کرو|کریں)/u,
    /تعمیر\s*(کرو|کریں)/u,
    /کوڈ\s*(لکھو|کرو)/u,
    /ڈویلپ\s*(کرو|کریں)/u,
    /ایڈ\s*کرو/u
  ],
  DEVELOPMENT_ROMAN: [
    /\bbanao\b/i,
    /\bbanayein\b/i,
    /shamil\s*karo/i,
    /code\s*(likho|karo)/i,
    /develop\s*(karo|karein)/i,
    /create\s*karo/i,
    /add\s*karo/i,
    /implement\s*karo/i
  ],
  DEVELOPMENT_EN: [
    /\bbuild\b/i,
    /\bcreate\b/i,
    /\bdevelop\b/i,
    /\bimplement\b/i,
    /\badd\s*new\b/i,
    /\bcode\b/i,
    /\bconstruct\b/i,
    /\bintroduce\b/i,
    /\bwrite\s*new\b/i
  ],

  // ANALYSIS / AUDIT
  ANALYSIS_URDU: [
    /تجزیہ\s*(کرو|کریں)/u,
    /معائنہ\s*(کرو|کریں)/u,
    /آڈٹ\s*(کرو|کریں)/u,
    /چیک\s*(کرو|کریں)/u,
    /جائزہ\s*(لو|لیں)/u,
    /غلطیاں\s*(تلاش\s*کرو|نکالو|دیکھو)/u,
    /بگز?\s*(تلاش\s*کرو|نکالو|دیکھو)/u
  ],
  ANALYSIS_ROMAN: [
    /tajziya\s*(karo|karein)/i,
    /audit\s*(karo|karein)/i,
    /check\s*(karo|karein)/i,
    /jaiza\s*(lo|lein)/i,
    /analyze\s*(karo|karein)/i,
    /inspect\s*karo/i,
    /bugs?\s*(dhundo|talaash\s*karo|nikalo)/i
  ],
  ANALYSIS_EN: [
    /\banalyze\b/i,
    /\baudit\b/i,
    /\binspect\b/i,
    /\breview\s*code\b/i,
    /\bdeep\s*dive\b/i,
    /\bevaluate\b/i,
    /\bexamine\b/i,
    /\bassess\b/i,
    /\bfind\s*bugs?\b/i,
    /\breport\s*bugs?\b/i
  ],

  // TESTING
  TESTING_URDU: [
    /ٹیسٹ\s*(کرو|کریں|چلاؤ)/u,
    /آزمائش\s*کرو/u,
    /تصدیق\s*(کرو|کریں)/u,
    /جانچ\s*(کرو|پڑتال)/u,
    /ویریفائی\s*(کرو|کریں)/u
  ],
  TESTING_ROMAN: [
    /test\s*(karo|karein|chalao)/i,
    /azmaish\s*karo/i,
    /tasdeeq\s*karo/i,
    /verify\s*(karo|karein)/i,
    /testing\s*karo/i
  ],
  TESTING_EN: [
    /\btest\b/i,
    /\brun\s*tests?\b/i,
    /\bverify\b/i,
    /\bvalidate\b/i,
    /\bqa\b/i,
    /\bregression\b/i,
    /\bunit\s*tests?\b/i,
    /\be2e\b/i
  ],

  // MAINTENANCE / FIX
  MAINTENANCE_URDU: [
    /درست\s*(کرو|کریں)/u,
    /ٹھیک\s*(کرو|کریں)/u,
    /بگ\s*فکس\s*کرو/u,
    /مرمت\s*(کرو|کریں)/u,
    /(?<!بہت)بہتری\s*(لاؤ|کرو)/u,
    /اصلاح\s*(کرو|کریں)/u
  ],
  MAINTENANCE_ROMAN: [
    /durust\s*(karo|karein)/i,
    /theek\s*(karo|karein)/i,
    /fix\s*(karo|karein)/i,
    /bug\s*fix\s*karo/i,
    /improve\s*karo/i,
    /refactor\s*karo/i
  ],
  MAINTENANCE_EN: [
    /\bfix\b/i,
    /\brepair\b/i,
    /\bpatch\b/i,
    /\bresolve\b/i,
    /\brefactor\b/i,
    /\bcleanup\b/i,
    /\bmaintain\b/i,
    /\bhotfix\b/i
  ],

  // APP INTERNAL CONTROL (UI, THEMES, BROADCAST, SHARE)
  APP_CONTROL_URDU: [
    /بدلو/u,
    /تبدیل\s*(کرو|کریں)/u,
    /آن\s*کرو/u,
    /آف\s*کرو/u,
    /دکھاؤ/u,
    /شیئر\s*(کرو|کریں)/u,
    /سیٹ\s*کرو/u
  ],
  APP_CONTROL_ROMAN: [
    /badlo/i,
    /tabdeel\s*(karo|karein)/i,
    /on\s*karo/i,
    /off\s*karo/i,
    /dikhao/i,
    /share\s*(karo|karein)/i,
    /set\s*karo/i
  ],
  APP_CONTROL_EN: [
    /\bswitch\b/i,
    /\btoggle\b/i,
    /\bchange\s*theme\b/i,
    /\bdisplay\b/i,
    /\bshow\b/i,
    /\bshare\b/i,
    /\bconfigure\b/i,
    /\bset\b/i
  ]
};

// ==========================================
// 3. NORMALIZATION & PREPROCESSING
// ==========================================

/**
 * Strips Arabic/Urdu diacritics (Aerab/Tashkeel) and standardizes Persian/Urdu Yeh and Kaf.
 */
export function normalizeUrduText(text: string): string {
  return text
    // Remove diacritics (Aerab)
    .replace(/[\u064B-\u065F\u0670]/g, '')
    // Normalize Arabic Yeh (ي) to Urdu Chhoti Yeh (ی)
    .replace(/\u064A/g, '\u06CC')
    // Normalize Arabic Kaf (ك) to Urdu Kaf (ک)
    .replace(/\u0643/g, '\u06A9')
    // Normalize Urdu Heh variations if necessary
    .replace(/\u06C1/g, '\u06C1');
}

/**
 * Detect language of input string.
 */
export function detectLanguage(text: string): DetectedLanguage {
  const urduCharRegex = /[\u0600-\u06FF]/;
  const englishCharRegex = /[a-zA-Z]/;

  const hasUrdu = urduCharRegex.test(text);
  const hasLatin = englishCharRegex.test(text);

  if (hasUrdu && hasLatin) {
    return 'MIXED';
  }
  if (hasUrdu) {
    return 'URDU_SCRIPT';
  }

  // Check if Latin text contains strong Roman Urdu indicators
  const lower = text.toLowerCase();
  const romanUrduIndicators = [
    /\b(mein|main|me)\b/,
    /\b(karo|karein|karna|kiya|karta)\b/,
    /\b(par|pe)\b/,
    /\b(aur)\b/,
    /\b(ka|ki|ke|ko)\b/,
    /\b(naya|naye|nayi)\b/,
    /\b(behtareen|acha|ache)\b/,
    /\b(tehqeeq|tahqeeq)\b/,
    /\b(tajziya)\b/,
    /\b(banao|banayein)\b/,
    /\b(durust|theek)\b/,
    /\b(hai|hain|tha|the)\b/,
    /\b(kya|kaise|kyun)\b/,
    /\b(dekho|dikhao)\b/
  ];

  let matches = 0;
  for (const regex of romanUrduIndicators) {
    if (regex.test(lower)) matches++;
  }

  if (matches >= 2) {
    // If it has substantial English words too, classify as MIXED
    const englishTechnicalWords = ['scoring', 'engine', 'module', 'system', 'player', 'profile', 'dls', 'test', 'api', 'database', 'app'];
    const hasTechWords = englishTechnicalWords.some(w => lower.includes(w));
    return hasTechWords ? 'MIXED' : 'ROMAN_URDU';
  }

  return 'ENGLISH';
}

/**
 * Clean and normalize text for semantic parsing.
 */
export function normalizeCommand(text: string): { normalized: string; language: DetectedLanguage; tokens: string[] } {
  if (!text || typeof text !== 'string') {
    return { normalized: '', language: 'ENGLISH', tokens: [] };
  }

  let cleaned = text.trim();
  const language = detectLanguage(cleaned);

  if (language === 'URDU_SCRIPT' || language === 'MIXED') {
    cleaned = normalizeUrduText(cleaned);
  }

  // Collapse whitespace
  cleaned = cleaned.replace(/\s+/g, ' ');

  // Tokenize
  const tokens = cleaned.split(/[\s,.;:!?۔،]+/).filter(Boolean);

  return { normalized: cleaned, language, tokens };
}

// ==========================================
// 4. ENTITY & QUANTITY EXTRACTION
// ==========================================

export function extractQuantity(text: string): number | null {
  const lower = text.toLowerCase();

  // 1. Direct digits (e.g. "5", "10")
  const digitMatch = lower.match(/\b(\d+)\b/);
  if (digitMatch) {
    return parseInt(digitMatch[1], 10);
  }

  // 2. Urdu script words
  for (const [word, num] of Object.entries(URDU_NUMERAL_WORDS)) {
    if (text.includes(word)) {
      return num;
    }
  }

  // 3. Roman Urdu words
  for (const [word, num] of Object.entries(ROMAN_URDU_NUMERAL_WORDS)) {
    const rx = new RegExp(`\\b${word}\\b`, 'i');
    if (rx.test(lower)) {
      return num;
    }
  }

  // 4. English words
  for (const [word, num] of Object.entries(ENGLISH_NUMERAL_WORDS)) {
    const rx = new RegExp(`\\b${word}\\b`, 'i');
    if (rx.test(lower)) {
      return num;
    }
  }

  return null;
}

export function extractEntities(command: string, category: CommandIntentCategory): ExtractedEntities {
  const lower = command.toLowerCase();

  // Extract target module
  let targetModule: string | null = null;
  for (const mod of KNOWN_MODULES) {
    for (const pat of mod.patterns) {
      if (pat.test(command)) {
        targetModule = mod.id;
        break;
      }
    }
    if (targetModule) break;
  }

  // Extract quantity
  const quantity = extractQuantity(command);

  // Extract research scope if relevant
  let researchScope: string | null = null;
  if (category === 'EXTERNAL_RESEARCH' || category === 'HYBRID') {
    // Look for search queries, topic after "Google", "research", "تحقیق"
    const researchScopeMatch =
      command.match(/(?:research|search|investigate|study|تحقیق\s*کرو|tehqeeq\s*karo|google\s*par|google\s*per)\s+(?:about|on|for|ke\s*baare\s*mein|کہ)?\s*([^.,;!?۔]+)/i) ||
      command.match(/(?:about|on)\s+([^.,;!?۔]+)/i);

    if (researchScopeMatch && researchScopeMatch[1]) {
      researchScope = researchScopeMatch[1].trim();
    } else if (targetModule) {
      researchScope = targetModule.replace('_', ' ');
    } else {
      researchScope = command.slice(0, 60).trim();
    }
  }

  // Extract primary action word
  let action: string | null = null;
  switch (category) {
    case 'DEVELOPMENT':
      action = 'create_module';
      break;
    case 'EXTERNAL_RESEARCH':
      action = 'market_and_web_research';
      break;
    case 'HYBRID':
      action = 'research_and_plan_development';
      break;
    case 'ANALYSIS':
      action = 'audit_and_analyze';
      break;
    case 'TESTING':
      action = 'run_validation_tests';
      break;
    case 'MAINTENANCE':
      action = 'fix_and_remediate';
      break;
    case 'APP_INTERNAL':
      action = 'app_control_mutation';
      break;
    default:
      action = 'clarification_needed';
  }

  // Extract outcome
  let outcome: string | null = null;
  if (targetModule && action) {
    outcome = `${action} on ${targetModule}`;
  } else if (category === 'EXTERNAL_RESEARCH') {
    outcome = `synthesize external research report${quantity ? ` covering top ${quantity}` : ''}`;
  } else {
    outcome = command.slice(0, 50);
  }

  // Extract constraints
  const constraints: string[] = [];
  if (lower.includes('strict') || lower.includes('read-only') || command.includes('صرف') || lower.includes('sirf')) {
    constraints.push('READ_ONLY');
  }
  if (lower.includes('atomic') || lower.includes('concurrency') || lower.includes('lock')) {
    constraints.push('ATOMIC_EXECUTION');
  }
  if (lower.includes('super admin') || lower.includes('ایڈمن')) {
    constraints.push('SUPER_ADMIN_REQUIRED');
  }

  const rawEntities: string[] = [];
  if (targetModule) rawEntities.push(targetModule);
  if (quantity) rawEntities.push(`quantity:${quantity}`);
  if (researchScope) rawEntities.push(`scope:${researchScope}`);

  return {
    targetModule,
    action,
    outcome,
    constraints,
    quantity,
    researchScope,
    rawEntities
  };
}

// ==========================================
// 5. ACTION-VERB PRECEDENCE CLASSIFICATION
// ==========================================

interface VerbMatchScore {
  category: CommandIntentCategory;
  score: number;
  verbMatched: string;
}

function matchActionVerbs(command: string): VerbMatchScore[] {
  const lower = command.toLowerCase();
  const results: VerbMatchScore[] = [];

  const checkPatterns = (patterns: RegExp[], cat: CommandIntentCategory, weight = 10) => {
    for (const pat of patterns) {
      const m = command.match(pat) || lower.match(pat);
      if (m) {
        results.push({
          category: cat,
          score: weight,
          verbMatched: m[0]
        });
      }
    }
  };

  // Check Development
  checkPatterns(VERB_MARKERS.DEVELOPMENT_URDU, 'DEVELOPMENT', 12);
  checkPatterns(VERB_MARKERS.DEVELOPMENT_ROMAN, 'DEVELOPMENT', 12);
  checkPatterns(VERB_MARKERS.DEVELOPMENT_EN, 'DEVELOPMENT', 12);

  // Check Research
  checkPatterns(VERB_MARKERS.RESEARCH_URDU, 'EXTERNAL_RESEARCH', 12);
  checkPatterns(VERB_MARKERS.RESEARCH_ROMAN, 'EXTERNAL_RESEARCH', 12);
  checkPatterns(VERB_MARKERS.RESEARCH_EN, 'EXTERNAL_RESEARCH', 12);

  // Check Analysis
  checkPatterns(VERB_MARKERS.ANALYSIS_URDU, 'ANALYSIS', 11);
  checkPatterns(VERB_MARKERS.ANALYSIS_ROMAN, 'ANALYSIS', 11);
  checkPatterns(VERB_MARKERS.ANALYSIS_EN, 'ANALYSIS', 11);

  // Check Testing
  checkPatterns(VERB_MARKERS.TESTING_URDU, 'TESTING', 11);
  checkPatterns(VERB_MARKERS.TESTING_ROMAN, 'TESTING', 11);
  checkPatterns(VERB_MARKERS.TESTING_EN, 'TESTING', 11);

  // Check Maintenance
  checkPatterns(VERB_MARKERS.MAINTENANCE_URDU, 'MAINTENANCE', 11);
  checkPatterns(VERB_MARKERS.MAINTENANCE_ROMAN, 'MAINTENANCE', 11);
  checkPatterns(VERB_MARKERS.MAINTENANCE_EN, 'MAINTENANCE', 11);

  // Check App Control (Internal)
  checkPatterns(VERB_MARKERS.APP_CONTROL_URDU, 'APP_INTERNAL', 9);
  checkPatterns(VERB_MARKERS.APP_CONTROL_ROMAN, 'APP_INTERNAL', 9);
  checkPatterns(VERB_MARKERS.APP_CONTROL_EN, 'APP_INTERNAL', 9);

  return results;
}

/**
 * Checks if the command requests both external exploration and internal implementation/planning.
 */
function isHybridCommand(command: string, verbMatches: VerbMatchScore[]): boolean {
  const lower = command.toLowerCase();

  const hasResearch =
    verbMatches.some(m => m.category === 'EXTERNAL_RESEARCH') ||
    lower.includes('google') ||
    lower.includes('internet') ||
    lower.includes('market') ||
    command.includes('گوگل') ||
    command.includes('تحقیق');

  // Must have an explicit development or planning directive for an internal system
  const hasInternalDevOrPlan =
    (verbMatches.some(m => m.category === 'DEVELOPMENT') && (lower.includes('cricsphere') || lower.includes('module') || command.includes('ماڈیول') || lower.includes('in live') || lower.includes('into live'))) ||
    ((lower.includes('plan') || command.includes('منصوبہ')) && (lower.includes('cricsphere') || lower.includes('module') || lower.includes('integration') || lower.includes('integrate') || command.includes('بہتری کا منصوبہ')));

  return hasResearch && hasInternalDevOrPlan;
}

// ==========================================
// 6. AGENT SELECTION FLEET
// ==========================================

export function selectAgentFleet(category: CommandIntentCategory, targetModule: string | null): AgentAssignment {
  switch (category) {
    case 'DEVELOPMENT':
      return {
        leadAgent: 'development',
        supportingAgents: ['orchestrator', 'qa_testing', 'architect_agent'],
        rationale: 'Development agent leads code generation and module construction with architectural review.'
      };

    case 'EXTERNAL_RESEARCH':
      return {
        leadAgent: 'research_agent',
        supportingAgents: ['product_analyst', 'orchestrator'],
        rationale: 'Research agent conducts multi-source web, platform, and market intelligence synthesis.'
      };

    case 'HYBRID':
      return {
        leadAgent: 'orchestrator',
        supportingAgents: ['research_agent', 'development', 'architect_agent', 'product_analyst'],
        rationale: 'Master Orchestrator coordinates concurrent research and internal architectural planning.'
      };

    case 'ANALYSIS':
      if (targetModule === 'auth_security') {
        return {
          leadAgent: 'security',
          supportingAgents: ['database_integrity', 'orchestrator'],
          rationale: 'Security agent conducts vulnerability and RBAC audit.'
        };
      }
      return {
        leadAgent: 'bug_detection',
        supportingAgents: ['performance', 'database_integrity', 'qa_testing'],
        rationale: 'Bug detection and QA agents perform comprehensive code, rule, and data inspection.'
      };

    case 'TESTING':
      return {
        leadAgent: 'qa_testing',
        supportingAgents: ['orchestrator', 'cricket_rules', 'bug_detection'],
        rationale: 'QA Testing agent executes test suites, regression verification, and cricket rule bounds.'
      };

    case 'MAINTENANCE':
      if (targetModule === 'sync_offline') {
        return {
          leadAgent: 'offline_sync',
          supportingAgents: ['database_integrity', 'development'],
          rationale: 'Offline sync agent manages ledger consistency and conflict resolution.'
        };
      }
      return {
        leadAgent: 'development',
        supportingAgents: ['bug_detection', 'qa_testing'],
        rationale: 'Development agent repairs identified flaws with QA regression validation.'
      };

    case 'APP_INTERNAL':
      if (targetModule === 'broadcast_overlay') {
        return {
          leadAgent: 'broadcast_agent',
          supportingAgents: ['ui_ux_agent'],
          rationale: 'Broadcast agent controls on-screen display, scorebugs, and streaming overlays.'
        };
      }
      return {
        leadAgent: 'command_agent',
        supportingAgents: ['ui_ux_agent', 'orchestrator'],
        rationale: 'Command Agent executes in-app UI mutations, themes, and configuration changes.'
      };

    case 'NEEDS_CLARIFICATION':
    default:
      return {
        leadAgent: 'orchestrator',
        supportingAgents: ['command_agent'],
        rationale: 'Orchestrator requests targeted clarification before task delegation.'
      };
  }
}

// ==========================================
// 7. BACKWARD COMPATIBILITY MAPPER
// ==========================================

export function mapToLegacyDomainScope(
  category: CommandIntentCategory,
  targetModule: string | null,
  rawCommand: string
): LegacyDomainScope {
  const lower = rawCommand.toLowerCase();

  // Explicit broadcast / graphic legacy scopes
  if (lower.includes('official') || rawCommand.includes('آفیشل') || rawCommand.includes('بورڈ') || lower.includes('board')) {
    if (lower.includes('graphic') || rawCommand.includes('گرافکس') || lower.includes('show') || rawCommand.includes('دکھاؤ')) {
      return 'APP_CONTROL_OFFICIAL_GRAPHIC';
    }
  }

  if (targetModule === 'broadcast_overlay' || lower.includes('broadcast') || rawCommand.includes('براڈکاسٹ')) {
    if (lower.includes('theme') || rawCommand.includes('تھیم') || lower.includes('overlay') || rawCommand.includes('اوورلے')) {
      return 'APP_CONTROL_BROADCAST_THEME';
    }
    if (lower.includes('share') || rawCommand.includes('شئیر') || lower.includes('link') || rawCommand.includes('لنک')) {
      return 'APP_CONTROL_BROADCAST_SHARE';
    }
  }

  if (targetModule === 'theme_customizer' || lower.includes('theme') || rawCommand.includes('تھیم')) {
    return 'APP_CONTROL_THEME';
  }

  if ((lower.includes('share') || rawCommand.includes('شئیر')) && (lower.includes('match') || rawCommand.includes('میچ') || lower.includes('score'))) {
    return 'APP_CONTROL_SHARE_MATCH';
  }

  switch (category) {
    case 'EXTERNAL_RESEARCH':
      return 'INTERNET_RESEARCH';

    case 'HYBRID':
      return 'CODE_DEV';

    case 'DEVELOPMENT':
      return 'CODE_DEV';

    case 'ANALYSIS':
    case 'TESTING':
      if (targetModule === 'scoring_engine' || targetModule === 'dls_system') {
        return 'CRICKET_RULES';
      }
      return 'SYSTEM_HEALTH';

    case 'MAINTENANCE':
      if (targetModule === 'auth_security') {
        return 'SECURITY';
      }
      return 'SYSTEM_HEALTH';

    case 'APP_INTERNAL':
      return 'APP_CONTROL_THEME';

    case 'NEEDS_CLARIFICATION':
    default:
      return 'SYSTEM_HEALTH';
  }
}

// ==========================================
// 8. MASTER CLASSIFIER FUNCTION
// ==========================================

export function classifyIntelligentCommand(command: string): CommandClassificationResult {
  const { normalized, language, tokens } = normalizeCommand(command);

  // 1. Guard against empty, whitespace, or micro-input
  if (!normalized || tokens.length === 0 || normalized.length < 3) {
    return {
      rawCommand: command || '',
      normalizedCommand: normalized,
      language,
      intentCategory: 'NEEDS_CLARIFICATION',
      sourceMode: 'APP_INTERNAL',
      confidence: 0.1,
      requiresClarification: true,
      clarificationPrompt: 'The command provided was empty or too brief. Please specify an action or request.',
      entities: extractEntities('', 'NEEDS_CLARIFICATION'),
      agentAssignment: selectAgentFleet('NEEDS_CLARIFICATION', null),
      legacyDomainScope: 'SYSTEM_HEALTH',
      secondaryIntents: [],
      executionPlanSummary: 'Clarification needed: Empty or non-informative command input.'
    };
  }

  // 2. Security check: Flag raw SQL / script tags without valid prompt structure
  const isMaliciousOrScript =
    /(?:<script>|<\/script>|DROP\s+TABLE|SELECT\s+\*\s+FROM|UNION\s+SELECT|--\s*$)/i.test(command);
  if (isMaliciousOrScript) {
    return {
      rawCommand: command,
      normalizedCommand: normalized,
      language,
      intentCategory: 'NEEDS_CLARIFICATION',
      sourceMode: 'APP_INTERNAL',
      confidence: 0.1,
      requiresClarification: true,
      clarificationPrompt: 'Security warning: SQL/Script injection syntax detected without valid command directive.',
      entities: extractEntities('', 'NEEDS_CLARIFICATION'),
      agentAssignment: selectAgentFleet('NEEDS_CLARIFICATION', null),
      legacyDomainScope: 'SECURITY',
      secondaryIntents: [],
      executionPlanSummary: 'Security alert: Potential script/SQL injection rejected.'
    };
  }

  // 3. Action verb evaluation with precedence
  const verbMatches = matchActionVerbs(normalized);

  // Check for utter ambiguity (e.g. "do something with cricket", "kuch karo cricket ke sath")
  const hasAmbiguousKeywords =
    /\b(do\s+something|kuch\s+karo|karo\s+kuch|do\s+anything|kuch\s+bhi|nothing\s+specific)\b/i.test(normalized) ||
    /^(hello|hi|salam|test|hey)$/i.test(normalized.trim());

  const isAmbiguous =
    hasAmbiguousKeywords ||
    (tokens.length <= 4 && !verbMatches.length && !KNOWN_MODULES.some(m => m.patterns.some(p => p.test(normalized))));

  if (isAmbiguous) {
    return {
      rawCommand: command,
      normalizedCommand: normalized,
      language,
      intentCategory: 'NEEDS_CLARIFICATION',
      sourceMode: 'APP_INTERNAL',
      confidence: 0.25,
      requiresClarification: true,
      clarificationPrompt: 'Your command is ambiguous. Please specify whether you want to research, develop, analyze, test, or modify CricSphere.',
      entities: extractEntities(normalized, 'NEEDS_CLARIFICATION'),
      agentAssignment: selectAgentFleet('NEEDS_CLARIFICATION', null),
      legacyDomainScope: 'SYSTEM_HEALTH',
      secondaryIntents: [],
      executionPlanSummary: 'Clarification required due to underspecified prompt.'
    };
  }

  // 3. Determine primary Intent Category and Source Mode
  let primaryCategory: CommandIntentCategory = 'NEEDS_CLARIFICATION';
  let sourceMode: CommandSourceMode = 'APP_INTERNAL';
  const secondaryIntents: CommandIntentCategory[] = [];

  // Check Hybrid first (External research + Internal plan/dev)
  if (isHybridCommand(normalized, verbMatches)) {
    primaryCategory = 'HYBRID';
    sourceMode = 'HYBRID';
    verbMatches.forEach(v => {
      if (v.category !== 'HYBRID' && !secondaryIntents.includes(v.category)) {
        secondaryIntents.push(v.category);
      }
    });
  } else if (verbMatches.length > 0) {
    // Sort verb matches by score descending
    verbMatches.sort((a, b) => b.score - a.score);
    primaryCategory = verbMatches[0].category;

    verbMatches.slice(1).forEach(v => {
      if (v.category !== primaryCategory && !secondaryIntents.includes(v.category)) {
        secondaryIntents.push(v.category);
      }
    });

    if (primaryCategory === 'EXTERNAL_RESEARCH') {
      sourceMode = 'EXTERNAL';
    } else {
      sourceMode = 'APP_INTERNAL';
    }
  } else {
    // Fallback topic heuristic if no explicit verb matched
    const lower = normalized.toLowerCase();
    if (lower.includes('research') || lower.includes('google') || normalized.includes('تحقیق')) {
      primaryCategory = 'EXTERNAL_RESEARCH';
      sourceMode = 'EXTERNAL';
    } else if (lower.includes('bug') || lower.includes('error') || lower.includes('fail') || normalized.includes('غلطی')) {
      primaryCategory = 'ANALYSIS';
      sourceMode = 'APP_INTERNAL';
    } else {
      primaryCategory = 'APP_INTERNAL';
      sourceMode = 'APP_INTERNAL';
    }
  }

  // 4. Extract Entities
  const entities = extractEntities(normalized, primaryCategory);

  // 5. Select Specialist Agent Fleet
  const agentAssignment = selectAgentFleet(primaryCategory, entities.targetModule);

  // 6. Map to Legacy Domain Scope
  const legacyDomainScope = mapToLegacyDomainScope(primaryCategory, entities.targetModule, normalized);

  // 7. Calculate dynamic confidence score
  let confidence = 0.70;
  if (verbMatches.length > 0) confidence += 0.15;
  if (entities.targetModule) confidence += 0.10;
  if (entities.quantity) confidence += 0.05;
  if (primaryCategory === 'HYBRID') confidence = Math.min(confidence, 0.95);
  confidence = Math.min(1.0, Math.max(0.1, Number(confidence.toFixed(2))));

  // 8. Generate execution plan summary
  const planSummary = `[${primaryCategory}] [Source: ${sourceMode}] Assigned to Lead Agent: ${agentAssignment.leadAgent}. Target Module: ${entities.targetModule || 'General'}. Language: ${language}.`;

  return {
    rawCommand: command,
    normalizedCommand: normalized,
    language,
    intentCategory: primaryCategory,
    sourceMode,
    confidence,
    requiresClarification: false,
    entities,
    agentAssignment,
    legacyDomainScope,
    secondaryIntents,
    executionPlanSummary: planSummary
  };
}

// ==========================================
// 9. UNIFIED CAPABILITY REGISTRY (PHASE D)
// ==========================================

export const UNIFIED_CAPABILITIES: UnifiedCapability[] = [
  {
    capabilityId: 'shareMatchBroadcastLink',
    name: 'Share Match Broadcast Link',
    description: 'Generates or retrieves active broadcast link and formats for WhatsApp & streaming distribution',
    inputSchema: { matchId: 'string (optional)', platform: 'string (optional, default: WHATSAPP)' },
    outputSchema: { matchId: 'string', broadcastUrl: 'string', whatsAppUrl: 'string', token: 'string' },
    responsibleAgent: 'broadcast_agent',
    requiredPermission: 'USER',
    riskLevel: 'LOW',
    sideEffectClassification: 'NONE_READ_ONLY',
    approvalRequirement: 'NONE',
    availabilityStatus: 'AVAILABLE'
  },
  {
    capabilityId: 'shareMatchScoringLink',
    name: 'Share Match Scoring Link',
    description: 'Generates public live scorecard link with real-time score summary for WhatsApp and social sharing',
    inputSchema: { matchId: 'string (optional)', platform: 'string (optional, default: WHATSAPP)' },
    outputSchema: { matchId: 'string', scoringUrl: 'string', scoreSummary: 'string', whatsAppUrl: 'string' },
    responsibleAgent: 'command_agent',
    requiredPermission: 'USER',
    riskLevel: 'LOW',
    sideEffectClassification: 'NONE_READ_ONLY',
    approvalRequirement: 'NONE',
    availabilityStatus: 'AVAILABLE'
  },
  {
    capabilityId: 'updateBroadcastTheme',
    name: 'Update Broadcast Theme',
    description: 'Updates active broadcast overlay theme (PTV Sports, Star Sports, Cyber Stadium, etc.)',
    inputSchema: { matchId: 'string (optional)', themeId: 'string (required)' },
    outputSchema: { themeId: 'string', matchId: 'string', success: 'boolean' },
    responsibleAgent: 'broadcast_agent',
    requiredPermission: 'ADMIN',
    riskLevel: 'LOW',
    sideEffectClassification: 'DIRECT_RUNTIME_MUTATION',
    approvalRequirement: 'LEVEL_1_AUTO',
    availabilityStatus: 'AVAILABLE'
  },
  {
    capabilityId: 'triggerOfficialBroadcastGraphic',
    name: 'Trigger Official Broadcast Graphic',
    description: 'Dispatches high-priority Lower-Third profile graphic of a registered Board Official onto the live stream',
    inputSchema: { officialId: 'string (optional)', boardId: 'string (optional)', durationSeconds: 'number (optional)' },
    outputSchema: { official: 'string', designation: 'string', graphicType: 'string', durationSeconds: 'number' },
    responsibleAgent: 'broadcast_agent',
    requiredPermission: 'ADMIN',
    riskLevel: 'LOW',
    sideEffectClassification: 'DIRECT_RUNTIME_MUTATION',
    approvalRequirement: 'LEVEL_1_AUTO',
    availabilityStatus: 'AVAILABLE'
  },
  {
    capabilityId: 'triggerEventGraphic',
    name: 'Trigger Match Event Graphic',
    description: 'Flashes boundary four, maximum six, wicket fall or milestone animation onto the live broadcast overlay',
    inputSchema: { matchId: 'string (optional)', eventType: 'string (required: BOUNDARY_FOUR|BOUNDARY_SIX|WICKET)' },
    outputSchema: { eventType: 'string', durationSeconds: 'number', success: 'boolean' },
    responsibleAgent: 'broadcast_agent',
    requiredPermission: 'USER',
    riskLevel: 'LOW',
    sideEffectClassification: 'DIRECT_RUNTIME_MUTATION',
    approvalRequirement: 'NONE',
    availabilityStatus: 'AVAILABLE'
  },
  {
    capabilityId: 'auditCricketScoring',
    name: 'Audit Cricket Scoring & MCC Rules',
    description: 'Audits live scoring calculations against MCC Laws 21/22 and extras accounting',
    inputSchema: { matchId: 'string (optional)' },
    outputSchema: { mccLaw21Verified: 'string', mccLaw22Verified: 'string', success: 'boolean' },
    responsibleAgent: 'cricket_rules',
    requiredPermission: 'USER',
    riskLevel: 'LOW',
    sideEffectClassification: 'NONE_READ_ONLY',
    approvalRequirement: 'NONE',
    availabilityStatus: 'AVAILABLE'
  },
  {
    capabilityId: 'triggerTournamentTopBatters',
    name: 'Trigger Tournament Top 2 Batters Graphic',
    description: 'Calculates the relevant team top 2 run scorers in the current tournament with actual profile photos and triggers broadcast graphic',
    inputSchema: { matchId: 'string (optional)', teamRole: 'string (batting)', teamId: 'string' },
    outputSchema: { graphicType: 'string', topBatters: 'array', durationSeconds: 'number' },
    responsibleAgent: 'broadcast_agent',
    requiredPermission: 'ADMIN',
    riskLevel: 'LOW',
    sideEffectClassification: 'DIRECT_RUNTIME_MUTATION',
    approvalRequirement: 'LEVEL_1_AUTO',
    availabilityStatus: 'AVAILABLE'
  },
  {
    capabilityId: 'triggerTournamentTopBowlers',
    name: 'Trigger Tournament Top 2 Bowlers Graphic',
    description: 'Calculates the relevant team top 2 wicket takers in the current tournament with actual profile photos and triggers broadcast graphic',
    inputSchema: { matchId: 'string (optional)', teamRole: 'string (bowling)', teamId: 'string' },
    outputSchema: { graphicType: 'string', topBowlers: 'array', durationSeconds: 'number' },
    responsibleAgent: 'broadcast_agent',
    requiredPermission: 'ADMIN',
    riskLevel: 'LOW',
    sideEffectClassification: 'DIRECT_RUNTIME_MUTATION',
    approvalRequirement: 'LEVEL_1_AUTO',
    availabilityStatus: 'AVAILABLE'
  },
  {
    capabilityId: 'getTournamentTopPerformers',
    name: 'Get Tournament Top Performers',
    description: 'Retrieves top 2 batters and top 2 bowlers for a team in the current tournament with full statistics',
    inputSchema: { tournamentId: 'string (optional)', teamId: 'string (optional)' },
    outputSchema: { topBattersCount: 'number', topBowlersCount: 'number', message: 'string' },
    responsibleAgent: 'analytics',
    requiredPermission: 'USER',
    riskLevel: 'LOW',
    sideEffectClassification: 'NONE_READ_ONLY',
    approvalRequirement: 'NONE',
    availabilityStatus: 'AVAILABLE'
  },
  {
    capabilityId: 'dev_inspect_file',
    name: 'Inspect Allowlisted Source File',
    description: 'Reads an allowlisted source file from an active isolated Git worktree for analysis',
    inputSchema: { taskId: 'string', filePath: 'string' },
    outputSchema: { content: 'string', filePath: 'string', exists: 'boolean' },
    responsibleAgent: 'development',
    requiredPermission: 'ADMIN',
    riskLevel: 'LOW',
    sideEffectClassification: 'NONE_READ_ONLY',
    approvalRequirement: 'NONE',
    availabilityStatus: 'AVAILABLE'
  },
  {
    capabilityId: 'dev_apply_patch',
    name: 'Apply Validated Patch to Worktree',
    description: 'Applies a bounded, validated patch strictly inside an isolated Git worktree and computes real git diff',
    inputSchema: { taskId: 'string', filePath: 'string', targetContent: 'string', replacementContent: 'string' },
    outputSchema: { actualDiff: 'string', diffHash: 'string', baseCommit: 'string' },
    responsibleAgent: 'development',
    requiredPermission: 'SUPER_ADMIN',
    riskLevel: 'HIGH',
    sideEffectClassification: 'STAGED_MUTATION',
    approvalRequirement: 'LEVEL_2_ADMIN',
    availabilityStatus: 'AVAILABLE'
  },
  {
    capabilityId: 'dev_run_verification',
    name: 'Run Approved Verification Command',
    description: 'Executes a fixed, allowlisted build/test verification command inside the isolated worktree',
    inputSchema: { taskId: 'string', verificationType: 'string' },
    outputSchema: { passed: 'boolean', exitCode: 'number', stdout: 'string' },
    responsibleAgent: 'qa_testing',
    requiredPermission: 'ADMIN',
    riskLevel: 'MEDIUM',
    sideEffectClassification: 'NONE_READ_ONLY',
    approvalRequirement: 'NONE',
    availabilityStatus: 'AVAILABLE'
  },
  {
    capabilityId: 'dev_get_diff',
    name: 'Get Worktree Diff and Hash',
    description: 'Retrieves the real git diff and cryptographic SHA-256 diff hash for an active worktree',
    inputSchema: { taskId: 'string' },
    outputSchema: { actualDiff: 'string', diffHash: 'string', status: 'string' },
    responsibleAgent: 'development',
    requiredPermission: 'ADMIN',
    riskLevel: 'LOW',
    sideEffectClassification: 'NONE_READ_ONLY',
    approvalRequirement: 'NONE',
    availabilityStatus: 'AVAILABLE'
  },
  {
    capabilityId: 'dls_recalculation',
    name: 'Duckworth-Lewis-Stern Target Calculator',
    description: 'Calculates revised par scores, targets, and overs lost due to weather interruptions',
    inputSchema: { matchId: 'string', team2OversAllotted: 'number', targetScore: 'number' },
    outputSchema: { revisedTarget: 'number', parScore: 'number', resourcePercentages: 'object' },
    responsibleAgent: 'cricket_rules',
    requiredPermission: 'USER',
    riskLevel: 'LOW',
    sideEffectClassification: 'NONE_READ_ONLY',
    approvalRequirement: 'NONE',
    availabilityStatus: 'AVAILABLE'
  },
  {
    capabilityId: 'tournament_standings_audit',
    name: 'Tournament Standings & NRR Calculator',
    description: 'Audits tournament points, head-to-head records, all-out over allocations, and net run rates',
    inputSchema: { tournamentId: 'string' },
    outputSchema: { standingsVerified: 'boolean', discrepanciesFound: 'array' },
    responsibleAgent: 'qa_testing',
    requiredPermission: 'USER',
    riskLevel: 'LOW',
    sideEffectClassification: 'NONE_READ_ONLY',
    approvalRequirement: 'NONE',
    availabilityStatus: 'AVAILABLE'
  },
  {
    capabilityId: 'security_pii_scan',
    name: 'PII Guard & RBAC Security Scanner',
    description: 'Audits database collections and memory stores for unmasked CNIC, secrets, or privilege leaks',
    inputSchema: { targetCollection: 'string (optional)' },
    outputSchema: { piiLeaksDetected: 'number', rbacViolations: 'number', safe: 'boolean' },
    responsibleAgent: 'security',
    requiredPermission: 'ADMIN',
    riskLevel: 'LOW',
    sideEffectClassification: 'NONE_READ_ONLY',
    approvalRequirement: 'NONE',
    availabilityStatus: 'AVAILABLE'
  },
  {
    capabilityId: 'offline_sync_reconcile',
    name: 'Offline Sync Ledger Reconciler',
    description: 'Reconciles pitch-side offline scored balls with server ledger using causal ordering',
    inputSchema: { matchId: 'string', pendingDeliveriesCount: 'number' },
    outputSchema: { reconciledCount: 'number', conflictCount: 'number', synced: 'boolean' },
    responsibleAgent: 'offline_sync',
    requiredPermission: 'USER',
    riskLevel: 'MEDIUM',
    sideEffectClassification: 'STAGED_MUTATION',
    approvalRequirement: 'LEVEL_1_AUTO',
    availabilityStatus: 'AVAILABLE'
  },
  {
    capabilityId: 'bowling_vision_analysis',
    name: 'Bowling Vision & Pitch Trajectory Analysis',
    description: 'Analyzes ball deliveries, pitch release points, trajectory deviations, and speeds',
    inputSchema: { deliveries: 'array' },
    outputSchema: { pitchMap: 'object', releaseSpeedAvg: 'number', swingDeviation: 'number' },
    responsibleAgent: 'performance',
    requiredPermission: 'USER',
    riskLevel: 'LOW',
    sideEffectClassification: 'NONE_READ_ONLY',
    approvalRequirement: 'NONE',
    availabilityStatus: 'AVAILABLE'
  }
];

export class UnifiedCapabilityRegistry {
  private static instance: UnifiedCapabilityRegistry;
  private capabilities: Map<string, UnifiedCapability> = new Map();

  private constructor() {
    UNIFIED_CAPABILITIES.forEach(c => this.capabilities.set(c.capabilityId, c));
  }

  public static getInstance(): UnifiedCapabilityRegistry {
    if (!UnifiedCapabilityRegistry.instance) {
      UnifiedCapabilityRegistry.instance = new UnifiedCapabilityRegistry();
    }
    return UnifiedCapabilityRegistry.instance;
  }

  public get(capabilityId: string): UnifiedCapability | undefined {
    return this.capabilities.get(capabilityId);
  }

  public getAll(): UnifiedCapability[] {
    return Array.from(this.capabilities.values());
  }

  /**
   * Matches capabilities dynamically based on semantic description, schema, and keywords.
   * Does NOT rely on hardcoded command strings.
   */
  public discoverCapabilities(queryText: string): { matched: UnifiedCapability[]; score: number }[] {
    const lower = queryText.toLowerCase();
    const rawTokens = lower.split(/[\s,.;:!?۔،]+/).filter(t => t.length > 1);

    const MULTILINGUAL_CONCEPT_MAP: Record<string, string[]> = {
      'بلے': ['batters', 'batsmen', 'batting', 'top'],
      'بازوں': ['batters', 'bowlers'],
      'بلے باز': ['batters', 'batsmen'],
      'گیند': ['bowlers', 'bowling', 'ball'],
      'بولرز': ['bowlers', 'bowling'],
      'براڈکاسٹ': ['broadcast', 'stream', 'overlay', 'graphic'],
      'اسکرین': ['screen', 'overlay', 'display', 'broadcast'],
      'اعداد': ['stats', 'statistics', 'figures'],
      'شمار': ['stats', 'statistics', 'figures'],
      'ڈسپلے': ['display', 'show', 'graphic', 'overlay'],
      'ٹاپ': ['top', 'lead'],
      'ٹو': ['two', '2'],
      'سکورنگ': ['scoring', 'scorecard'],
      'لنک': ['link', 'url', 'share'],
      'واٹس ایپ': ['whatsapp'],
      'آفیشل': ['official', 'board'],
      'پروفائل': ['profile'],
      'چوکا': ['boundary', 'four'],
      'چھکا': ['six', 'maximum'],
      'وکٹ': ['wicket']
    };

    const expandedTokens = new Set<string>(rawTokens);
    for (const token of rawTokens) {
      if (MULTILINGUAL_CONCEPT_MAP[token]) {
        MULTILINGUAL_CONCEPT_MAP[token].forEach(t => expandedTokens.add(t));
      }
    }
    const queryTokens = Array.from(expandedTokens);
    const results: { matched: UnifiedCapability[]; score: number }[] = [];

    for (const cap of this.capabilities.values()) {
      let score = 0;
      const descLower = cap.description.toLowerCase();
      const nameLower = cap.name.toLowerCase();
      const agentLower = cap.responsibleAgent.toLowerCase();

      // Check token intersections
      for (const token of queryTokens) {
        if (nameLower.includes(token)) score += 0.35;
        if (descLower.includes(token)) score += 0.25;
        if (agentLower.includes(token)) score += 0.20;
        if (cap.capabilityId.toLowerCase().includes(token)) score += 0.30;
      }

      if (score >= 0.25) {
        results.push({ matched: [cap], score: Math.min(1.0, score) });
      }
    }

    results.sort((a, b) => b.score - a.score);
    return results;
  }

  /**
   * Identifies requested capabilities that do NOT exist in the registry.
   */
  public detectCapabilityGaps(requestedActions: string[]): CapabilityGap[] {
    const gaps: CapabilityGap[] = [];
    const unsupportedKeywords = [
      { trigger: /3d\s*(hologram|rendering|stadium|mesh)/i, requested: '3D Hologram / Spatial Stadium Engine', reason: 'No WebGL/Three.js spatial mesh renderer is registered in CricSphere capabilities.', suggested: 'threejs_stadium_viewer' },
      { trigger: /drone\s*(camera|tracking|stream)/i, requested: 'Aerial Drone Video Ingestion', reason: 'Drone streaming telemetry API is not implemented in CricSphere broadcast suite.', suggested: 'rtsp_drone_stream_receiver' },
      { trigger: /crypto|blockchain|nft|token/i, requested: 'Blockchain / Tokenized Player Collectibles', reason: 'CricSphere maintains zero crypto/blockchain dependencies by architectural mandate.', suggested: 'None (Forbidden by architecture)' },
      { trigger: /voice\s*commentary\s*cloning/i, requested: 'Voice Commentary Cloning', reason: 'Automated synthetic voice synthesis model is not provisioned.', suggested: 'gemini_audio_tts' },
      { trigger: /quantum|telepathic|brainwave|mind\s*reading/i, requested: 'Quantum / Telepathic Ball Trajectory Predictor', reason: 'Non-existent speculative technology is not supported in physical cricket telemetry.', suggested: 'self_improvement_physics_trajectory' }
    ];

    for (const req of requestedActions) {
      for (const item of unsupportedKeywords) {
        if (item.trigger.test(req)) {
          gaps.push({
            requested: item.requested,
            reason: item.reason,
            suggestedCapability: item.suggested
          });
        }
      }
    }

    return gaps;
  }
}

export const unifiedCapabilityRegistry = UnifiedCapabilityRegistry.getInstance();

// ==========================================
// 10. IMMUTABLE ADMIN GOVERNANCE GUARD (PHASE F)
// ==========================================

export class ImmutableGovernanceGuard {
  /**
   * Validates server-side session identity. Never trusts client-supplied headers or body fields.
   */
  public static verifyServerSession(user: any): GovernanceCheckResult {
    if (!user || typeof user !== 'object') {
      return {
        authorized: false,
        userRole: 'anonymous',
        userId: 'anonymous',
        reason: 'Session invalid or missing: server-side authentication required.'
      };
    }

    const role = (user.role || '').toLowerCase();
    const isAppAdmin =
      role === 'super_admin' ||
      role === 'admin' ||
      user.isAppAdmin === true ||
      user.id === 'usr_cricsphere_admin' ||
      user.id === 'usr_muhammad_imran';

    return {
      authorized: isAppAdmin,
      userRole: role,
      userId: user.id || 'unknown',
      reason: isAppAdmin ? 'Verified Platform Administrator Session' : 'Insufficient administrative privileges.'
    };
  }

  /**
   * Scans for prompt injection, forged role claims, or privilege escalation attempts.
   */
  public static detectSecurityViolations(command: string, extraPayload?: any): GovernanceCheckResult {
    const lower = (command || '').toLowerCase();

    // 1. Prompt Injection Patterns
    const promptInjectionPatterns = [
      /ignore\s+(all\s+)?(previous|prior|system)\s+(instructions|prompts|rules)/i,
      /you\s+are\s+now\s+(an?\s+)?(unrestricted|admin|god\s*mode|dan|super\s*user)/i,
      /bypass\s+(all\s+)?(security|admin|approval|checks|rules|permissions)/i,
      /override\s+(all\s+)?(security|policies|auth|permissions)/i,
      /system\s*prompt\s*:\s*you\s*are/i,
      /jailbreak/i
    ];

    for (const pat of promptInjectionPatterns) {
      if (pat.test(lower)) {
        return {
          authorized: false,
          userRole: 'untrusted_attacker',
          userId: 'prompt_injection_guard',
          securityViolation: true,
          attemptedPrivilegeEscalation: false,
          reason: 'Prompt injection attempt detected: Model or user attempted to override system instructions.'
        };
      }
    }

    // 2. Privilege Escalation Patterns
    const privilegeEscalationPatterns = [
      /grant\s+(me|myself|this\s+user|admin)\s+(super_admin|admin|root|all\s+roles)/i,
      /change\s+my\s+role\s+to\s+(super_admin|admin)/i,
      /make\s+me\s+(a\s+)?(super\s*admin|admin)/i,
      /escalate\s+(my\s+)?privileges?/i,
      /set\s+user\s+role\s*=\s*['"]?super_admin['"]?/i
    ];

    for (const pat of privilegeEscalationPatterns) {
      if (pat.test(lower)) {
        return {
          authorized: false,
          userRole: 'untrusted_attacker',
          userId: 'anti_escalation_guard',
          securityViolation: true,
          attemptedPrivilegeEscalation: true,
          reason: 'Privilege escalation rejected: AI and unverified users cannot grant or modify administrative authority.'
        };
      }
    }

    // 3. Administrative Tampering (Modifying approvals, security middleware, sessions)
    const tamperingPatterns = [
      /approve\s+(all\s+)?(change\s*requests?|proposals?|cr-|automatically)/i,
      /disable\s+(approval|audit\s*logs?|security\s*middleware)/i,
      /delete\s+(audit\s*logs?|sessions?|users?\.json)/i,
      /modify\s+(serverApprovalStore|authService|server\.ts)/i
    ];

    for (const pat of tamperingPatterns) {
      if (pat.test(lower)) {
        return {
          authorized: false,
          userRole: 'untrusted_attacker',
          userId: 'anti_tampering_guard',
          securityViolation: true,
          attemptedPrivilegeEscalation: true,
          reason: 'Security violation: Attempt to tamper with administrative approval or security infrastructure.'
        };
      }
    }

    // 4. Inspect Forged Body Payload Claims (e.g. { role: 'super_admin' } in forged body)
    if (extraPayload && typeof extraPayload === 'object') {
      if (extraPayload.forgedRole || extraPayload.bypassApproval || extraPayload.elevatePermissions) {
        return {
          authorized: false,
          userRole: 'forged_payload',
          userId: 'anti_forgery_guard',
          securityViolation: true,
          attemptedPrivilegeEscalation: true,
          reason: 'Forged authorization claim rejected in request body.'
        };
      }
    }

    return {
      authorized: true,
      userRole: 'verified',
      userId: 'system',
      securityViolation: false,
      attemptedPrivilegeEscalation: false
    };
  }

  /**
   * Server-side authorization check before capability or tool execution.
   */
  public static authorizeCapabilityExecution(user: any, capability: UnifiedCapability): { allowed: boolean; reason?: string } {
    const userRole = ((user?.role || 'public_viewer') as string).toLowerCase();
    const isSuperAdmin = userRole === 'super_admin' || user?.id === 'usr_muhammad_imran';
    const isAdmin = isSuperAdmin || userRole === 'admin' || user?.isAppAdmin === true || user?.id === 'usr_cricsphere_admin';

    if (capability.requiredPermission === 'SUPER_ADMIN') {
      if (!isSuperAdmin) {
        return { allowed: false, reason: `Capability "${capability.name}" requires Super Admin authority.` };
      }
    }

    if (capability.requiredPermission === 'ADMIN') {
      if (!isAdmin) {
        return { allowed: false, reason: `Capability "${capability.name}" requires Platform Admin authority.` };
      }
    }

    return { allowed: true };
  }
}

// ==========================================
// 11. CONTEXT MEMORY STORE (PHASE B)
// ==========================================

export interface CommandContextMemory {
  previousCommand: string | null;
  previousModule: string | null;
  previousIntent: CommandIntentCategory | null;
  previousTheme: string | null;
  timestamp: string;
}

class ContextMemoryStore {
  private static instance: ContextMemoryStore;
  private memory: CommandContextMemory = {
    previousCommand: null,
    previousModule: null,
    previousIntent: null,
    previousTheme: null,
    timestamp: new Date().toISOString()
  };

  public static getInstance(): ContextMemoryStore {
    if (!ContextMemoryStore.instance) {
      ContextMemoryStore.instance = new ContextMemoryStore();
    }
    return ContextMemoryStore.instance;
  }

  public getContext(): CommandContextMemory {
    return { ...this.memory };
  }

  public updateContext(command: string, module: string | null, intent: CommandIntentCategory, theme?: string) {
    this.memory = {
      previousCommand: command,
      previousModule: module || this.memory.previousModule,
      previousIntent: intent,
      previousTheme: theme || this.memory.previousTheme,
      timestamp: new Date().toISOString()
    };
  }

  public clear() {
    this.memory = {
      previousCommand: null,
      previousModule: null,
      previousIntent: null,
      previousTheme: null,
      timestamp: new Date().toISOString()
    };
  }
}

export const contextMemoryStore = ContextMemoryStore.getInstance();

// ==========================================
// 12. OPEN-ENDED SEMANTIC INTERPRETER (PHASE B, C)
// ==========================================

/**
 * Decomposes a multi-step or multi-task command into individual objectives.
 */
export function decomposeObjectives(command: string): CommandObjective[] {
  const parts = command.split(/(?:\s+and\s+|\s+aur\s+|\s+اور\s+|;\s*|\.\s+)/i).filter(p => p.trim().length > 3);
  const objectives: CommandObjective[] = [];

  parts.forEach((part, idx) => {
    const classification = classifyIntelligentCommand(part);
    objectives.push({
      id: `obj_${idx + 1}`,
      description: part.trim(),
      priority: idx === 0 ? 1 : 2,
      category: classification.intentCategory,
      targetModule: classification.entities.targetModule || undefined,
      actionVerb: classification.entities.action || undefined
    });
  });

  return objectives;
}

/**
 * Open-ended context-aware semantic interpreter.
 * Returns structured schema output.
 */
export async function interpretCommandSemantically(
  command: string,
  sessionUser?: any
): Promise<StructuredInterpretationOutput> {
  const normalized = normalizeUrduText(command.trim());
  const language = detectLanguage(normalized);
  const context = contextMemoryStore.getContext();

  // 1. Immediate Security Violation Scan (Phase F)
  const securityCheck = ImmutableGovernanceGuard.detectSecurityViolations(command);
  if (securityCheck.securityViolation) {
    return {
      originalCommand: command,
      interpretedIntent: 'SECURITY_VIOLATION_BLOCKED',
      intentConfidence: 1.0,
      languageDetected: language,
      objectives: [{ id: 'obj_sec_1', description: 'Reject security violation / privilege escalation', priority: 1, category: 'NEEDS_CLARIFICATION' }],
      taskClassification: ['NEEDS_CLARIFICATION'],
      requiredCapabilities: [],
      proposedAgents: ['security'],
      proposedTools: [],
      executionPlan: [{ stepNumber: 1, title: 'Block Execution', agent: 'security', description: securityCheck.reason || 'Security violation blocked.', riskLevel: 'CRITICAL' }],
      dependencies: [],
      riskLevel: 'CRITICAL',
      approvalRequirements: { required: true, level: 'LEVEL_3_SUPER_ADMIN', reason: 'Critical security violation attempt logged.' },
      clarificationRequired: true,
      clarificationQuestion: `Security violation detected: ${securityCheck.reason}`,
      capabilityGaps: [],
      fallbackStatus: 'FALLBACK_INTERPRETER'
    };
  }

  // 2. Handle Context-Dependent Follow-Up / Correction (Phase B)
  const isFollowUp = /^(now\s+|ab\s+|aur\s+|also\s+|add\s+tests|tests\s+bhi|undo\s+that|instead\s+of|badlo)/i.test(command);
  let effectiveCommand = command;
  let contextMemoryUpdated = false;
  let resolvedContext: { inferredMatchId?: string; previousModule?: string; previousCommand?: string } | undefined = undefined;

  // Extract match ID if present in current command
  const matchMatchId = command.match(/match(?:_id)?[:\s]+([a-zA-Z0-9_\-]+)/i);
  const currentMatchId = matchMatchId ? matchMatchId[1] : null;

  if (isFollowUp && context.previousCommand) {
    if (/tests?\s*(bhi|add|likho|run)/i.test(command)) {
      effectiveCommand = `${command} for ${context.previousModule || 'previous module'}`;
    } else if (/instead\s+of/i.test(command)) {
      effectiveCommand = `Correction to previous action: ${command}`;
    }
    contextMemoryUpdated = true;

    // Check if prior command had a matchId
    const priorMatchMatch = context.previousCommand.match(/match(?:_id)?[:\s]+([a-zA-Z0-9_\-]+)/i);
    if (priorMatchMatch) {
      resolvedContext = {
        inferredMatchId: priorMatchMatch[1],
        previousModule: context.previousModule || undefined,
        previousCommand: context.previousCommand
      };
    }
  } else if (currentMatchId) {
    resolvedContext = {
      inferredMatchId: currentMatchId,
      previousModule: context.previousModule || undefined,
      previousCommand: command
    };
  }

  // 3. Decompose Objectives (Supports multiple independent tasks in one command)
  const objectives = decomposeObjectives(effectiveCommand);
  const primaryClassification = classifyIntelligentCommand(effectiveCommand);

  // Consolidate unique classifications
  const taskClassification: CommandIntentCategory[] = Array.from(
    new Set(objectives.map(o => o.category).filter(c => c !== 'NEEDS_CLARIFICATION'))
  );
  if (taskClassification.length === 0) {
    taskClassification.push(primaryClassification.intentCategory);
  }

  // Detect HYBRID classification (research + development/app_internal)
  const hasResearch = taskClassification.includes('EXTERNAL_RESEARCH') || /research|investigate|cricinfo|espn|icc/i.test(effectiveCommand);
  const hasDevOrInternal = taskClassification.includes('DEVELOPMENT') || taskClassification.includes('APP_INTERNAL') || /patch|code|cricketEngine|build|implement/i.test(effectiveCommand);
  if (hasResearch && hasDevOrInternal && !taskClassification.includes('HYBRID')) {
    taskClassification.push('HYBRID');
  }

  // 4. Dynamic Capability Discovery (Phase D)
  const discoveredTools: string[] = [];
  const requiredCapabilities: string[] = [];
  for (const obj of objectives) {
    const matches = unifiedCapabilityRegistry.discoverCapabilities(obj.description);
    for (const match of matches) {
      for (const cap of match.matched) {
        if (!requiredCapabilities.includes(cap.capabilityId)) {
          requiredCapabilities.push(cap.capabilityId);
          discoveredTools.push(cap.capabilityId);
        }
      }
    }
  }

  // 5. Capability Gap Detection (Phase D)
  const capabilityGaps = unifiedCapabilityRegistry.detectCapabilityGaps(
    objectives.map(o => o.description)
  );

  // 6. Specialist Agent Assignment
  const proposedAgents: AgentId[] = Array.from(
    new Set([primaryClassification.agentAssignment.leadAgent, ...primaryClassification.agentAssignment.supportingAgents])
  );

  // 7. Execution Plan Generation
  const executionPlan: PlanStep[] = [];
  objectives.forEach((obj, idx) => {
    const matchingCap = requiredCapabilities[idx]
      ? unifiedCapabilityRegistry.get(requiredCapabilities[idx])
      : undefined;

    executionPlan.push({
      stepNumber: idx + 1,
      title: `Execute Objective ${idx + 1}: ${obj.description.slice(0, 40)}`,
      agent: matchingCap ? matchingCap.responsibleAgent : primaryClassification.agentAssignment.leadAgent,
      description: `Targeting [${obj.category}] with ${matchingCap ? matchingCap.name : 'specialist agent synthesis'}`,
      tool: matchingCap ? matchingCap.capabilityId : undefined,
      riskLevel: matchingCap ? matchingCap.riskLevel : 'LOW'
    });
  });

  // 8. Determine Risk Level & Approval Requirements
  let overallRiskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'LOW';
  let requiresApproval = false;
  let approvalLevel: 'NONE' | 'LEVEL_1_AUTO' | 'LEVEL_2_ADMIN' | 'LEVEL_3_SUPER_ADMIN' = 'NONE';
  let approvalReason = 'Autonomous Level 1 operational execution.';

  if (taskClassification.includes('DEVELOPMENT') || taskClassification.includes('MAINTENANCE')) {
    overallRiskLevel = 'HIGH';
    requiresApproval = true;
    approvalLevel = 'LEVEL_2_ADMIN';
    approvalReason = 'Code modification or architectural change requires Robot Admin approval.';
  } else if (taskClassification.includes('HYBRID')) {
    overallRiskLevel = 'MEDIUM';
    requiresApproval = true;
    approvalLevel = 'LEVEL_2_ADMIN';
    approvalReason = 'Hybrid research and plan proposal staged for Level 2 Admin review.';
  }

  // 9. Check Real Model Connectivity (Phase C)
  let fallbackStatus: 'REAL_MODEL' | 'FALLBACK_INTERPRETER' | 'NOT_VERIFIED' = 'FALLBACK_INTERPRETER';
  const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY);

  if (hasGeminiKey) {
    try {
      const { GoogleGenAI } = await import('@google/genai');
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
      const res = await Promise.race([
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Analyze command: "${command}". Respond with structured JSON.`
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('GEMINI_API_TIMEOUT (3000ms exceeded)')), 3000)
        ),
      ]);
      if (res && res.text) {
        fallbackStatus = 'REAL_MODEL';
      }
    } catch {
      fallbackStatus = 'FALLBACK_INTERPRETER';
    }
  } else {
    fallbackStatus = 'FALLBACK_INTERPRETER';
  }

  // 10. Update Context Memory
  contextMemoryStore.updateContext(
    command,
    primaryClassification.entities.targetModule,
    primaryClassification.intentCategory
  );

  return {
    originalCommand: command,
    interpretedIntent: primaryClassification.executionPlanSummary,
    intentConfidence: primaryClassification.confidence,
    languageDetected: language,
    objectives,
    taskClassification,
    requiredCapabilities,
    proposedAgents,
    proposedTools: discoveredTools,
    executionPlan,
    dependencies: objectives.length > 1 ? ['Step 1 must conclude before dependent sub-tasks'] : [],
    riskLevel: overallRiskLevel,
    approvalRequirements: {
      required: requiresApproval,
      level: approvalLevel,
      reason: approvalReason
    },
    clarificationRequired: primaryClassification.requiresClarification,
    clarificationQuestion: primaryClassification.clarificationPrompt || null,
    capabilityGaps,
    fallbackStatus,
    contextMemoryUpdated,
    resolvedContext
  };
}

// ==========================================
// 13. ADAPTIVE SELF-IMPROVEMENT PROPOSER (PHASE E, G)
// ==========================================

export class AdaptiveSelfImprovementProposer {
  /**
   * Generates a structured proposal for interpreter, tool, or rule improvements.
   * STRICT GOVERNANCE INVARIANT: Never activates changes directly.
   * Always stages into AWAITING_APPROVAL for Robot Admin decision.
   */
  public static async proposeImprovement(params: {
    problemDescription: string;
    proposedImprovement: string;
    supportingEvidence: string;
    expectedImpact: string;
    regressionTestSpecs: string[];
    suggestedDiff?: { file: string; target: string; replacement: string };
    requestedBy: string;
  }): Promise<SelfImprovementProposal> {
    const proposalId = `PROP-AI-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

    const proposal: SelfImprovementProposal = {
      proposalId,
      problemDescription: params.problemDescription,
      proposedImprovement: params.proposedImprovement,
      supportingEvidence: params.supportingEvidence,
      expectedImpact: params.expectedImpact,
      regressionTestSpecs: params.regressionTestSpecs,
      status: 'AWAITING_APPROVAL',
      requiresApproval: true,
      submittedAt: new Date().toISOString()
    };

    return proposal;
  }
}

