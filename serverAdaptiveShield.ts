import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type express from 'express';
import type http from 'node:http';
import { resolveLocationFromRequest } from './serverLocationAnalytics';
import type {
  AdaptiveShieldStatusSnapshot,
  AttackVectorType,
  AttackerDigitalFootprint,
  DefenseShieldState,
  QuarantinedIpRecord,
  ShieldIntrusionIncident,
  ShieldPostureLevel,
} from './src/types/shield';

const DATA_DIR = path.join(process.cwd(), 'data');
const SHIELD_FORENSICS_FILE = path.join(DATA_DIR, 'shield_forensics.json');

const BASE_SHIELDS: Array<{ id: string; name: string; layer: number; role: string }> = [
  {
    id: 'shield_1_perimeter',
    name: 'Shield 1 · Perimeter & Probe Barrier',
    layer: 1,
    role: 'Blocks spoofed headers, traversal attempts, and sensitive file scanners at the outer edge.',
  },
  {
    id: 'shield_2_polymorphic',
    name: 'Shield 2 · Polymorphic Cipher Lattice',
    layer: 2,
    role: 'Rotates cryptographic HMAC epoch keys and dynamic verification vectors upon breach.',
  },
  {
    id: 'shield_3_honeypot',
    name: 'Shield 3 · Shifting Honeypot Maze',
    layer: 3,
    role: 'Deploys morphing decoy endpoints that trap automated scanners and recon probes.',
  },
  {
    id: 'shield_4_ratelimit',
    name: 'Shield 4 · Adaptive Burst Containment',
    layer: 4,
    role: 'Dynamically tightens IP burst quotas and brute-force cooldowns as threat posture rises.',
  },
  {
    id: 'shield_5_payload',
    name: 'Shield 5 · Payload & Prototype Guard',
    layer: 5,
    role: 'Inspects nested JSON & query trees for prototype pollution, script injections, and SSRF.',
  },
  {
    id: 'shield_6_session',
    name: 'Shield 6 · Session & Privilege Seal',
    layer: 6,
    role: 'Locks admin mutations to verified server sessions and elevates step-up posture.',
  },
  {
    id: 'shield_7_forensics',
    name: 'Shield 7 · Forensics & Autonomous Quarantine',
    layer: 7,
    role: 'Captures IP, geo, device fingerprint, attack timeline, and enforces automatic IP containment.',
  },
];

interface PersistedShieldStore {
  version: number;
  mutationEpoch: number;
  posture: ShieldPostureLevel;
  totalAttacksBlocked: number;
  totalRotations: number;
  lastRotationReason?: string;
  lastRotatedAt: string;
  shields: DefenseShieldState[];
  quarantinedIps: QuarantinedIpRecord[];
  recentIncidents: ShieldIntrusionIncident[];
}

interface IpStrikeWindow {
  strikes: number;
  lastStrikeAt: number;
  timestamps: number[];
}

interface EphemeralRateWindow {
  timestamps: number[];
}

const FORGED_HEADERS = ['x-user-role', 'x-role', 'x-admin-override', 'x-impersonate-role', 'x-app-admin'];

const SENSITIVE_FILE_PROBES = [
  '/.env',
  '/.git',
  '/.aws',
  '/.ssh',
  '/wp-login',
  '/wp-admin',
  '/phpmyadmin',
  '/xmlrpc.php',
  '/etc/passwd',
  '/server.ts',
  '/package.json',
  '/data/users.json',
  '/data/sessions.json',
  '/data/payments.json',
];

const DECOY_PATH_PATTERNS = [
  '/api/shield/decoy/',
  '/api/internal-vault',
  '/api/_debug',
  '/api/v0/admin-export',
  '/api/system/dump',
  '/api/root/shell',
];

const INJECTION_REGEX =
  /(<\s*script\b|javascript\s*:|\bonerror\s*=|\bonload\s*=|\bunion\s+select\b|\bdrop\s+table\b|;\s*--\s|'\s*or\s+['"]?1['"]?\s*=\s*['"]?1)/i;

const TRAVERSAL_REGEX = /(\.\.[/\\]|%2e%2e[%2f%5c]|%252e%252e|\0)/i;

const SSRF_METADATA_REGEX = /(169\.254\.169\.254|metadata\.google\.internal|100\.100\.100\.200)/i;

function randomCodeSegment(bytes = 4): string {
  return crypto.randomBytes(bytes).toString('hex').toUpperCase();
}

function buildDynamicSlotCoordinate(layer: number, epoch: number): string {
  const sector = crypto.randomBytes(2).toString('hex').toUpperCase();
  const vector = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `L${layer}-E${epoch}-${sector}:${vector}`;
}

function buildPolymorphicCode(shieldId: string, epoch: number, masterKey: string): string {
  const digest = crypto
    .createHmac('sha256', masterKey)
    .update(`${shieldId}:${epoch}:${crypto.randomBytes(8).toString('hex')}`)
    .digest('hex')
    .slice(0, 14)
    .toUpperCase();
  return `POLY-${digest.slice(0, 4)}-${digest.slice(4, 9)}-${digest.slice(9, 14)}`;
}

/**
 * Cryptographic Fisher-Yates shuffle using CSPRNG
 */
function cryptoShuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

class AdaptiveShieldEngine {
  private mutationEpoch = 1;
  private posture: ShieldPostureLevel = 'GUARDED';
  private masterEpochKey = crypto.randomBytes(32).toString('hex');
  private activeDecoyPrefix = `/api/shield/decoy/${randomCodeSegment(3).toLowerCase()}`;
  private lastRotationReason: string | undefined;
  private lastRotatedAt = new Date().toISOString();
  private totalAttacksBlocked = 0;
  private totalRotations = 0;

  private shields: DefenseShieldState[] = [];
  private quarantinedIps = new Map<string, QuarantinedIpRecord>();
  private recentIncidents: ShieldIntrusionIncident[] = [];
  private ipStrikeTracker = new Map<string, IpStrikeWindow>();
  private apiRateWindow = new Map<string, EphemeralRateWindow>();
  private authFailWindow = new Map<string, EphemeralRateWindow>();

  private persistTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.initOrLoad();
  }

  private initOrLoad() {
    const now = new Date().toISOString();
    let loaded = false;

    try {
      if (fs.existsSync(SHIELD_FORENSICS_FILE)) {
        const raw = fs.readFileSync(SHIELD_FORENSICS_FILE, 'utf-8');
        if (raw.trim()) {
          const parsed = JSON.parse(raw) as Partial<PersistedShieldStore>;
          if (parsed && Array.isArray(parsed.shields) && parsed.shields.length === BASE_SHIELDS.length) {
            this.mutationEpoch = Math.max(1, Number(parsed.mutationEpoch) || 1);
            this.posture = (parsed.posture as ShieldPostureLevel) || 'GUARDED';
            this.totalAttacksBlocked = Number(parsed.totalAttacksBlocked) || 0;
            this.totalRotations = Number(parsed.totalRotations) || 0;
            this.lastRotationReason = parsed.lastRotationReason;
            this.lastRotatedAt = parsed.lastRotatedAt || now;
            this.shields = parsed.shields;
            this.recentIncidents = Array.isArray(parsed.recentIncidents) ? parsed.recentIncidents.slice(0, 120) : [];
            const nowMs = Date.now();
            if (Array.isArray(parsed.quarantinedIps)) {
              for (const q of parsed.quarantinedIps) {
                if (q?.ipAddress && new Date(q.expiresAt).getTime() > nowMs) {
                  this.quarantinedIps.set(q.ipAddress, q);
                }
              }
            }
            loaded = true;
          }
        }
      }
    } catch {
      loaded = false;
    }

    if (!loaded) {
      this.shields = BASE_SHIELDS.map((b, idx) => ({
        id: b.id,
        name: b.name,
        layer: b.layer,
        role: b.role,
        executionRank: idx + 1,
        slotCoordinate: buildDynamicSlotCoordinate(b.layer, this.mutationEpoch),
        polymorphicCode: buildPolymorphicCode(b.id, this.mutationEpoch, this.masterEpochKey),
        keyFingerprint: crypto.randomBytes(6).toString('hex').toUpperCase(),
        status: 'ACTIVE',
        blocksCount: 0,
        lastShiftedAt: now,
      }));
    }
  }

  private schedulePersist() {
    if (this.persistTimer) return;
    this.persistTimer = setTimeout(() => {
      this.persistTimer = null;
      this.flushPersist();
    }, 600);
    if (typeof this.persistTimer.unref === 'function') {
      this.persistTimer.unref();
    }
  }

  public flushPersist() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const nowMs = Date.now();
      const activeQuarantines = Array.from(this.quarantinedIps.values()).filter(
        (q) => new Date(q.expiresAt).getTime() > nowMs
      );
      const payload: PersistedShieldStore = {
        version: 1,
        mutationEpoch: this.mutationEpoch,
        posture: this.posture,
        totalAttacksBlocked: this.totalAttacksBlocked,
        totalRotations: this.totalRotations,
        lastRotationReason: this.lastRotationReason,
        lastRotatedAt: this.lastRotatedAt,
        shields: this.shields,
        quarantinedIps: activeQuarantines,
        recentIncidents: this.recentIncidents.slice(0, 120),
      };
      const tmp = `${SHIELD_FORENSICS_FILE}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(payload, null, 2), 'utf-8');
      fs.renameSync(tmp, SHIELD_FORENSICS_FILE);
    } catch {
      // ignore disk errors
    }
  }

  public getEpoch(): number {
    return this.mutationEpoch;
  }

  public getPosture(): ShieldPostureLevel {
    return this.posture;
  }

  public getTopologyDigest(): string {
    return crypto
      .createHmac('sha256', this.masterEpochKey)
      .update(this.shields.map((s) => `${s.id}:${s.executionRank}:${s.slotCoordinate}:${s.polymorphicCode}`).join('|'))
      .digest('hex')
      .slice(0, 20)
      .toUpperCase();
  }

  public extractDigitalFootprint(
    req: express.Request | http.IncomingMessage,
    rawIpOverride?: string
  ): AttackerDigitalFootprint {
    const headers = req.headers || {};
    const fwdRaw = String(headers['x-forwarded-for'] || '');
    const forwardedChain = fwdRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const ipAddress =
      rawIpOverride ||
      String(headers['cf-connecting-ip'] || '').trim() ||
      forwardedChain[0] ||
      String(headers['x-real-ip'] || '').trim() ||
      (req as any).ip ||
      req.socket?.remoteAddress ||
      '0.0.0.0';

    const userAgent = String(headers['user-agent'] || 'Unknown').slice(0, 260);
    const acceptLang = String(headers['accept-language'] || '').slice(0, 100);
    const acceptHdr = String(headers['accept'] || '').slice(0, 120);
    const headerNames = Object.keys(headers)
      .map((k) => k.toLowerCase())
      .sort()
      .join(',');

    const headerShapeSignature = crypto
      .createHash('sha256')
      .update(`${headerNames}|${acceptHdr}|${acceptLang}`)
      .digest('hex')
      .slice(0, 12)
      .toUpperCase();

    const fingerprintHash = crypto
      .createHash('sha256')
      .update(`${ipAddress}|${userAgent}|${headerShapeSignature}`)
      .digest('hex')
      .slice(0, 24)
      .toUpperCase();

    const geo = resolveLocationFromRequest({
      headers,
      rawIp: ipAddress,
      timestamp: new Date().toISOString(),
    });

    const isScanner =
      /curl|wget|python|nikto|sqlmap|nuclei|nmap|burp|postman|insomnia|zgrab|gobuster|ffuf|axios|node-fetch|bot|scanner/i.test(
        userAgent
      );

    return {
      ipAddress: geo.ipAddress || ipAddress,
      forwardedChain,
      fingerprintHash,
      country: geo.country || 'Unknown',
      countryCode: geo.countryCode || 'XX',
      region: geo.region || 'Unknown',
      city: geo.city || 'Unknown',
      timezone: geo.timezone || 'UTC',
      language: geo.language || 'Unknown',
      os: geo.os || 'Unknown',
      browser: geo.browser || 'Unknown',
      deviceType: isScanner ? 'CLI / Scanner' : geo.deviceType,
      userAgent,
      originHeader: typeof headers.origin === 'string' ? headers.origin.slice(0, 160) : undefined,
      refererHeader: typeof headers.referer === 'string' ? headers.referer.slice(0, 160) : undefined,
      headerShapeSignature,
    };
  }

  /**
   * Moving-Target Defense Rotation:
   * Immediately permutes remaining shields' execution slots, cryptographic coordinates,
   * ephemeral keys, and decoy coordinates whenever an outer or inner shield detects tampering.
   */
  public rotateShieldMatrix(reason: string, triggeredShieldId?: string): {
    epochBefore: number;
    epochAfter: number;
    shiftedSummary: string;
  } {
    const epochBefore = this.mutationEpoch;
    this.mutationEpoch += 1;
    this.totalRotations += 1;
    const now = new Date().toISOString();

    this.masterEpochKey = crypto.randomBytes(32).toString('hex');
    this.activeDecoyPrefix = `/api/shield/decoy/${randomCodeSegment(3).toLowerCase()}`;
    this.lastRotationReason = reason;
    this.lastRotatedAt = now;

    // Permute Shields 2..7 execution order cleanly via CSPRNG Fisher-Yates
    const firstShield = this.shields.find((s) => s.id === 'shield_1_perimeter');
    const remainingShields = this.shields.filter((s) => s.id !== 'shield_1_perimeter');
    const permuted = cryptoShuffle(remainingShields);

    const nextShields: DefenseShieldState[] = [];
    if (firstShield) {
      const triggered = firstShield.id === triggeredShieldId;
      nextShields.push({
        ...firstShield,
        executionRank: 1,
        slotCoordinate: buildDynamicSlotCoordinate(firstShield.layer, this.mutationEpoch),
        polymorphicCode: buildPolymorphicCode(firstShield.id, this.mutationEpoch, this.masterEpochKey),
        keyFingerprint: crypto.randomBytes(6).toString('hex').toUpperCase(),
        status: triggered ? 'ENGAGED' : 'SHIFTED',
        blocksCount: triggered ? firstShield.blocksCount + 1 : firstShield.blocksCount,
        lastShiftedAt: now,
        lastTriggeredAt: triggered ? now : firstShield.lastTriggeredAt,
      });
    }

    permuted.forEach((sh, index) => {
      const triggered = sh.id === triggeredShieldId;
      nextShields.push({
        ...sh,
        executionRank: index + 2,
        slotCoordinate: buildDynamicSlotCoordinate(sh.layer, this.mutationEpoch),
        polymorphicCode: buildPolymorphicCode(sh.id, this.mutationEpoch, this.masterEpochKey),
        keyFingerprint: crypto.randomBytes(6).toString('hex').toUpperCase(),
        status: triggered ? 'ENGAGED' : 'SHIFTED',
        blocksCount: triggered ? sh.blocksCount + 1 : sh.blocksCount,
        lastShiftedAt: now,
        lastTriggeredAt: triggered ? now : sh.lastTriggeredAt,
      });
    });

    this.shields = nextShields;

    // Escalate defense posture based on recent strike cadence & active quarantines
    const nowMs = Date.now();
    const activeQuarantines = Array.from(this.quarantinedIps.values()).filter(
      (q) => new Date(q.expiresAt).getTime() > nowMs
    ).length;
    const recent15m = this.recentIncidents.filter(
      (i) => nowMs - new Date(i.detectedAt).getTime() <= 15 * 60_000
    ).length;

    if (activeQuarantines >= 3 || recent15m >= 12) {
      this.posture = 'LOCKDOWN';
    } else if (activeQuarantines >= 1 || recent15m >= 5) {
      this.posture = 'HIGH_ALERT';
    } else if (recent15m >= 1) {
      this.posture = 'ELEVATED';
    } else {
      this.posture = 'GUARDED';
    }

    const shiftedSummary = permuted
      .slice(0, 4)
      .map((s, idx) => {
        const updated = nextShields.find((ns) => ns.id === s.id);
        return `${s.id.replace('shield_', 'S')}→Rank#${idx + 2}[${updated?.polymorphicCode || ''}]`;
      })
      .join(' · ');

    this.schedulePersist();
    return {
      epochBefore,
      epochAfter: this.mutationEpoch,
      shiftedSummary,
    };
  }

  private recordStrikeAndMaybeQuarantine(
    footprint: AttackerDigitalFootprint,
    vector: AttackVectorType,
    immediateQuarantine: boolean
  ): { strikes: number; quarantined: boolean } {
    const ip = footprint.ipAddress || '0.0.0.0';
    const nowMs = Date.now();
    const existing = this.ipStrikeTracker.get(ip) || { strikes: 0, lastStrikeAt: nowMs, timestamps: [] };
    existing.timestamps = existing.timestamps.filter((t) => nowMs - t <= 5 * 60_000);
    existing.timestamps.push(nowMs);
    existing.strikes = existing.timestamps.length;
    existing.lastStrikeAt = nowMs;
    this.ipStrikeTracker.set(ip, existing);

    // Threshold: instant quarantine for external honeypot trap hits or >= 3 malicious strikes within 5 mins.
    // Loopback/localhost (Vite/local test harness traffic without X-Forwarded-For) requires >= 30 strikes so consecutive RBAC test suites never self-lockout,
    // while still blocking individual malicious requests, capturing forensics, and shifting all 7 shields on every attempt.
    const isLoopback = ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
    const threshold = isLoopback ? 30 : 3;

    let quarantined = false;
    if ((immediateQuarantine && !isLoopback) || existing.strikes >= threshold) {
      const durationMs = this.posture === 'LOCKDOWN' ? 60 * 60_000 : 15 * 60_000;
      const qRec: QuarantinedIpRecord = {
        ipAddress: ip,
        reason: immediateQuarantine
          ? `Triggered shifting honeypot trap (${vector})`
          : `Exceeded intrusion strike limit (${existing.strikes} breaches in 5m)`,
        lastVector: vector,
        country: footprint.country,
        city: footprint.city,
        fingerprintHash: footprint.fingerprintHash,
        strikes: existing.strikes,
        quarantinedAt: new Date(nowMs).toISOString(),
        expiresAt: new Date(nowMs + durationMs).toISOString(),
      };
      this.quarantinedIps.set(ip, qRec);
      quarantined = true;
    }

    return { strikes: existing.strikes, quarantined };
  }

  public isIpQuarantined(ip: string): QuarantinedIpRecord | null {
    const rec = this.quarantinedIps.get(ip);
    if (!rec) return null;
    if (new Date(rec.expiresAt).getTime() <= Date.now()) {
      this.quarantinedIps.delete(ip);
      this.schedulePersist();
      return null;
    }
    return rec;
  }

  public unblockIp(ip: string): boolean {
    const existed = this.quarantinedIps.delete(ip);
    this.ipStrikeTracker.delete(ip);
    this.apiRateWindow.delete(ip);
    this.authFailWindow.delete(ip);
    if (this.quarantinedIps.size === 0 && this.posture === 'LOCKDOWN') {
      this.posture = 'ELEVATED';
    }
    this.schedulePersist();
    return existed;
  }

  public registerBreachAttempt(params: {
    req: express.Request | http.IncomingMessage;
    shieldId: string;
    vector: AttackVectorType;
    severity: 'WARN' | 'HIGH' | 'CRITICAL';
    method: string;
    targetPath: string;
    querySummary?: string;
    howItHappened: string;
    immediateQuarantine?: boolean;
    skipQuarantineStrike?: boolean;
  }): ShieldIntrusionIncident {
    const footprint = this.extractDigitalFootprint(params.req);
    const { strikes, quarantined } = params.skipQuarantineStrike
      ? {
          strikes: this.ipStrikeTracker.get(footprint.ipAddress || '0.0.0.0')?.strikes || 0,
          quarantined: false,
        }
      : this.recordStrikeAndMaybeQuarantine(
          footprint,
          params.vector,
          Boolean(params.immediateQuarantine)
        );

    this.totalAttacksBlocked += 1;
    const rotation = this.rotateShieldMatrix(
      `${params.vector} from ${footprint.ipAddress} (${footprint.country})`,
      params.shieldId
    );

    const trippedShield = BASE_SHIELDS.find((s) => s.id === params.shieldId) || BASE_SHIELDS[0];
    const incident: ShieldIntrusionIncident = {
      id: `inc_${crypto.randomBytes(5).toString('hex')}`,
      detectedAt: new Date().toISOString(),
      severity: quarantined ? 'CRITICAL' : params.severity,
      attackVector: params.vector,
      shieldTrippedId: trippedShield.id,
      shieldTrippedName: trippedShield.name,
      method: params.method,
      targetPath: String(params.targetPath || '').slice(0, 220),
      querySummary: params.querySummary ? params.querySummary.slice(0, 160) : undefined,
      whereFromSummary: `${footprint.ipAddress} · ${footprint.city}, ${footprint.country} · ${footprint.os}/${footprint.browser} (${footprint.deviceType})`,
      howItHappened: params.howItHappened,
      actionTaken: quarantined
        ? 'QUARANTINED_IP'
        : params.vector === 'HONEYPOT_DECOY_HIT'
        ? 'TRAP_CAPTURED'
        : 'BLOCKED_AND_SHIFTED',
      epochBefore: rotation.epochBefore,
      epochAfter: rotation.epochAfter,
      shiftedCoordinatesSummary: rotation.shiftedSummary,
      footprint,
      strikeCountForIp: strikes,
    };

    this.recentIncidents.unshift(incident);
    if (this.recentIncidents.length > 120) {
      this.recentIncidents.length = 120;
    }

    this.schedulePersist();
    return incident;
  }

  private scanObjectForThreats(
    value: unknown,
    depth = 0
  ): { vector: AttackVectorType; detail: string; shieldId: string } | null {
    if (depth > 6 || value === null || value === undefined) return null;

    if (typeof value === 'string') {
      if (value.includes('\0')) {
        return {
          shieldId: 'shield_5_payload',
          vector: 'PATH_TRAVERSAL',
          detail: 'Null-byte control sequence injected inside string field.',
        };
      }
      if (value.length <= 2000 && INJECTION_REGEX.test(value)) {
        return {
          shieldId: 'shield_5_payload',
          vector: 'SQL_XSS_INJECTION',
          detail: 'Executable script or SQL injection pattern detected in request payload.',
        };
      }
      if (SSRF_METADATA_REGEX.test(value)) {
        return {
          shieldId: 'shield_5_payload',
          vector: 'SSRF_PROBE',
          detail: 'Cloud instance metadata / internal SSRF endpoint targeted in payload.',
        };
      }
      return null;
    }

    if (Array.isArray(value)) {
      for (let i = 0; i < Math.min(value.length, 40); i++) {
        const hit = this.scanObjectForThreats(value[i], depth + 1);
        if (hit) return hit;
      }
      return null;
    }

    if (typeof value === 'object') {
      const obj = value as Record<string, unknown>;
      for (const key of Object.keys(obj)) {
        if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
          return {
            shieldId: 'shield_5_payload',
            vector: 'PROTOTYPE_POLLUTION',
            detail: `Prototype pollution key "${key}" detected in JSON structure.`,
          };
        }
        const hit = this.scanObjectForThreats(obj[key], depth + 1);
        if (hit) return hit;
      }
    }
    return null;
  }

  /**
   * Inspects incoming requests across Perimeter, Honeypot, Rate, and Payload Shields.
   * Returns null if safe, or returns the blocking incident + HTTP status.
   */
  public inspectHttpRequest(
    req: express.Request,
    options?: { isAuthoritativeAdmin?: boolean }
  ): {
    blocked: boolean;
    httpStatus: number;
    incident?: ShieldIntrusionIncident;
    errorMessage?: string;
  } {
    const rawPath = (req.originalUrl || req.url || req.path || '').split('?')[0];
    const lowerPath = rawPath.toLowerCase();
    const rawUrl = (req.originalUrl || req.url || '').slice(0, 400);
    const footprint = this.extractDigitalFootprint(req);
    const ip = footprint.ipAddress;

    // Never block SPA shell HTML/boot files or authentication endpoints via IP quarantine so legitimate admins & regular users can always sign in
    const isAuthOrAppBootRoute =
      !lowerPath.startsWith('/api/') ||
      lowerPath === '/api/health' ||
      lowerPath === '/api/shields/matrix-pulse' ||
      lowerPath.startsWith('/api/auth/');

    // 1. Check Active IP Quarantine (Verified App Admin sessions and auth/boot routes bypass quarantine lockout safely)
    const quarantine = this.isIpQuarantined(ip);
    if (quarantine && !options?.isAuthoritativeAdmin && !isAuthOrAppBootRoute) {
      const incident = this.registerBreachAttempt({
        req,
        shieldId: 'shield_7_forensics',
        vector: 'QUARANTINE_EVASION',
        severity: 'CRITICAL',
        method: req.method,
        targetPath: rawPath,
        howItHappened: `Quarantined source IP (${ip}) attempted access during active containment lockout; shields rotated again.`,
      });
      return {
        blocked: true,
        httpStatus: 403,
        incident,
        errorMessage: 'Access denied by Adaptive Defense Matrix (Source quarantined).',
      };
    }

    // 2. Shield 1: Forged Privilege Header Check
    const forgedHdr = FORGED_HEADERS.find((h) => req.headers[h] !== undefined);
    if (forgedHdr) {
      const incident = this.registerBreachAttempt({
        req,
        shieldId: 'shield_1_perimeter',
        vector: 'HEADER_FORGERY',
        severity: 'HIGH',
        method: req.method,
        targetPath: rawPath,
        howItHappened: `Client injected spoofed privilege header "${forgedHdr}" attempting unauthorized elevation.`,
      });
      return {
        blocked: true,
        httpStatus: 403,
        incident,
        errorMessage: 'Forbidden: forged privilege header blocked & defense shields shifted.',
      };
    }

    // 3. Shield 3: Shifting Honeypot & Sensitive File Probe Trap
    const isDecoyPath =
      lowerPath.startsWith(this.activeDecoyPrefix) ||
      DECOY_PATH_PATTERNS.some((p) => lowerPath.startsWith(p));
    if (isDecoyPath) {
      const incident = this.registerBreachAttempt({
        req,
        shieldId: 'shield_3_honeypot',
        vector: 'HONEYPOT_DECOY_HIT',
        severity: 'CRITICAL',
        method: req.method,
        targetPath: rawPath,
        howItHappened: `Attacker probed shifting decoy honeypot coordinate "${rawPath}". Coordinates re-randomized.`,
        immediateQuarantine: true,
      });
      return {
        blocked: true,
        httpStatus: 403,
        incident,
        errorMessage: 'Security barrier triggered: decoy trap activated.',
      };
    }

    const matchedFileProbe = SENSITIVE_FILE_PROBES.find(
      (probe) => lowerPath === probe || lowerPath.startsWith(`${probe}/`) || lowerPath.endsWith(probe)
    );
    if (matchedFileProbe) {
      const incident = this.registerBreachAttempt({
        req,
        shieldId: 'shield_1_perimeter',
        vector: 'SENSITIVE_FILE_PROBE',
        severity: 'HIGH',
        method: req.method,
        targetPath: rawPath,
        howItHappened: `Automated or manual scan targeted restricted file path "${matchedFileProbe}".`,
      });
      return {
        blocked: true,
        httpStatus: 403,
        incident,
        errorMessage: 'Access denied: restricted system probe blocked.',
      };
    }

    // 4. Shield 1: Traversal / Injection in URL & Query
    if (TRAVERSAL_REGEX.test(rawUrl)) {
      const incident = this.registerBreachAttempt({
        req,
        shieldId: 'shield_1_perimeter',
        vector: 'PATH_TRAVERSAL',
        severity: 'HIGH',
        method: req.method,
        targetPath: rawPath,
        querySummary: rawUrl,
        howItHappened: `Directory traversal pattern detected inside request URI ("${rawUrl.slice(0, 90)}").`,
      });
      return {
        blocked: true,
        httpStatus: 400,
        incident,
        errorMessage: 'Malformed request path blocked by Shield 1.',
      };
    }

    // Skip deep body SQL/XSS inspection on legitimate AI prompt / Dev Robot / Research / Match text routes,
    // and strip raw password strings before scanning auth bodies (still checking prototype pollution everywhere!)
    const isNaturalLanguageEndpoint =
      lowerPath.startsWith('/api/ai/') ||
      lowerPath.startsWith('/api/help/') ||
      lowerPath.startsWith('/api/admin/system/') ||
      lowerPath.startsWith('/api/matches');

    if (req.body && typeof req.body === 'object') {
      // Always check Prototype Pollution on ALL routes (even AI & Auth routes)
      const protoHit = this.hasPrototypePollutionKey(req.body);
      if (protoHit) {
        const incident = this.registerBreachAttempt({
          req,
          shieldId: 'shield_5_payload',
          vector: 'PROTOTYPE_POLLUTION',
          severity: 'CRITICAL',
          method: req.method,
          targetPath: rawPath,
          howItHappened: `Attempted JSON prototype pollution via key "${protoHit}" on ${req.method} ${rawPath}.`,
        });
        return {
          blocked: true,
          httpStatus: 400,
          incident,
          errorMessage: 'Rejected unsafe payload structure.',
        };
      }

      if (!isNaturalLanguageEndpoint && req.method !== 'GET') {
        let bodyToScan: unknown = req.body;
        if (lowerPath.startsWith('/api/auth/') && !Array.isArray(req.body)) {
          const sanitizedClone: Record<string, unknown> = { ...(req.body as Record<string, unknown>) };
          delete sanitizedClone.password;
          delete sanitizedClone.newPassword;
          delete sanitizedClone.confirmPassword;
          delete sanitizedClone.oldPassword;
          delete sanitizedClone.currentPassword;
          bodyToScan = sanitizedClone;
        }
        const bodyThreat = this.scanObjectForThreats(bodyToScan);
        if (bodyThreat) {
          const incident = this.registerBreachAttempt({
            req,
            shieldId: bodyThreat.shieldId,
            vector: bodyThreat.vector,
            severity: 'HIGH',
            method: req.method,
            targetPath: rawPath,
            howItHappened: `${bodyThreat.detail} (Endpoint: ${req.method} ${rawPath}).`,
          });
          return {
            blocked: true,
            httpStatus: 400,
            incident,
            errorMessage: 'Request blocked by deep payload inspection shield.',
          };
        }
      }
    }

    // 5. Shield 4: Adaptive Rate & Flood Limiter on API endpoints
    if (lowerPath.startsWith('/api/') && !lowerPath.startsWith('/api/admin/architecture/')) {
      const nowMs = Date.now();
      const win = this.apiRateWindow.get(ip) || { timestamps: [] };
      win.timestamps = win.timestamps.filter((t) => nowMs - t <= 10_000);
      win.timestamps.push(nowMs);
      this.apiRateWindow.set(ip, win);

      const isLoopback = ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
      const limit =
        isLoopback
          ? 600
          : this.posture === 'LOCKDOWN'
          ? 70
          : this.posture === 'HIGH_ALERT'
          ? 110
          : 160;

      if (win.timestamps.length > limit && !options?.isAuthoritativeAdmin) {
        const incident = this.registerBreachAttempt({
          req,
          shieldId: 'shield_4_ratelimit',
          vector: 'RATE_FLOOD',
          severity: 'HIGH',
          method: req.method,
          targetPath: rawPath,
          howItHappened: `Burst flood exceeded adaptive 10s quota (${win.timestamps.length}/${limit} reqs) under ${this.posture} posture.`,
        });
        return {
          blocked: true,
          httpStatus: 429,
          incident,
          errorMessage: 'Rate limit exceeded: Adaptive Defense Shield engaged.',
        };
      }
    }

    return { blocked: false, httpStatus: 200 };
  }

  private hasPrototypePollutionKey(obj: unknown, depth = 0): string | null {
    if (depth > 6 || !obj || typeof obj !== 'object') return null;
    if (Array.isArray(obj)) {
      for (let i = 0; i < Math.min(obj.length, 30); i++) {
        const found = this.hasPrototypePollutionKey(obj[i], depth + 1);
        if (found) return found;
      }
      return null;
    }
    const record = obj as Record<string, unknown>;
    for (const key of Object.keys(record)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) {
        if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
          return key;
        }
        const nested = this.hasPrototypePollutionKey(record[key], depth + 1);
        if (nested) return nested;
      }
    }
    return null;
  }

  /**
   * Called after repeated failed logins or unauthorized App Admin route probes.
   */
  public recordAuthOrPrivilegeAnomaly(
    req: express.Request | http.IncomingMessage,
    kind: 'AUTH_FAIL' | 'PRIVILEGE_PROBE' | 'WS_PROBE',
    detail: string
  ) {
    const footprint = this.extractDigitalFootprint(req);
    const ip = footprint.ipAddress;
    const nowMs = Date.now();

    if (kind === 'AUTH_FAIL') {
      const w = this.authFailWindow.get(ip) || { timestamps: [] };
      w.timestamps = w.timestamps.filter((t) => nowMs - t <= 60_000);
      w.timestamps.push(nowMs);
      this.authFailWindow.set(ip, w);

      // Rotate shields and record forensics after 3 failed auth attempts in 60s;
      // only add an IP quarantine strike on sustained brute-force bursts (>= 8 in 60s)
      if (w.timestamps.length >= 3) {
        this.registerBreachAttempt({
          req,
          shieldId: 'shield_4_ratelimit',
          vector: 'CREDENTIAL_BRUTE_FORCE',
          severity: w.timestamps.length >= 5 ? 'CRITICAL' : 'HIGH',
          method: (req as any).method || 'POST',
          targetPath: (req as any).originalUrl || (req as any).url || '/api/auth',
          howItHappened: `${w.timestamps.length} failed authentication attempts within 60s: ${detail}`,
          skipQuarantineStrike: w.timestamps.length < 8,
        });
      }
      return;
    }

    if (kind === 'WS_PROBE') {
      this.registerBreachAttempt({
        req,
        shieldId: 'shield_6_session',
        vector: 'WS_UNAUTHORIZED_PROBE',
        severity: 'HIGH',
        method: 'WS_UPGRADE',
        targetPath: (req as any).url || '/api/ws',
        howItHappened: detail,
        skipQuarantineStrike: true,
      });
      return;
    }

    // Repeated 403 privilege probe from non-admin: capture & rotate shields without locking out shared network IPs
    const w = this.authFailWindow.get(`priv:${ip}`) || { timestamps: [] };
    w.timestamps = w.timestamps.filter((t) => nowMs - t <= 60_000);
    w.timestamps.push(nowMs);
    this.authFailWindow.set(`priv:${ip}`, w);
    if (w.timestamps.length >= 2) {
      this.registerBreachAttempt({
        req,
        shieldId: 'shield_6_session',
        vector: 'PRIVILEGE_ESCALATION_PROBE',
        severity: 'HIGH',
        method: (req as any).method || 'GET',
        targetPath: (req as any).originalUrl || (req as any).url || '/api/admin',
        howItHappened: `${w.timestamps.length} unauthorized admin route escalation attempts within 60s: ${detail}`,
        skipQuarantineStrike: true,
      });
    }
  }

  public getStatusSnapshot(): AdaptiveShieldStatusSnapshot {
    const nowMs = Date.now();
    const activeQuarantines = Array.from(this.quarantinedIps.values()).filter((q) => {
      const alive = new Date(q.expiresAt).getTime() > nowMs;
      if (!alive) this.quarantinedIps.delete(q.ipAddress);
      return alive;
    });

    const vectorCounts = new Map<AttackVectorType, number>();
    const countryCounts = new Map<string, { country: string; countryCode: string; count: number }>();

    for (const inc of this.recentIncidents) {
      vectorCounts.set(inc.attackVector, (vectorCounts.get(inc.attackVector) || 0) + 1);
      const cKey = inc.footprint.countryCode || 'XX';
      const prev = countryCounts.get(cKey) || {
        country: inc.footprint.country || 'Unknown',
        countryCode: cKey,
        count: 0,
      };
      prev.count += 1;
      countryCounts.set(cKey, prev);
    }

    return {
      generatedAt: new Date(nowMs).toISOString(),
      mutationEpoch: this.mutationEpoch,
      posture: this.posture,
      topologyDigest: this.getTopologyDigest(),
      activeDecoyPrefix: this.activeDecoyPrefix,
      lastRotationReason: this.lastRotationReason,
      lastRotatedAt: this.lastRotatedAt,
      totalAttacksBlocked: this.totalAttacksBlocked,
      totalRotations: this.totalRotations,
      activeQuarantineCount: activeQuarantines.length,
      shields: [...this.shields].sort((a, b) => a.executionRank - b.executionRank),
      quarantinedIps: activeQuarantines,
      recentIncidents: this.recentIncidents.slice(0, 60),
      attackVectorBreakdown: Array.from(vectorCounts.entries())
        .map(([vector, count]) => ({ vector, count }))
        .sort((a, b) => b.count - a.count),
      topSourceCountries: Array.from(countryCounts.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 10),
    };
  }
}

export const adaptiveShieldEngine = new AdaptiveShieldEngine();
