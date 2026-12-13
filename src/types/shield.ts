export type ShieldPostureLevel = 'GUARDED' | 'ELEVATED' | 'HIGH_ALERT' | 'LOCKDOWN';

export type AttackVectorType =
  | 'HEADER_FORGERY'
  | 'PATH_TRAVERSAL'
  | 'SQL_XSS_INJECTION'
  | 'PROTOTYPE_POLLUTION'
  | 'HONEYPOT_DECOY_HIT'
  | 'SENSITIVE_FILE_PROBE'
  | 'CREDENTIAL_BRUTE_FORCE'
  | 'PRIVILEGE_ESCALATION_PROBE'
  | 'RATE_FLOOD'
  | 'SSRF_PROBE'
  | 'WS_UNAUTHORIZED_PROBE'
  | 'QUARANTINE_EVASION';

export interface DefenseShieldState {
  id: string;
  name: string;
  layer: number;
  role: string;
  executionRank: number;
  slotCoordinate: string;
  polymorphicCode: string;
  keyFingerprint: string;
  status: 'ACTIVE' | 'SHIFTED' | 'ENGAGED' | 'LOCKED';
  blocksCount: number;
  lastShiftedAt: string;
  lastTriggeredAt?: string;
}

export interface AttackerDigitalFootprint {
  ipAddress: string;
  forwardedChain: string[];
  fingerprintHash: string;
  country: string;
  countryCode: string;
  region: string;
  city: string;
  timezone: string;
  language: string;
  os: string;
  browser: string;
  deviceType: 'Mobile' | 'Tablet' | 'Desktop' | 'API' | 'CLI / Scanner';
  userAgent: string;
  originHeader?: string;
  refererHeader?: string;
  headerShapeSignature: string;
}

export interface ShieldIntrusionIncident {
  id: string;
  detectedAt: string;
  severity: 'WARN' | 'HIGH' | 'CRITICAL';
  attackVector: AttackVectorType;
  shieldTrippedId: string;
  shieldTrippedName: string;
  method: string;
  targetPath: string;
  querySummary?: string;
  whereFromSummary: string;
  howItHappened: string;
  actionTaken: 'BLOCKED_AND_SHIFTED' | 'QUARANTINED_IP' | 'TRAP_CAPTURED';
  epochBefore: number;
  epochAfter: number;
  shiftedCoordinatesSummary: string;
  footprint: AttackerDigitalFootprint;
  strikeCountForIp: number;
}

export interface QuarantinedIpRecord {
  ipAddress: string;
  reason: string;
  lastVector: AttackVectorType;
  country: string;
  city: string;
  fingerprintHash: string;
  strikes: number;
  quarantinedAt: string;
  expiresAt: string;
}

export interface AdaptiveShieldStatusSnapshot {
  generatedAt: string;
  mutationEpoch: number;
  posture: ShieldPostureLevel;
  topologyDigest: string;
  activeDecoyPrefix: string;
  lastRotationReason?: string;
  lastRotatedAt: string;
  totalAttacksBlocked: number;
  totalRotations: number;
  activeQuarantineCount: number;
  shields: DefenseShieldState[];
  quarantinedIps: QuarantinedIpRecord[];
  recentIncidents: ShieldIntrusionIncident[];
  attackVectorBreakdown: Array<{ vector: AttackVectorType; count: number }>;
  topSourceCountries: Array<{ country: string; countryCode: string; count: number }>;
}
