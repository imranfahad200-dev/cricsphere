// CRICSPHERE HIGH-PERFORMANCE AI CRICKET COACH - DATA CONTRACTS & INTERFACES (PART 1)

export type CoachingLevel =
  | 'FOUNDATION'
  | 'LEVEL_1'
  | 'LEVEL_2'
  | 'LEVEL_3'
  | 'ADVANCED_HP_RESEARCH';

export type KnowledgeSourceType =
  | 'OFFICIAL_ICC'
  | 'OFFICIAL_PCB'
  | 'PEER_REVIEWED_RESEARCH'
  | 'RECOGNIZED_COACHING_RESOURCE'
  | 'PERFORMANCE_INSTITUTE'
  | 'SPECIALIST_ANALYSIS'
  | 'INTERNAL_VALIDATED_DATA';

export type KnowledgeConfidenceStatus =
  | 'ESTABLISHED'
  | 'SUPPORTED'
  | 'LIKELY'
  | 'POSSIBLE'
  | 'UNCERTAIN';

export type CricketDiscipline =
  | 'BATTING'
  | 'BOWLING'
  | 'FIELDING'
  | 'WICKETKEEPING';

export interface CricketKnowledgeItem {
  knowledgeId: string;
  source: string;
  sourceType: KnowledgeSourceType;
  skill: CricketDiscipline;
  subSkill: string;
  level: CoachingLevel;
  topic: string;
  claim: string;
  evidence: string;
  evidenceStrength: 1 | 2 | 3 | 4 | 5; // 5 is gold standard peer-reviewed / official regulation
  status: KnowledgeConfidenceStatus;
  dateAdded: string;
  version: string;
  reviewStatus: 'ACTIVE' | 'ARCHIVED' | 'UNDER_REVIEW';
}

export type CameraAngle =
  | 'SIDE_ON'
  | 'FRONT_ON'
  | 'BACK_ON'
  | 'BOWLER_END'
  | 'STRIKER_END'
  | 'ELEVATED'
  | 'OVERHEAD'
  | 'OTHER';

export type VideoQualityRating = 'GOOD' | 'ACCEPTABLE' | 'LIMITED' | 'UNSUITABLE';

export type ConfidenceGrade = 'HIGH' | 'MEDIUM' | 'LOW' | 'UNCONFIRMED';

export interface VideoQualityGateChecklist {
  resolution: string; // e.g. "1080p", "720p", "480p"
  frameRateFps: number; // e.g. 30, 60, 120, 240
  lighting: 'EXCELLENT' | 'ADEQUATE' | 'POOR';
  cameraStability: 'STABLE_TRIPOD' | 'HANDHELD_STABLE' | 'SHAKY';
  detectedAngle: CameraAngle;
  pitchVisibility: boolean;
  wicketVisibility: boolean;
  playerVisibility: boolean;
  ballVisibility: boolean;
  occlusionLevel: 'NONE' | 'LOW' | 'HIGH';
  motionBlur: 'MINIMAL' | 'MODERATE' | 'SEVERE';
  cameraDistanceMeters: number;
  framing: 'COMPLETE' | 'CROPPED' | 'TIGHT';
  automatedVerificationItems?: string[];
  pendingManualVerification?: string[];
}

export interface VideoQualityResult {
  rating: VideoQualityRating;
  checklist: VideoQualityGateChecklist;
  feedbackMessages: string[];
  isSuitableForBiomechanicalMeasurements: boolean;
  reliableMeasurementList: string[];
  unreliableMeasurementList: string[];
}

export interface MultiViewVideoAttachment {
  id: string;
  angle: CameraAngle;
  url: string;
  thumbnailUrl?: string;
  label: string; // e.g. "Side-On (Crease Plane)", "Front-On (Stump Line)"
  durationSec: number;
  fps: number;
  quality: VideoQualityRating;
  isPrimary?: boolean;
  isRealVideo?: boolean;
  fileName?: string;
  fileSizeBytes?: number;
  videoWidth?: number;
  videoHeight?: number;
  videoIngestionStatus?: 'queued' | 'validating' | 'ready' | 'processing' | 'complete' | 'failed';
}

export interface BiomechanicalMeasurement {
  parameter: string; // e.g. "Front-Knee Angle at Delivery Stride", "Hip-Shoulder Separation", "Head-Tilt Angle"
  value: number | string;
  unit: string;
  normalRange?: string; // e.g. "160° - 175°"
  confidence: ConfidenceGrade;
  reliableOnAngles: CameraAngle[];
}

export interface CorrectiveRecommendation {
  cue: string;
  drillName: string;
  drillDescription: string;
  sets: string;
  reps: string;
  coachingCue: string;
  whatToWatch: string;
  measurableTarget: string;
  reTestCondition: string;
  equipment: string[];
}

export interface EvidenceFirstFinding {
  id: string;
  category: CricketDiscipline;
  subPhase: string; // e.g. "Gather & Bound", "Delivery Stride", "Release", "Backlift", "Impact"
  directObservation: string; // Exact physical observation
  measurement?: BiomechanicalMeasurement;
  technicalInterpretation: string; // Biomechanical & cricketing meaning
  rootCauseHypothesis: string; // Root underlying driver
  performanceEffect: string; // Impact on speed, accuracy, consistency, injury risk
  priority: 'TOP_PRIORITY' | 'SECONDARY' | 'DEVELOPMENTAL';
  confidence: ConfidenceGrade;
  corroboratingAngles?: CameraAngle[];
  recommendation: CorrectiveRecommendation;
  visualTimestampSec?: number;
}

export interface NormalizedJointPoint {
  x: number; // 0 to 1
  y: number; // 0 to 1
  confidence: number; // 0 to 1
}

export interface PoseSkeletonFrame {
  timestampSec: number;
  phaseLabel: string;
  points: {
    head: NormalizedJointPoint;
    neck: NormalizedJointPoint;
    leftShoulder: NormalizedJointPoint;
    rightShoulder: NormalizedJointPoint;
    leftElbow: NormalizedJointPoint;
    rightElbow: NormalizedJointPoint;
    leftWrist: NormalizedJointPoint;
    rightWrist: NormalizedJointPoint;
    leftHip: NormalizedJointPoint;
    rightHip: NormalizedJointPoint;
    leftKnee: NormalizedJointPoint;
    rightKnee: NormalizedJointPoint;
    leftAnkle: NormalizedJointPoint;
    rightAnkle: NormalizedJointPoint;
  };
  referenceLines?: {
    id: string;
    label: string;
    from: { x: number; y: number };
    to: { x: number; y: number };
    color: string;
    dashed?: boolean;
  }[];
  angleArcs?: {
    id: string;
    label: string;
    angleDeg: number;
    center: { x: number; y: number };
    color: string;
  }[];
  targetZones?: {
    id: string;
    label: string;
    x: number;
    y: number;
    width: number;
    height: number;
    color: string;
  }[];
}

export interface PlayerBiomechanicsContext {
  playerId: string;
  name: string;
  age?: number;
  playingLevel?: string;
  primaryRole?: string;
  secondaryRole?: string;
  battingStyle?: string;
  bowlingStyle?: string;
  handedness?: 'Right' | 'Left';
  historicalFlaws?: string[];
  activeTargets?: string[];
  recentMatchesSummary?: string;
}

export interface MultiViewEvidenceFusion {
  angleCount: number;
  anglesUsed: CameraAngle[];
  agreements: string[];
  conflicts: string[];
  fusedConfidence: ConfidenceGrade;
  synthesisSummary: string;
}

export interface PlayerAnalysisSession {
  id: string;
  playerId: string;
  playerName: string;
  sessionDate: string;
  skill: CricketDiscipline;
  subSkillOrShotType: string; // e.g. "Cover Drive", "Express Outswing", "High Catch"
  videos: MultiViewVideoAttachment[];
  qualityGate: VideoQualityResult;
  detectedAngle: CameraAngle;
  evidenceFusion: MultiViewEvidenceFusion;
  findings: EvidenceFirstFinding[];
  topPriorityFlaws: EvidenceFirstFinding[];
  secondaryObservations: EvidenceFirstFinding[];
  visualAnnotations: PoseSkeletonFrame[];
  playerContext: PlayerBiomechanicsContext;
  coachReviewStatus: 'PENDING_REVIEW' | 'COACH_APPROVED' | 'MODIFIED_BY_COACH' | 'REJECTED';
  coachFeedback?: string;
  coachReviewedBy?: string;
  reviewedAt?: string;
  isDemoSession?: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface CoachReviewModification {
  status: 'COACH_APPROVED' | 'MODIFIED_BY_COACH' | 'REJECTED';
  approvedFindingsIds: string[];
  modifiedFindings?: Partial<EvidenceFirstFinding>[];
  coachNotes: string;
  customTarget?: string;
  customDrill?: string;
  reviewedBy: string;
}

// =========================================================================
// PART 2: AI BOWLING VISION & DELIVERY ANALYSIS ENGINE DATA CONTRACTS
// =========================================================================

export type BowlingLine =
  | 'LEG_STUMP'
  | 'MIDDLE_STUMP'
  | 'OFF_STUMP'
  | 'OUTSIDE_OFF'
  | 'WIDE_OUTSIDE_OFF'
  | 'DOWN_LEG';

export type BowlingLength =
  | 'YORKER'
  | 'FULL'
  | 'GOOD_LENGTH'
  | 'BACK_OF_LENGTH'
  | 'SHORT'
  | 'BOUNCER'
  | 'FULL_TOSS';

export type YorkerSubClassification =
  | 'OFF_STUMP_YORKER'
  | 'MIDDLE_STUMP_YORKER'
  | 'LEG_STUMP_YORKER'
  | 'WIDE_YORKER';

export type SwingDirection = 'INSWING' | 'OUTSWING' | 'STRAIGHT' | 'UNCONFIRMED';
export type SeamDeviation = 'SEAM_IN' | 'SEAM_AWAY' | 'STRAIGHT' | 'SPIN' | 'UNCONFIRMED';
export type SpeedConfidence = 'HIGH' | 'MEDIUM' | 'LOW' | 'NOT_RELIABLY_AVAILABLE';

export interface PitchCalibrationData {
  calibrationMode: 'AUTOMATIC' | 'MANUAL_NETS';
  bowlerEndWicket: { x: number; y: number };
  strikerEndWicket: { x: number; y: number };
  middleStumpAxis: { x1: number; y1: number; x2: number; y2: number };
  offStumpLateralOffset: number; // in normalized percentage or pixels
  legStumpLateralOffset: number;
  creaseLines: { bowlingCreaseY: number; poppingCreaseY: number };
  pitchLengthPixels: number;
  calibratedMetersPerPixel: number;
  calibrationConfidence: ConfidenceGrade;
  stumpColorTheme: string; // e.g. '#ef4444' (red)
  isNetPracticeMode?: boolean;
}

export interface DeliveryTargetZone {
  id: string;
  title: string;
  line: BowlingLine;
  length: BowlingLength;
  yorkerType?: YorkerSubClassification;
  swingRequirement?: SwingDirection;
  minMetersFromStumps: number; // e.g. 6.0m
  maxMetersFromStumps: number; // e.g. 8.0m
  minLateralOffsetCm: number;  // e.g. -25cm to +15cm
  maxLateralOffsetCm: number;
  targetDeliveriesCount: number;
}

export interface BowlingDeliveryRecord {
  deliveryId: string; // e.g. "DEL-001"
  sessionId: string;
  deliveryNumber: number;
  timestamp: string;
  armHandedness: 'RIGHT_ARM' | 'LEFT_ARM';
  approachSide: 'OVER_THE_WICKET' | 'AROUND_THE_WICKET';
  startFrame: number;
  releaseFrame: number;
  bounceFrame: number;
  endFrame: number;
  releasePosition: {
    x: number;
    y: number;
    heightMeters: number;
    confidence: ConfidenceGrade;
  };
  bouncePosition: {
    x: number; // normalized 0-1
    y: number; // normalized 0-1
    lateralOffsetCm: number; // relative to middle stump (0cm). Negative = Off side, Positive = Leg side
    lengthMetersFromStumps: number; // 0m (stumps) to 20m (bowler crease)
    confidence: ConfidenceGrade;
  };
  trajectoryPoints: {
    frame: number;
    x: number;
    y: number;
    timeSec: number;
  }[];
  line: BowlingLine;
  length: BowlingLength;
  yorkerType?: YorkerSubClassification;
  preBounceSwing: SwingDirection;
  estimatedSwingMm?: number;
  postBounceDeviation: SeamDeviation;
  estimatedSpeedKmph?: number;
  speedConfidence: SpeedConfidence;
  targetHit: boolean;
  targetFeedback: string; // e.g. "✓ TARGET HIT" or "✗ OUTSIDE OFF" or "✗ TOO FULL"
  overallConfidence: ConfidenceGrade;
  videoClipUrl?: string;
  isDemoDelivery?: boolean;
  batterStance?: 'RIGHT_HAND' | 'LEFT_HAND';
  coachOverride?: {
    originalLine: BowlingLine;
    originalLength: BowlingLength;
    originalMovement: string;
    correctedLine?: BowlingLine;
    correctedLength?: BowlingLength;
    correctedMovement?: string;
    coachNotes?: string;
    reviewedBy?: string;
    reviewedAt?: string;
  };
}

export type VisionProcessingStage =
  | 'IDLE'
  | 'UPLOADING'
  | 'PROCESSING'
  | 'DETECTING_PITCH'
  | 'CALIBRATING'
  | 'TRACKING_BALL'
  | 'ANALYSING_DELIVERIES'
  | 'GENERATING_PITCH_MAP'
  | 'GENERATING_REPORT'
  | 'COMPLETE'
  | 'FAILED';

export interface BowlingVisionSession {
  id: string;
  playerId: string;
  playerName: string;
  sessionDate: string;
  bowlerHand: 'RIGHT_ARM' | 'LEFT_ARM';
  bowlingStyle: string;
  batterStance?: 'RIGHT_HAND' | 'LEFT_HAND';
  isDemoSession?: boolean;
  sourceVideo?: MultiViewVideoAttachment;
  notes?: string;
  cameraRole: 'BOWLER_END' | 'STRIKER_END' | 'SIDE_ON' | 'ELEVATED';
  cameraCount: number;
  calibration: PitchCalibrationData;
  target: DeliveryTargetZone;
  deliveries: BowlingDeliveryRecord[];
  status: VisionProcessingStage;
  errorMessage?: string;
  stats: {
    totalDeliveries: number;
    targetHits: number;
    targetMisses: number;
    accuracyPercent: number;
    lineDistribution: Record<BowlingLine, number>;
    lengthDistribution: Record<BowlingLength, number>;
    swingDistribution: Record<SwingDirection, number>;
    averageSpeedKmph?: number;
    bestCorridorStreak: number;
  };
  aiCoachInsight: {
    whatIsWorking: string;
    topIssue: string;
    evidence: string;
    whyItMatters: string;
    trainingPriority: string;
    drill: string;
    target: string;
    reTest: string;
  };
  version: number;
  createdAt: string;
  updatedAt: string;
}

