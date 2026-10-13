/**
 * Video Ingestion & Bowling Vision Foundation QA Suite
 * 
 * Verifies:
 * 1. File format validation & size boundary constraints
 * 2. Quality checklist calculations & honest reporting (automated vs pending manual)
 * 3. Demarcation between real ingested video sessions and synthetic demo sessions
 * 4. Trajectory point & timestamp linkage without fabricated speed or tracking metrics
 * 5. Memory cleanup & lifecycle handling
 */

import {
  videoIngestionService,
  VideoIngestionService,
  ExtractedVideoFrame,
  VideoMetadata,
} from './videoIngestionService';
import { bowlingVisionService } from './bowlingVisionService';
import { DeliveryTargetZone, VideoQualityRating, MultiViewVideoAttachment } from '../types/aiCoachTypes';

export interface QaTestResult {
  id: string;
  name: string;
  passed: boolean;
  message: string;
  durationMs: number;
}

export interface QaSuiteReport {
  suiteName: string;
  totalTests: number;
  passedCount: number;
  failedCount: number;
  timestamp: string;
  results: QaTestResult[];
}

export function runVideoIngestionQaSuite(): QaSuiteReport {
  const results: QaTestResult[] = [];

  function recordTest(id: string, name: string, fn: () => { pass: boolean; message: string }) {
    const t0 = performance.now();
    try {
      const outcome = fn();
      results.push({
        id,
        name,
        passed: outcome.pass,
        message: outcome.message,
        durationMs: Math.round((performance.now() - t0) * 100) / 100,
      });
    } catch (err: any) {
      results.push({
        id,
        name,
        passed: false,
        message: `Exception thrown: ${err.message || String(err)}`,
        durationMs: Math.round((performance.now() - t0) * 100) / 100,
      });
    }
  }

  // TEST 1: Video File Format Validation (Positive cases)
  recordTest('VAL-001', 'Positive Video File Format Validation', () => {
    const validMimes = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-matroska'];
    const validNames = ['delivery_1080p.mp4', 'over_1_ball_2.webm', 'side_angle.mov', 'pitch_cam.mkv'];

    for (let i = 0; i < validMimes.length; i++) {
      const mockFile = {
        name: validNames[i],
        type: validMimes[i],
        size: 25 * 1024 * 1024, // 25MB
      };

      const check = videoIngestionService.validateFileFormatAndSize(mockFile);
      if (!check.isValid) {
        return { pass: false, message: `Failed on valid format: ${validNames[i]} - ${check.errors.join(', ')}` };
      }
    }

    return { pass: true, message: 'All valid formats (MP4, WebM, MOV, MKV) successfully accepted.' };
  });

  // TEST 2: Video File Validation (Negative cases: invalid format, oversized file)
  recordTest('VAL-002', 'Negative Video File Validation (Audio, Image, Oversized)', () => {
    const invalidFiles = [
      { name: 'scorecard.pdf', type: 'application/pdf', size: 1024 * 1024 },
      { name: 'commentary.mp3', type: 'audio/mp3', size: 5 * 1024 * 1024 },
      { name: 'stadium.jpg', type: 'image/jpeg', size: 2 * 1024 * 1024 },
      { name: 'oversized_footage.mp4', type: 'video/mp4', size: 300 * 1024 * 1024 }, // 300MB exceeds 200MB limit
    ];

    for (const f of invalidFiles) {
      const check = videoIngestionService.validateFileFormatAndSize(f);
      if (check.isValid) {
        return { pass: false, message: `Unexpectedly accepted invalid file: ${f.name} (${f.type}, ${f.size} bytes)` };
      }
    }

    return { pass: true, message: 'Non-video formats and oversized files (>200MB) correctly rejected.' };
  });

  // TEST 3: Honest Quality Gate Assessment - Automated vs Pending Manual Items
  recordTest('QG-001', 'Honest Quality Gate Checklist Structure', () => {
    const mockMetadata: VideoMetadata = {
      durationSec: 4.2,
      width: 1920,
      height: 1080,
      aspectRatio: 16 / 9,
      resolutionLabel: '1080p FHD',
      estimatedFps: 60,
      fileSizeBytes: 18 * 1024 * 1024,
      fileSizeMb: 18,
      mimeType: 'video/mp4',
      fileName: 'bowler_spell_01.mp4',
    };

    const mockFrames: ExtractedVideoFrame[] = [
      {
        frameIndex: 0,
        timestampSec: 0.0,
        dataUrl: 'data:image/jpeg;base64,mock0',
        width: 1920,
        height: 1080,
        meanLuminance: 145,
        blurVariance: 85,
      },
      {
        frameIndex: 1,
        timestampSec: 1.5,
        dataUrl: 'data:image/jpeg;base64,mock1',
        width: 1920,
        height: 1080,
        meanLuminance: 142,
        blurVariance: 80,
      },
    ];

    const quality = videoIngestionService.evaluateRealFrameQuality(mockMetadata, mockFrames, 'SIDE_ON');

    if (!quality.checklist.automatedVerificationItems || quality.checklist.automatedVerificationItems.length === 0) {
      return { pass: false, message: 'Missing automated verification items on quality checklist.' };
    }

    if (!quality.checklist.pendingManualVerification || quality.checklist.pendingManualVerification.length === 0) {
      return { pass: false, message: 'Missing pending manual verification items on quality checklist.' };
    }

    if (quality.checklist.ballVisibility !== false) {
      return { pass: false, message: 'ballVisibility must be false pending real automated ball tracking model integration.' };
    }

    return {
      pass: true,
      message: `Quality rating: ${quality.rating}. Automated items: ${quality.checklist.automatedVerificationItems.length}, Pending manual: ${quality.checklist.pendingManualVerification.length}.`,
    };
  });

  // TEST 4: Real Delivery Session Creation - Integrity & Honest Contracts
  recordTest('SES-001', 'Real Delivery Session Creation Data Contract Integrity', () => {
    const mockMetadata: VideoMetadata = {
      durationSec: 3.5,
      width: 1920,
      height: 1080,
      aspectRatio: 16 / 9,
      resolutionLabel: '1080p FHD',
      estimatedFps: 60,
      fileSizeBytes: 12 * 1024 * 1024,
      fileSizeMb: 12,
      mimeType: 'video/mp4',
      fileName: 'jasprit_inswinger.mp4',
    };

    const mockFrames: ExtractedVideoFrame[] = [
      { frameIndex: 0, timestampSec: 0.0, dataUrl: 'data:image/jpeg;base64,f0', width: 1920, height: 1080, meanLuminance: 130, blurVariance: 75 },
      { frameIndex: 1, timestampSec: 0.8, dataUrl: 'data:image/jpeg;base64,f1', width: 1920, height: 1080, meanLuminance: 132, blurVariance: 72 },
      { frameIndex: 2, timestampSec: 1.6, dataUrl: 'data:image/jpeg;base64,f2', width: 1920, height: 1080, meanLuminance: 128, blurVariance: 70 },
      { frameIndex: 3, timestampSec: 2.4, dataUrl: 'data:image/jpeg;base64,f3', width: 1920, height: 1080, meanLuminance: 135, blurVariance: 74 },
    ];

    const quality = videoIngestionService.evaluateRealFrameQuality(mockMetadata, mockFrames, 'BOWLER_END');

    const videoResult = {
      metadata: mockMetadata,
      quality,
      frames: mockFrames,
      objectUrl: 'blob:http://localhost:3000/mock-video-uuid',
      cameraAngle: 'BOWLER_END' as const,
    };

    const target: DeliveryTargetZone = {
      id: 'target-yorker-stumps',
      title: 'Stump Yorker Zone',
      line: 'MIDDLE_STUMP',
      length: 'YORKER',
      minMetersFromStumps: 0,
      maxMetersFromStumps: 2.2,
      minLateralOffsetCm: -6,
      maxLateralOffsetCm: 6,
      targetDeliveriesCount: 6,
    };

    const session = bowlingVisionService.createRealDeliverySession(
      'PL-VERIFY-001',
      'Shaheen Afridi',
      videoResult,
      'LEFT_ARM',
      target
    );

    // Verify session demarcations
    if (session.isDemoSession !== false) {
      return { pass: false, message: 'Real session must have isDemoSession === false.' };
    }

    if (!session.sourceVideo || !session.sourceVideo.isRealVideo) {
      return { pass: false, message: 'Session sourceVideo attachment must be present with isRealVideo === true.' };
    }

    const delivery = session.deliveries[0];
    if (!delivery) {
      return { pass: false, message: 'Expected at least 1 ingested delivery record.' };
    }

    if (delivery.isDemoDelivery !== false) {
      return { pass: false, message: 'Ingested delivery must have isDemoDelivery === false.' };
    }

    // Verify speed metric honesty: must NOT fabricate speed without tracking/radar
    if (delivery.estimatedSpeedKmph !== undefined) {
      return { pass: false, message: 'estimatedSpeedKmph must be undefined when radar/trajectory tracking is uncalibrated.' };
    }

    if (delivery.speedConfidence !== 'NOT_RELIABLY_AVAILABLE') {
      return { pass: false, message: `speedConfidence must be 'NOT_RELIABLY_AVAILABLE', got: ${delivery.speedConfidence}` };
    }

    // Verify trajectory points link to actual extracted frame timestamps
    if (delivery.trajectoryPoints.length !== mockFrames.length) {
      return { pass: false, message: `Trajectory point count (${delivery.trajectoryPoints.length}) does not match frame count (${mockFrames.length}).` };
    }

    for (let i = 0; i < mockFrames.length; i++) {
      if (delivery.trajectoryPoints[i].timeSec !== mockFrames[i].timestampSec) {
        return { pass: false, message: `Timestamp mismatch at index ${i}: point=${delivery.trajectoryPoints[i].timeSec}, frame=${mockFrames[i].timestampSec}` };
      }
    }

    return {
      pass: true,
      message: `Real session successfully created with ${session.deliveries.length} delivery, linked to ${mockFrames.length} real frame timestamps. Honest speed metric preserved.`,
    };
  });

  // TEST 5: Demo Session Demarcation
  recordTest('SES-002', 'Demo Benchmark Session Clearly Marked as DEMO', () => {
    const demoSession = bowlingVisionService.createSampleSession('DEMO-BOWLER-001', 'Mitchell Starc', 'LEFT_ARM');

    if (demoSession.isDemoSession !== true) {
      return { pass: false, message: 'createSampleSession must set isDemoSession === true.' };
    }

    for (const del of demoSession.deliveries) {
      if (del.isDemoDelivery !== true) {
        return { pass: false, message: `Delivery ${del.deliveryId} missing isDemoDelivery === true tag.` };
      }
    }

    if (!demoSession.notes || !demoSession.notes.includes('SIMULATED DEMO BENCHMARK')) {
      return { pass: false, message: 'Demo session notes must clearly state SIMULATED DEMO BENCHMARK.' };
    }

    return { pass: true, message: 'Demo benchmark spell is explicitly flagged as simulated demo across all deliveries and session notes.' };
  });

  // TEST 6: Video Ingestion Memory Management & URL Revocation
  recordTest('MEM-001', 'Object URL Lifecycle & Revocation', () => {
    const testUrl = 'blob:http://localhost:3000/test-cleanup-blob';
    (videoIngestionService as any).activeObjectUrls.add(testUrl);

    if (!(videoIngestionService as any).activeObjectUrls.has(testUrl)) {
      return { pass: false, message: 'Failed to register object URL in active set.' };
    }

    videoIngestionService.revokeUrl(testUrl);
    if ((videoIngestionService as any).activeObjectUrls.has(testUrl)) {
      return { pass: false, message: 'revokeUrl failed to remove URL from active set.' };
    }

    // Test bulk cleanup
    (videoIngestionService as any).activeObjectUrls.add('blob:http://localhost:3000/test-cleanup-2');
    (videoIngestionService as any).activeObjectUrls.add('blob:http://localhost:3000/test-cleanup-3');
    videoIngestionService.cleanup();

    if ((videoIngestionService as any).activeObjectUrls.size !== 0) {
      return { pass: false, message: 'cleanup() failed to clear all active URLs.' };
    }

    return { pass: true, message: 'Object URLs tracked, safely revoked, and bulk cleaned up without memory leakage.' };
  });

  const passedCount = results.filter((r) => r.passed).length;
  const failedCount = results.filter((r) => !r.passed).length;

  return {
    suiteName: 'CricSphere Video Ingestion & Bowling Vision QA Suite',
    totalTests: results.length,
    passedCount,
    failedCount,
    timestamp: new Date().toISOString(),
    results,
  };
}
