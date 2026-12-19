import type { IncomingHttpHeaders } from 'http';

export type LocationResolutionSource =
  | 'gps_verified'
  | 'proxy_geo'
  | 'ip_geo'
  | 'timezone_inferred'
  | 'phone_prefix'
  | 'local_network'
  | 'network_ip'
  | 'unknown';

export interface UserLocationTelemetry {
  country: string;
  countryCode: string;
  region?: string;
  city: string;
  timezone?: string;
  language?: string;
  ipAddress?: string;
  maskedIp?: string;
  deviceType: 'Mobile' | 'Tablet' | 'Desktop' | 'API';
  os: string;
  browser: string;
  userAgent?: string;
  source: LocationResolutionSource;
  firstSeenAt: string;
  lastSeenAt: string;
}

export interface ClientTelemetryHint {
  timezone?: string;
  language?: string;
  platform?: string;
  screen?: string;
}

const COUNTRY_NAMES: Record<string, string> = {
  PK: 'Pakistan',
  AE: 'United Arab Emirates',
  SA: 'Saudi Arabia',
  IN: 'India',
  GB: 'United Kingdom',
  US: 'United States',
  AU: 'Australia',
  NZ: 'New Zealand',
  ZA: 'South Africa',
  BD: 'Bangladesh',
  LK: 'Sri Lanka',
  AF: 'Afghanistan',
  OM: 'Oman',
  QA: 'Qatar',
  KW: 'Kuwait',
  BH: 'Bahrain',
  CA: 'Canada',
  DE: 'Germany',
  FR: 'France',
  NL: 'Netherlands',
  MY: 'Malaysia',
  SG: 'Singapore',
  TR: 'Turkey',
  IR: 'Iran',
  CN: 'China',
  JP: 'Japan',
  IE: 'Ireland',
  ZW: 'Zimbabwe',
  KE: 'Kenya',
  NP: 'Nepal',
};

const TIMEZONE_LOCATIONS: Record<string, { country: string; countryCode: string; region: string; city: string }> = {
  'Asia/Karachi': { country: 'Pakistan', countryCode: 'PK', region: 'Sindh / Pakistan', city: 'Karachi' },
  'Asia/Lahore': { country: 'Pakistan', countryCode: 'PK', region: 'Punjab', city: 'Lahore' },
  'Asia/Islamabad': { country: 'Pakistan', countryCode: 'PK', region: 'ICT', city: 'Islamabad' },
  'Asia/Dubai': { country: 'United Arab Emirates', countryCode: 'AE', region: 'Dubai', city: 'Dubai' },
  'Asia/Muscat': { country: 'Oman', countryCode: 'OM', region: 'Muscat', city: 'Muscat' },
  'Asia/Riyadh': { country: 'Saudi Arabia', countryCode: 'SA', region: 'Riyadh Province', city: 'Riyadh' },
  'Asia/Qatar': { country: 'Qatar', countryCode: 'QA', region: 'Doha', city: 'Doha' },
  'Asia/Kuwait': { country: 'Kuwait', countryCode: 'KW', region: 'Al Asimah', city: 'Kuwait City' },
  'Asia/Bahrain': { country: 'Bahrain', countryCode: 'BH', region: 'Capital', city: 'Manama' },
  'Asia/Kolkata': { country: 'India', countryCode: 'IN', region: 'India', city: 'Mumbai / Delhi' },
  'Asia/Calcutta': { country: 'India', countryCode: 'IN', region: 'West Bengal', city: 'Kolkata' },
  'Asia/Dhaka': { country: 'Bangladesh', countryCode: 'BD', region: 'Dhaka Division', city: 'Dhaka' },
  'Asia/Colombo': { country: 'Sri Lanka', countryCode: 'LK', region: 'Western Province', city: 'Colombo' },
  'Asia/Kabul': { country: 'Afghanistan', countryCode: 'AF', region: 'Kabul', city: 'Kabul' },
  'Asia/Kathmandu': { country: 'Nepal', countryCode: 'NP', region: 'Bagmati', city: 'Kathmandu' },
  'Asia/Singapore': { country: 'Singapore', countryCode: 'SG', region: 'Central', city: 'Singapore' },
  'Asia/Kuala_Lumpur': { country: 'Malaysia', countryCode: 'MY', region: 'Kuala Lumpur', city: 'Kuala Lumpur' },
  'Asia/Tokyo': { country: 'Japan', countryCode: 'JP', region: 'Tokyo', city: 'Tokyo' },
  'Europe/London': { country: 'United Kingdom', countryCode: 'GB', region: 'England', city: 'London' },
  'Europe/Dublin': { country: 'Ireland', countryCode: 'IE', region: 'Leinster', city: 'Dublin' },
  'Europe/Berlin': { country: 'Germany', countryCode: 'DE', region: 'Berlin', city: 'Berlin' },
  'Europe/Paris': { country: 'France', countryCode: 'FR', region: 'Île-de-France', city: 'Paris' },
  'Europe/Amsterdam': { country: 'Netherlands', countryCode: 'NL', region: 'North Holland', city: 'Amsterdam' },
  'Europe/Istanbul': { country: 'Turkey', countryCode: 'TR', region: 'Istanbul', city: 'Istanbul' },
  'Australia/Sydney': { country: 'Australia', countryCode: 'AU', region: 'New South Wales', city: 'Sydney' },
  'Australia/Melbourne': { country: 'Australia', countryCode: 'AU', region: 'Victoria', city: 'Melbourne' },
  'Australia/Perth': { country: 'Australia', countryCode: 'AU', region: 'Western Australia', city: 'Perth' },
  'Australia/Brisbane': { country: 'Australia', countryCode: 'AU', region: 'Queensland', city: 'Brisbane' },
  'Pacific/Auckland': { country: 'New Zealand', countryCode: 'NZ', region: 'Auckland', city: 'Auckland' },
  'Africa/Johannesburg': { country: 'South Africa', countryCode: 'ZA', region: 'Gauteng', city: 'Johannesburg' },
  'Africa/Harare': { country: 'Zimbabwe', countryCode: 'ZW', region: 'Harare', city: 'Harare' },
  'Africa/Nairobi': { country: 'Kenya', countryCode: 'KE', region: 'Nairobi', city: 'Nairobi' },
  'America/New_York': { country: 'United States', countryCode: 'US', region: 'New York', city: 'New York' },
  'America/Chicago': { country: 'United States', countryCode: 'US', region: 'Illinois', city: 'Chicago' },
  'America/Los_Angeles': { country: 'United States', countryCode: 'US', region: 'California', city: 'Los Angeles' },
  'America/Denver': { country: 'United States', countryCode: 'US', region: 'Colorado', city: 'Denver' },
  'America/Toronto': { country: 'Canada', countryCode: 'CA', region: 'Ontario', city: 'Toronto' },
  'America/Vancouver': { country: 'Canada', countryCode: 'CA', region: 'British Columbia', city: 'Vancouver' },
};

const PHONE_DIAL_COUNTRIES: Array<{ prefix: string; country: string; countryCode: string }> = [
  { prefix: '+92', country: 'Pakistan', countryCode: 'PK' },
  { prefix: '+971', country: 'United Arab Emirates', countryCode: 'AE' },
  { prefix: '+966', country: 'Saudi Arabia', countryCode: 'SA' },
  { prefix: '+91', country: 'India', countryCode: 'IN' },
  { prefix: '+44', country: 'United Kingdom', countryCode: 'GB' },
  { prefix: '+61', country: 'Australia', countryCode: 'AU' },
  { prefix: '+880', country: 'Bangladesh', countryCode: 'BD' },
  { prefix: '+94', country: 'Sri Lanka', countryCode: 'LK' },
  { prefix: '+27', country: 'South Africa', countryCode: 'ZA' },
  { prefix: '+64', country: 'New Zealand', countryCode: 'NZ' },
  { prefix: '+974', country: 'Qatar', countryCode: 'QA' },
  { prefix: '+968', country: 'Oman', countryCode: 'OM' },
  { prefix: '+965', country: 'Kuwait', countryCode: 'KW' },
  { prefix: '+973', country: 'Bahrain', countryCode: 'BH' },
  { prefix: '+1', country: 'United States / Canada', countryCode: 'US' },
];

export function normalizeClientIp(rawIp?: string): string {
  const clean = String(rawIp || '').split(',')[0].trim();
  if (!clean) return '0.0.0.0';
  if (clean.startsWith('::ffff:')) {
    return clean.slice(7);
  }
  return clean;
}

export function isPrivateOrLoopbackIp(ip: string): boolean {
  const clean = normalizeClientIp(ip);
  if (
    clean === '127.0.0.1' ||
    clean === '::1' ||
    clean === '0.0.0.0' ||
    clean === 'localhost'
  ) {
    return true;
  }
  if (
    clean.startsWith('10.') ||
    clean.startsWith('192.168.') ||
    clean.startsWith('169.254.') ||
    clean.startsWith('fc') ||
    clean.startsWith('fd') ||
    clean.startsWith('fe80:')
  ) {
    return true;
  }
  if (clean.startsWith('172.')) {
    const secondOctet = Number(clean.split('.')[1]);
    if (secondOctet >= 16 && secondOctet <= 31) return true;
  }
  return false;
}

export function maskIpAddress(rawIp?: string): string {
  const ip = normalizeClientIp(rawIp);
  if (!ip || ip === '0.0.0.0') return 'Unknown';
  if (ip === '127.0.0.1' || ip === '::1') return 'Localhost';
  if (ip.includes('.')) {
    const parts = ip.split('.');
    if (parts.length === 4) {
      return `${parts[0]}.${parts[1]}.***.${parts[3]}`;
    }
  }
  if (ip.includes(':')) {
    const parts = ip.split(':').filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0]}:${parts[1]}:***:${parts[parts.length - 1]}`;
    }
  }
  return ip;
}

export function parseUserAgentSummary(rawUa?: string): {
  deviceType: 'Mobile' | 'Tablet' | 'Desktop' | 'API';
  os: string;
  browser: string;
} {
  const ua = String(rawUa || '');
  const lower = ua.toLowerCase();

  let deviceType: 'Mobile' | 'Tablet' | 'Desktop' | 'API' = 'Desktop';
  if (!ua || lower.includes('node') || lower.includes('curl') || lower.includes('undici')) {
    deviceType = 'API';
  } else if (lower.includes('ipad') || (lower.includes('android') && !lower.includes('mobile')) || lower.includes('tablet')) {
    deviceType = 'Tablet';
  } else if (lower.includes('mobile') || lower.includes('iphone') || lower.includes('android')) {
    deviceType = 'Mobile';
  }

  let os = 'Other';
  if (lower.includes('android')) os = 'Android';
  else if (lower.includes('iphone') || lower.includes('ipad') || lower.includes('ios')) os = 'iOS';
  else if (lower.includes('windows')) os = 'Windows';
  else if (lower.includes('mac os x') || lower.includes('macintosh')) os = 'macOS';
  else if (lower.includes('linux')) os = 'Linux';
  else if (deviceType === 'API') os = 'Server / Client';

  let browser = 'Other';
  if (lower.includes('edg/')) browser = 'Edge';
  else if (lower.includes('opr/') || lower.includes('opera')) browser = 'Opera';
  else if (lower.includes('chrome/') && !lower.includes('edg/')) browser = 'Chrome';
  else if (lower.includes('firefox/')) browser = 'Firefox';
  else if (lower.includes('safari/') && !lower.includes('chrome/')) browser = 'Safari';
  else if (lower.includes('wv') || lower.includes('webview')) browser = 'App WebView';
  else if (deviceType === 'API') browser = 'API Client';

  return { deviceType, os, browser };
}

function getHeaderString(headers: IncomingHttpHeaders | Record<string, any>, names: string[]): string {
  for (const name of names) {
    const val = headers[name] ?? headers[name.toLowerCase()];
    if (typeof val === 'string' && val.trim()) {
      return val.trim();
    }
    if (Array.isArray(val) && typeof val[0] === 'string' && val[0].trim()) {
      return val[0].trim();
    }
  }
  return '';
}

function sanitizeGeoText(raw: string): string {
  return decodeURIComponent(raw || '')
    .replace(/[<>\r\n\t]/g, '')
    .trim()
    .slice(0, 80);
}

function titleCaseSegment(raw: string): string {
  return raw
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

export function resolveLocationFromRequest(params: {
  headers: IncomingHttpHeaders | Record<string, any>;
  rawIp?: string;
  clientHints?: ClientTelemetryHint;
  normalizedPhone?: string;
  timestamp?: string;
}): UserLocationTelemetry {
  const now = params.timestamp || new Date().toISOString();
  const ipAddress = normalizeClientIp(params.rawIp);
  const maskedIp = maskIpAddress(ipAddress);
  const rawUa = getHeaderString(params.headers, ['user-agent']);
  const uaParsed = parseUserAgentSummary(rawUa);

  const tzHeader = getHeaderString(params.headers, ['x-cricsphere-tz', 'x-client-timezone']);
  const langHeader = getHeaderString(params.headers, ['x-client-language', 'accept-language']).split(',')[0];
  const timezone = sanitizeGeoText(params.clientHints?.timezone || tzHeader);
  const language = sanitizeGeoText(params.clientHints?.language || langHeader);

  // 1. Check authoritative proxy / Cloud Run / Cloudflare / Vercel geo headers
  const headerCountryCode = getHeaderString(params.headers, [
    'x-appengine-country',
    'cf-ipcountry',
    'x-vercel-ip-country',
    'x-geo-country',
    'x-country-code',
  ]).toUpperCase();
  const headerRegion = sanitizeGeoText(
    getHeaderString(params.headers, [
      'x-appengine-region',
      'x-vercel-ip-country-region',
      'x-geo-region',
    ])
  );
  const headerCity = sanitizeGeoText(
    getHeaderString(params.headers, [
      'x-appengine-city',
      'cf-ipcity',
      'x-vercel-ip-city',
      'x-geo-city',
    ])
  );

  if (headerCountryCode && headerCountryCode !== 'ZZ' && headerCountryCode !== 'XX' && headerCountryCode !== 'T1') {
    const countryName = COUNTRY_NAMES[headerCountryCode] || headerCountryCode;
    return {
      country: countryName,
      countryCode: headerCountryCode,
      region: headerRegion ? titleCaseSegment(headerRegion) : undefined,
      city: headerCity ? titleCaseSegment(headerCity) : countryName,
      timezone: timezone || undefined,
      language: language || undefined,
      ipAddress,
      maskedIp,
      deviceType: uaParsed.deviceType,
      os: uaParsed.os,
      browser: uaParsed.browser,
      userAgent: rawUa ? rawUa.slice(0, 180) : undefined,
      source: 'proxy_geo',
      firstSeenAt: now,
      lastSeenAt: now,
    };
  }

  // 2. Check IANA Timezone inference if browser reported timezone
  if (timezone && timezone.includes('/')) {
    const exactTz = TIMEZONE_LOCATIONS[timezone];
    if (exactTz) {
      return {
        country: exactTz.country,
        countryCode: exactTz.countryCode,
        region: exactTz.region,
        city: exactTz.city,
        timezone,
        language: language || undefined,
        ipAddress,
        maskedIp,
        deviceType: uaParsed.deviceType,
        os: uaParsed.os,
        browser: uaParsed.browser,
        userAgent: rawUa ? rawUa.slice(0, 180) : undefined,
        source: 'timezone_inferred',
        firstSeenAt: now,
        lastSeenAt: now,
      };
    }
    const parts = timezone.split('/');
    const cityGuess = titleCaseSegment(parts[parts.length - 1] || '');
    const regionGuess = titleCaseSegment(parts[0] || '');
    if (cityGuess && cityGuess !== 'Utc') {
      return {
        country: regionGuess || 'Global',
        countryCode: 'INTL',
        region: regionGuess || undefined,
        city: cityGuess,
        timezone,
        language: language || undefined,
        ipAddress,
        maskedIp,
        deviceType: uaParsed.deviceType,
        os: uaParsed.os,
        browser: uaParsed.browser,
        userAgent: rawUa ? rawUa.slice(0, 180) : undefined,
        source: 'timezone_inferred',
        firstSeenAt: now,
        lastSeenAt: now,
      };
    }
  }

  // 3. Phone country prefix fallback (honest representation, never guesses a city)
  if (params.normalizedPhone) {
    const match = PHONE_DIAL_COUNTRIES.find((p) => params.normalizedPhone!.startsWith(p.prefix));
    if (match) {
      return {
        country: match.country,
        countryCode: match.countryCode,
        region: undefined,
        city: 'City Pending Sync',
        timezone: timezone || undefined,
        language: language || undefined,
        ipAddress,
        maskedIp,
        deviceType: uaParsed.deviceType,
        os: uaParsed.os,
        browser: uaParsed.browser,
        userAgent: rawUa ? rawUa.slice(0, 180) : undefined,
        source: 'phone_prefix',
        firstSeenAt: now,
        lastSeenAt: now,
      };
    }
  }

  // 4. Local/Preview vs Network IP fallback
  if (isPrivateOrLoopbackIp(ipAddress)) {
    return {
      country: 'Local Preview',
      countryCode: 'LOCAL',
      region: 'Preview Environment',
      city: 'Localhost / Preview',
      timezone: timezone || undefined,
      language: language || undefined,
      ipAddress,
      maskedIp,
      deviceType: uaParsed.deviceType,
      os: uaParsed.os,
      browser: uaParsed.browser,
      userAgent: rawUa ? rawUa.slice(0, 180) : undefined,
      source: 'local_network',
      firstSeenAt: now,
      lastSeenAt: now,
    };
  }

  return {
    country: 'Public Network',
    countryCode: 'NET',
    region: undefined,
    city: 'City Pending Sync',
    timezone: timezone || undefined,
    language: language || undefined,
    ipAddress,
    maskedIp,
    deviceType: uaParsed.deviceType,
    os: uaParsed.os,
    browser: uaParsed.browser,
    userAgent: rawUa ? rawUa.slice(0, 180) : undefined,
    source: 'network_ip',
    firstSeenAt: now,
    lastSeenAt: now,
  };
}

export function mergeLocationTelemetry(
  existing: UserLocationTelemetry | undefined,
  fresh: UserLocationTelemetry
): UserLocationTelemetry {
  if (!existing) return fresh;

  const sourcePriority: Record<LocationResolutionSource, number> = {
    gps_verified: 6,
    proxy_geo: 5,
    ip_geo: 4.5,
    timezone_inferred: 4,
    phone_prefix: 3,
    network_ip: 2,
    local_network: 1,
    unknown: 0,
  };

  const keepPreviousLocation =
    sourcePriority[existing.source] > sourcePriority[fresh.source] &&
    Boolean(existing.country && existing.city && existing.city !== 'City Pending Sync');

  return {
    country: keepPreviousLocation ? existing.country : fresh.country,
    countryCode: keepPreviousLocation ? existing.countryCode : fresh.countryCode,
    region: keepPreviousLocation ? existing.region : fresh.region ?? existing.region,
    city: keepPreviousLocation ? existing.city : fresh.city,
    timezone: fresh.timezone || existing.timezone,
    language: fresh.language || existing.language,
    ipAddress: fresh.ipAddress && fresh.ipAddress !== '0.0.0.0' ? fresh.ipAddress : existing.ipAddress,
    maskedIp: fresh.maskedIp && fresh.maskedIp !== 'Unknown' ? fresh.maskedIp : existing.maskedIp,
    deviceType: fresh.deviceType === 'API' && existing.deviceType !== 'API' ? existing.deviceType : fresh.deviceType,
    os: fresh.os === 'Other' || fresh.os === 'Server / Client' ? existing.os || fresh.os : fresh.os,
    browser:
      fresh.browser === 'Other' || fresh.browser === 'API Client'
        ? existing.browser || fresh.browser
        : fresh.browser,
    userAgent: fresh.userAgent || existing.userAgent,
    source: keepPreviousLocation ? existing.source : fresh.source,
    firstSeenAt: existing.firstSeenAt || fresh.firstSeenAt,
    lastSeenAt: fresh.lastSeenAt,
  };
}

function deriveEffectiveFallbackLocation(user: any): UserLocationTelemetry {
  if (user.locationTelemetry) {
    return user.locationTelemetry;
  }
  const ts = user.securityMetadata?.lastLoginAt || user.createdAt || new Date().toISOString();
  const rawIp = normalizeClientIp(user.securityMetadata?.lastLoginIp || '');
  if (user.normalizedPhone) {
    const match = PHONE_DIAL_COUNTRIES.find((p) => String(user.normalizedPhone).startsWith(p.prefix));
    if (match) {
      return {
        country: match.country,
        countryCode: match.countryCode,
        city: 'City Pending Sync',
        ipAddress: rawIp !== '0.0.0.0' ? rawIp : undefined,
        maskedIp: maskIpAddress(rawIp),
        deviceType: 'Desktop',
        os: 'Pending Telemetry',
        browser: 'Pending Telemetry',
        source: 'phone_prefix',
        firstSeenAt: user.createdAt || ts,
        lastSeenAt: ts,
      };
    }
  }
  if (rawIp && rawIp !== '0.0.0.0' && isPrivateOrLoopbackIp(rawIp)) {
    return {
      country: 'Local Preview',
      countryCode: 'LOCAL',
      city: 'Localhost / Preview',
      ipAddress: rawIp,
      maskedIp: maskIpAddress(rawIp),
      deviceType: 'Desktop',
      os: 'Pending Telemetry',
      browser: 'Pending Telemetry',
      source: 'local_network',
      firstSeenAt: user.createdAt || ts,
      lastSeenAt: ts,
    };
  }
  return {
    country: 'Location Pending Sync',
    countryCode: 'UNK',
    city: 'Awaiting Next Visit',
    ipAddress: rawIp !== '0.0.0.0' ? rawIp : undefined,
    maskedIp: maskIpAddress(rawIp),
    deviceType: 'Desktop',
    os: 'Pending Telemetry',
    browser: 'Pending Telemetry',
    source: 'unknown',
    firstSeenAt: user.createdAt || ts,
    lastSeenAt: ts,
  };
}

export function buildAdminUsersAnalytics(params: {
  users: any[];
  sessions: Record<string, any>;
  matches: any[];
  tournaments: any[];
  isAdminFn: (u: any) => boolean;
  nowMs?: number;
}) {
  const nowMs = params.nowMs ?? Date.now();
  const ONLINE_WINDOW_MS = 5 * 60 * 1000;
  const DAY_MS = 24 * 60 * 60 * 1000;
  const WEEK_MS = 7 * DAY_MS;

  const activeSessionsByUser = new Map<string, any[]>();
  let activeSessionsCount = 0;

  Object.values(params.sessions || {}).forEach((sess: any) => {
    if (!sess || !sess.userId) return;
    if (typeof sess.expiresAt === 'number' && sess.expiresAt <= nowMs) return;
    activeSessionsCount++;
    const arr = activeSessionsByUser.get(sess.userId) || [];
    arr.push(sess);
    activeSessionsByUser.set(sess.userId, arr);
  });

  const matchCountByUser = new Map<string, number>();
  (params.matches || []).forEach((m: any) => {
    const owner = m?.ownerId || m?.createdBy;
    if (owner) matchCountByUser.set(owner, (matchCountByUser.get(owner) || 0) + 1);
  });

  const tournCountByUser = new Map<string, number>();
  (params.tournaments || []).forEach((t: any) => {
    const owner = t?.ownerId || t?.createdBy;
    if (owner) tournCountByUser.set(owner, (tournCountByUser.get(owner) || 0) + 1);
  });

  const countryAgg = new Map<
    string,
    { country: string; countryCode: string; totalUsers: number; onlineNow: number; activeToday: number }
  >();
  const cityAgg = new Map<
    string,
    { city: string; region?: string; country: string; countryCode: string; totalUsers: number; onlineNow: number; activeToday: number }
  >();
  const deviceAgg = new Map<string, { deviceType: string; os: string; count: number }>();
  const roleAgg = new Map<string, { role: string; count: number }>();

  let onlineNowCount = 0;
  let activeTodayCount = 0;
  let activeThisWeekCount = 0;
  let newTodayCount = 0;
  let newThisWeekCount = 0;
  let appAdminsCount = 0;
  let suspendedCount = 0;

  const enrichedUsers = params.users.map((u) => {
    const userIsAdmin = params.isAdminFn(u);
    if (userIsAdmin) appAdminsCount++;
    if (u.accountStatus === 'SUSPENDED' || u.accountStatus === 'LOCKED' || u.accountStatus === 'DEACTIVATED') {
      suspendedCount++;
    }

    const userSessions = activeSessionsByUser.get(u.id) || [];
    const baseLocation = deriveEffectiveFallbackLocation(u);

    // Check most recent timestamp across user telemetry, lastLoginAt, and active sessions
    const candidates = [
      baseLocation.lastSeenAt,
      u.securityMetadata?.lastLoginAt,
      ...userSessions.map((s) => s.lastActivityAt),
    ]
      .filter(Boolean)
      .map((ts) => new Date(ts as string).getTime())
      .filter((ms) => Number.isFinite(ms));

    const latestSeenMs = candidates.length > 0 ? Math.max(...candidates) : new Date(u.createdAt || nowMs).getTime();
    const latestSeenAt = new Date(latestSeenMs).toISOString();

    const hasActiveSession = userSessions.length > 0;
    const onlineNow = hasActiveSession && nowMs - latestSeenMs <= ONLINE_WINDOW_MS;
    const activeToday = nowMs - latestSeenMs <= DAY_MS;
    const activeThisWeek = nowMs - latestSeenMs <= WEEK_MS;

    const createdMs = new Date(u.createdAt || 0).getTime();
    if (Number.isFinite(createdMs) && nowMs - createdMs <= DAY_MS) newTodayCount++;
    if (Number.isFinite(createdMs) && nowMs - createdMs <= WEEK_MS) newThisWeekCount++;

    if (onlineNow) onlineNowCount++;
    if (activeToday) activeTodayCount++;
    if (activeThisWeek) activeThisWeekCount++;

    // Country aggregation
    const cKey = baseLocation.country || 'Location Pending Sync';
    const existingC = countryAgg.get(cKey) || {
      country: cKey,
      countryCode: baseLocation.countryCode || 'UNK',
      totalUsers: 0,
      onlineNow: 0,
      activeToday: 0,
    };
    existingC.totalUsers++;
    if (onlineNow) existingC.onlineNow++;
    if (activeToday) existingC.activeToday++;
    countryAgg.set(cKey, existingC);

    // City aggregation (only count named resolved cities clearly, still include pending row separately)
    const cityKey = `${baseLocation.city}__${cKey}`;
    const existingCity = cityAgg.get(cityKey) || {
      city: baseLocation.city || 'City Pending Sync',
      region: baseLocation.region,
      country: cKey,
      countryCode: baseLocation.countryCode || 'UNK',
      totalUsers: 0,
      onlineNow: 0,
      activeToday: 0,
    };
    existingCity.totalUsers++;
    if (onlineNow) existingCity.onlineNow++;
    if (activeToday) existingCity.activeToday++;
    cityAgg.set(cityKey, existingCity);

    // Device aggregation
    const devKey = `${baseLocation.deviceType}__${baseLocation.os}`;
    const existingDev = deviceAgg.get(devKey) || {
      deviceType: baseLocation.deviceType,
      os: baseLocation.os,
      count: 0,
    };
    existingDev.count++;
    deviceAgg.set(devKey, existingDev);

    // Role aggregation
    const roleKey = userIsAdmin ? 'app_admin' : u.role || 'user';
    const existingRole = roleAgg.get(roleKey) || { role: roleKey, count: 0 };
    existingRole.count++;
    roleAgg.set(roleKey, existingRole);

    return {
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      localMobile: u.localMobile,
      mobileBackendLink: u.mobileBackendLink,
      role: u.role,
      isAppAdmin: userIsAdmin,
      appAdminLevel: u.appAdminLevel || (userIsAdmin ? 'SUPER_APP_ADMIN' : 'NONE'),
      accountStatus: u.accountStatus || 'ACTIVE',
      authProvider: u.authProvider || 'password',
      createdAt: u.createdAt,
      lastLoginAt: u.securityMetadata?.lastLoginAt,
      lastSeenAt: latestSeenAt,
      onlineNow,
      activeToday,
      activeThisWeek,
      activeSessionsCount: userSessions.length,
      matchesCreated: matchCountByUser.get(u.id) || 0,
      tournamentsCreated: tournCountByUser.get(u.id) || 0,
      location: {
        ...baseLocation,
        lastSeenAt: latestSeenAt,
      },
    };
  });

  // Sort users by Online Now first, then most recently seen
  enrichedUsers.sort((a, b) => {
    if (a.onlineNow !== b.onlineNow) return a.onlineNow ? -1 : 1;
    return new Date(b.lastSeenAt).getTime() - new Date(a.lastSeenAt).getTime();
  });

  const totalUsers = enrichedUsers.length || 1;
  const byCountry = Array.from(countryAgg.values())
    .sort((a, b) => b.totalUsers - a.totalUsers || b.onlineNow - a.onlineNow)
    .map((item) => ({
      ...item,
      percentage: Math.round((item.totalUsers / totalUsers) * 100),
    }));

  const byCity = Array.from(cityAgg.values())
    .sort((a, b) => b.totalUsers - a.totalUsers || b.onlineNow - a.onlineNow)
    .map((item) => ({
      ...item,
      percentage: Math.round((item.totalUsers / totalUsers) * 100),
    }));

  const byDevice = Array.from(deviceAgg.values())
    .sort((a, b) => b.count - a.count)
    .map((item) => ({
      ...item,
      percentage: Math.round((item.count / totalUsers) * 100),
    }));

  const byRole = Array.from(roleAgg.values())
    .sort((a, b) => b.count - a.count)
    .map((item) => ({
      ...item,
      percentage: Math.round((item.count / totalUsers) * 100),
    }));

  const resolvedCountriesCount = byCountry.filter(
    (c) => c.countryCode !== 'UNK' && c.countryCode !== 'LOCAL' && c.countryCode !== 'NET'
  ).length;
  const resolvedCitiesCount = byCity.filter(
    (c) => c.city !== 'City Pending Sync' && c.city !== 'Awaiting Next Visit' && c.city !== 'Localhost / Preview'
  ).length;

  return {
    summary: {
      totalUsers: enrichedUsers.length,
      onlineNowCount,
      activeTodayCount,
      activeThisWeekCount,
      newTodayCount,
      newThisWeekCount,
      activeSessionsCount,
      appAdminsCount,
      regularMembersCount: Math.max(0, enrichedUsers.length - appAdminsCount),
      suspendedCount,
      countriesCount: resolvedCountriesCount || byCountry.length,
      citiesCount: resolvedCitiesCount || byCity.length,
    },
    byCountry,
    byCity,
    byDevice,
    byRole,
    users: enrichedUsers,
    generatedAt: new Date(nowMs).toISOString(),
  };
}
