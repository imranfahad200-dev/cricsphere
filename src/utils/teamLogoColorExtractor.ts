import { useEffect, useState } from 'react';

export interface TeamColorPalette {
  primary: string;
  dark: string;
  light: string;
  accent: string;
  gradient: string;
  text: string;
  textMuted: string;
  border: string;
  glow: string;
  isDarkBg: boolean;
}

const KNOWN_TEAM_COLORS: Record<string, string> = {
  PAK: '#0B7A43',
  PAKISTAN: '#0B7A43',
  IND: '#0B4EA2',
  INDIA: '#0B4EA2',
  SL: '#0C2B6B',
  'SRI LANKA': '#0C2B6B',
  AUS: '#156B3A',
  AUSTRALIA: '#156B3A',
  ENG: '#16284F',
  ENGLAND: '#16284F',
  NZ: '#1E293B',
  'NEW ZEALAND': '#1E293B',
  SA: '#0D6E4E',
  'SOUTH AFRICA': '#0D6E4E',
  BAN: '#0A6847',
  BANGLADESH: '#0A6847',
  AFG: '#0B4FA8',
  AFGHANISTAN: '#0B4FA8',
  WI: '#7A1631',
  'WEST INDIES': '#7A1631',
  ZIM: '#B91C1C',
  ZIMBABWE: '#B91C1C',
  IRE: '#16803C',
  IRELAND: '#16803C',
  SCO: '#1E3A8A',
  NED: '#EA580C',
  USA: '#1D4ED8',
  UAE: '#0F172A',
  NEP: '#1E40AF',
  OMN: '#B91C1C',
  LAHORE: '#15803D',
  KARACHI: '#1D4ED8',
  PESHAWAR: '#CA8A04',
  ISLAMABAD: '#BE123C',
  MULTAN: '#0F766E',
  QUETTA: '#6D28D9',
  MUMBAI: '#004BA0',
  CHENNAI: '#B45309',
  KOLKATA: '#4C1D95',
  BANGALORE: '#991B1B',
};

const paletteCache = new Map<string, TeamColorPalette>();

function clamp(n: number, min = 0, max = 255): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
  );
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function shadeRgb(r: number, g: number, b: number, factor: number): [number, number, number] {
  return [clamp(r * factor), clamp(g * factor), clamp(b * factor)];
}

function tintRgb(r: number, g: number, b: number, amount: number): [number, number, number] {
  return [
    clamp(r + (255 - r) * amount),
    clamp(g + (255 - g) * amount),
    clamp(b + (255 - b) * amount),
  ];
}

function relativeLuminance(r: number, g: number, b: number): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0,
    g = 0,
    b = 0;
  if (h < 60) {
    r = c; g = x; b = 0;
  } else if (h < 120) {
    r = x; g = c; b = 0;
  } else if (h < 180) {
    r = 0; g = c; b = x;
  } else if (h < 240) {
    r = 0; g = x; b = c;
  } else if (h < 300) {
    r = x; g = 0; b = c;
  } else {
    r = c; g = 0; b = x;
  }
  return [clamp((r + m) * 255), clamp((g + m) * 255), clamp((b + m) * 255)];
}

function buildPaletteFromHex(hex: string): TeamColorPalette {
  const [rawR, rawG, rawB] = hexToRgb(hex);
  // Keep luminance comfortably rich for broadcast contrast
  const lumRaw = relativeLuminance(rawR, rawG, rawB);
  const [r, g, b] =
    lumRaw > 0.68 ? shadeRgb(rawR, rawG, rawB, 0.72) : lumRaw < 0.03 ? tintRgb(rawR, rawG, rawB, 0.14) : [rawR, rawG, rawB];

  const [dr, dg, db] = shadeRgb(r, g, b, 0.56);
  const [lr, lg, lb] = tintRgb(r, g, b, 0.32);
  const [ar, ag, ab] = tintRgb(r, g, b, 0.55);

  const primary = rgbToHex(r, g, b);
  const dark = rgbToHex(dr, dg, db);
  const light = rgbToHex(lr, lg, lb);
  const accent = rgbToHex(ar, ag, ab);

  const lum = relativeLuminance(r, g, b);
  const isDarkBg = lum < 0.42;

  return {
    primary,
    dark,
    light,
    accent: isDarkBg ? '#FDE047' : accent,
    gradient: `linear-gradient(125deg, ${primary} 0%, ${dark} 100%)`,
    text: isDarkBg ? '#FFFFFF' : '#07111F',
    textMuted: isDarkBg ? 'rgba(255, 255, 255, 0.78)' : 'rgba(7, 17, 31, 0.78)',
    border: `rgba(${lr}, ${lg}, ${lb}, 0.48)`,
    glow: `0 0 26px rgba(${r}, ${g}, ${b}, 0.4)`,
    isDarkBg,
  };
}

function hashTeamFallbackHex(teamShort?: string, teamName?: string): string {
  const upperShort = (teamShort || '').trim().toUpperCase();
  if (upperShort && KNOWN_TEAM_COLORS[upperShort]) return KNOWN_TEAM_COLORS[upperShort];

  const upperName = (teamName || '').trim().toUpperCase();
  for (const key of Object.keys(KNOWN_TEAM_COLORS)) {
    if (upperName.includes(key)) return KNOWN_TEAM_COLORS[key];
  }

  const seed = upperShort || upperName || 'TEAM';
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 360;
  }
  const [r, g, b] = hslToRgb(Math.abs(hash), 0.72, 0.34);
  return rgbToHex(r, g, b);
}

function extractDominantColorFromImage(img: HTMLImageElement): string | null {
  try {
    const size = 28;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(img, 0, 0, size, size);
    const data = ctx.getImageData(0, 0, size, size).data;

    // Bucket quantized RGB colors weighted by saturation for vivid brand color pick
    const buckets = new Map<string, { r: number; g: number; b: number; weight: number }>();

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      if (a < 140) continue;

      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max === 0 ? 0 : (max - min) / max;
      const bright = max / 255;

      // Skip near-white and near-black background pixels
      if (bright > 0.94 && sat < 0.16) continue;
      if (bright < 0.08 && sat < 0.25) continue;

      const key = `${Math.round(r / 24)}_${Math.round(g / 24)}_${Math.round(b / 24)}`;
      const weight = 0.25 + sat * 2.2 + (bright > 0.2 && bright < 0.85 ? 0.5 : 0);

      const entry = buckets.get(key) || { r: 0, g: 0, b: 0, weight: 0 };
      entry.r += r * weight;
      entry.g += g * weight;
      entry.b += b * weight;
      entry.weight += weight;
      buckets.set(key, entry);
    }

    let best: { r: number; g: number; b: number; weight: number } | null = null;
    buckets.forEach((entry) => {
      if (!best || entry.weight > best.weight) best = entry;
    });

    if (!best || best.weight <= 0) return null;
    return rgbToHex(best.r / best.weight, best.g / best.weight, best.b / best.weight);
  } catch {
    return null;
  }
}

export function getFallbackTeamPalette(teamShort?: string, teamName?: string): TeamColorPalette {
  const key = `fb_${teamShort || ''}_${teamName || ''}`;
  const cached = paletteCache.get(key);
  if (cached) return cached;
  const pal = buildPaletteFromHex(hashTeamFallbackHex(teamShort, teamName));
  paletteCache.set(key, pal);
  return pal;
}

export function useTeamLogoPalette(
  logoUrl?: string,
  teamShort?: string,
  teamName?: string
): TeamColorPalette {
  const cacheKey = `${logoUrl || ''}|${teamShort || ''}|${teamName || ''}`;

  const [palette, setPalette] = useState<TeamColorPalette>(() => {
    const cached = paletteCache.get(cacheKey);
    if (cached) return cached;
    return getFallbackTeamPalette(teamShort, teamName);
  });

  useEffect(() => {
    const cached = paletteCache.get(cacheKey);
    if (cached) {
      setPalette(cached);
      return;
    }

    const fallback = getFallbackTeamPalette(teamShort, teamName);
    setPalette(fallback);

    if (!logoUrl || typeof window === 'undefined') return;

    let cancelled = false;
    const img = new Image();
    if (!logoUrl.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.referrerPolicy = 'no-referrer';

    img.onload = () => {
      if (cancelled) return;
      const dominant = extractDominantColorFromImage(img);
      if (dominant) {
        const extracted = buildPaletteFromHex(dominant);
        paletteCache.set(cacheKey, extracted);
        setPalette(extracted);
      }
    };

    img.onerror = () => {
      // Keep crisp fallback team palette
    };

    img.src = logoUrl;
    return () => {
      cancelled = true;
    };
  }, [cacheKey, logoUrl, teamShort, teamName]);

  return palette;
}
