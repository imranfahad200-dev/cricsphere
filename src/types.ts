export type UserRole =
  | 'super_admin'
  | 'admin'
  | 'board_admin'
  | 'club_admin'
  | 'organizer'
  | 'team_manager'
  | 'coach'
  | 'scorer'
  | 'player'
  | 'user'
  | 'public_viewer';

export type BroadcastPermissionLevel =
  | 'NONE'
  | 'BROADCAST_VIEWER'
  | 'GRAPHICS_OPERATOR'
  | 'BROADCAST_OPERATOR'
  | 'BROADCAST_MANAGER'
  | 'APP_ADMIN';

import type { BroadcastOverlayConfig, BroadcastActiveGraphic, TournamentBroadcastSettings } from './types/broadcastTypes';

export * from './types/aiAgentTypes';
export * from './types/broadcastTypes';
export * from './types/autoGraphicsTypes';
export * from './types/aiCoachTypes';
export * from './types/linkedClubTypes';
export * from './types/appUpdatesTypes';

export type AccountStatus =
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'LOCKED'
  | 'PENDING_VERIFICATION'
  | 'DEACTIVATED';

export type AppAdminLevel =
  | 'NONE'
  | 'OPERATIONS_ADMIN'
  | 'SYSTEM_ADMIN'
  | 'SECURITY_ADMIN'
  | 'SUPER_APP_ADMIN';

export type PaymentPermission =
  | 'PAYMENT_VIEW'
  | 'PAYMENT_CREATE'
  | 'PAYMENT_VERIFY'
  | 'REFUND_CREATE'
  | 'REFUND_APPROVE'
  | 'SUBSCRIPTION_MANAGE'
  | 'PAYMENT_SETTINGS_MANAGE';

export interface PasskeyRecord {
  id: string;
  name: string;
  credentialId: string;
  createdAt: string;
  lastUsedAt?: string;
}

export type SecurityEventType =
  | 'LOGIN_SUCCESS'
  | 'LOGIN_FAILED'
  | 'LOGIN_MFA_REQUIRED'
  | 'LOGIN_MFA_SUCCESS'
  | 'OTP_REQUESTED'
  | 'OTP_VERIFIED'
  | 'PASSWORD_CHANGED'
  | 'PASSWORD_RESET'
  | 'MOBILE_CHANGED'
  | 'MFA_ENABLED'
  | 'MFA_DISABLED'
  | 'PASSKEY_ADDED'
  | 'PASSKEY_REMOVED'
  | 'SESSION_CREATED'
  | 'SESSION_REVOKED'
  | 'LOGOUT_ALL'
  | 'ADMIN_ACTION'
  | 'PERMISSION_CHANGED'
  | 'STEP_UP_VERIFIED'
  | 'ORDER_CREATED'
  | 'CHECKOUT_STARTED'
  | 'PAYMENT_INITIATED'
  | 'PAYMENT_CALLBACK_RECEIVED'
  | 'PAYMENT_VERIFIED'
  | 'PAYMENT_FAILED'
  | 'PAYMENT_CANCELLED'
  | 'ENTITLEMENT_ACTIVATED'
  | 'ENTITLEMENT_EXPIRED'
  | 'REFUND_REQUESTED'
  | 'REFUND_APPROVED'
  | 'REFUND_COMPLETED'
  | 'SUBSCRIPTION_STARTED'
  | 'SUBSCRIPTION_CANCELLED'
  | 'PAYMENT_SECURITY_CHANGE'
  | 'REFUND_ACTION'
  | 'USER_SUSPENDED'
  | 'USER_REACTIVATED'
  | 'BLOCKED_ACCESS';

export type PaymentOrderStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'PAID'
  | 'FAILED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'REFUNDED';

export type PaymentProviderType =
  | 'JazzCash'
  | 'Easypaisa'
  | 'RaastBank'
  | 'Card'
  | 'InternationalCard'
  | 'ApplePay'
  | 'GooglePay'
  | 'Sandbox';

export interface PaymentProduct {
  id: string;
  name: string;
  tagline: string;
  description: string;
  pricePKR: number;
  currency: 'PKR' | 'USD';
  billingInterval: 'monthly' | 'yearly' | 'one_time';
  features: string[];
  entitlementKey: string;
  iconName: string;
  badge?: string;
  isPopular?: boolean;
}

export interface PaymentOrder {
  id: string;
  userId: string;
  userEmail: string;
  userPhone: string;
  productId: string;
  productName: string;
  amount: number;
  currency: string;
  status: PaymentOrderStatus;
  provider: PaymentProviderType;
  idempotencyKey?: string;
  providerOrderId?: string;
  providerTransactionId?: string;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  paidAt?: string;
  failureReason?: string;
}

export interface PaymentTransaction {
  id: string;
  orderId: string;
  userId: string;
  amount: number;
  currency: string;
  provider: PaymentProviderType;
  providerTransactionId: string;
  status: 'SUCCESS' | 'FAILED' | 'REFUNDED';
  fee?: number;
  netAmount?: number;
  rawResponse?: any;
  timestamp: string;
}

export interface UserEntitlement {
  id: string;
  userId: string;
  productId: string;
  entitlementKey: string;
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
  grantedAt: string;
  expiresAt: string | null;
  sourceOrderId: string;
  sourceTransactionId?: string;
  planName?: string;
}

export interface UserSubscription {
  id: string;
  userId: string;
  productId: string;
  planName: string;
  status: 'ACTIVE' | 'PAST_DUE' | 'CANCELLED' | 'EXPIRED';
  amount: number;
  currency: string;
  billingInterval: 'monthly' | 'yearly';
  provider: PaymentProviderType;
  providerSubscriptionId?: string;
  startedAt: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  autoRenew: boolean;
  cancelledAt?: string;
}

export interface RefundRecord {
  id: string;
  orderId: string;
  transactionId: string;
  userId: string;
  amount: number;
  currency: string;
  reason: string;
  status: 'REQUESTED' | 'APPROVED' | 'COMPLETED' | 'REJECTED';
  requestedBy: string;
  approvedBy?: string;
  stepUpVerifiedAt?: string;
  providerRefundId?: string;
  createdAt: string;
  processedAt?: string;
}

export interface PaymentGatewaySettings {
  mode: 'SANDBOX' | 'LIVE';
  currency: 'PKR';
  activeProviders: PaymentProviderType[];
  requireStepUpForRefunds: boolean;
  autoActivateEntitlement: boolean;
  maxInstantRefundPKR: number;
  updatedAt: string;
  updatedBy?: string;
}

export interface SecurityAuditEvent {
  id: string;
  timestamp: string;
  eventType: SecurityEventType;
  userId?: string;
  userEmailOrPhone?: string;
  userRole?: string;
  ipAddress?: string;
  userAgent?: string;
  details?: string;
  status: 'SUCCESS' | 'FAILURE' | 'BLOCKED';
  severity: 'INFO' | 'WARN' | 'CRITICAL';
}

export interface UserSecurityMetadata {
  failedLoginAttempts: number;
  lockedUntil?: string | null;
  passwordChangedAt?: string;
  mfaEnabled?: boolean;
  totpSecret?: string;
  backupCodes?: string[]; // Hashed representation
  passkeys?: PasskeyRecord[];
  lastLoginAt?: string;
  lastLoginIp?: string;
  stepUpUntil?: string;
}

export interface UserSessionRecord {
  token: string;
  userId: string;
  createdAt: string;
  lastActivityAt: string;
  expiresAt: number;
  deviceInfo?: string;
  authMethod: 'password' | 'phone_otp' | 'admin_sms_otp' | 'trusted_device' | 'google' | 'apple' | 'passkey' | 'mfa_totp' | 'gmail_signup';
  ipAddress?: string;
  isCurrent?: boolean;
  isPrivileged?: boolean;
  stepUpVerifiedUntil?: string;
}

export interface TrustedDeviceSummary {
  deviceId: string;
  deviceLabel: string;
  registeredIp: string;
  lastIp: string;
  createdAt: string;
  lastUsedAt: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isAppAdmin?: boolean;
  appAdminLevel?: AppAdminLevel;
  isRootAdmin?: boolean;
  adminDepth?: number;
  adminSequence?: number;
  promotedByUserId?: string | null;
  promotedByName?: string | null;
  promotedAt?: string | null;
  hasPassword?: boolean;
  canManageByCaller?: boolean;
  canDeleteByCaller?: boolean;
  manageBlockedReason?: string;
  broadcastPermission?: BroadcastPermissionLevel;
  paymentPermissions?: PaymentPermission[];
  permissions?: string[];
  bio?: string;
  phone?: string;
  normalizedPhone?: string;
  localMobile?: string;
  mobileBackendLink?: string;
  gmailBackendLink?: string;
  adminBackendLink?: string;
  phoneVerified?: boolean;
  emailVerified?: boolean;
  accountStatus?: AccountStatus;
  securityMetadata?: UserSecurityMetadata;
  avatar?: string;
  organization?: string;
  authProvider?: 'password' | 'phone_otp' | 'name_signup' | 'gmail_signup' | 'google' | 'apple' | 'passkey' | 'guest_auto';
  mfaEnabled?: boolean;
  totpConfigured?: boolean;
  passkeyConfigured?: boolean;
  backupCodesRemaining?: number;
  stepUpActiveUntil?: string;
  offlinePendingSync?: boolean;
  offlineSession?: boolean;
  createdAt: string;
  updatedAt?: string;
  lastLoginAt?: string;
}

export type PlayerGroup = 'Beginners' | 'Development' | 'Performance' | 'Elite' | string;

export type BattingStyle = 'Right-hand bat' | 'Left-hand bat';

export type BowlingStyle =
  | 'Right-arm fast'
  | 'Right-arm fast-medium'
  | 'Right-arm medium'
  | 'Right-arm medium-fast'
  | 'Right-arm off-spin'
  | 'Right-arm leg-spin'
  | 'Left-arm fast'
  | 'Left-arm fast-medium'
  | 'Left-arm medium'
  | 'Left-arm medium-fast'
  | 'Left-arm orthodox spin'
  | 'Slow Left-Arm Orthodox'
  | 'Left-arm unorthodox (chinaman)'
  | 'None';

export type PrimaryRole =
  | 'Top-order Batter'
  | 'Middle-order Batter'
  | 'Wicketkeeper Batter'
  | 'All-rounder (Batting)'
  | 'All-rounder (Bowling)'
  | 'All-rounder (Spin)'
  | 'All-rounder (Pace)'
  | 'Fast Bowler'
  | 'Spin Bowler';

export type PlayerRegistrationStatus =
  | 'ACTIVE'
  | 'DEACTIVE'
  | 'SUSPENDED'
  | 'TRANSFERRED'
  | 'RETIRED'
  | 'INJURED';

export interface Player {
  id: string;
  name: string;
  fatherName?: string;
  cnic?: string; // Sensitive identification (masked for privacy)
  registrationNumber?: string;
  teamId?: string;
  boardId?: string;
  photoUrl: string;
  guardianName: string;
  dob: string; // YYYY-MM-DD
  age: number;
  gender: 'Male' | 'Female';
  phone: string;
  guardianPhone: string;
  address: string;
  homeLocationLabel?: string;
  homeLocationMapUrl?: string;
  homeLat?: number;
  homeLng?: number;
  joiningDate: string;
  emergencyContact: string;
  battingStyle: BattingStyle;
  bowlingStyle: BowlingStyle;
  primaryRole: PrimaryRole;
  secondaryRole?: string;
  isWicketkeeper?: boolean;
  status?: PlayerRegistrationStatus;
  group: PlayerGroup;
  heightCm: number;
  weightKg: number;
  fitnessLevel: 'Elite' | 'Very Good' | 'Good' | 'Average' | 'Needs Work';
  medicalNotes?: string;
  coachNotes?: string;
  assignedCoachId?: string;
  createdBy?: string;
  ownerId?: string;

  // Stable seed / demo identifier and lifecycle tombstone
  samplePlayerId?: string;
  isDemo?: boolean;
  demoDeleted?: boolean;
  deletedAt?: string;
  createdAt?: string;
  updatedAt?: string;

  // Development Scores (0 - 100)
  overallRating: number;
  battingRating: number;
  bowlingRating: number;
  fieldingRating: number;
  fitnessRating: number;
  mentalRating: number;
  matchRating: number;
  attendanceRating: number;
  previousRating?: number;

  strengths: string[];
  weaknesses: string[];
  careerStats?: PlayerCareerStats;
}

export type SessionType =
  | 'Warm-up'
  | 'Fitness'
  | 'Batting'
  | 'Bowling'
  | 'Fielding'
  | 'Wicketkeeping'
  | 'Running between wickets'
  | 'Tactical training'
  | 'Match simulation'
  | 'Mental skills'
  | 'Recovery'
  | 'Strength & conditioning'
  | 'Speed/agility'
  | 'Custom session';

export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Excused';

export interface PlayerSessionRecord {
  playerId: string;
  status: AttendanceStatus;
  performanceScore: number; // 1-10
  effortScore: number; // 1-10
  disciplineScore: number; // 1-10
  coachObservations: string;
  playerFeedback?: string;
  problemsIdentified?: string[];
  targetsAssigned?: string[];
}

export interface TrainingSession {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  group: PlayerGroup;
  coachId: string;
  coachName: string;
  sessionType: SessionType;
  objective: string;
  notes?: string;
  records: PlayerSessionRecord[];
}

export type ProblemSeverity = 'Low' | 'Medium' | 'High';
export type TargetStatus = 'Not Started' | 'In Progress' | 'Completed';
export type TargetPriority = 'High' | 'Medium' | 'Low';

export interface SmartTarget {
  id: string;
  playerId: string;
  category: 'Batting' | 'Bowling' | 'Fielding' | 'Wicketkeeping' | 'Fitness' | 'Mental';
  problem: string;
  objective: string;
  drillOrExercise: string;
  targetValue: string;
  currentValue: string;
  deadline: string;
  priority: TargetPriority;
  coachName: string;
  progress: number; // 0 - 100
  status: TargetStatus;
  notes?: string;
  createdAt: string;
  completedAt?: string;
}

export interface BowlingCorrectionPlan {
  id: string;
  playerId: string;
  problem: string;
  severity: ProblemSeverity;
  cause: string;
  correction: string;
  recommendedDrill: string;
  target: string;
  deadline: string;
  coachNotes: string;
  mediaAttachmentUrl?: string;
  progress: number; // 0 - 100
  status: TargetStatus;
  createdAt: string;
}

export interface BattingAssessment {
  id: string;
  playerId: string;
  date: string;
  coachId: string;
  coachName: string;
  // Technical parameters (scored 1 - 10)
  stance: number;
  grip: number;
  headPosition: number;
  balance: number;
  backlift: number;
  footwork: number;
  frontFootPlay: number;
  backFootPlay: number;
  drive: number;
  cut: number;
  pull: number;
  hook: number;
  sweep: number;
  defense: number;
  runningBetweenWickets: number;
  strikeRotation: number;
  shotSelection: number;
  againstPace: number;
  againstSpin: number;
  shortBallHandling: number;
  swingHandling: number;
  spinReading: number;
  powerHitting: number;
  finishingAbility: number;
  overallBattingScore: number;
  identifiedProblems: string[];
  notes?: string;
}

export interface BowlingAssessment {
  id: string;
  playerId: string;
  date: string;
  coachId: string;
  coachName: string;
  isSpinBowler: boolean;
  // Pace & general parameters (1 - 10)
  runUp: number;
  runUpRhythm: number;
  approachSpeed: number;
  gather: number;
  loadingPosition: number;
  frontArm: number;
  bowlingArm: number;
  headPosition: number;
  bodyAlignment: number;
  hipRotation: number;
  shoulderRotation: number;
  frontLegStability: number;
  releasePoint: number;
  followThrough: number;
  seamPosition: number;
  wristPosition: number;
  line: number;
  length: number;
  pace: number;
  swing: number;
  seamMovement: number;
  accuracy: number;
  variations: number;
  yorker: number;
  bouncer: number;
  slowerBall: number;
  defensiveBowling: number;
  attackingBowling: number;

  // Spin parameters (optional/for spin)
  spinType?: string;
  revolutions?: number;
  flight?: number;
  drift?: number;
  dip?: number;
  turn?: number;
  armBall?: number;

  overallBowlingScore: number;
  identifiedProblems: string[];
  notes?: string;
}

export interface FieldingAssessment {
  id: string;
  playerId: string;
  date: string;
  coachName: string;
  catchingHigh: number;
  catchingLow: number;
  closeCatching: number;
  groundFielding: number;
  pickUp: number;
  throwingAccuracy: number;
  throwingPower: number;
  releaseSpeed: number;
  footwork: number;
  reactionTime: number;
  agility: number;
  diving: number;
  boundaryFielding: number;
  slipCatching: number;
  innerCircleFielding: number;
  outfieldFielding: number;
  communication: number;
  overallFieldingScore: number;
  identifiedWeaknesses: string[];
  notes?: string;
}

export interface WicketkeepingAssessment {
  id: string;
  playerId: string;
  date: string;
  coachName: string;
  stance: number;
  footwork: number;
  gloveTechnique: number;
  receiving: number;
  takeFromPace: number;
  takeFromSpin: number;
  standingUp: number;
  standingBack: number;
  lateralMovement: number;
  stumping: number;
  catching: number;
  throwing: number;
  reactionTime: number;
  anticipation: number;
  communication: number;
  overallWkScore: number;
  notes?: string;
}

export interface FitnessRecord {
  id: string;
  playerId: string;
  date: string;
  weightKg: number;
  heightCm: number;
  bmi: number;
  sprint20mSec: number;
  sprint40mSec?: number;
  yoYoTestLevel: string; // e.g. 18.2
  beepTestLevel: string;
  run1kmMinSec: string;
  run2kmMinSec: string;
  pushUpsCount: number;
  sitUpsCount: number;
  plankSec: number;
  squatsCount: number;
  verticalJumpCm: number;
  broadJumpCm: number;
  agilityTestSec: number; // Illinois or T-test
  reactionTestMs: number;
  flexibilityScore: number; // 1-10
  mobilityScore: number; // 1-10
  overallFitnessScore: number; // 1-100
  coachNotes?: string;
}

export interface DisciplineRecord {
  id: string;
  playerId: string;
  date: string;
  punctuality: number; // 1-10
  discipline: number; // 1-10
  trainingAttitude: number; // 1-10
  coachability: number; // 1-10
  teamwork: number; // 1-10
  communication: number; // 1-10
  workEthic: number; // 1-10
  respect: number; // 1-10
  equipmentResponsibility: number; // 1-10
  commitment: number; // 1-10
  overallDisciplineScore: number;
  notes?: string;
}

export interface EvaluationWeights {
  attendance: number; // default 20
  warmupFitness: number; // default 15
  matchPerformance: number; // default 25
  fieldingAttitude: number; // default 15
  disciplineConduct: number; // default 10
  academyResponsibilities: number; // default 15
}

export interface Drill {
  id: string;
  name: string;
  category:
    | 'Batting'
    | 'Bowling'
    | 'Fielding'
    | 'Wicketkeeping'
    | 'Fitness'
    | 'Speed'
    | 'Agility'
    | 'Reaction'
    | 'Strength'
    | 'Recovery';
  objective: string;
  instructions: string;
  durationMinutes: number;
  repetitions: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Elite';
  equipment: string[];
  coachingPoints: string[];
  commonMistakes: string[];
  isCustom?: boolean;
}

export interface MatchRecord {
  id: string;
  playerId: string;
  matchDate: string;
  opponent: string;
  matchType: 'T20' | '50-Over (ODI)' | 'Multi-Day / Two-Day' | 'Practice Match' | 'Super Over';
  venue: string;
  result: 'Won' | 'Lost' | 'Tied' | 'Draw';

  // Batting
  battingPosition: number;
  runs: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  dismissal: string; // 'Not Out', 'Bowled', 'Caught', 'LBW', 'Run Out', 'Stumped'

  // Bowling
  overs: number;
  runsConceded: number;
  wickets: number;
  economy: number;
  maidens: number;
  dotBalls: number;
  extras: number;

  // Fielding
  catches: number;
  runOuts: number;
  stumpings: number;
  fieldingErrors: number;

  coachReview?: string;
}

export interface MediaItem {
  id: string;
  playerId: string;
  title: string;
  mediaType: 'video' | 'photo';
  url: string;
  thumbnailUrl?: string;
  date: string;
  category: 'Batting' | 'Bowling' | 'Fielding' | 'Fitness' | 'Assessment' | 'Wicketkeeping';
  coachNotes: string;
  relatedProblemId?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'session' | 'target' | 'fitness' | 'assessment' | 'announcement';
  date: string;
  isRead: boolean;
  priority: 'low' | 'normal' | 'high';
  playerId?: string;
  targetView?: string;
  matchId?: string;
  ctaLabel?: string;
}

export interface Coach {
  id: string;
  name: string;
  role: string;
  specialization: 'Head Coach' | 'Batting Specialist' | 'Fast Bowling Coach' | 'Spin Bowling Coach' | 'Fielding & Fitness Coach';
  phone: string;
  email: string;
  photoUrl: string;
  assignedGroups: PlayerGroup[];
}

export interface AcademyState {
  players: Player[];
  coaches: Coach[];
  sessions: TrainingSession[];
  targets: SmartTarget[];
  bowlingPlans: BowlingCorrectionPlan[];
  battingAssessments: BattingAssessment[];
  bowlingAssessments: BowlingAssessment[];
  fieldingAssessments: FieldingAssessment[];
  wicketkeepingAssessments: WicketkeepingAssessment[];
  fitnessRecords: FitnessRecord[];
  disciplineRecords: DisciplineRecord[];
  matches: MatchRecord[];
  drills: Drill[];
  media: MediaItem[];
  notifications: NotificationItem[];
  evaluationWeights: EvaluationWeights;
  lastSyncTimestamp: number;
  deletedDemoPlayerIds?: string[];
  seedInitialized?: boolean;
}

export interface LiveBall {
  id: string;
  over: number;
  ballNumber: number;
  bowlerName: string;
  batsmanName: string;
  runs: number;
  isWicket: boolean;
  wicketType?: 'Bowled' | 'Caught' | 'LBW' | 'Run Out' | 'Stumped' | 'Hit Wicket';
  outPlayerName?: string;
  isWide?: boolean;
  isNoBall?: boolean;
  isBye?: boolean;
  isLegBye?: boolean;
  commentary: string;
  timestamp: string;
}

export interface LiveBatsman {
  id: string;
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  isStriker: boolean;
  isOut: boolean;
  dismissalInfo?: string;
}

export interface LiveBowler {
  id: string;
  name: string;
  overs: string;
  maidens: number;
  runs: number;
  wickets: number;
  economy: number;
  isActive: boolean;
}

export interface LiveMatchTeam {
  id: string;
  name: string;
  shortName: string;
  logo?: string;
  score: number;
  wickets: number;
  overs: string;
  totalOvers: number;
  isBatting: boolean;
}

export interface LiveMatch {
  id: string;
  title: string;
  matchType: 'T20' | 'ODI' | 'Test / Multi-Day' | 'Academy Cup' | 'Practice Match';
  venue: string;
  date: string;
  teamA: LiveMatchTeam;
  teamB: LiveMatchTeam;
  toss: string;
  status: 'Live' | 'Innings Break' | 'Match Over' | 'Rain Delay';
  statusNote: string;
  target?: number;
  currentInnings: 1 | 2;
  batsmen: LiveBatsman[];
  currentBowler: LiveBowler;
  recentBalls: LiveBall[];
  fallOfWickets: { wicket: number; score: number; over: string; player: string }[];
  partnership: { runs: number; balls: number };
  lastUpdated: string;
}

// ======================== CAREER STATISTICS ========================
export interface PlayerCareerStats {
  batting: {
    matches: number;
    innings: number;
    runs: number;
    balls: number;
    highestScore: number;
    notOuts: number;
    average: number;
    strikeRate: number;
    hundreds: number;
    fifties: number;
    fours: number;
    sixes: number;
    ducks: number;
  };
  bowling: {
    matches: number;
    innings: number;
    overs: number;
    maidens: number;
    runs: number;
    wickets: number;
    bestBowling: string; // e.g. "4/18"
    economy: number;
    average: number;
    strikeRate: number;
    fourWickets: number;
    fiveWickets: number;
  };
  fielding: {
    catches: number;
    runOuts: number;
    stumpings: number;
  };
}

// ======================== CRICKET RULE CONFIGURATION ========================
export type MatchFormat = 'T20' | 'One Day (50 ov)' | 'T10' | '15 Overs' | 'The Hundred' | 'Custom' | 'ODI' | 'Test';
export type BallType = 'Leather White' | 'Leather Red' | 'Leather Pink' | 'Pink Leather' | 'Hard Tennis' | 'Tape Ball' | 'Tennis' | 'HARD_BALL' | 'TAPE_BALL' | 'RUBBER_BALL' | 'TENNIS';

export type DeliveryType = 'NORMAL' | 'WIDE' | 'NO_BALL' | 'BYE' | 'LEG_BYE' | 'PENALTY' | 'WICKET';
export type BoundaryType = 'NONE' | 'FOUR' | 'SIX' | 'OVERTHROW' | 'WILFUL_ACT';
export type PhysicalEnd = 'STRIKER_END' | 'NON_STRIKER_END';

export interface CricketRuleConfig {
  totalOvers: number;
  maxOversPerBowler: number;
  playersPerTeam: number;
  playingXISize: number;
  wideRuns: number;
  wideRebowl: boolean;
  noBallRuns: number;
  noBallRebowl: boolean;
  freeHitOnNoBall: boolean;
  byeAllowed: boolean;
  legByeAllowed: boolean;
  superOverOnTie: boolean;
  dlsAllowed: boolean;
  dlsEnabled?: boolean;
  superOverTied?: boolean;
  squadSizeLimit?: number;
  powerplay1Overs?: number;
  powerplay2Overs?: number;
  powerplay3Overs?: number;
  penaltyRuns?: number;
  ballsPerOver?: number;
  newBatterAlwaysTakesStrike?: boolean; // ICC Playing Conditions Oct 2022
  customRulesNotes?: string;
}

// ======================== CRICKET BOARDS ========================
export type BoardStatus = 'ACTIVE' | 'INACTIVE';

export type BoardOfficialRole =
  | 'President'
  | 'Chairman'
  | 'Vice President'
  | 'General Secretary'
  | 'Joint Secretary'
  | 'Finance Secretary'
  | 'Treasurer'
  | 'Chairman Selection Panel'
  | 'Chairman Scheduling Panel'
  | 'Chairman Umpires Panel'
  | 'Chairman Disciplinary Panel'
  | 'Chairman Tournament Committee'
  | 'Chairman Cricket Committee'
  | 'Chief Executive'
  | 'Competition Director'
  | 'Head of Cricket'
  | 'Chief Scorer'
  | 'Head of Officials'
  | 'Media Officer'
  | 'Broadcast Officer'
  | 'Committee Member'
  | 'Ceremony Official'
  | 'Award Presenter'
  | 'Other / Custom'
  | string;

export interface BoardBoundaryPoint {
  lat: number;
  lng: number;
}

export interface BoardBoundary {
  points: BoardBoundaryPoint[];
  areaSqKm?: number;
  label?: string;
  color?: string;
  updatedAt: string;
  updatedByUserId?: string;
  updatedByName?: string;
  updatedByRole?: 'APP_ADMIN' | 'BOARD_OFFICIAL';
}

export interface ClubBoundary {
  mode: 'polygon' | 'circle';
  points: BoardBoundaryPoint[];
  center?: BoardBoundaryPoint;
  radiusKm?: number;
  areaSqKm?: number;
  label?: string;
  color: string;
  updatedAt: string;
  updatedByUserId?: string;
  updatedByName?: string;
  updatedByRole?: 'APP_ADMIN' | 'BOARD_OFFICIAL';
}

export interface BoardOfficial {
  officialId: string;
  boardId: string;
  fullName: string;
  photo?: string;
  designation: string;
  officialRole: BoardOfficialRole;
  employeeId?: string;
  status: 'ACTIVE' | 'INACTIVE';
  startDate?: string;
  endDate?: string;
  displayOrder: number;
  bio?: string;
  broadcastPublic: boolean;
  linkedUserId?: string;
  linkedUserEmail?: string;
  isAppointedAccount?: boolean;
  canManageBoundary?: boolean;
  appointedByUserId?: string;
  appointedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CricketBoard {
  id: string; // boardId
  name: string; // Board Name
  logo?: string; // Board Logo
  country: string; // Country (e.g., Pakistan, India, England, Australia, etc.)
  region: string; // State / Province / Region
  city: string; // City / District
  registrationNumber: string; // Board Registration / ID
  contactPerson: string;
  mobile: string;
  email: string;
  address: string;
  description?: string;
  status: BoardStatus;
  createdBy: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  teamIds?: string[];
  officialIds?: string[];
  boundary?: BoardBoundary;
}

export type CompetitionStatus = 'Draft' | 'Upcoming' | 'Active' | 'IN_PROGRESS' | 'Completed' | 'COMPLETED';
export type CompetitionType = 'Tournament' | 'League' | 'Championship' | 'Bilateral' | 'Friendly';

export type BoardKnockoutStageKey = 'PRE_QF' | 'QF' | 'SF' | 'FINAL';

export interface BoardKnockoutSlotRef {
  kind: 'POOL_POS' | 'MATCH_WINNER';
  poolId?: string;
  position?: number; // 1 = Winner, 2 = Runner-up, etc.
  sourceRuleId?: string; // e.g. 'PRE_QF1', 'QF1', 'SF1'
}

export interface BoardKnockoutPairingRule {
  id: string; // e.g. 'PRE_QF1', 'QF1', 'SF1', 'FINAL'
  label: string; // e.g. 'Quarter Final 1'
  stageKey: BoardKnockoutStageKey;
  stageName: 'Pre-Quarter Final' | 'Quarter Final' | 'Semi Final' | 'Final';
  slotA: BoardKnockoutSlotRef;
  slotB: BoardKnockoutSlotRef;
  matchId?: string;
}

export interface BoardKnockoutConfig {
  poolCountSnapshot: number;
  rulesApproved: boolean;
  approvedBy?: string;
  approvedAt?: string;
  rules: BoardKnockoutPairingRule[];
  updatedAt: string;
}

export interface BoardCompetition {
  id: string; // compId
  boardId: string;
  boardName: string;
  name: string;
  season: string; // e.g. "2026-2027"
  seasonId?: string;
  type: CompetitionType;
  format: MatchFormat;
  ballType: BallType;
  totalOvers: number;
  oversPerInnings?: number;
  maxOversPerBowler: number;
  venueCity: string;
  status: CompetitionStatus;
  participatingTeamIds: string[];
  startDate: string;
  endDate: string;
  pointsForWin: number;
  pointsForTie: number;
  pointsForNoResult: number;
  description?: string;
  knockoutConfig?: BoardKnockoutConfig;
  createdBy: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface BoardSeason {
  id: string;
  boardId: string;
  name: string; // e.g. "Season 2026-2027"
  year: string;
  startDate: string;
  endDate: string;
  status: 'Upcoming' | 'Active' | 'Archived';
  isActive?: boolean;
  competitionIds?: string[];
  description?: string;
}

// ======================== TOURNAMENTS & TEAMS ========================
export type TeamRegistrationStatus = 'ACTIVE' | 'DEACTIVE';

export interface TournamentTeam {
  id: string;
  boardId?: string;
  tournamentId?: string;
  leagueId?: string;
  name: string;
  shortName: string;
  logo: string;
  registrationNumber?: string;
  registrationDate?: string;
  registrationExpiry?: string;
  status?: TeamRegistrationStatus;
  clubName?: string;
  managerName?: string;
  coachName?: string;
  contactNumber?: string;
  location?: string;
  locationMapUrl?: string;
  locationLat?: number;
  locationLng?: number;
  boundary?: ClubBoundary;
  captainName?: string;
  captainMobile?: string;
  captainId?: string;
  viceCaptainId?: string;
  wicketkeeperId?: string;
  squadPlayerIds: string[];
  createdBy?: string;
  ownerId?: string;
  ownerMobile?: string;
  ownerEmail?: string;
  isArchived?: boolean;
  createdAt?: string;
  updatedAt?: string;
  stats: {
    matchesPlayed: number;
    matchesWon: number;
    matchesLost: number;
    matchesTied: number;
    noResult: number;
    points: number;
    netRunRate: number;
    runsScored: number;
    oversFaced: number;
    runsConceded: number;
    oversBowled: number;
  };
}

export type CompetitionStructure = 'Round Robin' | 'Pool Stage' | 'Knockout' | 'Pool + Knockout';

// ======================== CUSTOM TOURNAMENT FORMULA & KNOCKOUT SYSTEM ========================
export type TournamentFormulaId =
  | 'FORMULA_1_PRE_QF' // POOL STAGE → PRE-QUARTER FINAL → QUARTER FINAL → SEMI FINAL → FINAL
  | 'FORMULA_2_QF'     // POOL STAGE → QUARTER FINAL → SEMI FINAL → FINAL
  | 'FORMULA_3_SF';    // POOL STAGE → SEMI FINAL → FINAL

export type KnockoutStageName =
  | 'Pre-Quarter Final'
  | 'Quarter Final'
  | 'Semi Final'
  | 'Final';

export type PoolStatus = 'ACTIVE' | 'DELETED';

export interface PoolQualifierRule {
  rank: number; // 1 = Winner, 2 = Runner-up, 3 = 3rd place, etc.
  destinationStage: KnockoutStageName;
  slotCode: string; // e.g. "A1", "A2", "B1", "B2"
}

export interface BoardPool {
  id: string; // unique ID e.g. "pool-171829..."
  poolId: string; // alias/compatible with id
  boardId: string;
  competitionId: string;
  poolName: string;
  name?: string; // alias for poolName
  displayOrder: number;
  status: PoolStatus;
  teamIds: string[];
  qualifiersCount?: number;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface TournamentPool {
  id: string;
  name: string; // e.g. "Pool A" or "Group A"
  teamIds: string[];
  qualifiersCount?: number;
  qualifierRules?: PoolQualifierRule[];
  qualificationRule?: {
    qualifyingSpots?: number;
    destinationStage?: KnockoutStageName;
  };
  poolId?: string;
  boardId?: string;
  competitionId?: string;
  poolName?: string;
  displayOrder?: number;
  status?: PoolStatus;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
}

export interface CrossPoolPairing {
  id: string;
  stage: KnockoutStageName;
  matchNumber: number; // 1, 2, 3...
  matchTitle: string; // e.g. "Quarter Final 1"
  slotA: {
    type: 'pool_rank' | 'knockout_winner';
    poolId?: string;
    poolName?: string;
    rank?: number;
    code: string; // e.g. "A1" or "Winner Pre-QF 1"
    matchId?: string;
    teamId?: string;
    teamName?: string;
  };
  slotB: {
    type: 'pool_rank' | 'knockout_winner';
    poolId?: string;
    poolName?: string;
    rank?: number;
    code: string; // e.g. "C2" or "Winner Pre-QF 2"
    matchId?: string;
    teamId?: string;
    teamName?: string;
  };
  winnerAdvancesTo?: {
    stage: KnockoutStageName;
    matchNumber: number;
    slot: 'teamA' | 'teamB';
  };
  matchId?: string; // ID of the linked/generated CricketMatch
  manualOverride?: {
    isOverridden: boolean;
    overriddenByUserId?: string;
    overriddenByUserName?: string;
    overriddenAt?: string;
    reason?: string;
    originalTeamAId?: string;
    originalTeamBId?: string;
  };
}

export interface TournamentAuditLog {
  id: string;
  tournamentId: string;
  action:
    | 'MANUAL_OVERRIDE_PAIRING'
    | 'MANUAL_TEAM_PROMOTION'
    | 'FORMULA_LOCKED_OVERRIDE'
    | 'POOL_STRUCTURE_MODIFIED'
    | 'FIXTURES_GENERATED';
  userId: string;
  userName: string;
  userRole: string;
  performedByUserName?: string;
  performedByUserRole?: string;
  timestamp: string;
  reason: string;
  details?: Record<string, any>;
}

export interface KnockoutMatchLink {
  matchId: string;
  round: 'Round of 16' | 'Quarter-Final' | 'Semi-Final' | 'Final';
  matchNumber: number;
  stageName?: string;
  poolSourceA?: { poolId: string; position: number };
  poolSourceB?: { poolId: string; position: number };
  winnerGoesToMatchId?: string;
}

export interface Tournament {
  id: string;
  name: string;
  season: string;
  edition: string;
  logo?: string;
  banner?: string;
  bannerImage?: string;
  organizer?: string;
  boardId?: string;
  format: MatchFormat;
  ballType: BallType;
  rules: CricketRuleConfig;
  competitionStructure?: CompetitionStructure;
  formulaId?: TournamentFormulaId; // Required when creating tournament
  formulaName?: string;
  isFormulaLocked?: boolean;
  lockReason?: string;
  lockedAt?: string;
  crossPoolPairings?: CrossPoolPairing[];
  auditLogs?: TournamentAuditLog[];
  poolStageFinalized?: boolean;
  pools?: TournamentPool[];
  qualifiersPerPool?: number;
  knockoutMatches?: KnockoutMatchLink[];
  teamIds: string[];
  startDate: string;
  endDate: string;
  venueCity: string;
  status: 'Upcoming' | 'Ongoing' | 'Completed' | 'Active' | 'Archived';
  trophyTitle?: string;
  sponsorshipSlogan?: string;
  leagueId?: string;
  pointsForWin: number;
  pointsForTie: number;
  pointsForNoResult: number;
  entryFee?: string;
  prizeInfo?: string;
  contactInfo?: string;
  createdBy?: string;
  ownerId?: string;
  ownerName?: string;
  ownerMobile?: string;
  ownerEmail?: string;
  createdAt?: string;
  isDemo?: boolean;
  isArchived?: boolean;
  broadcastSettings?: TournamentBroadcastSettings;
}

export interface LeagueDivision {
  id: string;
  name: string;
  teamIds: string[];
}

export interface League {
  id: string;
  name: string;
  season: string;
  edition: string;
  logo?: string;
  banner?: string;
  organizer: string;
  boardId?: string;
  location?: string;
  venueCity?: string;
  description?: string;
  divisions?: LeagueDivision[];
  tournamentIds?: string[];
  startDate?: string;
  endDate?: string;
  format: string;
  overs?: number;
  ballType?: BallType;
  rules?: CricketRuleConfig;
  teamIds?: string[];
  status: 'Upcoming' | 'Ongoing' | 'Completed' | 'Active' | 'Archived';
  pointsForWin?: number;
  pointsForTie?: number;
  pointsForNoResult?: number;
  entryFee?: string;
  prizeInfo?: string;
  contactInfo?: string;
  createdBy: string;
  ownerId: string;
  ownerName?: string;
  ownerMobile?: string;
  ownerEmail?: string;
  createdAt: string;
  isDemo?: boolean;
  isArchived?: boolean;
}

// ======================== MATCH SETUP & WORKFLOW ========================
export type MatchWorkflowStep =
  | 'squad_selection'
  | 'toss'
  | 'openers_selection'
  | 'innings1_live'
  | 'innings_break'
  | 'innings2_openers'
  | 'innings2_live'
  | 'match_completed';

export interface MatchSquad {
  teamId: string;
  teamName: string;
  shortName: string;
  logo?: string;
  teamLogo?: string;
  captainId: string;
  viceCaptainId: string;
  wicketkeeperId: string;
  squadPlayerIds: string[];
  playingXI: string[];
  substitutes: string[];
  isConfirmed: boolean;
  playerSnapshots?: Record<
    string,
    {
      id: string;
      name: string;
      role?: string;
      primaryRole?: string;
      battingStyle?: string;
      bowlingStyle?: string;
      photoUrl?: string;
      status?: string;
    }
  >;
}

export interface MatchToss {
  winnerTeamId: string;
  winnerTeamName: string;
  decision: 'Bat' | 'Field';
  electedBy: string; // e.g. "Captain Zeeshan Malik"
  timestamp: string;
}

export type WicketType =
  | 'Bowled'
  | 'Caught'
  | 'LBW'
  | 'Run Out'
  | 'Stumped'
  | 'Hit Wicket'
  | 'Retired Hurt'
  | 'Retired Out'
  | 'Obstructing the Field'
  | 'Timed Out';

export interface InningsDismissal {
  type: WicketType;
  bowlerId?: string;
  bowlerName?: string;
  fielderId?: string;
  fielderName?: string;
  runsCompleted?: number;
  description: string;
}

export interface InningsBatsman {
  playerId: string;
  name: string;
  battingStyle?: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  isStriker: boolean;
  isOut: boolean;
  dismissal?: InningsDismissal;
  battingPosition: number;
}

export interface InningsBowler {
  playerId: string;
  name: string;
  bowlingStyle?: string;
  overs: string;
  legalBalls: number;
  maidens: number;
  runs: number;
  wickets: number;
  economy: number;
  wides: number;
  noBalls: number;
  isActive: boolean;
}

export interface DetailedBall {
  id: string;
  deliveryId?: string;
  matchId: string;
  inningsId?: string;
  inningsNumber: 1 | 2;
  sequenceNumber?: number;
  deliveryNumber?: number; // 1-indexed total delivery/event in innings
  legalBallSequence: number; // 1-indexed count of legal deliveries in innings
  legalDelivery?: boolean; // true if legal delivery, false if wide/noball/penalty
  overNumber: number; // 0-indexed (e.g. 0 = 1st over)
  ballNumber?: number; // 1-6 for legal balls, or legal balls bowled in over for extras
  ballNumberInOver: number; // 1-indexed (e.g. 1..6)
  legalBallNumber?: number;
  strikerId: string;
  strikerName: string;
  nonStrikerId: string;
  nonStrikerName: string;
  bowlerId: string;
  bowlerName: string;
  runs?: number;
  extras?: number;
  dismissedPlayerId?: string;

  // Authoritative MCC/ICC Delivery Model
  deliveryType?: DeliveryType;
  noBallRuns?: number;
  wideRuns?: number;
  byeRuns?: number;
  legByeRuns?: number;
  penaltyRuns?: number;
  totalDeliveryRuns?: number;
  completedRuns?: number;
  boundaryType?: BoundaryType;
  boundaryRuns?: number;
  striker?: string;
  nonStriker?: string;
  bowler?: string;
  strikerEndBefore?: PhysicalEnd;
  nonStrikerEndBefore?: PhysicalEnd;
  strikerEndAfter?: PhysicalEnd;
  nonStrikerEndAfter?: PhysicalEnd;
  wicket?: boolean;
  wicketType?: WicketType;

  // Compatibility & existing fields
  batterRuns: number;
  extraRuns: number;
  extraType?: 'wide' | 'noball' | 'bye' | 'legbye' | 'penalty';
  totalBallRuns: number;
  isLegalDelivery: boolean;
  isWicket: boolean;
  wicketDetails?: {
    type: WicketType;
    outPlayerId: string;
    outPlayerName: string;
    fielderId?: string;
    fielderName?: string;
    runsCompleted?: number;
    battersCrossed?: boolean;
  };
  isFreeHit?: boolean;
  shotZone?: string;
  newBatsmanId?: string;
  newBatsmanName?: string;
  commentary: string;
  timestamp: string;
}

export interface FallOfWicketRecord {
  wicketNumber: number;
  teamScore: number;
  overs: string;
  playerId: string;
  playerName: string;
}

export interface PartnershipRecord {
  batter1Id: string;
  batter1Name: string;
  batter2Id: string;
  batter2Name: string;
  runs: number;
  balls: number;
  isCurrent: boolean;
}

export interface MatchInnings {
  id?: string;
  inningsNumber: 1 | 2;
  battingTeamId: string;
  battingTeamName: string;
  bowlingTeamId: string;
  bowlingTeamName: string;
  totalRuns: number;
  wickets: number;
  oversBowled: string;
  legalBallsBowled: number;
  maxOvers: number;
  isCompleted: boolean;
  target?: number;
  manualTargetOnly?: boolean;
  extras: {
    wides: number;
    noBalls: number;
    byes: number;
    legByes: number;
    penalty: number;
    total: number;
  };
  batsmen: InningsBatsman[];
  bowlers: InningsBowler[];
  currentStrikerId?: string;
  currentNonStrikerId?: string;
  currentBowlerId?: string;
  manualStrikeSwapped?: boolean;
  lastBallCompletedOver?: boolean;
  balls: DetailedBall[];
  fallOfWickets: FallOfWicketRecord[];
  partnerships: PartnershipRecord[];
}

export interface MatchResult {
  winnerTeamId?: string;
  winnerTeamName?: string;
  loserTeamId?: string;
  isTie?: boolean;
  isNoResult?: boolean;
  marginType?: 'runs' | 'wickets' | 'tie' | 'no_result';
  margin?: number;
  summaryText: string;
  playerOfTheMatchId?: string;
  playerOfTheMatchName?: string;
  playerOfTheMatchPerformance?: string;
  confirmedByAdmin: boolean;
}

export interface CoScorerParticipant {
  id: string;
  name?: string;
  mobile?: string;
  deviceLabel?: string;
  joinedAt: string;
  lastActiveAt: string;
}

export interface CoScorerAccess {
  enabled: boolean;
  token?: string;
  hasActiveToken?: boolean;
  createdAt?: string;
  revokedAt?: string;
  createdBy?: string;
  createdByName?: string;
  joinedScorers?: CoScorerParticipant[];
}

export interface CricketMatch {
  id: string;
  boardId?: string;
  boardName?: string;
  competitionId?: string;
  competitionName?: string;
  competitionType?: CompetitionType;
  season?: string;
  matchCategory?: 'Board Competition' | 'Tournament' | 'League' | 'Friendly';
  tournamentId?: string;
  tournamentName?: string;
  leagueId?: string;
  leagueName?: string;
  isStandalone?: boolean;
  createdBy?: string;
  ownerId?: string;
  ownerName?: string;
  ownerMobile?: string;
  ownerEmail?: string;
  matchNumber: number;
  matchTitle: string;
  venue: string;
  city?: string;
  date: string;
  time: string;
  scheduledDate?: string;
  scheduledTime?: string;
  format: MatchFormat;
  totalOvers: number;
  maxOversPerBowler: number;
  ballType: BallType;
  rules: CricketRuleConfig;
  teamA: MatchSquad;
  teamB: MatchSquad;
  workflowStep: MatchWorkflowStep;
  toss?: MatchToss;
  battingFirstTeamId?: string;
  battingSecondTeamId?: string;
  status: 'Fixture' | 'Toss' | 'Live' | 'Innings Break' | 'Completed' | 'Abandoned';
  statusNote: string;
  innings1: MatchInnings;
  innings2?: MatchInnings;
  currentInningsNumber: 1 | 2;
  result?: MatchResult;
  lastSyncStatus: 'SYNCED' | 'SYNCING' | 'OFFLINE' | 'SYNC PENDING';
  lastUpdated: string;
  syncSeq?: number;
  lastScoredBy?: {
    id?: string;
    name?: string;
    role?: string;
    at?: string;
  };
  coScorerAccess?: CoScorerAccess;
  broadcastOverlay?: BroadcastOverlayConfig;
  activeGraphic?: BroadcastActiveGraphic | null;
  isOverComplete?: boolean;
  stage?: 'Pool Stage' | 'Pre-Quarter Final' | 'Quarter Final' | 'Semi Final' | 'Final';
  poolId?: string;
  poolName?: string;
  matchOrder?: number;
  autoGeneratedFromPool?: boolean;
  knockoutRound?: 'PRE_QF' | 'QF' | 'SF' | 'FINAL';
  pairingId?: string;
  slotACode?: string;
  slotBCode?: string;
  winnerAdvancesToMatchId?: string;
  winnerAdvancesToSlot?: 'teamA' | 'teamB';
}

// ======================== SPONSORSHIP & ADVERTISING MODULE ========================

export type SponsorPackageTier =
  | 'TITLE_SPONSOR'
  | 'GOLD_SPONSOR'
  | 'SILVER_SPONSOR'
  | 'MATCH_SPONSOR'
  | 'CUSTOM_SPONSOR';

export type SponsorPlacement =
  | 'tournament_header'
  | 'tournament_banner'
  | 'tournament_home'
  | 'fixtures'
  | 'points_table'
  | 'team_page'
  | 'match_preview'
  | 'live_match'
  | 'live_score'
  | 'scorecard'
  | 'ball_commentary'
  | 'match_result'
  | 'player_of_match'
  | 'tournament_leaderboard'
  | 'tournament_winner'
  | 'tournament_runner_up'
  | 'tournament_closing';

export type SponsorStatus = 'Pending' | 'Approved' | 'Active' | 'Expired' | 'Rejected';

export type SponsorPaymentStatus =
  | 'Payment Pending'
  | 'Payment Submitted'
  | 'Payment Verified'
  | 'Payment Failed'
  | 'Refunded';

export type SponsorshipPaymentMethod =
  | 'JazzCash'
  | 'EasyPaisa'
  | 'Bank Transfer'
  | 'Cash'
  | 'Credit/Debit Card';

export interface SponsorPackage {
  id: string;
  tier: SponsorPackageTier;
  name: string;
  price: number;
  description: string;
  allowedPlacements: SponsorPlacement[];
  priority: number; // 1 = highest (Title), 2 = Gold, 3 = Silver, 4 = Match, 5 = Custom
  isCustom?: boolean;
}

export interface SponsorSocialLinks {
  facebook?: string;
  instagram?: string;
  locationMapUrl?: string;
}

export interface Sponsor {
  id: string;
  tournamentId: string;
  tournamentName?: string;
  matchId?: string; // Optional: linked to a specific match if packageTier === 'MATCH_SPONSOR'
  matchTitle?: string;
  name: string; // Contact person name
  businessName: string;
  businessCategory: string; // e.g. Electronics, Sports Goods, Telecom, Food, Healthcare, Real Estate, Education
  contactNumber: string;
  whatsappNumber: string;
  email?: string;
  websiteUrl?: string;
  socialLinks?: SponsorSocialLinks;
  shortDescription: string;
  packageId: string;
  packageName: string;
  packageTier: SponsorPackageTier;
  sponsorshipAmount: number;
  status: SponsorStatus;
  paymentStatus: SponsorPaymentStatus;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  logoUrl: string;
  bannerUrl: string;
  posterUrl?: string;
  placements: SponsorPlacement[];
  priority: number; // Default based on package, admin can override
  rotationMode: 'fixed' | 'rotating';
  rotationDurationSeconds: number; // Duration before rotating to next sponsor in placement
  impressions: number;
  clicks: number;
  createdAt: string;
  updatedAt: string;
  adminNotes?: string;
}

export interface SponsorshipRequest {
  id: string;
  businessName: string;
  contactPerson: string;
  phone: string;
  whatsapp: string;
  email: string;
  businessCategory: string;
  tournamentId: string;
  matchId?: string;
  preferredPackageId: string;
  preferredPlacements: SponsorPlacement[];
  sponsorshipAmount: number;
  logoUrl: string;
  bannerUrl: string;
  adText: string;
  websiteOrSocial?: string;
  notes?: string;
  status: SponsorStatus;
  createdAt: string;
}

export interface SponsorshipPayment {
  id: string;
  sponsorId: string;
  sponsorName: string;
  businessName: string;
  tournamentId: string;
  tournamentName?: string;
  amount: number;
  paymentMethod: SponsorshipPaymentMethod;
  transactionNumber: string;
  paymentDate: string;
  verificationStatus: SponsorPaymentStatus;
  adminNotes?: string;
  verifiedBy?: string;
  verifiedAt?: string;
}

export interface SponsorshipRevenueSummary {
  totalRevenue: number;
  verifiedRevenue: number;
  pendingRevenue: number;
  activeSponsorshipsCount: number;
  pendingRequestsCount: number;
  totalSponsorsCount: number;
  expiredSponsorsCount: number;
  totalImpressions: number;
  totalClicks: number;
  averageCTR: number;
  revenueByTournament: { tournamentId: string; tournamentName: string; amount: number; verifiedAmount: number }[];
  revenueByPackage: { packageTier: SponsorPackageTier; packageName: string; amount: number; count: number }[];
  revenueByMonth: { monthYear: string; amount: number; verifiedAmount: number }[];
}

export * from './types/broadcastTypes';
