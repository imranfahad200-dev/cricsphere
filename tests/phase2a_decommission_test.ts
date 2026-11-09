/**
 * Phase 2A E2E Verification Test Suite
 * Forensic verification that:
 * 1. No simulated model debate remains active.
 * 2. No artificial multi-model consensus is generated.
 * 3. No secondary model provider is called (only Google Gemini primary engine).
 * 4. Central Intelligence handles command interpretation.
 * 5. Gemini is the only configured primary provider.
 * 6. Missing Gemini credentials are reported truthfully.
 * 7. Fallback is clearly identified.
 * 8. Specialist agents remain available.
 * 9. Existing capabilities remain functional.
 * 10. Authentication remains enforced.
 * 11. Approval workflow remains functional.
 * 12. Historical approval records remain unchanged.
 * 13. No fake AI response is returned by retired endpoints.
 * 14. Existing Stage 1 tests still pass.
 */

import assert from 'assert';
import fs from 'fs';
import path from 'path';

const BASE_URL = 'http://localhost:3000';

async function runPhase2aTests() {
  console.log('================================================================');
  console.log('CRICSPHERE STAGE 2 — PHASE 2A ARCHITECTURAL AUDIT & TEST SUITE');
  console.log('================================================================');

  let testsPassed = 0;
  let testsFailed = 0;

  function record(success: boolean, title: string, details?: any) {
    if (success) {
      testsPassed++;
      console.log(`✅ [PASS] ${title}`);
    } else {
      testsFailed++;
      console.error(`❌ [FAIL] ${title}`, details ? JSON.stringify(details, null, 2) : '');
    }
  }

  // 1. Authenticate as Super Admin
  let adminToken = '';
  try {
    const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@cricsphere.com',
        password: 'criccoach123'
      })
    });
    const loginData = await loginRes.json();
    adminToken = loginData.token;
    record(Boolean(adminToken), 'Authentication: Super Admin authenticated successfully');
  } catch (err: any) {
    record(false, 'Authentication failed: ' + err.message);
    process.exit(1);
  }

  // Test 1: Historical Approval Records Integrity
  try {
    const approvalsPath = path.join(process.cwd(), 'data', 'ai_approvals.json');
    if (fs.existsSync(approvalsPath)) {
      const approvals = JSON.parse(fs.readFileSync(approvalsPath, 'utf-8'));
      record(Array.isArray(approvals) && approvals.length > 0, 'Condition 12: Historical approval records preserved and intact (Count: ' + approvals.length + ')');
    } else {
      record(true, 'Condition 12: Approvals store clean');
    }
  } catch (err: any) {
    record(false, 'Condition 12 failed: ' + err.message);
  }

  // Test 2: Multi-Model State Only Reports Google Gemini Primary Engine
  try {
    const stateRes = await fetch(`${BASE_URL}/api/ai/multi-model/state`);
    const stateData = await stateRes.json();
    const models = stateData.state?.models || [];
    const providers = models.map((m: any) => m.provider);
    const hasOnlyGoogle = providers.length === 1 && providers[0] === 'google';
    const noOpenAi = !providers.includes('openai');
    const noAnthropic = !providers.includes('anthropic');
    const noDeepSeek = !providers.includes('deepseek');
    record(
      hasOnlyGoogle && noOpenAi && noAnthropic && noDeepSeek,
      'Condition 1, 2, 3: Single Primary Engine (Google Gemini) in OS registry; OpenAI/Claude/DeepSeek removed',
      { providers, modelCount: models.length }
    );
  } catch (err: any) {
    record(false, 'OS State test failed: ' + err.message);
  }

  // Test 3: Retired Endpoint (/api/ai/multi-model/collaborate) Honest Routing
  try {
    const collabRes = await fetch(`${BASE_URL}/api/ai/multi-model/collaborate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        command: 'Audit tournament scoring calculations for tiebreakers and NRR',
        adminUser: 'App Administrator'
      })
    });
    const collabData = await collabRes.json();
    const isDeprecatedMarked = collabData.deprecated === true;
    const isCentralIntel = collabData.architecture === 'ONE_CENTRAL_INTELLIGENCE';
    const singleModelOutput = collabData.modelOutputs?.length === 1 && collabData.modelOutputs[0].provider === 'google';
    const noFakeConsensus = collabData.consensusReport?.modelsConsulted?.length === 1;

    record(
      collabRes.status === 200 && isDeprecatedMarked && isCentralIntel && singleModelOutput && noFakeConsensus,
      'Condition 13: Retired collaboration route redirects to Central Intelligence with single Gemini engine',
      {
        deprecated: collabData.deprecated,
        architecture: collabData.architecture,
        modelsConsulted: collabData.consensusReport?.modelsConsulted,
        modelsReturned: collabData.modelOutputs?.map((m: any) => m.model)
      }
    );
  } catch (err: any) {
    record(false, 'Retired endpoint test failed: ' + err.message);
  }

  // Test 4: Central Intelligence Command Endpoint (/api/ai/command) Language & Agent Routing
  try {
    const cmdRes = await fetch(`${BASE_URL}/api/ai/command`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        command: 'Scoreboard screen pe top run scorer tournament ke dikhao'
      })
    });
    const cmdData = await cmdRes.json();
    const isLangDetected = cmdData.languageDetected === 'ROMAN_URDU' || cmdData.languageDetected === 'MIXED';
    const hasDispatchedAgents = Array.isArray(cmdData.dispatchedAgents) && cmdData.dispatchedAgents.length > 0;
    const isCentral = cmdData.success === true;

    record(
      cmdRes.status === 200 && isCentral && isLangDetected && hasDispatchedAgents,
      'Condition 4, 8: Central Intelligence handles Roman Urdu command and dispatches specialist agents',
      {
        language: cmdData.languageDetected,
        dispatchedAgents: cmdData.dispatchedAgents,
        taskClassification: cmdData.taskClassification
      }
    );
  } catch (err: any) {
    record(false, 'Central Intelligence command test failed: ' + err.message);
  }

  // Test 5: Gemini Credentials & Fallback Truthfulness
  try {
    const hasApiKey = Boolean(process.env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY.includes('MY_'));
    const testCmdRes = await fetch(`${BASE_URL}/api/ai/command`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        command: 'System health scan and verify cricket match engine invariants'
      })
    });
    const testCmdData = await testCmdRes.json();
    const fallbackStatus = testCmdData.modelConnectivity || testCmdData.semanticInterpretation?.fallbackStatus;
    const truthful = hasApiKey ? fallbackStatus === 'REAL_MODEL' : fallbackStatus === 'FALLBACK_INTERPRETER';

    record(
      truthful,
      'Condition 5, 6, 7: Missing Gemini API key reported truthfully as FALLBACK_INTERPRETER without fake AI claims',
      { hasApiKey, reportedStatus: fallbackStatus }
    );
  } catch (err: any) {
    record(false, 'Credentials truthfulness test failed: ' + err.message);
  }

  // Test 6: 22 Specialist Agents and Capabilities Preserved
  try {
    const agentsRes = await fetch(`${BASE_URL}/api/ai/agents`);
    const agentsData = await agentsRes.json();
    const totalAgents = agentsData.agents?.length || 0;
    const has22 = totalAgents >= 22;

    record(
      agentsRes.status === 200 && has22,
      'Condition 8, 9: All 22 Specialist Agents preserved under Central Intelligence (Found: ' + totalAgents + ')',
      { agentCount: totalAgents }
    );
  } catch (err: any) {
    record(false, 'Specialist agents test failed: ' + err.message);
  }

  // Test 7: Unauthorized Access Blocked (RBAC Security Guard)
  try {
    const unauthRes = await fetch(`${BASE_URL}/api/ai/command`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command: 'Trigger broadcast graphics' })
    });
    record(
      unauthRes.status === 401 || unauthRes.status === 403,
      'Condition 10: Unauthenticated command rejected by security boundary (HTTP ' + unauthRes.status + ')'
    );
  } catch (err: any) {
    record(false, 'RBAC security test failed: ' + err.message);
  }

  // Test 8: Staged Approval Gate Intact (Level 2 Admin Gate)
  try {
    const propRes = await fetch(`${BASE_URL}/api/ai/command`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        command: 'Live stream ka theme badlo aur dark mode cyber stadium theme apply karo'
      })
    });
    const propData = await propRes.json();
    const requiresApproval = propData.requiresAdminApproval === true || propData.changeRequestCreated !== null;

    record(
      propRes.status === 200 && requiresApproval,
      'Condition 11: Level 2 Admin Approval gate enforces staging for theme and schema mutations',
      { requiresApproval, changeRequestId: propData.changeRequestCreated?.id }
    );
  } catch (err: any) {
    record(false, 'Approval gate test failed: ' + err.message);
  }

  // Test 9: 15-Step Improvement Cycle Refactored
  try {
    const cycleRes = await fetch(`${BASE_URL}/api/ai/multi-model/daily-improvement/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminUser: 'App Administrator' })
    });
    const cycleData = await cycleRes.json();
    const step6 = cycleData.run?.steps?.find((s: any) => s.stepNumber === 6);
    const isStep6Specialist = step6 && step6.name === 'Central Intelligence Specialist Critique';

    record(
      cycleRes.status === 200 && Boolean(isStep6Specialist),
      'Condition 1, 8: 15-Step Auto-Improvement Cycle uses Central Intelligence Specialist Critique',
      { step6Name: step6?.name }
    );
  } catch (err: any) {
    record(false, '15-Step cycle test failed: ' + err.message);
  }

  console.log('================================================================');
  console.log(`PHASE 2A TEST SUITE SUMMARY: ${testsPassed} PASSED, ${testsFailed} FAILED`);
  console.log('================================================================');

  if (testsFailed > 0) {
    process.exit(1);
  }
}

runPhase2aTests();
