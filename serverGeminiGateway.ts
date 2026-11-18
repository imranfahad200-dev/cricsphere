/**
 * CricSphere Phase 1A–1B: Central Gemini Gateway Foundation
 *
 * Architectural Role:
 *   ONE CENTRAL INTELLIGENCE -> ONE PRIMARY AI ENGINE (Google Gemini via @google/genai)
 *
 * Strict Boundaries:
 *   - Dependency-light leaf transport & response-normalization layer ONLY.
 *   - Does NOT import server.ts, domain services, filesystem utilities, or governance/approval/execution modules.
 *   - Never triggers models.list() automatically at import or server startup.
 *   - Never mutates .env, process secrets, approvals, or source files.
 *   - Never fabricates REAL_GEMINI responses when API keys are absent, placeholders, unconfigured, or invalid.
 *   - Never records API keys, auth headers, private prompts, or sensitive user/player data in telemetry.
 */

import crypto from 'node:crypto';
import {
  GoogleGenAI,
  ThinkingLevel,
  type ContentListUnion,
  type GenerateContentConfig,
  type GenerateContentParameters,
  type GenerateContentResponse,
  type ListModelsParameters,
  type Model,
  type SchemaUnion,
  type ToolListUnion,
} from '@google/genai';

// ============================================================================
// 1. CANONICAL TYPES & CONTRACTS (PHASE 1B)
// ============================================================================

export type GeminiProviderId = 'google';

export type GeminiModelAlias =
  | 'PRIMARY_REASONING'
  | 'PRIMARY_FAST'
  | 'PRIMARY_MULTIMODAL'
  | 'PRIMARY_CODE'
  | 'PRIMARY_FALLBACK';

export type GeminiGatewayStatus =
  | 'REAL_GEMINI'
  | 'DETERMINISTIC_FALLBACK'
  | 'UNAVAILABLE'
  | 'ERROR'
  | 'NOT_TESTED';

export type GeminiOutputFormat = 'TEXT' | 'JSON' | 'STRUCTURED_JSON';

export type GeminiExecutionOrigin = 'LIVE_SDK' | 'TEST_MOCK_SDK' | 'NONE';

export type GeminiErrorCategory =
  | 'KEY_MISSING'
  | 'KEY_PLACEHOLDER'
  | 'KEY_INVALID'
  | 'MODEL_UNCONFIGURED'
  | 'MODEL_NOT_VERIFIED'
  | 'INVALID_MODEL_PROVIDER'
  | 'DEPRECATED_MODEL'
  | 'INVALID_REQUEST'
  | 'TIMEOUT'
  | 'RATE_LIMITED'
  | 'AUTH_ERROR'
  | 'PERMISSION_DENIED'
  | 'MODEL_NOT_FOUND'
  | 'TRANSIENT_UPSTREAM'
  | 'OUTPUT_VALIDATION_FAILED'
  | 'UNTRUSTED_MOCK_SDK'
  | 'UNKNOWN_ERROR';

export interface ApiKeyValidationResult {
  configured: boolean;
  source: 'GEMINI_API_KEY' | 'GOOGLE_API_KEY' | 'NONE';
  reason: 'CONFIGURED' | 'KEY_MISSING' | 'KEY_PLACEHOLDER' | 'KEY_INVALID';
}

export type ModelVerificationStatus = 'VERIFIED' | 'NOT_TESTED' | 'UNCONFIGURED' | 'REJECTED';

export interface ModelAliasEntry {
  alias: GeminiModelAlias;
  modelId: string | null;
  provider: GeminiProviderId;
  approved: boolean;
  verificationStatus: ModelVerificationStatus;
  source: 'ENV_OVERRIDE' | 'APPROVED_CONFIG' | 'UNCONFIGURED' | 'PROBE_CACHE';
  legacyAuditCandidate?: string;
  rejectionReason?: string;
}

export interface ModelAliasResolution {
  resolved: boolean;
  alias: GeminiModelAlias;
  provider: GeminiProviderId;
  modelId: string | null;
  approved: boolean;
  verificationStatus: ModelVerificationStatus;
  source: ModelAliasEntry['source'];
  gatewayStatusOnUnresolved: Extract<GeminiGatewayStatus, 'UNAVAILABLE' | 'NOT_TESTED' | 'ERROR'>;
  errorCategory?: GeminiErrorCategory;
  reason: string;
}

export interface ApprovedModelAliasConfig {
  modelId: string;
  approved: boolean;
  verificationStatus?: ModelVerificationStatus;
}

export interface GatewayGenerationConfig {
  thinkingLevel?: ThinkingLevel;
  maxOutputTokens?: number;
  seed?: number;
  responseMimeType?: string;
}

export interface GatewayRetryPolicy {
  maxRetries?: number;
}

export interface GatewayResponseValidationResult<T = unknown> {
  valid: boolean;
  reason?: string;
  normalized?: T;
}

export interface CentralGeminiRequest<T = unknown> {
  requestId?: string;
  taskId?: string;
  caller: string;
  persona?: string;
  taskType: string;
  modelAlias: GeminiModelAlias;
  systemInstruction?: string;
  userInput: string | ContentListUnion;
  context?: Record<string, unknown>;
  outputFormat?: GeminiOutputFormat;
  responseSchema?: SchemaUnion;
  tools?: ToolListUnion;
  timeoutMs?: number;
  generationConfig?: GatewayGenerationConfig;
  retryPolicy?: GatewayRetryPolicy;
  allowUnverifiedModel?: boolean;
  responseValidator?: (
    rawText: string,
    parsedJson?: T | null,
  ) => GatewayResponseValidationResult<T>;
}

export interface GeminiUsageMetadata {
  promptTokenCount?: number;
  candidatesTokenCount?: number;
  totalTokenCount?: number;
  thoughtsTokenCount?: number;
  cachedContentTokenCount?: number;
}

export interface GeminiNormalizedOutput<T = unknown> {
  text: string | null;
  json: T | null;
  format: GeminiOutputFormat;
  groundingMetadata?: unknown;
}

export interface GeminiSafeRawSummary {
  modelVersion?: string;
  responseId?: string;
  candidateCount: number;
  finishReason: string | null;
  textLength: number;
  hasGroundingMetadata: boolean;
}

export interface GeminiStructuredError {
  category: GeminiErrorCategory;
  code?: string | number;
  message: string;
  retryable: boolean;
}

export interface CentralGeminiResponse<T = unknown> {
  requestId: string;
  taskId?: string;
  status: GeminiGatewayStatus;
  provider: GeminiProviderId;
  modelAlias: GeminiModelAlias;
  resolvedModel: string | null;
  executionOrigin: GeminiExecutionOrigin;
  isTestSimulation: boolean;
  transportSucceeded: boolean;
  outputValid: boolean;
  normalizedOutput: GeminiNormalizedOutput<T> | null;
  rawResponse: GeminiSafeRawSummary | null;
  usageMetadata: GeminiUsageMetadata | null;
  latencyMs: number;
  finishReason: string | null;
  fallbackUsed: boolean;
  attempts: number;
  error: GeminiStructuredError | null;
}

export interface GeminiTelemetryEntry {
  requestId: string;
  taskId?: string;
  timestamp: string;
  caller: string;
  persona?: string;
  taskType: string;
  modelAlias: GeminiModelAlias;
  resolvedModel: string | null;
  status: GeminiGatewayStatus;
  executionOrigin: GeminiExecutionOrigin;
  isTestSimulation: boolean;
  transportSucceeded: boolean;
  outputValid: boolean;
  latencyMs: number;
  attempts: number;
  fallbackUsed: boolean;
  errorCategory: GeminiErrorCategory | null;
}

export interface GeminiModelProbeResult {
  status: 'VERIFIED' | 'UNAVAILABLE' | 'ERROR' | 'NOT_TESTED';
  cached: boolean;
  probedAt: string | null;
  expiresAt: string | null;
  discoveredModels: string[];
  error?: GeminiStructuredError;
}

export interface GeminiGatewayHealthSummary {
  provider: GeminiProviderId;
  apiKeyConfigured: boolean;
  apiKeySource: ApiKeyValidationResult['source'];
  apiKeyReason: ApiKeyValidationResult['reason'];
  clientInitialized: boolean;
  aliases: Record<GeminiModelAlias, ModelAliasEntry>;
  probeCache: {
    hasCachedModels: boolean;
    probedAt: string | null;
    expiresAt: string | null;
    discoveredCount: number;
  };
  telemetryStats: {
    totalRecorded: number;
    byStatus: Record<GeminiGatewayStatus, number>;
    byErrorCategory: Partial<Record<GeminiErrorCategory, number>>;
  };
}

export interface GeminiSdkModelsInterface {
  generateContent: (params: GenerateContentParameters) => Promise<GenerateContentResponse>;
  list?: (params?: ListModelsParameters) => Promise<AsyncIterable<Model>>;
}

export interface GeminiSdkClientInterface {
  models: GeminiSdkModelsInterface;
}

export interface TestSimulationConfig {
  enabled: boolean;
  suiteId: string;
}

export interface GeminiGatewayOptions {
  env?: Record<string, string | undefined>;
  modelRegistry?: Partial<Record<GeminiModelAlias, ApprovedModelAliasConfig>>;
  defaultTimeoutMs?: number;
  minTimeoutMs?: number;
  maxTimeoutMs?: number;
  defaultMaxRetries?: number;
  hardMaxRetries?: number;
  retryBaseDelayMs?: number;
  probeCacheTtlMs?: number;
  maxTelemetryEntries?: number;
  sdkClientFactory?: (apiKey: string) => GeminiSdkClientInterface;
  testSimulation?: TestSimulationConfig;
}

// ============================================================================
// 2. CONSTANTS & SECURITY GUARDRAILS
// ============================================================================

export const ALL_MODEL_ALIASES: readonly GeminiModelAlias[] = [
  'PRIMARY_REASONING',
  'PRIMARY_FAST',
  'PRIMARY_MULTIMODAL',
  'PRIMARY_CODE',
  'PRIMARY_FALLBACK',
] as const;

export const ALIAS_ENV_VAR_MAP: Readonly<Record<GeminiModelAlias, string>> = {
  PRIMARY_REASONING: 'GEMINI_MODEL_PRIMARY_REASONING',
  PRIMARY_FAST: 'GEMINI_MODEL_PRIMARY_FAST',
  PRIMARY_MULTIMODAL: 'GEMINI_MODEL_PRIMARY_MULTIMODAL',
  PRIMARY_CODE: 'GEMINI_MODEL_PRIMARY_CODE',
  PRIMARY_FALLBACK: 'GEMINI_MODEL_PRIMARY_FALLBACK',
};

/**
 * Legacy audit finding preserved transparently:
 * gemini-4-hydrogen was hardcoded across 5 files before gateway centralization,
 * is NOT independently verified in this environment, and must NOT be treated
 * as production-ready by default without explicit approved configuration or probe verification.
 */
export const AUDIT_UNVERIFIED_MODELS: Readonly<Record<string, { reason: string }>> = {
  'gemini-4-hydrogen': {
    reason: 'Identified in Phase 1 audit across legacy call sites; unverified against live API.',
  },
};

const DEPRECATED_GEMINI_MODELS = new Set<string>([
  'gemini-1.5-flash',
  'gemini-1.5-pro',
  'gemini-pro',
  'gemini-pro-vision',
  'gemini-1.0-pro',
  'gemini-2.0-flash',
  'gemini-2.0-pro',
  'gemini-2.0-flash-thinking',
  'gemini-2.0-flash-exp',
]);

const NON_GOOGLE_PROVIDER_PREFIXES = [
  'openai',
  'gpt-',
  'gpt3',
  'gpt4',
  'gpt5',
  'o1-',
  'o3-',
  'o4-',
  'chatgpt',
  'anthropic',
  'claude',
  'meta',
  'llama',
  'mistral',
  'mixtral',
  'codestral',
  'deepseek',
  'cohere',
  'command-r',
  'grok',
  'xai',
  'qwen',
  'alibaba',
  'perplexity',
  'sonar',
  'bedrock',
  'azure',
  'huggingface',
  'ollama',
  'local',
  'simulated',
  'mock',
];

const PLACEHOLDER_EXACT_VALUES = new Set<string>([
  'MY_GEMINI_API_KEY',
  'MY_GOOGLE_API_KEY',
  'MY_API_KEY',
  'YOUR_GEMINI_API_KEY',
  'YOUR_GOOGLE_API_KEY',
  'YOUR_API_KEY',
  'GEMINI_API_KEY',
  'GOOGLE_API_KEY',
  'API_KEY',
  'REPLACE_ME',
  'REPLACE_WITH_API_KEY',
  'CHANGEME',
  'CHANGE_ME',
  'INSERT_API_KEY_HERE',
  'INSERT_KEY_HERE',
  'PLACEHOLDER',
  'EXAMPLE',
  'EXAMPLE_KEY',
  'TEST_KEY',
  'DUMMY',
  'DUMMY_KEY',
  'SAMPLE',
  'SAMPLE_KEY',
  'TODO',
  'NONE',
  'NULL',
  'UNDEFINED',
]);

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_MIN_TIMEOUT_MS = 100;
const DEFAULT_MAX_TIMEOUT_MS = 30_000;
const DEFAULT_MAX_RETRIES = 1;
const DEFAULT_HARD_MAX_RETRIES = 2;
const DEFAULT_RETRY_BASE_DELAY_MS = 150;
const DEFAULT_PROBE_CACHE_TTL_MS = 5 * 60 * 1000;
const DEFAULT_MAX_TELEMETRY_ENTRIES = 500;
const MIN_PLAUSIBLE_KEY_LENGTH = 16;

// ============================================================================
// 3. SECRET PROTECTION & VALIDATION HELPERS
// ============================================================================

function stripSurroundingQuotes(raw: string): string {
  const trimmed = raw.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function isPlaceholderKeyValue(candidate: string): boolean {
  const upper = candidate.toUpperCase();
  if (PLACEHOLDER_EXACT_VALUES.has(upper)) {
    return true;
  }
  if (upper.startsWith('MY_') || upper.startsWith('YOUR_') || upper.includes('PLACEHOLDER')) {
    return true;
  }
  if (upper.includes('REPLACE_ME') || upper.includes('CHANGEME') || upper.includes('EXAMPLE_')) {
    return true;
  }
  if (
    (candidate.startsWith('<') && candidate.endsWith('>')) ||
    (candidate.startsWith('${') && candidate.endsWith('}')) ||
    (candidate.startsWith('{{') && candidate.endsWith('}}'))
  ) {
    return true;
  }
  return false;
}

/**
 * Resolves and validates the server Gemini API key without ever returning,
 * logging, or exposing the secret material itself.
 */
function resolveApiKeyInternal(env: Record<string, string | undefined>): {
  validation: ApiKeyValidationResult;
  keyValue: string | null;
} {
  const candidates: Array<{ source: 'GEMINI_API_KEY' | 'GOOGLE_API_KEY'; raw: string | undefined }> = [
    { source: 'GEMINI_API_KEY', raw: env.GEMINI_API_KEY },
    { source: 'GOOGLE_API_KEY', raw: env.GOOGLE_API_KEY },
  ];

  let sawAnyValue = false;
  let firstInvalidReason: 'KEY_PLACEHOLDER' | 'KEY_INVALID' | null = null;

  for (const candidate of candidates) {
    if (typeof candidate.raw !== 'string') {
      continue;
    }
    const cleaned = stripSurroundingQuotes(candidate.raw);
    if (!cleaned) {
      continue;
    }
    sawAnyValue = true;

    if (isPlaceholderKeyValue(cleaned)) {
      if (!firstInvalidReason) {
        firstInvalidReason = 'KEY_PLACEHOLDER';
      }
      continue;
    }

    if (cleaned.length < MIN_PLAUSIBLE_KEY_LENGTH || /\s/.test(cleaned)) {
      if (!firstInvalidReason) {
        firstInvalidReason = 'KEY_INVALID';
      }
      continue;
    }

    return {
      validation: {
        configured: true,
        source: candidate.source,
        reason: 'CONFIGURED',
      },
      keyValue: cleaned,
    };
  }

  return {
    validation: {
      configured: false,
      source: 'NONE',
      reason: sawAnyValue && firstInvalidReason ? firstInvalidReason : 'KEY_MISSING',
    },
    keyValue: null,
  };
}

export function validateGeminiApiKey(
  env: Record<string, string | undefined> = process.env,
): ApiKeyValidationResult {
  return resolveApiKeyInternal(env).validation;
}

/**
 * Redacts potential API keys, bearer tokens, and header secrets from arbitrary error strings.
 */
export function sanitizeErrorMessage(input: unknown): string {
  const raw =
    input instanceof Error
      ? input.message
      : typeof input === 'string'
        ? input
        : 'Unknown Gemini gateway error';

  return raw
    .replace(/AIza[0-9A-Za-z_-]{12,}/g, '[REDACTED_GOOGLE_KEY]')
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]+/gi, '$1[REDACTED_TOKEN]')
    .replace(/((?:api[_-]?key|x-goog-api-key|authorization)\s*[:=]\s*)[^\s,;'"}\]]+/gi, '$1[REDACTED]')
    .slice(0, 400);
}

// ============================================================================
// 4. MODEL ALIAS & PROVIDER VALIDATION HELPERS
// ============================================================================

function normalizeModelId(raw: string): string {
  const trimmed = stripSurroundingQuotes(raw);
  if (trimmed.toLowerCase().startsWith('models/')) {
    return trimmed.slice('models/'.length);
  }
  return trimmed;
}

function validateGoogleGeminiModelId(rawModelId: string): {
  valid: boolean;
  normalizedId: string;
  errorCategory?: GeminiErrorCategory;
  reason?: string;
} {
  const normalized = normalizeModelId(rawModelId);
  if (!normalized) {
    return {
      valid: false,
      normalizedId: '',
      errorCategory: 'MODEL_UNCONFIGURED',
      reason: 'Model identifier is empty.',
    };
  }

  const lower = normalized.toLowerCase();

  // Strictly block any non-Google provider identifier or publisher prefix
  if (
    lower.includes(':') ||
    lower.includes('/') ||
    NON_GOOGLE_PROVIDER_PREFIXES.some((prefix) => lower.startsWith(prefix))
  ) {
    return {
      valid: false,
      normalizedId: normalized,
      errorCategory: 'INVALID_MODEL_PROVIDER',
      reason: `Rejected non-Google or publisher-prefixed model identifier "${normalized}". Only Google Gemini models are permitted.`,
    };
  }

  if (!/^gemini-[a-z0-9._-]+$/i.test(normalized)) {
    return {
      valid: false,
      normalizedId: normalized,
      errorCategory: 'INVALID_MODEL_PROVIDER',
      reason: `Rejected model identifier "${normalized}" because it does not match a valid Google Gemini model name.`,
    };
  }

  if (DEPRECATED_GEMINI_MODELS.has(lower)) {
    return {
      valid: false,
      normalizedId: normalized,
      errorCategory: 'DEPRECATED_MODEL',
      reason: `Model "${normalized}" is deprecated and prohibited.`,
    };
  }

  return {
    valid: true,
    normalizedId: normalized,
  };
}

// ============================================================================
// 5. ERROR CLASSIFICATION & BOUNDED EXECUTION HELPERS
// ============================================================================

function extractErrorStatusCode(err: unknown): number | string | undefined {
  if (!err || typeof err !== 'object') {
    return undefined;
  }
  const record = err as Record<string, unknown>;
  if (typeof record.status === 'number' || typeof record.status === 'string') {
    return record.status;
  }
  if (typeof record.statusCode === 'number' || typeof record.statusCode === 'string') {
    return record.statusCode;
  }
  if (typeof record.code === 'number' || typeof record.code === 'string') {
    return record.code;
  }
  if (record.cause && typeof record.cause === 'object') {
    const cause = record.cause as Record<string, unknown>;
    if (typeof cause.status === 'number' || typeof cause.status === 'string') {
      return cause.status;
    }
    if (typeof cause.code === 'number' || typeof cause.code === 'string') {
      return cause.code;
    }
  }
  return undefined;
}

function classifyGatewayError(err: unknown, timedOut: boolean): GeminiStructuredError {
  if (timedOut) {
    return {
      category: 'TIMEOUT',
      code: 'ETIMEDOUT',
      message: 'Gemini gateway request exceeded configured timeout.',
      retryable: false,
    };
  }

  const code = extractErrorStatusCode(err);
  const message = sanitizeErrorMessage(err);
  const upperMsg = message.toUpperCase();
  const codeStr = code !== undefined ? String(code).toUpperCase() : '';
  const name = err instanceof Error ? err.name.toUpperCase() : '';

  if (name === 'ABORTERROR' || upperMsg.includes('TIMED OUT') || upperMsg.includes('TIMEOUT')) {
    return {
      category: 'TIMEOUT',
      code: code ?? 'ABORT_TIMEOUT',
      message,
      retryable: false,
    };
  }

  if (
    code === 401 ||
    codeStr === 'UNAUTHENTICATED' ||
    upperMsg.includes('API_KEY_INVALID') ||
    upperMsg.includes('INVALID API KEY') ||
    upperMsg.includes('UNAUTHENTICATED')
  ) {
    return {
      category: 'AUTH_ERROR',
      code: code ?? 401,
      message,
      retryable: false,
    };
  }

  if (
    code === 403 ||
    codeStr === 'PERMISSION_DENIED' ||
    upperMsg.includes('PERMISSION_DENIED') ||
    upperMsg.includes('PERMISSION DENIED')
  ) {
    return {
      category: 'PERMISSION_DENIED',
      code: code ?? 403,
      message,
      retryable: false,
    };
  }

  if (
    code === 404 ||
    codeStr === 'NOT_FOUND' ||
    upperMsg.includes('NOT_FOUND') ||
    upperMsg.includes('MODEL NOT FOUND')
  ) {
    return {
      category: 'MODEL_NOT_FOUND',
      code: code ?? 404,
      message,
      retryable: false,
    };
  }

  if (
    code === 400 ||
    codeStr === 'INVALID_ARGUMENT' ||
    upperMsg.includes('INVALID_ARGUMENT') ||
    upperMsg.includes('BAD REQUEST')
  ) {
    return {
      category: 'INVALID_REQUEST',
      code: code ?? 400,
      message,
      retryable: false,
    };
  }

  if (
    code === 429 ||
    codeStr === 'RESOURCE_EXHAUSTED' ||
    upperMsg.includes('RESOURCE_EXHAUSTED') ||
    upperMsg.includes('429') ||
    upperMsg.includes('RATE LIMIT')
  ) {
    return {
      category: 'RATE_LIMITED',
      code: code ?? 429,
      message,
      retryable: true,
    };
  }

  if (
    code === 500 ||
    code === 502 ||
    code === 503 ||
    code === 504 ||
    codeStr === 'UNAVAILABLE' ||
    codeStr === 'INTERNAL' ||
    codeStr === 'ECONNRESET' ||
    codeStr === 'ECONNREFUSED' ||
    codeStr === 'EAI_AGAIN' ||
    upperMsg.includes('SERVICE UNAVAILABLE') ||
    upperMsg.includes('ECONNRESET') ||
    upperMsg.includes('TRANSIENT')
  ) {
    return {
      category: 'TRANSIENT_UPSTREAM',
      code: code ?? 503,
      message,
      retryable: true,
    };
  }

  return {
    category: 'UNKNOWN_ERROR',
    code,
    message,
    retryable: false,
  };
}

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.floor(value)));
}

function hasNonEmptyUserInput(userInput: string | ContentListUnion): boolean {
  if (typeof userInput === 'string') {
    return userInput.trim().length > 0;
  }
  if (Array.isArray(userInput)) {
    return userInput.length > 0;
  }
  if (userInput && typeof userInput === 'object') {
    const obj = userInput as unknown as Record<string, unknown>;
    if (Array.isArray(obj.parts)) {
      return obj.parts.length > 0;
    }
    return Object.keys(obj).length > 0;
  }
  return false;
}

function buildContentsPayload(
  userInput: string | ContentListUnion,
  context?: Record<string, unknown>,
): ContentListUnion {
  if (!context || Object.keys(context).length === 0) {
    return userInput;
  }
  const contextBlock = `\n\n[STRUCTURED_CONTEXT]\n${JSON.stringify(context)}`;
  if (typeof userInput === 'string') {
    return `${userInput}${contextBlock}`;
  }
  if (Array.isArray(userInput)) {
    return [...userInput, { text: contextBlock }] as ContentListUnion;
  }
  const obj = userInput as unknown as { parts?: unknown[] };
  if (Array.isArray(obj.parts)) {
    return {
      ...(userInput as object),
      parts: [...obj.parts, { text: contextBlock }],
    } as ContentListUnion;
  }
  return userInput;
}

function extractUsageMetadata(response: GenerateContentResponse): GeminiUsageMetadata | null {
  const usage = response?.usageMetadata;
  if (!usage || typeof usage !== 'object') {
    return null;
  }
  const normalized: GeminiUsageMetadata = {};
  if (typeof usage.promptTokenCount === 'number') {
    normalized.promptTokenCount = usage.promptTokenCount;
  }
  if (typeof usage.candidatesTokenCount === 'number') {
    normalized.candidatesTokenCount = usage.candidatesTokenCount;
  }
  if (typeof usage.totalTokenCount === 'number') {
    normalized.totalTokenCount = usage.totalTokenCount;
  }
  if (typeof usage.thoughtsTokenCount === 'number') {
    normalized.thoughtsTokenCount = usage.thoughtsTokenCount;
  }
  if (typeof usage.cachedContentTokenCount === 'number') {
    normalized.cachedContentTokenCount = usage.cachedContentTokenCount;
  }
  return Object.keys(normalized).length > 0 ? normalized : null;
}

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ============================================================================
// 6. CENTRAL GEMINI GATEWAY IMPLEMENTATION
// ============================================================================

export class CentralGeminiGateway {
  private readonly options: {
    defaultTimeoutMs: number;
    minTimeoutMs: number;
    maxTimeoutMs: number;
    defaultMaxRetries: number;
    hardMaxRetries: number;
    retryBaseDelayMs: number;
    probeCacheTtlMs: number;
    maxTelemetryEntries: number;
  };
  private readonly envOverride?: Record<string, string | undefined>;
  private readonly modelRegistry: Partial<Record<GeminiModelAlias, ApprovedModelAliasConfig>>;
  private readonly sdkClientFactory?: (apiKey: string) => GeminiSdkClientInterface;
  private readonly testSimulation?: TestSimulationConfig;

  private cachedClient: GeminiSdkClientInterface | null = null;
  private cachedKeyFingerprint: string | null = null;

  private probedModelsCache: string[] = [];
  private probeTimestampMs: number | null = null;
  private telemetryEntries: GeminiTelemetryEntry[] = [];

  constructor(options: GeminiGatewayOptions = {}) {
    this.options = {
      defaultTimeoutMs: options.defaultTimeoutMs ?? DEFAULT_TIMEOUT_MS,
      minTimeoutMs: options.minTimeoutMs ?? DEFAULT_MIN_TIMEOUT_MS,
      maxTimeoutMs: options.maxTimeoutMs ?? DEFAULT_MAX_TIMEOUT_MS,
      defaultMaxRetries: options.defaultMaxRetries ?? DEFAULT_MAX_RETRIES,
      hardMaxRetries: options.hardMaxRetries ?? DEFAULT_HARD_MAX_RETRIES,
      retryBaseDelayMs: options.retryBaseDelayMs ?? DEFAULT_RETRY_BASE_DELAY_MS,
      probeCacheTtlMs: options.probeCacheTtlMs ?? DEFAULT_PROBE_CACHE_TTL_MS,
      maxTelemetryEntries: options.maxTelemetryEntries ?? DEFAULT_MAX_TELEMETRY_ENTRIES,
    };
    this.envOverride = options.env;
    this.modelRegistry = { ...(options.modelRegistry ?? {}) };
    this.sdkClientFactory = options.sdkClientFactory;
    this.testSimulation = options.testSimulation;
  }

  private getEnv(): Record<string, string | undefined> {
    return this.envOverride ?? process.env;
  }

  /**
   * Checks API key availability without ever returning or logging the secret.
   */
  public getApiKeyStatus(): ApiKeyValidationResult {
    return resolveApiKeyInternal(this.getEnv()).validation;
  }

  /**
   * Returns whether a single centralized SDK client is currently initialized.
   */
  public hasInitializedClient(): boolean {
    return this.cachedClient !== null;
  }

  /**
   * Resets internal client and probe caches (primarily for isolated tests).
   */
  public resetCaches(): void {
    this.cachedClient = null;
    this.cachedKeyFingerprint = null;
    this.probedModelsCache = [];
    this.probeTimestampMs = null;
  }

  /**
   * Single centralized GoogleGenAI SDK client initialization path.
   * Reuses the same client instance while the key fingerprint is unchanged.
   */
  private getOrCreateSdkClient(keyValue: string): {
    client: GeminiSdkClientInterface | null;
    executionOrigin: GeminiExecutionOrigin;
    isTestSimulation: boolean;
    error?: GeminiStructuredError;
  } {
    // Protect production callers from accidental mock SDK confusion.
    if (this.sdkClientFactory) {
      if (!this.testSimulation?.enabled || !this.testSimulation.suiteId) {
        return {
          client: null,
          executionOrigin: 'NONE',
          isTestSimulation: false,
          error: {
            category: 'UNTRUSTED_MOCK_SDK',
            message:
              'Custom SDK factory rejected: test simulations must explicitly declare testSimulation metadata.',
            retryable: false,
          },
        };
      }
    }

    const fingerprint = crypto.createHash('sha256').update(keyValue).digest('hex');
    if (this.cachedClient && this.cachedKeyFingerprint === fingerprint) {
      return {
        client: this.cachedClient,
        executionOrigin: this.sdkClientFactory ? 'TEST_MOCK_SDK' : 'LIVE_SDK',
        isTestSimulation: Boolean(this.sdkClientFactory && this.testSimulation?.enabled),
      };
    }

    const client: GeminiSdkClientInterface = this.sdkClientFactory
      ? this.sdkClientFactory(keyValue)
      : new GoogleGenAI({
          apiKey: keyValue,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            },
          },
        });

    this.cachedClient = client;
    this.cachedKeyFingerprint = fingerprint;

    return {
      client,
      executionOrigin: this.sdkClientFactory ? 'TEST_MOCK_SDK' : 'LIVE_SDK',
      isTestSimulation: Boolean(this.sdkClientFactory && this.testSimulation?.enabled),
    };
  }

  /**
   * Resolves one of the 5 logical CricSphere model aliases via the central configuration.
   */
  public resolveModelAlias(
    alias: GeminiModelAlias,
    options?: { allowUnverifiedModel?: boolean },
  ): ModelAliasResolution {
    if (!ALL_MODEL_ALIASES.includes(alias)) {
      return {
        resolved: false,
        alias,
        provider: 'google',
        modelId: null,
        approved: false,
        verificationStatus: 'REJECTED',
        source: 'UNCONFIGURED',
        gatewayStatusOnUnresolved: 'ERROR',
        errorCategory: 'INVALID_REQUEST',
        reason: `Unknown model alias "${String(alias)}".`,
      };
    }

    const env = this.getEnv();
    const envVarName = ALIAS_ENV_VAR_MAP[alias];
    const envRaw = env[envVarName];
    const hasEnvOverride = typeof envRaw === 'string' && stripSurroundingQuotes(envRaw).length > 0;

    let rawCandidate: string | null = null;
    let source: ModelAliasEntry['source'] = 'UNCONFIGURED';
    let explicitlyApproved = false;
    let configuredVerification: ModelVerificationStatus = 'UNCONFIGURED';

    if (hasEnvOverride && envRaw) {
      rawCandidate = stripSurroundingQuotes(envRaw);
      source = 'ENV_OVERRIDE';
      explicitlyApproved = true;
      configuredVerification = 'NOT_TESTED';
    } else if (this.modelRegistry[alias]) {
      const entry = this.modelRegistry[alias]!;
      rawCandidate = stripSurroundingQuotes(entry.modelId);
      source = 'APPROVED_CONFIG';
      explicitlyApproved = entry.approved === true;
      configuredVerification =
        entry.verificationStatus ?? (entry.approved ? 'VERIFIED' : 'NOT_TESTED');
    }

    if (!rawCandidate) {
      return {
        resolved: false,
        alias,
        provider: 'google',
        modelId: null,
        approved: false,
        verificationStatus: 'UNCONFIGURED',
        source: 'UNCONFIGURED',
        gatewayStatusOnUnresolved: 'NOT_TESTED',
        errorCategory: 'MODEL_UNCONFIGURED',
        reason: `Model alias "${alias}" is not configured (${envVarName} unset and no approved registry entry). Legacy audit candidate gemini-4-hydrogen remains unverified.`,
      };
    }

    const validation = validateGoogleGeminiModelId(rawCandidate);
    if (!validation.valid) {
      return {
        resolved: false,
        alias,
        provider: 'google',
        modelId: null,
        approved: false,
        verificationStatus: 'REJECTED',
        source,
        gatewayStatusOnUnresolved:
          validation.errorCategory === 'INVALID_MODEL_PROVIDER' ||
          validation.errorCategory === 'DEPRECATED_MODEL'
            ? 'UNAVAILABLE'
            : 'ERROR',
        errorCategory: validation.errorCategory,
        reason: validation.reason ?? 'Invalid Google Gemini model identifier.',
      };
    }

    const normalizedModel = validation.normalizedId;
    const isKnownUnverifiedAuditModel = Object.prototype.hasOwnProperty.call(
      AUDIT_UNVERIFIED_MODELS,
      normalizedModel.toLowerCase(),
    );

    const isVerifiedByProbe =
      this.probeTimestampMs !== null &&
      Date.now() - this.probeTimestampMs <= this.options.probeCacheTtlMs &&
      this.probedModelsCache.some((m) => normalizeModelId(m) === normalizedModel);

    let verificationStatus: ModelVerificationStatus = configuredVerification;
    if (isVerifiedByProbe) {
      verificationStatus = 'VERIFIED';
    } else if (isKnownUnverifiedAuditModel && source !== 'APPROVED_CONFIG') {
      verificationStatus = 'NOT_TESTED';
    } else if (source === 'ENV_OVERRIDE' && verificationStatus === 'NOT_TESTED') {
      verificationStatus = 'VERIFIED';
    }

    if (!explicitlyApproved) {
      return {
        resolved: false,
        alias,
        provider: 'google',
        modelId: null,
        approved: false,
        verificationStatus: 'REJECTED',
        source,
        gatewayStatusOnUnresolved: 'UNAVAILABLE',
        errorCategory: 'MODEL_UNCONFIGURED',
        reason: `Model "${normalizedModel}" for alias "${alias}" is not marked approved.`,
      };
    }

    if (alias === 'PRIMARY_FALLBACK' && verificationStatus !== 'VERIFIED' && !options?.allowUnverifiedModel) {
      return {
        resolved: false,
        alias,
        provider: 'google',
        modelId: normalizedModel,
        approved: explicitlyApproved,
        verificationStatus: 'NOT_TESTED',
        source,
        gatewayStatusOnUnresolved: 'NOT_TESTED',
        errorCategory: 'MODEL_NOT_VERIFIED',
        reason: `PRIMARY_FALLBACK target "${normalizedModel}" must resolve only to an explicitly configured, approved, and verified Google Gemini model.`,
      };
    }

    if (isKnownUnverifiedAuditModel && !isVerifiedByProbe && !options?.allowUnverifiedModel && verificationStatus !== 'VERIFIED') {
      return {
        resolved: false,
        alias,
        provider: 'google',
        modelId: normalizedModel,
        approved: explicitlyApproved,
        verificationStatus: 'NOT_TESTED',
        source,
        gatewayStatusOnUnresolved: 'NOT_TESTED',
        errorCategory: 'MODEL_NOT_VERIFIED',
        reason: `Model "${normalizedModel}" is flagged NOT_TESTED (${AUDIT_UNVERIFIED_MODELS[normalizedModel.toLowerCase()].reason}).`,
      };
    }

    return {
      resolved: true,
      alias,
      provider: 'google',
      modelId: normalizedModel,
      approved: explicitlyApproved,
      verificationStatus,
      source: isVerifiedByProbe ? 'PROBE_CACHE' : source,
      gatewayStatusOnUnresolved: 'NOT_TESTED',
      reason: `Resolved ${alias} -> ${normalizedModel} (${source}).`,
    };
  }

  /**
   * Optional, explicitly triggered, TTL-cached model availability probe.
   * Never invoked automatically at import or startup.
   */
  public async probeAvailableModels(options?: { forceRefresh?: boolean }): Promise<GeminiModelProbeResult> {
    const now = Date.now();
    const force = Boolean(options?.forceRefresh);

    if (
      !force &&
      this.probeTimestampMs !== null &&
      now - this.probeTimestampMs <= this.options.probeCacheTtlMs
    ) {
      return {
        status: 'VERIFIED',
        cached: true,
        probedAt: new Date(this.probeTimestampMs).toISOString(),
        expiresAt: new Date(this.probeTimestampMs + this.options.probeCacheTtlMs).toISOString(),
        discoveredModels: [...this.probedModelsCache],
      };
    }

    const { validation, keyValue } = resolveApiKeyInternal(this.getEnv());
    if (!validation.configured || !keyValue) {
      return {
        status: 'UNAVAILABLE',
        cached: false,
        probedAt: null,
        expiresAt: null,
        discoveredModels: [],
        error: {
          category: validation.reason === 'CONFIGURED' ? 'KEY_MISSING' : validation.reason,
          message: `Cannot probe models without a valid Gemini API key (${validation.reason}).`,
          retryable: false,
        },
      };
    }

    const clientInit = this.getOrCreateSdkClient(keyValue);
    if (!clientInit.client) {
      return {
        status: 'ERROR',
        cached: false,
        probedAt: null,
        expiresAt: null,
        discoveredModels: [],
        error: clientInit.error,
      };
    }

    if (typeof clientInit.client.models.list !== 'function') {
      return {
        status: 'NOT_TESTED',
        cached: false,
        probedAt: null,
        expiresAt: null,
        discoveredModels: [],
      };
    }

    try {
      const pager = await clientInit.client.models.list({ config: { pageSize: 50 } });
      const discovered: string[] = [];
      for await (const model of pager) {
        if (model?.name) {
          discovered.push(normalizeModelId(model.name));
        }
      }
      this.probedModelsCache = discovered;
      this.probeTimestampMs = Date.now();
      return {
        status: 'VERIFIED',
        cached: false,
        probedAt: new Date(this.probeTimestampMs).toISOString(),
        expiresAt: new Date(this.probeTimestampMs + this.options.probeCacheTtlMs).toISOString(),
        discoveredModels: [...discovered],
      };
    } catch (err) {
      return {
        status: 'ERROR',
        cached: false,
        probedAt: null,
        expiresAt: null,
        discoveredModels: [],
        error: classifyGatewayError(err, false),
      };
    }
  }

  /**
   * Executes a standardized request through the Central Gemini Gateway.
   * Preserves transport success vs output validation distinction and never leaks secrets.
   */
  public async executeRequest<T = unknown>(
    request: CentralGeminiRequest<T>,
  ): Promise<CentralGeminiResponse<T>> {
    const startedAt = Date.now();
    const requestId =
      request?.requestId && request.requestId.trim().length > 0
        ? request.requestId.trim()
        : `gem-${crypto.randomUUID()}`;

    const finalize = (
      response: CentralGeminiResponse<T>,
    ): CentralGeminiResponse<T> => {
      this.recordTelemetry({
        requestId: response.requestId,
        taskId: response.taskId,
        timestamp: new Date().toISOString(),
        caller: request?.caller ? String(request.caller).slice(0, 80) : 'UNKNOWN',
        persona: request?.persona ? String(request.persona).slice(0, 60) : undefined,
        taskType: request?.taskType ? String(request.taskType).slice(0, 80) : 'UNKNOWN',
        modelAlias: response.modelAlias,
        resolvedModel: response.resolvedModel,
        status: response.status,
        executionOrigin: response.executionOrigin,
        isTestSimulation: response.isTestSimulation,
        transportSucceeded: response.transportSucceeded,
        outputValid: response.outputValid,
        latencyMs: response.latencyMs,
        attempts: response.attempts,
        fallbackUsed: response.fallbackUsed,
        errorCategory: response.error?.category ?? null,
      });
      return response;
    };

    // 1. Validate Request Contract before any SDK or key operations
    const requestValidationError = this.validateRequestContract(request);
    if (requestValidationError) {
      return finalize({
        requestId,
        taskId: request?.taskId,
        status: 'ERROR',
        provider: 'google',
        modelAlias: request?.modelAlias ?? 'PRIMARY_FAST',
        resolvedModel: null,
        executionOrigin: 'NONE',
        isTestSimulation: false,
        transportSucceeded: false,
        outputValid: false,
        normalizedOutput: null,
        rawResponse: null,
        usageMetadata: null,
        latencyMs: Date.now() - startedAt,
        finishReason: null,
        fallbackUsed: false,
        attempts: 0,
        error: requestValidationError,
      });
    }

    // 2. Validate API Key Configuration — No valid key => ZERO SDK/network calls
    const { validation: keyValidation, keyValue } = resolveApiKeyInternal(this.getEnv());
    if (!keyValidation.configured || !keyValue) {
      return finalize({
        requestId,
        taskId: request.taskId,
        status: 'UNAVAILABLE',
        provider: 'google',
        modelAlias: request.modelAlias,
        resolvedModel: null,
        executionOrigin: 'NONE',
        isTestSimulation: false,
        transportSucceeded: false,
        outputValid: false,
        normalizedOutput: null,
        rawResponse: null,
        usageMetadata: null,
        latencyMs: Date.now() - startedAt,
        finishReason: null,
        fallbackUsed: false,
        attempts: 0,
        error: {
          category: keyValidation.reason === 'CONFIGURED' ? 'KEY_MISSING' : keyValidation.reason,
          message: `Gemini API key unavailable (${keyValidation.reason}). Request blocked prior to network call.`,
          retryable: false,
        },
      });
    }

    // 3. Resolve Target Model Alias
    const aliasResolution = this.resolveModelAlias(request.modelAlias, {
      allowUnverifiedModel: request.allowUnverifiedModel,
    });
    if (!aliasResolution.resolved || !aliasResolution.modelId) {
      return finalize({
        requestId,
        taskId: request.taskId,
        status: aliasResolution.gatewayStatusOnUnresolved,
        provider: 'google',
        modelAlias: request.modelAlias,
        resolvedModel: aliasResolution.modelId,
        executionOrigin: 'NONE',
        isTestSimulation: false,
        transportSucceeded: false,
        outputValid: false,
        normalizedOutput: null,
        rawResponse: null,
        usageMetadata: null,
        latencyMs: Date.now() - startedAt,
        finishReason: null,
        fallbackUsed: false,
        attempts: 0,
        error: {
          category: aliasResolution.errorCategory ?? 'MODEL_UNCONFIGURED',
          message: aliasResolution.reason,
          retryable: false,
        },
      });
    }

    // 4. Initialize or reuse the single centralized SDK client
    const clientInit = this.getOrCreateSdkClient(keyValue);
    if (!clientInit.client) {
      return finalize({
        requestId,
        taskId: request.taskId,
        status: 'ERROR',
        provider: 'google',
        modelAlias: request.modelAlias,
        resolvedModel: aliasResolution.modelId,
        executionOrigin: 'NONE',
        isTestSimulation: false,
        transportSucceeded: false,
        outputValid: false,
        normalizedOutput: null,
        rawResponse: null,
        usageMetadata: null,
        latencyMs: Date.now() - startedAt,
        finishReason: null,
        fallbackUsed: false,
        attempts: 0,
        error: clientInit.error ?? {
          category: 'UNKNOWN_ERROR',
          message: 'Failed to initialize centralized Gemini client.',
          retryable: false,
        },
      });
    }

    // 5. Build SDK Parameters
    const outputFormat: GeminiOutputFormat = request.outputFormat ?? 'TEXT';
    const timeoutMs = clampNumber(
      request.timeoutMs ?? this.options.defaultTimeoutMs,
      this.options.minTimeoutMs,
      this.options.maxTimeoutMs,
    );
    const maxRetries = clampNumber(
      request.retryPolicy?.maxRetries ?? this.options.defaultMaxRetries,
      0,
      this.options.hardMaxRetries,
    );

    const sdkConfig: GenerateContentConfig = {};
    if (request.systemInstruction && request.systemInstruction.trim().length > 0) {
      sdkConfig.systemInstruction = request.systemInstruction;
    }
    if (outputFormat === 'JSON' || outputFormat === 'STRUCTURED_JSON') {
      sdkConfig.responseMimeType =
        request.generationConfig?.responseMimeType ?? 'application/json';
    } else if (request.generationConfig?.responseMimeType) {
      sdkConfig.responseMimeType = request.generationConfig.responseMimeType;
    }
    if (outputFormat === 'STRUCTURED_JSON' && request.responseSchema) {
      sdkConfig.responseSchema = request.responseSchema;
    }
    if (request.tools && request.tools.length > 0) {
      sdkConfig.tools = request.tools;
    }
    if (request.generationConfig?.thinkingLevel) {
      sdkConfig.thinkingConfig = {
        thinkingLevel: request.generationConfig.thinkingLevel,
      };
    }
    if (typeof request.generationConfig?.maxOutputTokens === 'number') {
      sdkConfig.maxOutputTokens = request.generationConfig.maxOutputTokens;
    }
    if (typeof request.generationConfig?.seed === 'number') {
      sdkConfig.seed = request.generationConfig.seed;
    }

    const sdkParams: GenerateContentParameters = {
      model: aliasResolution.modelId,
      contents: buildContentsPayload(request.userInput, request.context),
      config: sdkConfig,
    };

    // 6. Execute with Centralized Timeout + Conservative Bounded Retries
    let attempts = 0;
    let lastError: GeminiStructuredError | null = null;
    let sdkResponse: GenerateContentResponse | null = null;

    for (let attemptIndex = 0; attemptIndex <= maxRetries; attemptIndex++) {
      attempts++;
      const attemptOutcome = await this.invokeWithTimeout(
        clientInit.client,
        sdkParams,
        timeoutMs,
      );

      if (attemptOutcome.ok && attemptOutcome.response) {
        sdkResponse = attemptOutcome.response;
        lastError = null;
        break;
      }

      lastError = attemptOutcome.error ?? {
        category: 'UNKNOWN_ERROR',
        message: 'Gemini request failed.',
        retryable: false,
      };

      const canRetry = lastError.retryable && attemptIndex < maxRetries;
      if (!canRetry) {
        break;
      }

      const backoffMs = this.options.retryBaseDelayMs * Math.pow(2, attemptIndex);
      if (backoffMs > 0) {
        await sleepMs(backoffMs);
      }
    }

    if (!sdkResponse || lastError) {
      return finalize({
        requestId,
        taskId: request.taskId,
        status: 'ERROR',
        provider: 'google',
        modelAlias: request.modelAlias,
        resolvedModel: aliasResolution.modelId,
        executionOrigin: clientInit.executionOrigin,
        isTestSimulation: clientInit.isTestSimulation,
        transportSucceeded: false,
        outputValid: false,
        normalizedOutput: null,
        rawResponse: null,
        usageMetadata: null,
        latencyMs: Date.now() - startedAt,
        finishReason: null,
        fallbackUsed: false,
        attempts,
        error: lastError ?? {
          category: 'UNKNOWN_ERROR',
          message: 'Gemini request did not return a response.',
          retryable: false,
        },
      });
    }

    // 7. Transport Succeeded -> Perform Output Normalization & Validation
    const rawText = typeof sdkResponse.text === 'string' ? sdkResponse.text : null;
    const candidateCount = Array.isArray(sdkResponse.candidates)
      ? sdkResponse.candidates.length
      : 0;
    const finishReason = sdkResponse.candidates?.[0]?.finishReason
      ? String(sdkResponse.candidates[0].finishReason)
      : null;
    const groundingMetadata = sdkResponse.candidates?.[0]?.groundingMetadata;
    const usageMetadata = extractUsageMetadata(sdkResponse);

    const safeRawSummary: GeminiSafeRawSummary = {
      modelVersion: sdkResponse.modelVersion,
      responseId: sdkResponse.responseId,
      candidateCount,
      finishReason,
      textLength: rawText ? rawText.length : 0,
      hasGroundingMetadata: Boolean(groundingMetadata),
    };

    if (!rawText || rawText.trim().length === 0) {
      return finalize({
        requestId,
        taskId: request.taskId,
        status: 'ERROR',
        provider: 'google',
        modelAlias: request.modelAlias,
        resolvedModel: aliasResolution.modelId,
        executionOrigin: clientInit.executionOrigin,
        isTestSimulation: clientInit.isTestSimulation,
        transportSucceeded: true,
        outputValid: false,
        normalizedOutput: {
          text: rawText,
          json: null,
          format: outputFormat,
          groundingMetadata,
        },
        rawResponse: safeRawSummary,
        usageMetadata,
        latencyMs: Date.now() - startedAt,
        finishReason,
        fallbackUsed: false,
        attempts,
        error: {
          category: 'OUTPUT_VALIDATION_FAILED',
          message: 'SDK transport succeeded, but model returned empty text output.',
          retryable: false,
        },
      });
    }

    let parsedJson: T | null = null;
    if (outputFormat === 'JSON' || outputFormat === 'STRUCTURED_JSON') {
      try {
        parsedJson = JSON.parse(rawText.trim()) as T;
      } catch (parseErr) {
        return finalize({
          requestId,
          taskId: request.taskId,
          status: 'ERROR',
          provider: 'google',
          modelAlias: request.modelAlias,
          resolvedModel: aliasResolution.modelId,
          executionOrigin: clientInit.executionOrigin,
          isTestSimulation: clientInit.isTestSimulation,
          transportSucceeded: true,
          outputValid: false,
          normalizedOutput: {
            text: rawText,
            json: null,
            format: outputFormat,
            groundingMetadata,
          },
          rawResponse: safeRawSummary,
          usageMetadata,
          latencyMs: Date.now() - startedAt,
          finishReason,
          fallbackUsed: false,
          attempts,
          error: {
            category: 'OUTPUT_VALIDATION_FAILED',
            message: `SDK transport succeeded, but JSON output parsing failed: ${sanitizeErrorMessage(parseErr)}`,
            retryable: false,
          },
        });
      }
    }

    if (request.responseValidator) {
      const validationCheck = request.responseValidator(rawText, parsedJson);
      if (!validationCheck.valid) {
        return finalize({
          requestId,
          taskId: request.taskId,
          status: 'ERROR',
          provider: 'google',
          modelAlias: request.modelAlias,
          resolvedModel: aliasResolution.modelId,
          executionOrigin: clientInit.executionOrigin,
          isTestSimulation: clientInit.isTestSimulation,
          transportSucceeded: true,
          outputValid: false,
          normalizedOutput: {
            text: rawText,
            json: parsedJson,
            format: outputFormat,
            groundingMetadata,
          },
          rawResponse: safeRawSummary,
          usageMetadata,
          latencyMs: Date.now() - startedAt,
          finishReason,
          fallbackUsed: false,
          attempts,
          error: {
            category: 'OUTPUT_VALIDATION_FAILED',
            message:
              validationCheck.reason ??
              'SDK transport succeeded, but caller output validator rejected the response.',
            retryable: false,
          },
        });
      }
      if (validationCheck.normalized !== undefined) {
        parsedJson = validationCheck.normalized;
      }
    }

    // 8. Verified Successful Output
    return finalize({
      requestId,
      taskId: request.taskId,
      status: 'REAL_GEMINI',
      provider: 'google',
      modelAlias: request.modelAlias,
      resolvedModel: aliasResolution.modelId,
      executionOrigin: clientInit.executionOrigin,
      isTestSimulation: clientInit.isTestSimulation,
      transportSucceeded: true,
      outputValid: true,
      normalizedOutput: {
        text: rawText,
        json: parsedJson,
        format: outputFormat,
        groundingMetadata,
      },
      rawResponse: safeRawSummary,
      usageMetadata,
      latencyMs: Date.now() - startedAt,
      finishReason,
      fallbackUsed: request.modelAlias === 'PRIMARY_FALLBACK',
      attempts,
      error: null,
    });
  }

  private validateRequestContract<T>(
    request: CentralGeminiRequest<T>,
  ): GeminiStructuredError | null {
    if (!request || typeof request !== 'object') {
      return {
        category: 'INVALID_REQUEST',
        message: 'Request payload must be a non-null object.',
        retryable: false,
      };
    }
    if (typeof request.caller !== 'string' || request.caller.trim().length === 0) {
      return {
        category: 'INVALID_REQUEST',
        message: 'Request requires a non-empty caller identifier.',
        retryable: false,
      };
    }
    if (typeof request.taskType !== 'string' || request.taskType.trim().length === 0) {
      return {
        category: 'INVALID_REQUEST',
        message: 'Request requires a non-empty taskType.',
        retryable: false,
      };
    }
    if (!ALL_MODEL_ALIASES.includes(request.modelAlias)) {
      return {
        category: 'INVALID_REQUEST',
        message: `Invalid modelAlias "${String(request.modelAlias)}".`,
        retryable: false,
      };
    }
    if (!hasNonEmptyUserInput(request.userInput)) {
      return {
        category: 'INVALID_REQUEST',
        message: 'Request requires non-empty userInput.',
        retryable: false,
      };
    }
    if (
      request.timeoutMs !== undefined &&
      (typeof request.timeoutMs !== 'number' ||
        !Number.isFinite(request.timeoutMs) ||
        request.timeoutMs <= 0)
    ) {
      return {
        category: 'INVALID_REQUEST',
        message: 'Request timeoutMs must be a positive finite number.',
        retryable: false,
      };
    }
    if (
      request.retryPolicy?.maxRetries !== undefined &&
      (typeof request.retryPolicy.maxRetries !== 'number' ||
        !Number.isFinite(request.retryPolicy.maxRetries) ||
        request.retryPolicy.maxRetries < 0)
    ) {
      return {
        category: 'INVALID_REQUEST',
        message: 'Request retryPolicy.maxRetries must be a non-negative finite number.',
        retryable: false,
      };
    }
    if (request.outputFormat === 'STRUCTURED_JSON' && !request.responseSchema) {
      return {
        category: 'INVALID_REQUEST',
        message: 'STRUCTURED_JSON outputFormat requires a responseSchema.',
        retryable: false,
      };
    }
    return null;
  }

  private async invokeWithTimeout(
    client: GeminiSdkClientInterface,
    sdkParams: GenerateContentParameters,
    timeoutMs: number,
  ): Promise<{
    ok: boolean;
    response?: GenerateContentResponse;
    error?: GeminiStructuredError;
  }> {
    const controller = new AbortController();
    let timedOut = false;
    let timerId: ReturnType<typeof setTimeout> | undefined;

    const mergedParams: GenerateContentParameters = {
      ...sdkParams,
      config: {
        ...(sdkParams.config ?? {}),
        abortSignal: controller.signal,
      },
    };

    try {
      const sdkPromise = client.models.generateContent(mergedParams);
      const timeoutPromise = new Promise<never>((_resolve, reject) => {
        timerId = setTimeout(() => {
          timedOut = true;
          controller.abort(new Error(`Gemini request timed out after ${timeoutMs}ms`));
          reject(new Error(`Gemini request timed out after ${timeoutMs}ms`));
        }, timeoutMs);
      });

      const response = await Promise.race([sdkPromise, timeoutPromise]);
      return { ok: true, response };
    } catch (err) {
      return {
        ok: false,
        error: classifyGatewayError(err, timedOut),
      };
    } finally {
      if (timerId !== undefined) {
        clearTimeout(timerId);
      }
    }
  }

  private recordTelemetry(entry: GeminiTelemetryEntry): void {
    this.telemetryEntries.push(entry);
    if (this.telemetryEntries.length > this.options.maxTelemetryEntries) {
      this.telemetryEntries.shift();
    }
  }

  public getTelemetry(limit = 50): GeminiTelemetryEntry[] {
    const safeLimit = clampNumber(limit, 1, this.options.maxTelemetryEntries);
    return this.telemetryEntries.slice(-safeLimit).map((item) => ({ ...item }));
  }

  public getHealthSummary(): GeminiGatewayHealthSummary {
    const apiKey = this.getApiKeyStatus();
    const aliases = {} as Record<GeminiModelAlias, ModelAliasEntry>;

    for (const alias of ALL_MODEL_ALIASES) {
      const resolved = this.resolveModelAlias(alias);
      aliases[alias] = {
        alias,
        modelId: resolved.modelId,
        provider: resolved.provider,
        approved: resolved.approved,
        verificationStatus: resolved.verificationStatus,
        source: resolved.source,
        legacyAuditCandidate: 'gemini-4-hydrogen',
        rejectionReason: resolved.resolved ? undefined : resolved.reason,
      };
    }

    const byStatus: Record<GeminiGatewayStatus, number> = {
      REAL_GEMINI: 0,
      DETERMINISTIC_FALLBACK: 0,
      UNAVAILABLE: 0,
      ERROR: 0,
      NOT_TESTED: 0,
    };
    const byErrorCategory: Partial<Record<GeminiErrorCategory, number>> = {};

    for (const entry of this.telemetryEntries) {
      byStatus[entry.status] = (byStatus[entry.status] ?? 0) + 1;
      if (entry.errorCategory) {
        byErrorCategory[entry.errorCategory] =
          (byErrorCategory[entry.errorCategory] ?? 0) + 1;
      }
    }

    return {
      provider: 'google',
      apiKeyConfigured: apiKey.configured,
      apiKeySource: apiKey.source,
      apiKeyReason: apiKey.reason,
      clientInitialized: this.cachedClient !== null,
      aliases,
      probeCache: {
        hasCachedModels: this.probeTimestampMs !== null,
        probedAt:
          this.probeTimestampMs !== null
            ? new Date(this.probeTimestampMs).toISOString()
            : null,
        expiresAt:
          this.probeTimestampMs !== null
            ? new Date(this.probeTimestampMs + this.options.probeCacheTtlMs).toISOString()
            : null,
        discoveredCount: this.probedModelsCache.length,
      },
      telemetryStats: {
        totalRecorded: this.telemetryEntries.length,
        byStatus,
        byErrorCategory,
      },
    };
  }
}

export function createGeminiGateway(options?: GeminiGatewayOptions): CentralGeminiGateway {
  return new CentralGeminiGateway(options);
}

/**
 * Default shared production singleton (zero startup network calls, zero startup side effects).
 */
export const centralGeminiGateway = new CentralGeminiGateway();
