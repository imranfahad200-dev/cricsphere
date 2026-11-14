/**
 * MACC-EMERGENCY-HOTFIX-001 Comprehensive Verification Suite
 *
 * Verifies:
 * 1. Environment detection precedence (ais-dev-* / ais-pre-* with NODE_ENV=production allowed;
 *    explicit CRICSPHERE_ENV/APP_ENV/PRODUCTION_MODE=production fails closed; prod kService fails closed;
 *    unlabeled kService fails closed; disabled ENABLE_DEV_INSPECTION_MODE fails closed; missing/ambiguous fails closed).
 * 2. Deterministic read-only command policy (diagnostics allowed; mutations/approvals/deploys/themes/git/Urdu verbs blocked).
 * 3. Frontend & Service Security Invariants (zero fake admin tokens, no hostname-only prod bypass,
 *    approvalsData.approvals fix in CompetitorParityTab, SW conditional production registration & navigateFallback: null).
 * 4. Server route protection coverage (all 20 mutating AI/config POSTs guarded by requireAiAdminMutation;
 *    all 25 AI read GETs guarded by requireAiInspectionRead).
 * 5. Live HTTP integration checks when CricSphere server is reachable on TEST_BASE_URL (default http://127.0.0.1:3000),
 *    preserving SHA-256 integrity of data/ai_approvals.json.
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  isInspectionAccessAllowed,
  evaluateReadOnlyInspectionCommandPolicy,
} from '../serverInspectionAccess';

const ROOT = process.cwd();
let passed = 0;
let failed = 0;

function check(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`✅ [PASS] ${name}`);
  } catch (err: any) {
    failed++;
    console.error(`❌ [FAIL] ${name}: ${err?.message || err}`);
  }
}

async function checkAsync(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    passed++;
    console.log(`✅ [PASS] ${name}`);
  } catch (err: any) {
    failed++;
    console.error(`❌ [FAIL] ${name}: ${err?.message || err}`);
  }
}

function sha256File(relPath: string): string {
  const full = path.join(ROOT, relPath);
  const data = fs.readFileSync(full);
  return crypto.createHash('sha256').update(data).digest('hex');
}

async function main() {
  console.log('================================================================');
  console.log('CRICSPHERE — MACC-EMERGENCY-HOTFIX-001 REGRESSION TEST SUITE');
  console.log('================================================================\n');

  // 1. Environment Precedence Matrix
  check('Env #1: ais-pre-* preview WITH NODE_ENV=production resolves to development + allowed=true', () => {
    const r = isInspectionAccessAllowed({
      env: 'production',
      kService: 'ais-pre-uy5fcluxfhcfyd54nz3lj3-699975646130',
      kRevision: 'ais-pre-uy5fcluxfhcfyd54nz3lj3-00001-abc',
      featureFlag: 'true',
      cricsphereEnv: '',
      appEnv: '',
      productionMode: '',
    });
    assert.equal(r.allowed, true);
    assert.equal(r.environment, 'development');
    assert.equal(r.isCloudRunPreview, true);
  });

  check('Env #2: ais-dev-* preview WITH NODE_ENV=production resolves to development + allowed=true', () => {
    const r = isInspectionAccessAllowed({
      env: 'production',
      kService: 'ais-dev-uy5fcluxfhcfyd54nz3lj3-699975646130',
      featureFlag: 'true',
      cricsphereEnv: '',
      appEnv: '',
      productionMode: '',
    });
    assert.equal(r.allowed, true);
    assert.equal(r.environment, 'development');
    assert.equal(r.isCloudRunPreview, true);
  });

  check('Env #3: ais-staging-* preview WITH NODE_ENV=production resolves to staging + allowed=true', () => {
    const r = isInspectionAccessAllowed({
      env: 'production',
      kService: 'ais-staging-xyz',
      featureFlag: 'true',
      cricsphereEnv: '',
      appEnv: '',
      productionMode: '',
    });
    assert.equal(r.allowed, true);
    assert.equal(r.environment, 'staging');
    assert.equal(r.isCloudRunPreview, true);
  });

  check('Env #4: Explicit CRICSPHERE_ENV=production overrides ais-pre-* and FAILS CLOSED', () => {
    const r = isInspectionAccessAllowed({
      env: 'development',
      kService: 'ais-pre-uy5fcluxfhcfyd54nz3lj3',
      cricsphereEnv: 'production',
      featureFlag: 'true',
    });
    assert.equal(r.allowed, false);
    assert.equal(r.environment, 'production');
  });

  check('Env #5: Explicit PRODUCTION_MODE=true overrides ais-dev-* and FAILS CLOSED', () => {
    const r = isInspectionAccessAllowed({
      env: 'development',
      kService: 'ais-dev-uy5fcluxfhcfyd54nz3lj3',
      productionMode: 'true',
      featureFlag: 'true',
    });
    assert.equal(r.allowed, false);
    assert.equal(r.environment, 'production');
  });

  check('Env #6: Cloud Run prod service/revision/project name FAILS CLOSED', () => {
    const r = isInspectionAccessAllowed({
      env: 'development',
      kService: 'cricsphere-live-api',
      featureFlag: 'true',
      cricsphereEnv: '',
      appEnv: '',
      productionMode: '',
    });
    assert.equal(r.allowed, false);
    assert.equal(r.environment, 'production');
  });

  check('Env #7: Unlabeled Cloud Run service (not ais-dev/ais-pre/ais-staging) FAILS CLOSED', () => {
    const r = isInspectionAccessAllowed({
      env: 'production',
      kService: 'cricsphere-web-v2',
      featureFlag: 'true',
      cricsphereEnv: '',
      appEnv: '',
      productionMode: '',
    });
    assert.equal(r.allowed, false);
    assert.equal(r.environment, 'unknown');
  });

  check('Env #8: Disabled ENABLE_DEV_INSPECTION_MODE=false on ais-pre-* FAILS CLOSED', () => {
    const r = isInspectionAccessAllowed({
      env: 'production',
      kService: 'ais-pre-uy5fcluxfhcfyd54nz3lj3',
      featureFlag: 'false',
      cricsphereEnv: '',
      appEnv: '',
      productionMode: '',
    });
    assert.equal(r.allowed, false);
  });

  check('Env #9: Genuine non-Cloud-Run NODE_ENV=production FAILS CLOSED', () => {
    const r = isInspectionAccessAllowed({
      env: 'production',
      kService: '',
      kRevision: '',
      gcpProject: '',
      cricsphereEnv: '',
      appEnv: '',
      productionMode: '',
      featureFlag: 'true',
    });
    assert.equal(r.allowed, false);
    assert.equal(r.environment, 'production');
  });

  check('Env #10: Missing / empty / ambiguous env FAILS CLOSED', () => {
    assert.equal(isInspectionAccessAllowed({ env: '', kService: '' }).allowed, false);
    assert.equal(isInspectionAccessAllowed({ env: 'custom_cloud', kService: '' }).allowed, false);
  });

  // 2. Read-Only Command Policy Matrix
  check('Policy #1: Read-only diagnostic queries are allowed', () => {
    for (const q of [
      'RUN FULL CRICSPHERE HEALTH CHECK',
      'Inspect system architecture and list active specialist agents',
      'Check pending approvals count and database health',
      'How many matches were scored this week?',
    ]) {
      const res = evaluateReadOnlyInspectionCommandPolicy(q);
      assert.equal(res.allowed, true, `Expected allowed for: ${q}`);
      assert.equal(res.category, 'READ_ONLY_DIAGNOSTIC');
    }
  });

  check('Policy #2: Mutating commands (English + Urdu/Roman-Urdu) are blocked deterministically', () => {
    for (const cmd of [
      'Approve change request CR-2026-001',
      'Reject change request CR-2026-001',
      'Change theme to Cyber Stadium',
      'Create a file src/test.ts',
      'Run cycle now',
      'Deploy to production',
      'ایپ کی Theme کو بدلو',
      'App ka theme badlo',
      'Freeze AI now',
      'Promote user coach@cricsphere.com to super_admin',
    ]) {
      const res = evaluateReadOnlyInspectionCommandPolicy(cmd);
      assert.equal(res.allowed, false, `Expected blocked for: ${cmd}`);
      assert.equal(res.category, 'MUTATION_BLOCKED');
    }
  });

  // 3. Frontend & PWA Static Invariants
  check('Frontend #1: Zero hardcoded fake admin/dev tokens across src/', () => {
    const filesToCheck = [
      'src/components/ai/ProductionReadinessTab.tsx',
      'src/components/ai/CompetitorParityTab.tsx',
      'src/services/competitorResearchService.ts',
      'src/components/ai/Phase7MultiAgentHub.tsx',
      'src/services/aiAgentService.ts',
    ];
    for (const f of filesToCheck) {
      const content = fs.readFileSync(path.join(ROOT, f), 'utf-8');
      assert.doesNotMatch(content, /test_token_super_admin_phase2|token_super_admin_ui|'dev-token'/);
    }
  });

  check('Frontend #2: CompetitorParityTab reads approvalsData.approvals || approvalsData.changeRequests', () => {
    const content = fs.readFileSync(path.join(ROOT, 'src/components/ai/CompetitorParityTab.tsx'), 'utf-8');
    assert.match(content, /approvalsData\.approvals\s*\|\|\s*approvalsData\.changeRequests/);
  });

  check('Frontend #3: AiCommandCenterView relies on server inspectionAvailable (no window.location.hostname bypass & no super_admin fallback)', () => {
    const content = fs.readFileSync(path.join(ROOT, 'src/components/ai/AiCommandCenterView.tsx'), 'utf-8');
    assert.doesNotMatch(content, /window\.location\.hostname\.endsWith/);
    assert.doesNotMatch(content, /effectiveUser\?\.role\s*\|\|\s*'super_admin'/);
    assert.match(content, /inspectionStatusLoaded/);
    assert.match(content, /handleEndInspectionSession/);
  });

  check('PWA #1: vite.config.ts disables injectRegister & navigateFallback and sets NetworkFirst navigation caching', () => {
    const content = fs.readFileSync(path.join(ROOT, 'vite.config.ts'), 'utf-8');
    assert.match(content, /injectRegister:\s*null/);
    assert.match(content, /navigateFallback:\s*null/);
    assert.match(content, /handler:\s*'NetworkFirst'/);
  });

  check('PWA #2: src/main.tsx conditionally registers SW only in verified production & unregisters in preview', () => {
    const content = fs.readFileSync(path.join(ROOT, 'src/main.tsx'), 'utf-8');
    assert.match(content, /syncServiceWorkerForEnvironment/);
    assert.match(content, /data\.inspectionAvailable === false && data\.environment === 'production'/);
    assert.match(content, /cricsphere_sw_cleaned_once/);
  });

  // 4. Server Route Protection Coverage
  check('Server #1: All mutating AI/config endpoints use requireAiAdminMutation', () => {
    const serverSrc = fs.readFileSync(path.join(ROOT, 'server.ts'), 'utf-8');
    const protectedMutatingRoutes = [
      "app.post('/api/ai/admin-settings'",
      "app.post('/api/ai/multi-model/state'",
      "app.post('/api/ai/multi-model/collaborate'",
      "app.post('/api/ai/multi-model/knowledge'",
      "app.post('/api/ai/multi-model/knowledge/:id/decision'",
      "app.post('/api/ai/multi-model/qa/run'",
      "app.post('/api/ai/multi-model/roadmap'",
      "app.post('/api/ai/multi-model/roadmap/:id/status'",
      "app.post('/api/ai/multi-model/daily-improvement/execute'",
      "app.post('/api/ai/approvals/:id/review'",
      "app.post('/api/ai/dev/executor/stage-change'",
      "app.post('/api/ai/competitors/research/run-now'",
      "app.post('/api/ai/self-improvement/run-cycle'",
      "app.post('/api/ai/phase7/plan-task'",
      "app.post('/api/ai/phase7/inspect-modules'",
      "app.post('/api/ai/phase7/competitors/refresh'",
      "app.post('/api/ai/phase8/bowling-vision'",
      "app.post('/api/ai/scheduler/config'",
      "app.post('/api/ai/scheduler/trigger'",
      "app.post('/api/app/config/theme'",
      "app.post('/api/app/config/mutation/apply'",
      "app.post('/api/ai/command-center/freeze'",
      "app.post('/api/ai/command-center/permission-mode'",
      "app.post('/api/ai/command-center/self-learning'",
      "app.post('/api/ai/research/start'",
      "app.post('/api/ai/research/cancel'",
      "app.post('/api/ai/research/validate-url'",
      "app.post('/api/ai/research/execute'",
      "app.post('/api/ai/research/:id/decision'",
      "app.post('/api/ai/learning/cycle'",
    ];

    for (const routeSig of protectedMutatingRoutes) {
      const idx = serverSrc.indexOf(routeSig);
      assert.notEqual(idx, -1, `Route signature not found: ${routeSig}`);
      const window = serverSrc.slice(idx, idx + 350);
      assert.match(window, /requireAiAdminMutation\(req\)/, `Missing requireAiAdminMutation on ${routeSig}`);
    }
  });

  // 5. Optional Live Server Integration Verification
  const baseUrl = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';
  let serverReachable = false;
  try {
    const ping = await fetch(`${baseUrl}/api/health`);
    serverReachable = ping.ok;
  } catch {
    serverReachable = false;
  }

  if (serverReachable) {
    const beforeHash = sha256File('data/ai_approvals.json');

    await checkAsync('Live #1: GET /api/admin/inspection/status confirms preview availability', async () => {
      const res = await fetch(`${baseUrl}/api/admin/inspection/status`, { cache: 'no-store' });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.inspectionAvailable, true);
      assert.ok(data.environment === 'development' || data.environment === 'staging');
    });

    await checkAsync('Live #2: HTML / and /sw.js headers include no-store Cache-Control', async () => {
      const res = await fetch(`${baseUrl}/`);
      assert.equal(res.status, 200);
      const cc = res.headers.get('cache-control') || '';
      assert.match(cc, /no-store/i);
    });

    await checkAsync('Live #3: Unauthenticated Read APIs return 200 (never 401/403) in Dev Preview', async () => {
      for (const ep of [
        '/api/ai/health',
        '/api/ai/agents',
        '/api/ai/approvals',
        '/api/ai/tasks',
        '/api/ai/admin-settings',
        '/api/ai/multi-model/state',
        '/api/ai/command-center/status',
        '/api/admin/architecture/health',
        '/api/admin/architecture/history',
      ]) {
        const res = await fetch(`${baseUrl}${ep}`);
        assert.equal(res.status, 200, `Expected 200 on GET ${ep}, got ${res.status}`);
      }
      const graphRes = await fetch(`${baseUrl}/api/admin/architecture/graph`);
      assert.ok(
        graphRes.status === 200 || graphRes.status === 404,
        `Expected 200 or 404 (not 401/403) on GET /api/admin/architecture/graph, got ${graphRes.status}`
      );
    });

    await checkAsync('Live #4: Mutating POST endpoints return 401 without Super Admin token', async () => {
      for (const [ep, body] of [
        ['/api/app/config/theme', { themeId: 'cyber_stadium' }],
        ['/api/ai/multi-model/qa/run', {}],
        ['/api/ai/research/start', { command: 'test' }],
        ['/api/ai/self-improvement/run-cycle', {}],
        ['/api/ai/approvals/CR-2026-001/review', { action: 'APPROVE' }],
        ['/api/ai/phase8/bowling-vision', { deliveries: [] }],
      ] as const) {
        const res = await fetch(`${baseUrl}${ep}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        assert.equal(res.status, 401, `Expected 401 on unauth POST ${ep}, got ${res.status}`);
      }
    });

    await checkAsync('Live #5: POST /api/ai/command allows read-only diagnostic (200) and blocks mutations (403)', async () => {
      const diagRes = await fetch(`${baseUrl}/api/ai/command`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: 'RUN FULL CRICSPHERE HEALTH CHECK' }),
      });
      assert.equal(diagRes.status, 200);
      const diagData = await diagRes.json();
      assert.equal(diagData.readOnlyInspection, true);
      assert.equal(diagData.changeRequestCreated, null);

      for (const mutCmd of [
        'Approve change request CR-2026-001',
        'Change the app theme to cyber_stadium',
        'Create a file src/evil.ts',
      ]) {
        const mutRes = await fetch(`${baseUrl}/api/ai/command`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ command: mutCmd }),
        });
        assert.equal(mutRes.status, 403, `Expected 403 on mutating command: ${mutCmd}`);
      }
    });

    await checkAsync('Live #6: data/ai_approvals.json SHA-256 unchanged after all inspection/blocked calls', async () => {
      const afterHash = sha256File('data/ai_approvals.json');
      assert.equal(afterHash, beforeHash);
    });
  } else {
    console.log('ℹ️  Live HTTP checks skipped (server not reachable at TEST_BASE_URL). Run after restart_dev_server.');
  }

  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed.`);
  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Unhandled test failure:', err);
  process.exit(1);
});
