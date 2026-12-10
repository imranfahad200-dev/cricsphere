import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  addCustomAppFunction,
  buildFunctionVerificationProof,
  checkAppFunctionRuntimeAccess,
  computeFunctionsSummary,
  createSignedAdminFunctionsToken,
  getPermanentlyDeletedMetadata,
  loadAppFunctionsRegistry,
  LOCKS_FILE,
  reconcileAdminFunctionsFromSignedToken,
  reorderAppFunction,
  resetAppFunctionsOrderPreservingStatuses,
  resetAppFunctionsRegistry,
  resolveFunctionIdForApiRequest,
  restoreAppFunction,
  softDeleteAppFunction,
  TMP_LOCKS_FILE,
  updateAppFunctionStatus,
} from '../serverAppFunctionsService';
import {
  canAccessAiCommand,
  canAccessAppFunctionsControl,
  canAccessBroadcast,
  canAccessFunctionTarget,
  canAccessSecurityCenter,
  canManageThemes,
} from '../src/utils/rbac';
import type { UserAccount } from '../src/types';

const REGISTRY_PATH = path.join(process.cwd(), 'data', 'app_functions_registry.json');
const REGISTRY_BACKUP_PATH = path.join(process.cwd(), 'data', 'app_functions_registry.backup.json');

let passed = 0;
let failed = 0;

function runTest(name: string, fn: () => void) {
  try {
    fn();
    console.log(`PASS: ${name}`);
    passed++;
  } catch (err: any) {
    console.error(`FAIL: ${name}`);
    console.error(err?.stack || err);
    failed++;
  }
}

const hadPreviousFile = fs.existsSync(REGISTRY_PATH);
const previousContent = hadPreviousFile ? fs.readFileSync(REGISTRY_PATH, 'utf-8') : null;
const hadPreviousBackup = fs.existsSync(REGISTRY_BACKUP_PATH);
const previousBackupContent = hadPreviousBackup ? fs.readFileSync(REGISTRY_BACKUP_PATH, 'utf-8') : null;
const hadPreviousLocks = fs.existsSync(LOCKS_FILE);
const previousLocksContent = hadPreviousLocks ? fs.readFileSync(LOCKS_FILE, 'utf-8') : null;
const hadPreviousTmpLocks = fs.existsSync(TMP_LOCKS_FILE);
const previousTmpLocksContent = hadPreviousTmpLocks ? fs.readFileSync(TMP_LOCKS_FILE, 'utf-8') : null;

try {
  // Start tests from a clean default state
  resetAppFunctionsRegistry();

  runTest('Case 1: Loads 17 built-in CricSphere functions in contiguous sequential order', () => {
    const state = loadAppFunctionsRegistry();
    assert.equal(state.functions.length, 17);
    state.functions.forEach((fn, index) => {
      assert.equal(fn.order, index + 1, `Expected order ${index + 1} for ${fn.id}`);
      assert.equal(fn.status, 'ACTIVE');
      assert.ok(fn.probeEndpoint, `Expected probeEndpoint for ${fn.id}`);
    });
    const summary = computeFunctionsSummary(state.functions);
    assert.deepEqual(summary, {
      total: 17,
      active: 17,
      disabled: 0,
      deleted: 0,
      adminOnly: 5,
      generalUsers: 12,
    });
  });

  runTest('Case 2: Temporarily disables a function with reason and re-enables cleanly', () => {
    const res1 = updateAppFunctionStatus({
      id: 'fn_live_advertising',
      status: 'DISABLED',
      actor: 'Test Admin',
      reason: 'Scheduled ad inventory refresh',
    });
    assert.equal(res1.success, true);
    assert.equal(res1.updated?.status, 'DISABLED');
    assert.equal(res1.updated?.disabledReason, 'Scheduled ad inventory refresh');
    assert.equal(res1.verification?.persistedStatus, 'DISABLED');
    assert.equal(res1.verification?.probeHttpStatus, 423);
    assert.equal(res1.verification?.backendBlocked, true);

    const summaryPaused = computeFunctionsSummary(res1.state.functions);
    assert.equal(summaryPaused.disabled, 1);
    assert.equal(summaryPaused.active, 16);

    const res2 = updateAppFunctionStatus({
      id: 'fn_live_advertising',
      status: 'ACTIVE',
      actor: 'Test Admin',
    });
    assert.equal(res2.success, true);
    assert.equal(res2.updated?.status, 'ACTIVE');
    assert.equal(res2.updated?.disabledReason, undefined);
    assert.equal(res2.verification?.persistedStatus, 'ACTIVE');
    assert.equal(res2.verification?.probeHttpStatus, 200);
    assert.equal(res2.verification?.backendBlocked, false);
  });

  runTest('Case 3: Prevents App Functions Dashboard from disabling itself', () => {
    const res = updateAppFunctionStatus({
      id: 'fn_app_functions',
      status: 'DISABLED',
      actor: 'Test Admin',
    });
    assert.equal(res.success, false);
    assert.ok(res.error && res.error.includes('cannot disable itself'));
  });

  runTest('Case 4: Soft deletes and restores a module while blocking status toggles while deleted', () => {
    const delRes = softDeleteAppFunction({
      id: 'fn_ai_coach',
      actor: 'Test Admin',
      permanent: false,
    });
    assert.equal(delRes.success, true);
    assert.equal(delRes.verification?.persistedStatus, 'DELETED');
    assert.equal(delRes.verification?.probeHttpStatus, 410);
    assert.equal(delRes.verification?.backendBlocked, true);

    const deletedSummary = computeFunctionsSummary(delRes.state.functions);
    assert.equal(deletedSummary.deleted, 1);
    assert.equal(deletedSummary.active, 16);

    const toggleWhileDeleted = updateAppFunctionStatus({
      id: 'fn_ai_coach',
      status: 'DISABLED',
      actor: 'Test Admin',
    });
    assert.equal(toggleWhileDeleted.success, false);
    assert.ok(toggleWhileDeleted.error && toggleWhileDeleted.error.includes('restored'));

    const restoreRes = restoreAppFunction({
      id: 'fn_ai_coach',
      actor: 'Test Admin',
    });
    assert.equal(restoreRes.success, true);
    assert.equal(restoreRes.restored?.status, 'ACTIVE');
    assert.equal(restoreRes.verification?.probeHttpStatus, 200);
  });

  runTest('Case 5: Blocks soft delete and permanent delete for protected core modules', () => {
    const secDel = softDeleteAppFunction({
      id: 'fn_security_center',
      actor: 'Test Admin',
      permanent: false,
    });
    assert.equal(secDel.success, false);
    assert.ok(secDel.error && secDel.error.includes('protected core'));

    const appFnPermDel = softDeleteAppFunction({
      id: 'fn_app_functions',
      actor: 'Test Admin',
      permanent: true,
    });
    assert.equal(appFnPermDel.success, false);
    assert.ok(appFnPermDel.error && appFnPermDel.error.includes('protected core'));
  });

  runTest('Case 6: Reorders functions UP and DOWN while keeping sequential numbering', () => {
    const upRes = reorderAppFunction({ id: 'fn_tournaments', direction: 'UP' });
    assert.equal(upRes.success, true);
    const tournamentsAfterUp = upRes.state.functions.find((f) => f.id === 'fn_tournaments');
    assert.equal(tournamentsAfterUp?.order, 3);

    const downRes = reorderAppFunction({ id: 'fn_tournaments', direction: 'DOWN' });
    assert.equal(downRes.success, true);
    const tournamentsAfterDown = downRes.state.functions.find((f) => f.id === 'fn_tournaments');
    assert.equal(tournamentsAfterDown?.order, 4);
  });

  runTest('Case 7: Adds and permanently deletes a custom function with input validation', () => {
    const invalidName = addCustomAppFunction({
      name: 'A',
      description: 'Valid description',
      category: 'MATCH_SCORING',
    });
    assert.equal(invalidName.success, false);

    const createdRes = addCustomAppFunction({
      name: 'Ground Pitch Reservation',
      nameUrdu: 'گراؤنڈ اور پچ بکنگ',
      description: 'Reserve academy turf pitches and practice nets.',
      category: 'ACADEMY_COACHING',
    });
    assert.equal(createdRes.success, true);
    assert.ok(createdRes.created?.id.startsWith('fn_custom_'));
    assert.equal(createdRes.created?.order, 18);

    const permDel = softDeleteAppFunction({
      id: createdRes.created!.id,
      actor: 'Test Admin',
      permanent: true,
    });
    assert.equal(permDel.success, true);
    assert.equal(permDel.state.functions.length, 17);
  });

  runTest('Case 8: Reset restores default 17 functions in clean active order', () => {
    updateAppFunctionStatus({ id: 'fn_broadcast_center', status: 'DISABLED', actor: 'Test Admin' });
    const resetState = resetAppFunctionsRegistry();
    assert.equal(resetState.functions.length, 17);
    const summary = computeFunctionsSummary(resetState.functions);
    assert.deepEqual(summary, {
      total: 17,
      active: 17,
      disabled: 0,
      deleted: 0,
      adminOnly: 5,
      generalUsers: 12,
    });
  });

  runTest('Case 9: Resolves API routes accurately while exempting core health, auth, and control routes', () => {
    assert.equal(resolveFunctionIdForApiRequest('GET', '/api/tournaments'), 'fn_tournaments');
    assert.equal(resolveFunctionIdForApiRequest('POST', '/api/matches/m_1/deliveries'), 'fn_live_match');
    assert.equal(resolveFunctionIdForApiRequest('GET', '/api/matches'), 'fn_matches_center');
    assert.equal(resolveFunctionIdForApiRequest('GET', '/api/boards'), 'fn_cricket_boards');
    assert.equal(resolveFunctionIdForApiRequest('POST', '/api/ai/coach-assist'), 'fn_ai_coach');
    assert.equal(resolveFunctionIdForApiRequest('GET', '/api/ai/robots'), 'fn_ai_command_center');
    assert.equal(resolveFunctionIdForApiRequest('GET', '/api/ads/inventory'), 'fn_live_advertising');
    assert.equal(resolveFunctionIdForApiRequest('GET', '/api/payment/plans'), 'fn_payments_billing');
    assert.equal(resolveFunctionIdForApiRequest('GET', '/api/health'), null);
    assert.equal(resolveFunctionIdForApiRequest('POST', '/api/auth/login'), null);
    assert.equal(resolveFunctionIdForApiRequest('PATCH', '/api/app/functions/fn_tournaments/status'), null);
  });

  runTest('Case 10: Enforces HTTP 423 Disabled and HTTP 410 Deleted runtime access blocks', () => {
    resetAppFunctionsRegistry();
    assert.equal(checkAppFunctionRuntimeAccess('fn_tournaments').allowed, true);
    assert.equal(checkAppFunctionRuntimeAccess('fn_tournaments').httpStatus, 200);

    updateAppFunctionStatus({
      id: 'fn_tournaments',
      status: 'DISABLED',
      actor: 'Test Admin',
      reason: 'Maintenance freeze',
    });
    const disabledCheck = checkAppFunctionRuntimeAccess('fn_tournaments');
    assert.equal(disabledCheck.allowed, false);
    assert.equal(disabledCheck.httpStatus, 423);
    assert.equal(disabledCheck.code, 'FUNCTION_DISABLED');

    softDeleteAppFunction({
      id: 'fn_tournaments',
      actor: 'Test Admin',
      permanent: false,
    });
    const deletedCheck = checkAppFunctionRuntimeAccess('fn_tournaments');
    assert.equal(deletedCheck.allowed, false);
    assert.equal(deletedCheck.httpStatus, 410);
    assert.equal(deletedCheck.code, 'FUNCTION_DELETED');

    restoreAppFunction({ id: 'fn_tournaments', actor: 'Test Admin' });
    const restoredProof = buildFunctionVerificationProof('fn_tournaments');
    assert.equal(restoredProof.persistedStatus, 'ACTIVE');
    assert.equal(restoredProof.probeHttpStatus, 200);
    assert.equal(restoredProof.backendBlocked, false);
  });

  runTest('Case 11: Rejects malformed function IDs safely', () => {
    const badStatus = updateAppFunctionStatus({
      id: '../etc/passwd',
      status: 'DISABLED',
      actor: 'Test Admin',
    });
    assert.equal(badStatus.success, false);
    assert.ok(badStatus.error && badStatus.error.includes('Invalid function ID'));
  });

  runTest('Case 12: Enforces General User vs App Admin role separation across views & capabilities', () => {
    const coachUser: UserAccount = {
      id: 'usr_coach_test',
      name: 'Coach Test',
      email: 'coach@cricsphere.test',
      role: 'coach',
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    const boardAdminUser: UserAccount = {
      id: 'usr_board_test',
      name: 'Board Admin',
      email: 'board@cricsphere.test',
      role: 'board_admin',
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    const appAdminUser: UserAccount = {
      id: 'usr_cricsphere_owner',
      name: 'CricSphere Owner',
      email: 'imranfahad200@gmail.com',
      role: 'super_admin',
      isAppAdmin: true,
      appAdminLevel: 'SUPER_APP_ADMIN',
      createdAt: '2026-01-01T00:00:00.000Z',
    };

    // Public Guest (null) & General Coach: allowed public cricket modules, blocked from sensitive admin controls
    for (const actor of [null, coachUser]) {
      assert.equal(canAccessFunctionTarget(actor, 'workspace').allowed, true);
      assert.equal(canAccessFunctionTarget(actor, 'live_match').allowed, true);
      assert.equal(canAccessFunctionTarget(actor, 'tournaments').allowed, true);
      assert.equal(canAccessFunctionTarget(actor, 'advertising').allowed, true);

      assert.equal(canAccessAiCommand(actor), false);
      assert.equal(canAccessAppFunctionsControl(actor), false);
      assert.equal(canManageThemes(actor), false);
      assert.equal(canAccessBroadcast(actor), false);
      assert.equal(canAccessFunctionTarget(actor, 'app_functions').allowed, false);
      assert.equal(canAccessFunctionTarget(actor, 'ai_command_center').allowed, false);
      assert.equal(canAccessFunctionTarget(actor, 'modal:themes').allowed, false);
      assert.equal(canAccessFunctionTarget(actor, 'broadcast_center').allowed, false);
    }

    // Security Center requires authentication, not open to public guests
    assert.equal(canAccessSecurityCenter(null), false);
    assert.equal(canAccessSecurityCenter(coachUser), true);

    // Board admin cannot open App Admin systems (AI Command, Themes, App Functions Control)
    assert.equal(canManageThemes(boardAdminUser), false);
    assert.equal(canAccessAiCommand(boardAdminUser), false);
    assert.equal(canAccessAppFunctionsControl(boardAdminUser), false);

    // Authoritative App Admin has access to all sensitive functions
    assert.equal(canAccessAiCommand(appAdminUser), true);
    assert.equal(canAccessAppFunctionsControl(appAdminUser), true);
    assert.equal(canManageThemes(appAdminUser), true);
    assert.equal(canAccessBroadcast(appAdminUser), true);
    assert.equal(canAccessSecurityCenter(appAdminUser), true);
    assert.equal(canAccessFunctionTarget(appAdminUser, 'app_functions').allowed, true);
    assert.equal(canAccessFunctionTarget(appAdminUser, 'ai_command_center').allowed, true);
    assert.equal(canAccessFunctionTarget(appAdminUser, 'modal:themes').allowed, true);
    assert.equal(canAccessFunctionTarget(appAdminUser, 'broadcast_center').allowed, true);
  });

  runTest('Case 13: Preserves disabled, deleted, reordered, and custom Function Control settings across restart and backup recovery', () => {
    resetAppFunctionsRegistry();

    const paused = updateAppFunctionStatus({
      id: 'fn_live_advertising',
      status: 'DISABLED',
      actor: 'Super Admin',
      reason: 'Persisted Maintenance Window',
    });
    assert.equal(paused.success, true);

    const deleted = softDeleteAppFunction({
      id: 'fn_ai_coach',
      actor: 'Super Admin',
      permanent: false,
    });
    assert.equal(deleted.success, true);

    const reordered = reorderAppFunction({ id: 'fn_tournaments', direction: 'UP' });
    assert.equal(reordered.success, true);

    const customCreated = addCustomAppFunction({
      name: 'Persisted Custom Tool',
      nameUrdu: 'محفوظ کسٹم فنکشن',
      description: 'Must remain saved after app restart or logout.',
      category: 'MATCH_SCORING',
      accessLevel: 'APP_ADMIN_ONLY',
      sensitive: true,
    });
    assert.equal(customCreated.success, true);
    const customId = customCreated.created!.id;

    // Simulate server reload / app restart reading straight from disk
    const reloaded = loadAppFunctionsRegistry();
    assert.equal(reloaded.functions.find((f) => f.id === 'fn_live_advertising')?.status, 'DISABLED');
    assert.equal(reloaded.functions.find((f) => f.id === 'fn_live_advertising')?.disabledReason, 'Persisted Maintenance Window');
    assert.equal(reloaded.functions.find((f) => f.id === 'fn_ai_coach')?.status, 'DELETED');
    assert.equal(reloaded.functions.find((f) => f.id === 'fn_tournaments')?.order, 3);
    const reloadedCustom = reloaded.functions.find((f) => f.id === customId);
    assert.ok(reloadedCustom, 'Expected custom function to persist across restart');
    assert.equal(reloadedCustom?.accessLevel, 'APP_ADMIN_ONLY');
    assert.equal(reloadedCustom?.sensitive, true);

    // Simulate primary registry file corruption & verify automatic recovery from backup
    assert.equal(fs.existsSync(REGISTRY_BACKUP_PATH), true);
    fs.writeFileSync(REGISTRY_PATH, '{ invalid json', 'utf-8');
    const recovered = loadAppFunctionsRegistry();
    assert.equal(recovered.functions.find((f) => f.id === 'fn_live_advertising')?.status, 'DISABLED');
    assert.equal(recovered.functions.find((f) => f.id === 'fn_ai_coach')?.status, 'DELETED');
    assert.ok(recovered.functions.find((f) => f.id === customId));
  });

  runTest('Case 14: Reset Order preserves DISABLED, soft-DELETED, and permanently deleted locks', () => {
    resetAppFunctionsRegistry();
    updateAppFunctionStatus({ id: 'fn_live_advertising', status: 'DISABLED', actor: 'Admin', reason: 'Keep disabled' });
    softDeleteAppFunction({ id: 'fn_ai_coach', actor: 'Admin', permanent: false });
    softDeleteAppFunction({ id: 'fn_broadcast_center', actor: 'Admin', permanent: true });
    reorderAppFunction({ id: 'fn_tournaments', direction: 'UP' });

    const ordered = resetAppFunctionsOrderPreservingStatuses();
    assert.equal(ordered.functions.find((f) => f.id === 'fn_tournaments')?.order, 4);
    assert.equal(ordered.functions.find((f) => f.id === 'fn_live_advertising')?.status, 'DISABLED');
    assert.equal(ordered.functions.find((f) => f.id === 'fn_live_advertising')?.disabledReason, 'Keep disabled');
    assert.equal(ordered.functions.find((f) => f.id === 'fn_ai_coach')?.status, 'DELETED');
    assert.equal(ordered.functions.some((f) => f.id === 'fn_broadcast_center'), false);
    const meta = getPermanentlyDeletedMetadata(ordered);
    assert.ok(meta.permanentlyDeletedIds.includes('fn_broadcast_center'));
    assert.ok(meta.permanentlyDeletedTargets.includes('broadcast_center'));
    assert.equal(checkAppFunctionRuntimeAccess('fn_broadcast_center').httpStatus, 410);
  });

  runTest('Case 15: Lock ledger protects against container seed overwrites back to all-ACTIVE defaults', () => {
    resetAppFunctionsRegistry();
    updateAppFunctionStatus({ id: 'fn_live_advertising', status: 'DISABLED', actor: 'Admin', reason: 'Locked down' });
    softDeleteAppFunction({ id: 'fn_tournaments', actor: 'Admin', permanent: true });

    // Simulate container image reset overwriting primary registry with untouched all-ACTIVE seed (no lastAdminMutationAt)
    const untouchedSeed = {
      version: 1,
      updatedAt: '2026-12-04T15:18:18.234Z',
      functions: loadAppFunctionsRegistry().functions.map((f) => ({ ...f, status: 'ACTIVE' })),
    };
    fs.writeFileSync(REGISTRY_PATH, JSON.stringify(untouchedSeed, null, 2), 'utf-8');
    if (fs.existsSync(REGISTRY_BACKUP_PATH)) fs.unlinkSync(REGISTRY_BACKUP_PATH);

    const healed = loadAppFunctionsRegistry();
    assert.equal(healed.functions.find((f) => f.id === 'fn_live_advertising')?.status, 'DISABLED');
    assert.equal(healed.functions.some((f) => f.id === 'fn_tournaments'), false);
    assert.equal(checkAppFunctionRuntimeAccess('fn_tournaments').httpStatus, 410);
  });

  runTest('Case 16: HMAC-signed admin lock token reconciles full reset and rejects forged or stale tokens', () => {
    resetAppFunctionsRegistry();
    const paused = updateAppFunctionStatus({ id: 'fn_live_advertising', status: 'DISABLED', actor: 'Admin', reason: 'HMAC sealed' });
    const signedToken = createSignedAdminFunctionsToken(paused.state);

    // Tampered token must be rejected
    const badRes = reconcileAdminFunctionsFromSignedToken(signedToken.slice(0, -4) + 'XXXX');
    assert.equal(badRes.success, false);
    assert.equal(badRes.applied, false);

    // Wipe disk back to untouched baked seed with no locks & no mutation timestamp
    const untouchedSeed = {
      version: 1,
      updatedAt: '2026-12-04T15:18:18.234Z',
      functions: resetAppFunctionsRegistry().functions,
    };
    // Remove lastAdminMutationAt & delete locks files to simulate fresh container start
    delete (untouchedSeed as any).lastAdminMutationAt;
    fs.writeFileSync(REGISTRY_PATH, JSON.stringify(untouchedSeed, null, 2), 'utf-8');
    if (fs.existsSync(REGISTRY_BACKUP_PATH)) fs.unlinkSync(REGISTRY_BACKUP_PATH);
    if (fs.existsSync(LOCKS_FILE)) fs.unlinkSync(LOCKS_FILE);
    if (fs.existsSync(TMP_LOCKS_FILE)) fs.unlinkSync(TMP_LOCKS_FILE);

    const reconciled = reconcileAdminFunctionsFromSignedToken(signedToken);
    assert.equal(reconciled.success, true);
    assert.equal(reconciled.applied, true);
    assert.equal(reconciled.state.functions.find((f) => f.id === 'fn_live_advertising')?.status, 'DISABLED');
    assert.equal(reconciled.state.functions.find((f) => f.id === 'fn_live_advertising')?.disabledReason, 'HMAC sealed');
  });
} finally {
  if (hadPreviousFile && previousContent !== null) {
    fs.writeFileSync(REGISTRY_PATH, previousContent, 'utf-8');
  } else if (!hadPreviousFile && fs.existsSync(REGISTRY_PATH)) {
    fs.unlinkSync(REGISTRY_PATH);
  }
  if (hadPreviousBackup && previousBackupContent !== null) {
    fs.writeFileSync(REGISTRY_BACKUP_PATH, previousBackupContent, 'utf-8');
  } else if (!hadPreviousBackup && fs.existsSync(REGISTRY_BACKUP_PATH)) {
    fs.unlinkSync(REGISTRY_BACKUP_PATH);
  }
  if (hadPreviousLocks && previousLocksContent !== null) {
    fs.writeFileSync(LOCKS_FILE, previousLocksContent, 'utf-8');
  } else if (!hadPreviousLocks && fs.existsSync(LOCKS_FILE)) {
    fs.unlinkSync(LOCKS_FILE);
  }
  if (hadPreviousTmpLocks && previousTmpLocksContent !== null) {
    fs.writeFileSync(TMP_LOCKS_FILE, previousTmpLocksContent, 'utf-8');
  } else if (!hadPreviousTmpLocks && fs.existsSync(TMP_LOCKS_FILE)) {
    fs.unlinkSync(TMP_LOCKS_FILE);
  }
}

console.log(`\nApp Functions Registry Tests: ${passed} passed, ${failed} failed.`);
if (failed > 0) {
  process.exit(1);
}
