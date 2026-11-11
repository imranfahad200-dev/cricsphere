/**
 * CricSphere Master Admin Architecture Control Room
 * Phase B2.2 — Part 2A Test Suite: Storage Foundation & Durable Persistence
 *
 * Verifies 16 required storage foundation scenarios:
 * 1. Valid JSON write/read.
 * 2. Invalid JSON handling (explicit error, never silently returns [] or null).
 * 3. Checksum verification (detects modified payload).
 * 4. Schema-version validation (rejects unsupported versions).
 * 5. Interrupted staging recovery (abandoned staging does not corrupt active state).
 * 6. Failed commit preserves old active snapshot (rollback containment).
 * 7. Atomic commit pointer behavior (single authoritative pointer).
 * 8. Concurrent write conflict (CAS generation token mismatch throws ConcurrencyConflictError).
 * 9. Duplicate commit prevention (idempotent duplicate submission).
 * 10. Path traversal rejection (blocks ../ and malformed snapshot IDs).
 * 11. Secret redaction (scrubs sensitive keys from node metadata).
 * 12. Corrupted snapshot rejection (rejects missing required arrays/fields).
 * 13. Last known-good snapshot preservation (non-destructive recovery on corruption).
 * 14. Temporary-file cleanup (purges stale staging files).
 * 15. Storage backend unavailable (explicit StorageUnavailableError).
 * 16. Unsupported durable storage configuration (explicit isDurable() === false on container-local disk).
 *
 * SAFETY INVARIANTS:
 * - Uses isolated temporary directory in /tmp/.
 * - Never modifies production data in data/ or data/ai_approvals.json.
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  ArchitectureStorageManager,
  LocalContainerStorageDriver,
  ArchitectureStorageError,
  ChecksumMismatchError,
  SchemaVersionMismatchError,
  SnapshotCorruptionError,
  ConcurrencyConflictError,
  PathTraversalSecurityError,
  StorageUnavailableError,
  redactSensitiveMetadata,
  validateSnapshotId,
  computeCanonicalSha256,
} from '../serverArchitectureStorage';
import { ArchitectureGraph } from '../serverArchitectureScanner';

const TEST_BASE_DIR = path.join('/tmp', `cricsphere_storage_test_${process.pid}_${Date.now()}`);

interface TestReport {
  scenarioNumber: number;
  scenarioName: string;
  passed: boolean;
  details?: any;
}

const testResults: TestReport[] = [];

function recordTest(scenarioNumber: number, scenarioName: string, passed: boolean, details?: any) {
  testResults.push({ scenarioNumber, scenarioName, passed, details });
  if (passed) {
    console.log(`✅ [PASS] Scenario ${scenarioNumber}: ${scenarioName}`);
  } else {
    console.error(`❌ [FAIL] Scenario ${scenarioNumber}: ${scenarioName}`, details ? JSON.stringify(details, null, 2) : '');
  }
}

function createSampleGraph(nodeCount = 3, edgeCount = 2): ArchitectureGraph {
  const nodes: any[] = [];
  for (let i = 1; i <= nodeCount; i++) {
    nodes.push({
      id: `fn:src/sample.ts:sampleFunction${i}:10`,
      name: `sampleFunction${i}`,
      label: `sampleFunction${i}()`,
      type: 'FUNCTION',
      subsystemId: 'MOD-01',
      filePath: 'src/sample.ts',
      lineStart: 10 * i,
      lineEnd: 10 * i + 5,
      isAsync: false,
      visibility: 'exported',
      verificationStatus: 'STATICALLY_CONFIRMED',
      metadata: {
        tested: true,
        secretApiKey: i === 1 ? 'SECRET_API_KEY_12345' : undefined,
      },
    });
  }

  const edges: any[] = [];
  for (let i = 1; i <= edgeCount; i++) {
    edges.push({
      id: `edge:${nodes[0].id}->CALLS->${nodes[Math.min(i, nodes.length - 1)].id}`,
      source: nodes[0].id,
      target: nodes[Math.min(i, nodes.length - 1)].id,
      type: 'CALLS',
      verificationLevel: 'STATICALLY_CONFIRMED',
    });
  }

  return {
    nodes,
    edges,
    unresolvedRelationships: [],
    fileHashes: {
      'src/sample.ts': 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    },
    metrics: {
      totalFilesParsed: 1,
      totalFilesSkipped: 0,
      totalNodes: nodes.length,
      totalEdges: edges.length,
      totalCallExpressions: edges.length,
      resolvedCalls: edges.length,
      unresolvedCalls: 0,
      ambiguousCalls: 0,
      inferredRelationships: 0,
      nodeTypeBreakdown: { FUNCTION: nodes.length },
      edgeTypeBreakdown: { CALLS: edges.length },
      subsystemBreakdown: { 'MOD-01': { nodes: nodes.length, edges: edges.length } },
      scanDurationMs: 15,
      scannedAt: new Date().toISOString(),
      parseErrors: [],
      resolutionErrors: [],
    },
  };
}

async function runTestSuite() {
  console.log('================================================================');
  console.log('CRICSPHERE MASTER ADMIN ARCHITECTURE CONTROL ROOM');
  console.log('PHASE B2.2 — PART 2A: STORAGE FOUNDATION TEST SUITE');
  console.log('================================================================');
  console.log(`Isolated test directory: ${TEST_BASE_DIR}\n`);

  if (!fs.existsSync(TEST_BASE_DIR)) {
    fs.mkdirSync(TEST_BASE_DIR, { recursive: true });
  }

  try {
    const driver = new LocalContainerStorageDriver(TEST_BASE_DIR);
    const storageManager = new ArchitectureStorageManager(driver);

    // ------------------------------------------------------------------------
    // Scenario 1: Valid JSON write/read
    // ------------------------------------------------------------------------
    const graph1 = createSampleGraph(5, 4);
    const commitResult1 = await storageManager.commitSnapshot(graph1, { trigger: 'TEST_INIT' });
    const loadedSnapshot1 = await storageManager.loadCurrentSnapshot();

    const sc1Passed = Boolean(
      commitResult1.committed &&
      commitResult1.sequence === 1 &&
      loadedSnapshot1 &&
      loadedSnapshot1.versionId === commitResult1.versionId &&
      loadedSnapshot1.nodesCount === 5 &&
      loadedSnapshot1.edgesCount === 4
    );
    recordTest(1, 'Valid JSON snapshot atomic write and read', sc1Passed, {
      versionId: commitResult1.versionId,
      nodesCount: loadedSnapshot1?.nodesCount,
    });

    // ------------------------------------------------------------------------
    // Scenario 2: Invalid JSON handling (explicit error, never returns null or [])
    // ------------------------------------------------------------------------
    let sc2Passed = false;
    try {
      storageManager.parseAndValidateSnapshot('{ corrupted json syntax... [');
    } catch (err: any) {
      sc2Passed = err instanceof SnapshotCorruptionError && err.code === 'SNAPSHOT_CORRUPTION';
    }
    recordTest(2, 'Invalid JSON throws explicit SnapshotCorruptionError (never silently returns [] or null)', sc2Passed);

    // ------------------------------------------------------------------------
    // Scenario 3: Checksum verification
    // ------------------------------------------------------------------------
    let sc3Passed = false;
    try {
      const validPayload = JSON.stringify(loadedSnapshot1);
      const forgedExpectedHash = '0000000000000000000000000000000000000000000000000000000000000000';
      storageManager.parseAndValidateSnapshot(validPayload, forgedExpectedHash);
    } catch (err: any) {
      sc3Passed = err instanceof ChecksumMismatchError && err.code === 'CHECKSUM_MISMATCH';
    }
    recordTest(3, 'Checksum verification detects payload tampering and throws ChecksumMismatchError', sc3Passed);

    // ------------------------------------------------------------------------
    // Scenario 4: Schema-version validation
    // ------------------------------------------------------------------------
    let sc4Passed = false;
    try {
      const incompatiblePayload = JSON.stringify({
        ...loadedSnapshot1,
        schemaVersion: '999.0.0',
      });
      storageManager.parseAndValidateSnapshot(incompatiblePayload);
    } catch (err: any) {
      sc4Passed = err instanceof SchemaVersionMismatchError && err.code === 'SCHEMA_VERSION_MISMATCH';
    }
    recordTest(4, 'Schema version mismatch throws SchemaVersionMismatchError', sc4Passed);

    // ------------------------------------------------------------------------
    // Scenario 5: Interrupted staging recovery
    // ------------------------------------------------------------------------
    // Simulate an abandoned staging file written mid-scan
    const abandonedStagingId = `staging-interrupted-scan-${Date.now()}`;
    await driver.writeStagingSnapshot(abandonedStagingId, JSON.stringify({ incomplete: true }));
    // Verify that active pointer remains completely unaffected
    const activePointerAfterInterruption = await driver.readPointer();
    const sc5Passed = Boolean(
      activePointerAfterInterruption &&
      activePointerAfterInterruption.activeVersionId === commitResult1.versionId
    );
    recordTest(5, 'Interrupted staging file does not alter or corrupt active committed pointer', sc5Passed);

    // ------------------------------------------------------------------------
    // Scenario 6: Failed commit preserves old active snapshot
    // ------------------------------------------------------------------------
    let sc6Passed = false;
    const faultyDriver = new LocalContainerStorageDriver(TEST_BASE_DIR);
    // Overwrite pointer with an invalid staging reference to simulate commit failure
    try {
      const invalidPointer: any = {
        schemaVersion: '1.0.0',
        activeVersionId: 'graph-v9999-invalid',
        sequence: 999,
        graphSha256: 'deadbeef',
        parentVersionId: commitResult1.versionId,
        committedAt: new Date().toISOString(),
        generationToken: 'gen-invalid',
        previousKnownGoodVersionId: null,
      };
      await driver.commitSnapshot('graph-v9999-invalid', 'non-existent-staging-file', invalidPointer, null);
    } catch (err: any) {
      // The commit must fail
      const currentPointer = await driver.readPointer();
      sc6Passed = Boolean(
        currentPointer && currentPointer.activeVersionId === commitResult1.versionId
      );
    }
    recordTest(6, 'Failed commit aborts cleanly and preserves previous active snapshot', sc6Passed);

    // ------------------------------------------------------------------------
    // Scenario 7: Atomic commit pointer behavior
    // ------------------------------------------------------------------------
    // Commit a second valid snapshot to verify pointer sequence increment
    const graph2 = createSampleGraph(7, 6);
    const commitResult2 = await storageManager.commitSnapshot(graph2, { trigger: 'TEST_UPDATE' });
    const pointer2 = await driver.readPointer();

    const sc7Passed = Boolean(
      commitResult2.committed &&
      commitResult2.sequence === 2 &&
      commitResult2.parentVersionId === commitResult1.versionId &&
      pointer2 &&
      pointer2.activeVersionId === commitResult2.versionId &&
      pointer2.previousKnownGoodVersionId === commitResult1.versionId &&
      pointer2.generationToken.startsWith('gen-')
    );
    recordTest(7, 'Atomic commit pointer transitions sequence monotonically and links parentVersionId', sc7Passed, {
      sequence: pointer2?.sequence,
      parent: pointer2?.parentVersionId,
      previousKnownGood: pointer2?.previousKnownGoodVersionId,
    });

    // ------------------------------------------------------------------------
    // Scenario 8: Concurrent write conflict (CAS generation token check)
    // ------------------------------------------------------------------------
    let sc8Passed = false;
    try {
      // Intentionally simulate an outdated client attempting to commit with stale generation token
      const staleGenerationToken = 'stale-token-from-previous-turn';
      const fakeNewPointer: any = {
        schemaVersion: '1.0.0',
        activeVersionId: 'graph-v0003-a1b2c3d4',
        sequence: 3,
        graphSha256: 'abc',
        parentVersionId: commitResult2.versionId,
        committedAt: new Date().toISOString(),
        generationToken: 'gen-new',
        previousKnownGoodVersionId: commitResult2.versionId,
      };
      // Staging snapshot first
      await driver.writeStagingSnapshot('staging-conflict', JSON.stringify({ mock: true }));
      await driver.commitSnapshot('graph-v0003-a1b2c3d4', 'staging-conflict', fakeNewPointer, staleGenerationToken);
    } catch (err: any) {
      sc8Passed = err instanceof ConcurrencyConflictError && err.code === 'CONCURRENCY_CONFLICT';
    }
    recordTest(8, 'Concurrent write conflict detected via generation token mismatch (throws ConcurrencyConflictError)', sc8Passed);

    // ------------------------------------------------------------------------
    // Scenario 9: Duplicate commit prevention (idempotent commit)
    // ------------------------------------------------------------------------
    // Submitting identical graph with same content
    const duplicateResult = await storageManager.commitSnapshot(graph2);
    const sc9Passed = Boolean(
      duplicateResult.committed &&
      duplicateResult.versionId === commitResult2.versionId &&
      duplicateResult.sequence === commitResult2.sequence
    );
    recordTest(9, 'Duplicate commit with identical content hash returns existing version idempotently', sc9Passed);

    // ------------------------------------------------------------------------
    // Scenario 10: Path traversal rejection
    // ------------------------------------------------------------------------
    let sc10Passed1 = false;
    let sc10Passed2 = false;
    try {
      validateSnapshotId('../../etc/passwd');
    } catch (err: any) {
      sc10Passed1 = err instanceof PathTraversalSecurityError;
    }
    try {
      validateSnapshotId('graph-v0001-abc../escape');
    } catch (err: any) {
      sc10Passed2 = err instanceof PathTraversalSecurityError;
    }
    recordTest(10, 'Path traversal sequences (../, /etc) in snapshot version IDs rejected with PathTraversalSecurityError', sc10Passed1 && sc10Passed2);

    // ------------------------------------------------------------------------
    // Scenario 11: Secret redaction
    // ------------------------------------------------------------------------
    const dirtyMetadata = {
      apiKey: 'sk-ant-api03-12345',
      userPassword: 'plaintext-password',
      bearerToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9',
      safeProperty: 'public_value',
      nested: {
        clientSecret: 'secret_value_xyz',
        allowedCount: 42,
      },
    };
    const { sanitized, redactedCount } = redactSensitiveMetadata(dirtyMetadata);
    const sc11Passed = Boolean(
      redactedCount === 4 &&
      sanitized.apiKey === '[REDACTED_SECRET]' &&
      sanitized.userPassword === '[REDACTED_SECRET]' &&
      sanitized.bearerToken === '[REDACTED_SECRET]' &&
      sanitized.nested.clientSecret === '[REDACTED_SECRET]' &&
      sanitized.safeProperty === 'public_value' &&
      sanitized.nested.allowedCount === 42
    );
    recordTest(11, 'Secret redaction scrubs sensitive keys (apiKey, password, token, secret) from metadata', sc11Passed, { redactedCount });

    // ------------------------------------------------------------------------
    // Scenario 12: Corrupted snapshot rejection
    // ------------------------------------------------------------------------
    let sc12Passed = false;
    try {
      // Payload missing required nodes and edges arrays
      const brokenPayload = JSON.stringify({
        schemaVersion: '1.0.0',
        versionId: 'graph-v0001-test',
        // missing nodes & edges
      });
      storageManager.parseAndValidateSnapshot(brokenPayload);
    } catch (err: any) {
      sc12Passed = err instanceof SnapshotCorruptionError;
    }
    recordTest(12, 'Incomplete snapshot payload missing nodes/edges rejected with SnapshotCorruptionError', sc12Passed);

    // ------------------------------------------------------------------------
    // Scenario 13: Last known-good snapshot preservation (non-destructive recovery)
    // ------------------------------------------------------------------------
    // Intentionally corrupt the active snapshot file on disk
    const activeSnapshotFile = path.join(TEST_BASE_DIR, 'snapshots', `${commitResult2.versionId}.json`);
    fs.writeFileSync(activeSnapshotFile, 'CORRUPTED_RAW_CONTENT_ON_DISK', 'utf8');

    // Attempt to load current snapshot: loader should detect corruption on active file
    // and safely fall back to previousKnownGoodVersionId (which is commitResult1)!
    storageManager.clearCache();
    const recoveredSnapshot = await storageManager.loadCurrentSnapshot();
    const sc13Passed = Boolean(
      recoveredSnapshot &&
      recoveredSnapshot.versionId === commitResult1.versionId &&
      recoveredSnapshot.nodesCount === 5
    );
    recordTest(13, 'Corrupted active snapshot automatically triggers safe fallback to previous known-good snapshot', sc13Passed, {
      corruptedVersion: commitResult2.versionId,
      recoveredVersion: recoveredSnapshot?.versionId,
    });

    // ------------------------------------------------------------------------
    // Scenario 14: Temporary-file cleanup
    // ------------------------------------------------------------------------
    const stagingDir = path.join(TEST_BASE_DIR, 'staging');
    const oldStagingFile = path.join(stagingDir, 'old_staging.json');
    fs.writeFileSync(oldStagingFile, '{"old": true}', 'utf8');
    // Set mtime to 1 hour ago
    const oneHourAgo = (Date.now() - 3600000) / 1000;
    fs.utimesSync(oldStagingFile, oneHourAgo, oneHourAgo);

    const freshStagingFile = path.join(stagingDir, 'fresh_staging.json');
    fs.writeFileSync(freshStagingFile, '{"fresh": true}', 'utf8');

    const cleanedCount = await driver.cleanupStaleStaging(300000); // 5 min max age
    const oldStillExists = fs.existsSync(oldStagingFile);
    const freshStillExists = fs.existsSync(freshStagingFile);

    const sc14Passed = cleanedCount >= 1 && !oldStillExists && freshStillExists;
    recordTest(14, 'Temporary staging cleanup purges stale staging files while retaining fresh ones', sc14Passed, {
      cleanedCount,
      oldStillExists,
      freshStillExists,
    });

    // ------------------------------------------------------------------------
    // Scenario 15: Storage backend unavailable
    // ------------------------------------------------------------------------
    let sc15Passed = false;
    try {
      // Driver pointing to invalid path that cannot be accessed
      const brokenDriver = new LocalContainerStorageDriver('/proc/non_writable_storage_directory_test');
      await brokenDriver.writeStagingSnapshot('test', 'content');
    } catch (err: any) {
      sc15Passed = err instanceof StorageUnavailableError && err.code === 'STORAGE_UNAVAILABLE';
    }
    recordTest(15, 'Inaccessible storage paths throw explicit StorageUnavailableError', sc15Passed);

    // ------------------------------------------------------------------------
    // Scenario 16: Unsupported durable storage configuration (Truthful durability)
    // ------------------------------------------------------------------------
    const health = await storageManager.getHealthStatus();
    const isDurableReported = health.isDurable;
    const backendTypeReported = health.backendType;

    const sc16Passed = isDurableReported === false && backendTypeReported === 'LOCAL_CONTAINER_FILESYSTEM';
    recordTest(16, 'Container filesystem driver truthfully reports isDurable() === false and LOCAL_CONTAINER_FILESYSTEM', sc16Passed, {
      isDurable: isDurableReported,
      backendType: backendTypeReported,
    });

  } finally {
    // Clean up temporary test directory
    try {
      if (fs.existsSync(TEST_BASE_DIR)) {
        fs.rmSync(TEST_BASE_DIR, { recursive: true, force: true });
      }
      console.log(`\nCleaned up isolated test directory: ${TEST_BASE_DIR}`);
    } catch (cleanupErr) {
      console.error('Failed to cleanup test directory:', cleanupErr);
    }
  }

  // --------------------------------------------------------------------------
  // Summary
  // --------------------------------------------------------------------------
  const passedCount = testResults.filter((t) => t.passed).length;
  const failedCount = testResults.filter((t) => !t.passed).length;

  console.log('================================================================');
  console.log(`TEST SUITE RESULTS: ${passedCount} PASSED, ${failedCount} FAILED, TOTAL: ${testResults.length}`);
  console.log('================================================================');

  if (failedCount > 0) {
    process.exit(1);
  }
}

runTestSuite().catch((err) => {
  console.error('Fatal error during storage test execution:', err);
  process.exit(1);
});
