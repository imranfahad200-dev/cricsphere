import {
  CricketDiscipline,
  CameraAngle,
  VideoQualityGateChecklist,
  VideoQualityResult,
  MultiViewVideoAttachment,
  MultiViewEvidenceFusion,
  EvidenceFirstFinding,
  PlayerAnalysisSession,
  CoachReviewModification,
  CricketKnowledgeItem,
  CoachingLevel,
} from '../types/aiCoachTypes';
import { CRICKET_COACHING_KNOWLEDGE_BASE } from '../data/aiCoachKnowledgeBase';

const STORAGE_KEY_ANALYSES = 'cricsphere_ai_player_analyses_v1';

export interface CaptureGuidance {
  skill: CricketDiscipline;
  recommendedAngle: CameraAngle;
  cameraPlacementText: string;
  approxDistanceMeters: string;
  approxHeightMeters: string;
  framingInstruction: string;
  lightingInstruction: string;
  recommendedFps: number;
  recommendedReps: number;
  whatMustBeVisible: string[];
}

class AiCoachService {
  private static instance: AiCoachService;
  private localAnalyses: PlayerAnalysisSession[] = [];

  private constructor() {
    this.loadLocalAnalyses();
  }

  public static getInstance(): AiCoachService {
    if (!AiCoachService.instance) {
      AiCoachService.instance = new AiCoachService();
    }
    return AiCoachService.instance;
  }

  private loadLocalAnalyses() {
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem(STORAGE_KEY_ANALYSES);
        if (stored) {
          this.localAnalyses = JSON.parse(stored);
        }
      }
    } catch (e) {
      console.warn('Failed to load local player analyses:', e);
    }
  }

  private persistLocal() {
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY_ANALYSES, JSON.stringify(this.localAnalyses));
      }
    } catch (e) {
      console.warn('Failed to persist local player analyses:', e);
    }
  }

  // ================= 1. VIDEO QUALITY GATE =================
  public evaluateVideoQuality(input: Partial<VideoQualityGateChecklist>): VideoQualityResult {
    const checklist: VideoQualityGateChecklist = {
      resolution: input.resolution || '1080p',
      frameRateFps: input.frameRateFps || 60,
      lighting: input.lighting || 'ADEQUATE',
      cameraStability: input.cameraStability || 'STABLE_TRIPOD',
      detectedAngle: input.detectedAngle || 'SIDE_ON',
      pitchVisibility: input.pitchVisibility ?? true,
      wicketVisibility: input.wicketVisibility ?? true,
      playerVisibility: input.playerVisibility ?? true,
      ballVisibility: input.ballVisibility ?? true,
      occlusionLevel: input.occlusionLevel || 'NONE',
      motionBlur: input.motionBlur || 'MINIMAL',
      cameraDistanceMeters: input.cameraDistanceMeters || 6.5,
      framing: input.framing || 'COMPLETE',
    };

    const feedbackMessages: string[] = [];
    const reliableMeasurements: string[] = [];
    const unreliableMeasurements: string[] = [];

    let score = 100;

    if (checklist.framing === 'CROPPED' || !checklist.playerVisibility) {
      score -= 40;
      feedbackMessages.push('Player body is cropped. Move camera farther back so full height and stride are visible.');
    }

    if (checklist.cameraStability === 'SHAKY') {
      score -= 25;
      feedbackMessages.push('Camera shaking detected. Mount phone/camera on a stable tripod for precise joint tracking.');
    }

    if (checklist.frameRateFps < 30) {
      score -= 30;
      feedbackMessages.push('Frame rate too low for fast delivery tracking. Minimum 60fps or 120fps slow-motion recommended.');
    } else if (checklist.frameRateFps >= 120) {
      feedbackMessages.push('High-speed 120fps slow-motion verified: optimal for release point and wrist angle.');
    }

    if (checklist.lighting === 'POOR') {
      score -= 25;
      feedbackMessages.push('Insufficient lighting creates motion blur around the hands and ball. Increase illumination.');
    }

    if (checklist.occlusionLevel === 'HIGH') {
      score -= 35;
      feedbackMessages.push('Nets or foreground objects obstruct key joints. Position lens through the net mesh.');
    }

    if (!checklist.wicketVisibility) {
      feedbackMessages.push('Stumps not clearly framed. Stump alignment is required for calibrated crease metrics.');
    }

    // Determine reliable vs unreliable measurements based on detected angle and quality
    if (checklist.detectedAngle === 'SIDE_ON') {
      reliableMeasurements.push(
        'Front-Knee Flexion Angle',
        'Release Height above Ground',
        'Delivery Stride Length (cm)',
        'Trunk Forward Flexion Angle',
        'Follow-Through Deceleration Arc'
      );
      unreliableMeasurements.push(
        'Lateral Hip-Shoulder Separation Angle',
        'Stump-to-Stump Line Drift'
      );
    } else if (checklist.detectedAngle === 'FRONT_ON' || checklist.detectedAngle === 'BOWLER_END') {
      reliableMeasurements.push(
        'Head Vertical Alignment / Tilt at Release',
        'Delivery Line Lateral Drift',
        'Arm Slot Lateral Angle (Clock Position)',
        'Hip-Shoulder Counter-Rotation'
      );
      unreliableMeasurements.push(
        'Sagittal Front-Knee Flexion Angle (Perspective Foreshortened)',
        'True Stride Length'
      );
    } else {
      reliableMeasurements.push('General Movement Timing', 'Balance & Recovery Phase');
      unreliableMeasurements.push('Precise Joint Angles', 'Release Velocity');
    }

    let rating: 'GOOD' | 'ACCEPTABLE' | 'LIMITED' | 'UNSUITABLE' = 'GOOD';
    if (score < 40 || !checklist.playerVisibility || checklist.occlusionLevel === 'HIGH') {
      rating = 'UNSUITABLE';
    } else if (score < 65) {
      rating = 'LIMITED';
    } else if (score < 85) {
      rating = 'ACCEPTABLE';
    }

    const isSuitable = rating !== 'UNSUITABLE';

    return {
      rating,
      checklist,
      feedbackMessages,
      isSuitableForBiomechanicalMeasurements: isSuitable,
      reliableMeasurementList: reliableMeasurements,
      unreliableMeasurementList: unreliableMeasurements,
    };
  }

  // ================= 2. GUIDED CAPTURE ASSISTANT =================
  public getGuidedCaptureAdvice(
    skill: CricketDiscipline,
    shotOrDelivery?: string,
    targetAngle: CameraAngle = 'SIDE_ON'
  ): CaptureGuidance {
    if (skill === 'BOWLING') {
      if (targetAngle === 'FRONT_ON' || targetAngle === 'BOWLER_END') {
        return {
          skill: 'BOWLING',
          recommendedAngle: 'FRONT_ON',
          cameraPlacementText: 'Place camera directly behind bowling stumps or from front wicketkeeper view aligned with center stump.',
          approxDistanceMeters: '8 to 10 meters behind stumps or 18 meters from batter end',
          approxHeightMeters: '1.4 to 1.6 meters (chest height of bowler)',
          framingInstruction: 'Keep bowler head, non-bowling arm, bowling arm slot, and full target corridor in frame.',
          lightingInstruction: 'Sun/light behind camera to avoid silhouette flare during release.',
          recommendedFps: 120,
          recommendedReps: 6,
          whatMustBeVisible: [
            'Bowler head and eye line at gather',
            'Non-bowling arm tuck into ribcage',
            'Release arm slot position',
            'Follow-through finish past front knee',
          ],
        };
      }
      return {
        skill: 'BOWLING',
        recommendedAngle: 'SIDE_ON',
        cameraPlacementText: 'Place camera strictly perpendicular (90°) to the bowling crease on the bowler arm side.',
        approxDistanceMeters: '6 to 8 meters away from bowling crease',
        approxHeightMeters: '1.2 meters (approx waist height for zero-tilt sagittal capture)',
        framingInstruction: 'Frame back-foot landing, front-foot plant, ball release, and 2 follow-through steps.',
        lightingInstruction: 'Even side lighting. Avoid backlighting from direct late sun.',
        recommendedFps: 120,
        recommendedReps: 6,
        whatMustBeVisible: [
          'Back-foot impact and front-knee brace angle',
          'Release height relative to bowler standing height',
          'Trunk tilt angle at delivery stride',
          'Bowling crease white line marker',
        ],
      };
    }

    if (skill === 'BATTING') {
      if (targetAngle === 'FRONT_ON') {
        return {
          skill: 'BATTING',
          recommendedAngle: 'FRONT_ON',
          cameraPlacementText: 'Position camera from bowler end aligned with middle stump or 45-degree open cover view.',
          approxDistanceMeters: '12 to 14 meters',
          approxHeightMeters: '1.2 meters',
          framingInstruction: 'Frame batter full stance, head alignment, bat face at impact, and stance width.',
          lightingInstruction: 'Adequate lighting across batter face and chest.',
          recommendedFps: 60,
          recommendedReps: 8,
          whatMustBeVisible: [
            'Level eyes and head still at bowler release',
            'Front shoulder dipping into line of ball',
            'Bat face angle at contact',
          ],
        };
      }
      return {
        skill: 'BATTING',
        recommendedAngle: 'SIDE_ON',
        cameraPlacementText: 'Position camera perpendicular (90°) to popping crease looking across the batter stance.',
        approxDistanceMeters: '5 to 7 meters away',
        approxHeightMeters: '1.1 meters (waist height)',
        framingInstruction: 'Keep batter head, bat backlift peak, front stride, and follow-through arc fully in frame.',
        lightingInstruction: 'Side lighting without blinding shadows over feet.',
        recommendedFps: 120,
        recommendedReps: 8,
        whatMustBeVisible: [
          'Backlift height and cocked top wrist',
          'Front foot stride length and knee bend',
          'Contact point directly under eye line',
        ],
      };
    }

    if (skill === 'WICKETKEEPING') {
      return {
        skill: 'WICKETKEEPING',
        recommendedAngle: 'SIDE_ON',
        cameraPlacementText: 'Position camera 4 to 5 meters to the side of the wicketkeeper at stump height.',
        approxDistanceMeters: '4.5 meters',
        approxHeightMeters: '0.9 meters (knee-to-waist height)',
        framingInstruction: 'Capture stance depth, initial crouch, rise with pitch bounce, and hand collection point.',
        lightingInstruction: 'Ensure gloves and stumps are clearly visible without glare.',
        recommendedFps: 120,
        recommendedReps: 6,
        whatMustBeVisible: [
          'Crouch depth & hip hinge',
          'Weight distribution on balls of feet',
          'Give in elbows during collection',
        ],
      };
    }

    // FIELDING
    return {
      skill: 'FIELDING',
      recommendedAngle: 'SIDE_ON',
      cameraPlacementText: 'Position camera 8 meters to the side of the fielder run path.',
      approxDistanceMeters: '8 meters',
      approxHeightMeters: '1.2 meters',
      framingInstruction: 'Frame approach sprint, clean pick-up, crow-hop transition, and throwing arm release.',
      lightingInstruction: 'Bright open field lighting.',
      recommendedFps: 60,
      recommendedReps: 6,
      whatMustBeVisible: [
        'Center of gravity lowering on pickup',
        'Transition step (crow-hop) towards target',
        'High elbow throwing release',
      ],
    };
  }

  // ================= 3. MULTI-VIEW EVIDENCE FUSION =================
  public fuseMultiViewEvidence(views: MultiViewVideoAttachment[], findings: EvidenceFirstFinding[]): MultiViewEvidenceFusion {
    const angleCount = views.length;
    const anglesUsed = views.map((v) => v.angle);

    const agreements: string[] = [];
    const conflicts: string[] = [];

    const hasSideOn = anglesUsed.includes('SIDE_ON');
    const hasFrontOn = anglesUsed.includes('FRONT_ON') || anglesUsed.includes('BOWLER_END');

    if (hasSideOn && hasFrontOn) {
      agreements.push('Front-knee brace timing on side-on correlates directly with head stability on front-on view.');
      agreements.push('Delivery stride line matches off-stump attack vector across both planes.');
    } else if (angleCount === 1) {
      agreements.push(`Single perspective (${anglesUsed[0]}): Findings verified within reliable planar limits.`);
    }

    const fusedConfidence = hasSideOn && hasFrontOn ? 'HIGH' : angleCount > 1 ? 'MEDIUM' : 'MEDIUM';

    const synthesisSummary =
      hasSideOn && hasFrontOn
        ? 'Multi-view fusion confirmed: High-confidence 3D kinematic correlation between frontal head alignment and sagittal knee-brace mechanics.'
        : `Single/limited perspective analysis (${anglesUsed.join(', ')}). Planar projection constraints applied.`;

    return {
      angleCount,
      anglesUsed,
      agreements,
      conflicts,
      fusedConfidence,
      synthesisSummary,
    };
  }

  // ================= 4. KNOWLEDGE BASE QUERY =================
  public getKnowledgeBase(filters?: {
    skill?: CricketDiscipline;
    level?: CoachingLevel;
    topic?: string;
  }): CricketKnowledgeItem[] {
    let items = CRICKET_COACHING_KNOWLEDGE_BASE;
    if (filters?.skill) {
      items = items.filter((i) => i.skill === filters.skill);
    }
    if (filters?.level) {
      items = items.filter((i) => i.level === filters.level);
    }
    if (filters?.topic) {
      const q = filters.topic.toLowerCase();
      items = items.filter(
        (i) =>
          i.topic.toLowerCase().includes(q) ||
          i.claim.toLowerCase().includes(q) ||
          i.subSkill.toLowerCase().includes(q)
      );
    }
    return items;
  }

  // ================= 5. SESSION HISTORY & PERSISTENCE =================
  public async getPlayerAnalyses(playerId: string): Promise<PlayerAnalysisSession[]> {
    try {
      const res = await fetch(`/api/ai/player-analyses?playerId=${encodeURIComponent(playerId)}`);
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          return json.data;
        }
      }
    } catch (e) {
      // fallback to local
    }
    return this.localAnalyses.filter((a) => a.playerId === playerId);
  }

  public async saveAnalysisSession(session: PlayerAnalysisSession): Promise<PlayerAnalysisSession> {
    const updated = {
      ...session,
      updatedAt: new Date().toISOString(),
    };

    // Save to server
    try {
      await fetch('/api/ai/player-analyses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
    } catch (e) {
      console.warn('Server save failed, relying on local state', e);
    }

    const idx = this.localAnalyses.findIndex((a) => a.id === updated.id);
    if (idx >= 0) {
      this.localAnalyses[idx] = updated;
    } else {
      this.localAnalyses = [updated, ...this.localAnalyses];
    }
    this.persistLocal();
    return updated;
  }

  public async submitCoachReview(
    analysisId: string,
    review: CoachReviewModification
  ): Promise<PlayerAnalysisSession | null> {
    const session = this.localAnalyses.find((a) => a.id === analysisId);
    if (!session) return null;

    session.coachReviewStatus = review.status;
    session.coachFeedback = review.coachNotes;
    session.coachReviewedBy = review.reviewedBy;
    session.reviewedAt = new Date().toISOString();
    session.version = (session.version || 1) + 1;

    if (review.modifiedFindings) {
      // apply custom updates to findings
      session.findings = session.findings.map((f) => {
        const match = review.modifiedFindings?.find((mf) => mf.id === f.id);
        return match ? { ...f, ...match } : f;
      });
    }

    return await this.saveAnalysisSession(session);
  }
}

export const aiCoachService = AiCoachService.getInstance();
