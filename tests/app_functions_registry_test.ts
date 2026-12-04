import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  addCustomAppFunction,
  computeFunctionsSummary,
  loadAppFunctionsRegistry,
  reorderAppFunction,
  resetAppFunctionsRegistry,
  restoreAppFunction,
  softDeleteAppFunction,
  updateAppFunctionStatus,
} from '../serverAppFunctionsService';

const REGISTRY_PATH = path.join(process.cwd(), 'data', 'app_functions_registry.json');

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

try {
  // Start tests from a clean default state
  resetAppFunctionsRegistry();

  runTest('Case 1: Loads 17 built-in CricSphere functions in contiguous sequential order', () => {
    const state = loadAppFunctionsRegistry();
    assert.equal(state.functions.length, 17);
    state.functions.forEach((fn, index) => {
      assert.equal(fn.order, index + 1, `Expected order ${index + 1} for ${fn.id}`);
      assert.equal(fn.status, 'ACTIVE');
    });
    const summary = computeFunctionsSummary(state.functions);
    assert.deepEqual(summary, { total: 17, active: 17, disabled: 0, deleted: 0 });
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
    assert.deepEqual(summary, { total: 17, active: 17, disabled: 0, deleted: 0 });
  });
} finally {
  if (hadPreviousFile && previousContent !== null) {
    fs.writeFileSync(REGISTRY_PATH, previousContent, 'utf-8');
  } else if (!hadPreviousFile && fs.existsSync(REGISTRY_PATH)) {
    fs.unlinkSync(REGISTRY_PATH);
  }
}

console.log(`\nApp Functions Registry Tests: ${passed} passed, ${failed} failed.`);
if (failed > 0) {
  process.exit(1);
}
