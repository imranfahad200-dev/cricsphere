/**
 * CricSphere Phase 1C: Central Gemini Gateway Verification Suite
 *
 * Tests all 15 required security, reliability, contract, and governance properties
 * of serverGeminiGateway.ts using strictly isolated mocks and stubs.
 * Zero real Google Gemini API requests are made.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { GenerateContentResponse } from '@google/genai';
import {
  ALL_MODEL_ALIASES,
  CentralGeminiGateway,
  centralGeminiGateway,
  createGeminiGateway,
  validateGeminiApiKey,
  type ApprovedModelAliasConfig,
  type GeminiModelAlias,
  type GeminiSdkClientInterface,
} from '../serverGeminiGateway';

const ROOT = process.cwd();

let passed = 0;
let failed = 0;

async function runTest(name: string, fn: () => Promise<void> | void): Promise<void> {
  try {
    await fn();
    passed++;
    console.log(`✅ [PASS] ${name}`);
  } catch (err: any) {
    failed++;
    console.error(`❌ [FAIL] ${name}: ${err?.message || err}`);
  }
}

function makeMockSdkResponse(opts: {
  text?: string;
  finishReason?: string;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
  };
  responseId?: string;
  modelVersion?: string;
}): GenerateContentResponse {
  return {
    text: opts.text,
    modelVersion: opts.modelVersion ?? 'mock-gemini-version',
    responseId: opts.responseId ?? 'resp-mock-001',
    candidates: [
      {
        finishReason: (opts.finishReason ?? 'STOP') as any,
        content: { parts: opts.text ? [{ text: opts.text }] : [], role: 'model' },
      },
    ],
    usageMetadata: opts.usageMetadata as any,
  } as unknown as GenerateContentResponse;
}

const APPROVED_TEST_REGISTRY: Record<GeminiModelAlias, ApprovedModelAliasConfig> = {
  PRIMARY_REASONING: {
    modelId: 'gemini-3.1-pro-preview',
    approved: true,
    verificationStatus: 'VERIFIED',
  },
  PRIMARY_FAST: {
    modelId: 'gemini-2.5-flash',
    approved: true,
    verificationStatus: 'VERIFIED',
  },
  PRIMARY_MULTIMODAL: {
    modelId: 'gemini-2.5-flash',
    approved: true,
    verificationStatus: 'VERIFIED',
  },
  PRIMARY_CODE: {
    modelId: 'gemini-3.1-pro-preview',
    approved: true,
    verificationStatus: 'VERIFIED',
  },
  PRIMARY_FALLBACK: {
    modelId: 'gemini-2.5-flash',
    approved: true,
    verificationStatus: 'VERIFIED',
  },
};

const FAKE_SECRET_KEY = 'AIzaSyTestFakeMockKeyValueDoNotLeak99887766';
const FAKE_GOOGLE_KEY = 'AIzaSySecondaryFakeGoogleKeyDoNotExpose1234';

async function main() {
  console.log('================================================================');
  console.log('CRICSPHERE — PHASE 1C CENTRAL GEMINI GATEWAY TEST SUITE');
  console.log('================================================================\n');

  // Test 1: Valid configured API key recognized without exposing its value
  await runTest('Case 1: Valid configured API key recognized without exposing secret value', () => {
    const resPrimary = validateGeminiApiKey({ GEMINI_API_KEY: FAKE_SECRET_KEY });
    assert.equal(resPrimary.configured, true);
    assert.equal(resPrimary.source, 'GEMINI_API_KEY');
    assert.equal(resPrimary.reason, 'CONFIGURED');

    const resSecondary = validateGeminiApiKey({ GOOGLE_API_KEY: FAKE_GOOGLE_KEY });
    assert.equal(resSecondary.configured, true);
    assert.equal(resSecondary.source, 'GOOGLE_API_KEY');
    assert.equal(resSecondary.reason, 'CONFIGURED');

    const gw = createGeminiGateway({
      env: { GEMINI_API_KEY: FAKE_SECRET_KEY },
      modelRegistry: APPROVED_TEST_REGISTRY,
    });
    const healthJson = JSON.stringify(gw.getHealthSummary());
    assert.equal(healthJson.includes(FAKE_SECRET_KEY), false);
    assert.equal(healthJson.includes('AIzaSy'), false);
  });

  // Test 2: Missing API key returns UNAVAILABLE
  await runTest('Case 2: Missing API key returns UNAVAILABLE', async () => {
    const gw = createGeminiGateway({
      env: {},
      modelRegistry: APPROVED_TEST_REGISTRY,
    });
    const status = gw.getApiKeyStatus();
    assert.equal(status.configured, false);
    assert.equal(status.reason, 'KEY_MISSING');

    const response = await gw.executeRequest({
      caller: 'GatewayUnitTest',
      taskType: 'UNIT_CHECK',
      modelAlias: 'PRIMARY_FAST',
      userInput: 'Summarize match innings.',
    });
    assert.equal(response.status, 'UNAVAILABLE');
    assert.equal(response.error?.category, 'KEY_MISSING');
    assert.equal(response.attempts, 0);
  });

  // Test 3: Placeholder API key is rejected
  await runTest('Case 3: Placeholder and malformed API keys are rejected', async () => {
    for (const placeholder of [
      'MY_GEMINI_API_KEY',
      '"MY_GEMINI_API_KEY"',
      'YOUR_API_KEY',
      '<INSERT_API_KEY_HERE>',
      'REPLACE_ME_NOW',
      '   ',
      'short_key',
    ]) {
      const check = validateGeminiApiKey({ GEMINI_API_KEY: placeholder });
      assert.equal(check.configured, false, `Placeholder "${placeholder}" must be rejected`);
    }

    const gw = createGeminiGateway({
      env: { GEMINI_API_KEY: 'MY_GEMINI_API_KEY' },
      modelRegistry: APPROVED_TEST_REGISTRY,
    });
    const res = await gw.executeRequest({
      caller: 'GatewayUnitTest',
      taskType: 'PLACEHOLDER_TEST',
      modelAlias: 'PRIMARY_FAST',
      userInput: 'Test prompt',
    });
    assert.equal(res.status, 'UNAVAILABLE');
    assert.equal(res.error?.category, 'KEY_PLACEHOLDER');
  });

  // Test 4: Model alias resolves correctly from approved configuration
  await runTest('Case 4: All 5 model aliases resolve correctly from approved configuration & env overrides', () => {
    const gw = createGeminiGateway({
      env: {
        GEMINI_API_KEY: FAKE_SECRET_KEY,
        GEMINI_MODEL_PRIMARY_CODE: 'gemini-3.1-pro-preview',
      },
      modelRegistry: APPROVED_TEST_REGISTRY,
    });

    for (const alias of ALL_MODEL_ALIASES) {
      const resolution = gw.resolveModelAlias(alias);
      assert.equal(resolution.resolved, true, `Alias ${alias} should resolve`);
      assert.equal(resolution.provider, 'google');
      assert.ok(resolution.modelId && resolution.modelId.startsWith('gemini-'));
    }

    const codeOverride = gw.resolveModelAlias('PRIMARY_CODE');
    assert.equal(codeOverride.source, 'ENV_OVERRIDE');
    assert.equal(codeOverride.modelId, 'gemini-3.1-pro-preview');
  });

  // Test 5: Unconfigured alias returns honest unavailable/not-tested result
  await runTest('Case 5: Unconfigured alias & unverified legacy model return honest NOT_TESTED / UNAVAILABLE', async () => {
    const unconfiguredGw = createGeminiGateway({
      env: { GEMINI_API_KEY: FAKE_SECRET_KEY },
    });
    const resUnconf = await unconfiguredGw.executeRequest({
      caller: 'GatewayUnitTest',
      taskType: 'UNCONFIGURED_ALIAS_CHECK',
      modelAlias: 'PRIMARY_REASONING',
      userInput: 'Run reasoning check',
    });
    assert.equal(resUnconf.status, 'NOT_TESTED');
    assert.equal(resUnconf.error?.category, 'MODEL_UNCONFIGURED');
    assert.equal(resUnconf.resolvedModel, null);

    // Unverified legacy candidate gemini-4-hydrogen from audit also stays NOT_TESTED until verified
    const legacyGw = createGeminiGateway({
      env: {
        GEMINI_API_KEY: FAKE_SECRET_KEY,
        GEMINI_MODEL_PRIMARY_FAST: 'gemini-4-hydrogen',
      },
    });
    const legacyRes = await legacyGw.executeRequest({
      caller: 'GatewayUnitTest',
      taskType: 'LEGACY_MODEL_CHECK',
      modelAlias: 'PRIMARY_FAST',
      userInput: 'Ping',
    });
    assert.equal(legacyRes.status, 'NOT_TESTED');
    assert.equal(legacyRes.error?.category, 'MODEL_NOT_VERIFIED');
  });

  // Test 6: PRIMARY_FALLBACK cannot resolve to a non-Google provider
  await runTest('Case 6: PRIMARY_FALLBACK strictly rejects non-Google providers & deprecated models', async () => {
    for (const badModel of [
      'gpt-4o',
      'openai/gpt-4-turbo',
      'claude-3-5-sonnet',
      'anthropic:claude-3-opus',
      'meta/llama-3.1-70b',
      'deepseek-r1',
      'gemini-1.5-flash',
    ]) {
      const gw = createGeminiGateway({
        env: {
          GEMINI_API_KEY: FAKE_SECRET_KEY,
          GEMINI_MODEL_PRIMARY_FALLBACK: badModel,
        },
      });
      const resolution = gw.resolveModelAlias('PRIMARY_FALLBACK');
      assert.equal(resolution.resolved, false, `PRIMARY_FALLBACK must reject ${badModel}`);
      assert.equal(resolution.provider, 'google');
      assert.ok(
        resolution.errorCategory === 'INVALID_MODEL_PROVIDER' ||
          resolution.errorCategory === 'DEPRECATED_MODEL',
      );
    }

    // Unapproved fallback config entry is also rejected
    const unapprovedFallbackGw = createGeminiGateway({
      env: { GEMINI_API_KEY: FAKE_SECRET_KEY },
      modelRegistry: {
        PRIMARY_FALLBACK: {
          modelId: 'gemini-2.5-flash',
          approved: false,
          verificationStatus: 'VERIFIED',
        },
      },
    });
    const res = await unapprovedFallbackGw.executeRequest({
      caller: 'GatewayUnitTest',
      taskType: 'FALLBACK_APPROVAL_CHECK',
      modelAlias: 'PRIMARY_FALLBACK',
      userInput: 'Test fallback',
    });
    assert.equal(res.status, 'UNAVAILABLE');
    assert.equal(res.error?.category, 'MODEL_UNCONFIGURED');
  });

  // Test 7: Gemini SDK client initialization is centralized
  await runTest('Case 7: Gemini SDK client is centralized and initialized once per key', async () => {
    let initCount = 0;
    let callCount = 0;

    const gw = createGeminiGateway({
      env: { GEMINI_API_KEY: FAKE_SECRET_KEY },
      modelRegistry: APPROVED_TEST_REGISTRY,
      testSimulation: { enabled: true, suiteId: 'phase1c-unit-suite' },
      sdkClientFactory: (): GeminiSdkClientInterface => {
        initCount++;
        return {
          models: {
            generateContent: async () => {
              callCount++;
              return makeMockSdkResponse({ text: `ok-${callCount}` });
            },
          },
        };
      },
    });

    assert.equal(gw.hasInitializedClient(), false);
    const r1 = await gw.executeRequest({
      caller: 'CallerA',
      taskType: 'TASK_A',
      modelAlias: 'PRIMARY_FAST',
      userInput: 'First prompt',
    });
    const r2 = await gw.executeRequest({
      caller: 'CallerB',
      taskType: 'TASK_B',
      modelAlias: 'PRIMARY_REASONING',
      userInput: 'Second prompt',
    });

    assert.equal(initCount, 1, 'SDK client must only be initialized once for identical key');
    assert.equal(callCount, 2);
    assert.equal(gw.hasInitializedClient(), true);
    assert.equal(r1.status, 'REAL_GEMINI');
    assert.equal(r2.status, 'REAL_GEMINI');
  });

  // Test 8: Timeout produces a structured error
  await runTest('Case 8: Timeout aborts SDK signal and produces structured TIMEOUT error', async () => {
    let observedAbort = false;
    let attemptsSeen = 0;

    const gw = createGeminiGateway({
      env: { GEMINI_API_KEY: FAKE_SECRET_KEY },
      modelRegistry: APPROVED_TEST_REGISTRY,
      minTimeoutMs: 25,
      defaultTimeoutMs: 50,
      testSimulation: { enabled: true, suiteId: 'phase1c-unit-suite' },
      sdkClientFactory: (): GeminiSdkClientInterface => ({
        models: {
          generateContent: (params) =>
            new Promise((_resolve, reject) => {
              attemptsSeen++;
              const sig = params.config?.abortSignal;
              sig?.addEventListener('abort', () => {
                observedAbort = true;
                reject(new Error('Aborted by test gateway timeout'));
              });
            }),
        },
      }),
    });

    const res = await gw.executeRequest({
      caller: 'GatewayUnitTest',
      taskType: 'TIMEOUT_TEST',
      modelAlias: 'PRIMARY_FAST',
      userInput: 'Hang indefinitely',
      timeoutMs: 40,
      retryPolicy: { maxRetries: 2 },
    });

    assert.equal(res.status, 'ERROR');
    assert.equal(res.error?.category, 'TIMEOUT');
    assert.equal(res.error?.retryable, false);
    assert.equal(observedAbort, true);
    assert.equal(attemptsSeen, 1, 'Timeouts must not trigger retry cost amplification');
  });

  // Test 9: Invalid request produces a structured error
  await runTest('Case 9: Invalid requests produce structured INVALID_REQUEST errors', async () => {
    const gw = createGeminiGateway({
      env: { GEMINI_API_KEY: FAKE_SECRET_KEY },
      modelRegistry: APPROVED_TEST_REGISTRY,
    });

    const emptyPromptRes = await gw.executeRequest({
      caller: 'GatewayUnitTest',
      taskType: 'BAD_INPUT',
      modelAlias: 'PRIMARY_FAST',
      userInput: '   ',
    });
    assert.equal(emptyPromptRes.status, 'ERROR');
    assert.equal(emptyPromptRes.error?.category, 'INVALID_REQUEST');

    const badSchemaRes = await gw.executeRequest({
      caller: 'GatewayUnitTest',
      taskType: 'MISSING_SCHEMA',
      modelAlias: 'PRIMARY_FAST',
      userInput: 'Return JSON',
      outputFormat: 'STRUCTURED_JSON',
    });
    assert.equal(badSchemaRes.status, 'ERROR');
    assert.equal(badSchemaRes.error?.category, 'INVALID_REQUEST');

    const badTimeoutRes = await gw.executeRequest({
      caller: 'GatewayUnitTest',
      taskType: 'BAD_TIMEOUT',
      modelAlias: 'PRIMARY_FAST',
      userInput: 'Test',
      timeoutMs: -100,
    });
    assert.equal(badTimeoutRes.status, 'ERROR');
    assert.equal(badTimeoutRes.error?.category, 'INVALID_REQUEST');
  });

  // Test 10: Transient error follows the configured retry limit
  await runTest('Case 10: Transient errors retry up to hard-capped retry limit', async () => {
    let callsForRecoverable = 0;
    const gwRecover = createGeminiGateway({
      env: { GEMINI_API_KEY: FAKE_SECRET_KEY },
      modelRegistry: APPROVED_TEST_REGISTRY,
      retryBaseDelayMs: 5,
      hardMaxRetries: 2,
      testSimulation: { enabled: true, suiteId: 'phase1c-unit-suite' },
      sdkClientFactory: (): GeminiSdkClientInterface => ({
        models: {
          generateContent: async () => {
            callsForRecoverable++;
            if (callsForRecoverable <= 2) {
              const err: any = new Error('503 Service Unavailable');
              err.status = 503;
              throw err;
            }
            return makeMockSdkResponse({ text: 'Recovered on attempt 3' });
          },
        },
      }),
    });

    const resRecover = await gwRecover.executeRequest({
      caller: 'GatewayUnitTest',
      taskType: 'TRANSIENT_RETRY_TEST',
      modelAlias: 'PRIMARY_FAST',
      userInput: 'Retry me',
      retryPolicy: { maxRetries: 5 }, // Should be clamped to hardMaxRetries (2 => 3 total attempts)
    });
    assert.equal(resRecover.status, 'REAL_GEMINI');
    assert.equal(resRecover.attempts, 3);
    assert.equal(callsForRecoverable, 3);

    // Exhaustion check
    let callsForExhaust = 0;
    const gwExhaust = createGeminiGateway({
      env: { GEMINI_API_KEY: FAKE_SECRET_KEY },
      modelRegistry: APPROVED_TEST_REGISTRY,
      retryBaseDelayMs: 5,
      hardMaxRetries: 2,
      testSimulation: { enabled: true, suiteId: 'phase1c-unit-suite' },
      sdkClientFactory: (): GeminiSdkClientInterface => ({
        models: {
          generateContent: async () => {
            callsForExhaust++;
            const err: any = new Error('429 RESOURCE_EXHAUSTED');
            err.status = 429;
            throw err;
          },
        },
      }),
    });
    const resExhaust = await gwExhaust.executeRequest({
      caller: 'GatewayUnitTest',
      taskType: 'TRANSIENT_EXHAUST_TEST',
      modelAlias: 'PRIMARY_FAST',
      userInput: 'Always 429',
      retryPolicy: { maxRetries: 1 },
    });
    assert.equal(resExhaust.status, 'ERROR');
    assert.equal(resExhaust.error?.category, 'RATE_LIMITED');
    assert.equal(callsForExhaust, 2); // 1 initial + 1 retry
    assert.equal(resExhaust.attempts, 2);
  });

  // Test 11: Authentication error is NOT blindly retried
  await runTest('Case 11: Authentication & permission errors are never retried', async () => {
    let authCalls = 0;
    const gw = createGeminiGateway({
      env: { GEMINI_API_KEY: FAKE_SECRET_KEY },
      modelRegistry: APPROVED_TEST_REGISTRY,
      retryBaseDelayMs: 5,
      testSimulation: { enabled: true, suiteId: 'phase1c-unit-suite' },
      sdkClientFactory: (): GeminiSdkClientInterface => ({
        models: {
          generateContent: async () => {
            authCalls++;
            const err: any = new Error(`API_KEY_INVALID for ${FAKE_SECRET_KEY}`);
            err.status = 401;
            throw err;
          },
        },
      }),
    });

    const res = await gw.executeRequest({
      caller: 'GatewayUnitTest',
      taskType: 'AUTH_ERROR_TEST',
      modelAlias: 'PRIMARY_FAST',
      userInput: 'Should fail once',
      retryPolicy: { maxRetries: 2 },
    });

    assert.equal(res.status, 'ERROR');
    assert.equal(res.error?.category, 'AUTH_ERROR');
    assert.equal(res.error?.retryable, false);
    assert.equal(authCalls, 1);
    assert.equal(res.attempts, 1);
    assert.equal(
      res.error?.message.includes(FAKE_SECRET_KEY),
      false,
      'Structured error must redact secret key material',
    );
  });

  // Test 12: Mocked success & transport vs output validation distinction
  await runTest('Case 12: Mocked success explicitly tagged; unmarked mocks rejected; output validation enforced', async () => {
    // 12a. Unmarked sdkClientFactory must be rejected (cannot pose as production REAL_GEMINI)
    const untrustedMockGw = createGeminiGateway({
      env: { GEMINI_API_KEY: FAKE_SECRET_KEY },
      modelRegistry: APPROVED_TEST_REGISTRY,
      sdkClientFactory: (): GeminiSdkClientInterface => ({
        models: {
          generateContent: async () => makeMockSdkResponse({ text: 'Spoofed live' }),
        },
      }),
    });
    const untrustedRes = await untrustedMockGw.executeRequest({
      caller: 'GatewayUnitTest',
      taskType: 'UNTRUSTED_MOCK_CHECK',
      modelAlias: 'PRIMARY_FAST',
      userInput: 'Hello',
    });
    assert.equal(untrustedRes.status, 'ERROR');
    assert.equal(untrustedRes.error?.category, 'UNTRUSTED_MOCK_SDK');

    // 12b. Explicit test simulation marks executionOrigin & isTestSimulation + preserves usageMetadata
    const simGw = createGeminiGateway({
      env: { GEMINI_API_KEY: FAKE_SECRET_KEY },
      modelRegistry: APPROVED_TEST_REGISTRY,
      testSimulation: { enabled: true, suiteId: 'phase1c-unit-suite' },
      sdkClientFactory: (): GeminiSdkClientInterface => ({
        models: {
          generateContent: async () =>
            makeMockSdkResponse({
              text: '{"team":"Pakistan","nrr":1.24}',
              finishReason: 'STOP',
              usageMetadata: { promptTokenCount: 12, candidatesTokenCount: 18, totalTokenCount: 30 },
            }),
        },
      }),
    });

    const simRes = await simGw.executeRequest<{ team: string; nrr: number }>({
      caller: 'GatewayUnitTest',
      taskType: 'SIMULATED_SUCCESS_CHECK',
      modelAlias: 'PRIMARY_FAST',
      userInput: 'Parse team NRR JSON',
      outputFormat: 'JSON',
    });
    assert.equal(simRes.status, 'REAL_GEMINI');
    assert.equal(simRes.executionOrigin, 'TEST_MOCK_SDK');
    assert.equal(simRes.isTestSimulation, true);
    assert.equal(simRes.transportSucceeded, true);
    assert.equal(simRes.outputValid, true);
    assert.deepEqual(simRes.normalizedOutput?.json, { team: 'Pakistan', nrr: 1.24 });
    assert.equal(simRes.usageMetadata?.totalTokenCount, 30);

    // 12c. Transport succeeds but output validation fails -> must NOT return REAL_GEMINI
    const invalidOutputRes = await simGw.executeRequest({
      caller: 'GatewayUnitTest',
      taskType: 'OUTPUT_VALIDATION_CHECK',
      modelAlias: 'PRIMARY_FAST',
      userInput: 'Must fail custom validator',
      outputFormat: 'JSON',
      responseValidator: () => ({ valid: false, reason: 'NRR below required threshold' }),
    });
    assert.equal(invalidOutputRes.transportSucceeded, true);
    assert.equal(invalidOutputRes.outputValid, false);
    assert.equal(invalidOutputRes.status, 'ERROR');
    assert.equal(invalidOutputRes.error?.category, 'OUTPUT_VALIDATION_FAILED');
  });

  // Test 13: Telemetry does not expose secrets or private prompts
  await runTest('Case 13: Telemetry records safe metadata and excludes secrets, prompts, & player PII', async () => {
    const privatePrompt = 'PRIVATE_PROMPT: Player Babar Azam phone +92-300-5550199 injury details';
    const gw = createGeminiGateway({
      env: { GEMINI_API_KEY: FAKE_SECRET_KEY },
      modelRegistry: APPROVED_TEST_REGISTRY,
      testSimulation: { enabled: true, suiteId: 'phase1c-unit-suite' },
      sdkClientFactory: (): GeminiSdkClientInterface => ({
        models: {
          generateContent: async () => makeMockSdkResponse({ text: 'Confidential clinical analysis' }),
        },
      }),
    });

    await gw.executeRequest({
      caller: 'CoachAssist',
      persona: 'COACH',
      taskType: 'BIOMECHANICS_REVIEW',
      modelAlias: 'PRIMARY_MULTIMODAL',
      systemInstruction: 'SECRET_SYSTEM_INSTRUCTION_DO_NOT_LOG',
      userInput: privatePrompt,
      context: { playerEmail: 'player@private-academy.example', phone: '+92-300-5550199' },
    });

    const telemetry = gw.getTelemetry(10);
    assert.equal(telemetry.length, 1);
    const serialized = JSON.stringify(telemetry);

    assert.equal(telemetry[0].caller, 'CoachAssist');
    assert.equal(telemetry[0].taskType, 'BIOMECHANICS_REVIEW');
    assert.equal(telemetry[0].status, 'REAL_GEMINI');
    assert.equal(serialized.includes(FAKE_SECRET_KEY), false);
    assert.equal(serialized.includes('PRIVATE_PROMPT'), false);
    assert.equal(serialized.includes('Babar Azam'), false);
    assert.equal(serialized.includes('+92-300-5550199'), false);
    assert.equal(serialized.includes('player@private-academy.example'), false);
    assert.equal(serialized.includes('SECRET_SYSTEM_INSTRUCTION'), false);
    assert.equal(serialized.includes('Confidential clinical analysis'), false);
  });

  // Test 14: No API key means no network request
  await runTest('Case 14: Missing or placeholder API key performs zero SDK/network calls', async () => {
    let sdkFactoryCalled = 0;
    let generateCalls = 0;
    let listCalls = 0;

    const gw = createGeminiGateway({
      env: { GEMINI_API_KEY: 'MY_GEMINI_API_KEY' },
      modelRegistry: APPROVED_TEST_REGISTRY,
      testSimulation: { enabled: true, suiteId: 'phase1c-unit-suite' },
      sdkClientFactory: (): GeminiSdkClientInterface => {
        sdkFactoryCalled++;
        return {
          models: {
            generateContent: async () => {
              generateCalls++;
              return makeMockSdkResponse({ text: 'should never run' });
            },
            list: async function* () {
              listCalls++;
              yield { name: 'models/gemini-2.5-flash' };
            } as any,
          },
        };
      },
    });

    const reqRes = await gw.executeRequest({
      caller: 'GatewayUnitTest',
      taskType: 'NO_KEY_NO_NETWORK',
      modelAlias: 'PRIMARY_FAST',
      userInput: 'Should not hit SDK',
    });
    const probeRes = await gw.probeAvailableModels();

    assert.equal(reqRes.status, 'UNAVAILABLE');
    assert.equal(probeRes.status, 'UNAVAILABLE');
    assert.equal(sdkFactoryCalled, 0);
    assert.equal(generateCalls, 0);
    assert.equal(listCalls, 0);
  });

  // Test 15: Gateway does not import or invoke approval, execution, merge, deployment, or fs mutation
  await runTest('Case 15: Gateway has zero governance, execution, deployment, or filesystem mutation imports', () => {
    const gatewaySource = fs.readFileSync(path.join(ROOT, 'serverGeminiGateway.ts'), 'utf-8');

    // Collect every static import, dynamic import(), and require() module specifier
    const specifiers = new Set<string>();
    for (const match of gatewaySource.matchAll(/(?:from|require\s*\(|import\s*\()\s*['"]([^'"]+)['"]/g)) {
      specifiers.add(match[1]);
    }

    const allowedModules = new Set(['node:crypto', '@google/genai']);
    for (const mod of specifiers) {
      assert.equal(
        allowedModules.has(mod),
        true,
        `Unexpected module import "${mod}" in serverGeminiGateway.ts (must stay strictly dependency-light)`,
      );
    }

    for (const forbiddenSymbol of [
      'writeFileSync',
      'execFile',
      'execSync',
      'spawnSync',
      'serverApprovalStore',
      'controlledCodingExecutor',
      'executionVerifier',
    ]) {
      assert.equal(
        gatewaySource.includes(forbiddenSymbol),
        false,
        `serverGeminiGateway.ts must NOT reference "${forbiddenSymbol}"`,
      );
    }

    // Verify default singleton does NOT auto-initialize client or probe at module load time
    assert.equal(centralGeminiGateway.hasInitializedClient(), false);
    assert.equal(centralGeminiGateway.getHealthSummary().probeCache.hasCachedModels, false);
  });

  // Bonus Test 16: Optional TTL-cached model probe works when explicitly invoked
  await runTest('Case 16 (Bonus): Optional models.list() probe is explicitly triggered and TTL-cached', async () => {
    let listInvocations = 0;
    const gw = new CentralGeminiGateway({
      env: { GEMINI_API_KEY: FAKE_SECRET_KEY },
      probeCacheTtlMs: 60_000,
      testSimulation: { enabled: true, suiteId: 'phase1c-unit-suite' },
      sdkClientFactory: (): GeminiSdkClientInterface => ({
        models: {
          generateContent: async () => makeMockSdkResponse({ text: 'ok' }),
          list: async () => {
            listInvocations++;
            async function* gen() {
              yield { name: 'models/gemini-2.5-flash' };
              yield { name: 'models/gemini-3.1-pro-preview' };
            }
            return gen();
          },
        },
      }),
    });

    const p1 = await gw.probeAvailableModels();
    const p2 = await gw.probeAvailableModels();
    assert.equal(p1.status, 'VERIFIED');
    assert.equal(p1.cached, false);
    assert.deepEqual(p1.discoveredModels, ['gemini-2.5-flash', 'gemini-3.1-pro-preview']);
    assert.equal(p2.cached, true);
    assert.equal(listInvocations, 1, 'Second probe within TTL must use cache');
  });

  console.log('\n================================================================');
  console.log(`PHASE 1C GATEWAY TEST SUMMARY: ${passed} passed, ${failed} failed`);
  console.log('================================================================');
  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal test suite failure:', err);
  process.exit(1);
});
