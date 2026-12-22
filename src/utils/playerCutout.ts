import { useEffect, useState } from 'react';

interface CutoutCacheEntry {
  url: string;
  isCutout: boolean;
}

const cutoutCache = new Map<string, CutoutCacheEntry>();
const pendingRequests = new Map<string, Promise<CutoutCacheEntry>>();

function rgbDistance(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  // Perceptually weighted Euclidean distance
  return Math.sqrt(dr * dr * 0.299 + dg * dg * 0.587 + db * db * 0.114);
}

/**
 * Estimates whether the four corners already have transparent pixels.
 */
function hasNativeTransparency(data: Uint8ClampedArray, w: number, h: number): boolean {
  let transparentCount = 0;
  let sampled = 0;
  const stepX = Math.max(1, Math.floor(w / 16));
  const stepY = Math.max(1, Math.floor(h / 16));

  for (let x = 0; x < w; x += stepX) {
    const topIdx = x * 4 + 3;
    const botIdx = ((h - 1) * w + x) * 4 + 3;
    if (data[topIdx] < 40) transparentCount++;
    if (data[botIdx] < 40) transparentCount++;
    sampled += 2;
  }
  for (let y = 0; y < h; y += stepY) {
    const leftIdx = y * w * 4 + 3;
    const rightIdx = (y * w + (w - 1)) * 4 + 3;
    if (data[leftIdx] < 40) transparentCount++;
    if (data[rightIdx] < 40) transparentCount++;
    sampled += 2;
  }
  return sampled > 0 && transparentCount / sampled > 0.14;
}

/**
 * Samples representative background seed colors along top, left, and right borders
 * (avoiding bottom center where the player's jersey usually touches the edge).
 */
function sampleBorderSeeds(data: Uint8ClampedArray, w: number, h: number): [number, number, number][] {
  const samples: [number, number, number][] = [];
  const stepX = Math.max(1, Math.floor(w / 18));
  const stepY = Math.max(1, Math.floor(h / 18));

  const pushPx = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    if (data[i + 3] > 200) {
      samples.push([data[i], data[i + 1], data[i + 2]]);
    }
  };

  // Top edge (0..w-1)
  for (let x = 0; x < w; x += stepX) pushPx(x, 0);
  // Left & right upper 78% edges
  const maxY = Math.floor(h * 0.78);
  for (let y = 0; y < maxY; y += stepY) {
    pushPx(0, y);
    pushPx(w - 1, y);
  }

  // Cluster seeds with tolerance so mild gradients/studio backdrops are grouped
  const clusters: { r: number; g: number; b: number; count: number }[] = [];
  for (const [r, g, b] of samples) {
    let found = false;
    for (const c of clusters) {
      if (rgbDistance(r, g, b, c.r, c.g, c.b) < 26) {
        const total = c.count + 1;
        c.r = (c.r * c.count + r) / total;
        c.g = (c.g * c.count + g) / total;
        c.b = (c.b * c.count + b) / total;
        c.count = total;
        found = true;
        break;
      }
    }
    if (!found) clusters.push({ r, g, b, count: 1 });
  }

  clusters.sort((a, b) => b.count - a.count);
  const totalSamples = Math.max(1, samples.length);
  // Return up to 3 dominant border clusters that cover meaningful border area
  return clusters
    .filter((c, idx) => idx === 0 || c.count / totalSamples >= 0.14)
    .slice(0, 3)
    .map((c) => [Math.round(c.r), Math.round(c.g), Math.round(c.b)]);
}

function minSeedDistance(r: number, g: number, b: number, seeds: [number, number, number][]): number {
  let minD = 9999;
  for (const [sr, sg, sb] of seeds) {
    const d = rgbDistance(r, g, b, sr, sg, sb);
    if (d < minD) minD = d;
  }
  return minD;
}

/**
 * Performs edge-connected BFS flood fill to remove solid/studio photo backgrounds
 * while protecting interior pixels (white jerseys, eyes, teeth, skin highlights).
 */
async function processCutout(src: string, maxDim: number): Promise<CutoutCacheEntry> {
  return new Promise((resolve) => {
    const img = new Image();
    // Allow CORS pixel reading when supported by remote host; data/blob URLs work natively
    if (/^https?:\/\//i.test(src)) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      try {
        const natW = img.naturalWidth || img.width;
        const natH = img.naturalHeight || img.height;
        if (!natW || !natH) {
          resolve({ url: src, isCutout: false });
          return;
        }

        const scale = Math.min(1, maxDim / Math.max(natW, natH));
        const w = Math.max(16, Math.round(natW * scale));
        const h = Math.max(16, Math.round(natH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve({ url: src, isCutout: false });
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        // If the uploaded asset already has transparent background (e.g. PNG cutout), use native HD!
        if (hasNativeTransparency(data, w, h)) {
          resolve({ url: src, isCutout: true });
          return;
        }

        const seeds = sampleBorderSeeds(data, w, h);
        if (seeds.length === 0) {
          resolve({ url: src, isCutout: false });
          return;
        }

        // Strict threshold removes background cleanly without eating skin/jerseys; soft feather smooths edges
        const hardThreshold = 34;
        const softThreshold = 58;

        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let qHead = 0;
        let qTail = 0;

        const trySeed = (x: number, y: number) => {
          const p = y * w + x;
          if (visited[p]) return;
          const i = p * 4;
          if (minSeedDistance(data[i], data[i + 1], data[i + 2], seeds) <= softThreshold) {
            visited[p] = 1;
            queue[qTail++] = p;
          }
        };

        // Seed only from top, left, and right edges (leave bottom jersey untouched)
        for (let x = 0; x < w; x++) {
          trySeed(x, 0);
        }
        const sideLimit = Math.floor(h * 0.92);
        for (let y = 0; y < sideLimit; y++) {
          trySeed(0, y);
          trySeed(w - 1, y);
        }

        let removedPixels = 0;
        while (qHead < qTail) {
          const p = queue[qHead++];
          const x = p % w;
          const y = (p - x) / w;
          const i = p * 4;

          const d = minSeedDistance(data[i], data[i + 1], data[i + 2], seeds);
          if (d <= hardThreshold) {
            data[i + 3] = 0;
            removedPixels++;
          } else {
            // Soft feather band for natural hair/shoulder edges
            const t = (d - hardThreshold) / (softThreshold - hardThreshold);
            const nextAlpha = Math.round(data[i + 3] * t * t);
            if (nextAlpha < data[i + 3]) {
              data[i + 3] = nextAlpha;
              if (nextAlpha < 120) removedPixels++;
            }
            // Don't propagate past semi-solid boundary pixels
            if (t > 0.55) continue;
          }

          // Explore 4-connected neighbors
          if (x > 0) {
            const np = p - 1;
            if (!visited[np]) {
              const ni = np * 4;
              if (minSeedDistance(data[ni], data[ni + 1], data[ni + 2], seeds) <= softThreshold) {
                visited[np] = 1;
                queue[qTail++] = np;
              }
            }
          }
          if (x + 1 < w) {
            const np = p + 1;
            if (!visited[np]) {
              const ni = np * 4;
              if (minSeedDistance(data[ni], data[ni + 1], data[ni + 2], seeds) <= softThreshold) {
                visited[np] = 1;
                queue[qTail++] = np;
              }
            }
          }
          if (y > 0) {
            const np = p - w;
            if (!visited[np]) {
              const ni = np * 4;
              if (minSeedDistance(data[ni], data[ni + 1], data[ni + 2], seeds) <= softThreshold) {
                visited[np] = 1;
                queue[qTail++] = np;
              }
            }
          }
          if (y + 1 < h) {
            const np = p + w;
            if (!visited[np]) {
              const ni = np * 4;
              if (minSeedDistance(data[ni], data[ni + 1], data[ni + 2], seeds) <= softThreshold) {
                visited[np] = 1;
                queue[qTail++] = np;
              }
            }
          }
        }

        // Only accept cutout if a sane portion was removed (not eating the whole portrait or doing nothing)
        const removedRatio = removedPixels / (w * h);
        if (removedRatio < 0.04 || removedRatio > 0.9) {
          resolve({ url: src, isCutout: false });
          return;
        }

        // Subtle anti-halo edge pass: slightly fade 1px alpha fringe pixels touching transparent area
        const alphaCopy = new Uint8ClampedArray(w * h);
        for (let p = 0; p < w * h; p++) alphaCopy[p] = data[p * 4 + 3];
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const p = y * w + x;
            const a = alphaCopy[p];
            if (a > 0 && a < 255) {
              if (
                alphaCopy[p - 1] === 0 ||
                alphaCopy[p + 1] === 0 ||
                alphaCopy[p - w] === 0 ||
                alphaCopy[p + w] === 0
              ) {
                data[p * 4 + 3] = Math.round(a * 0.72);
              }
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);
        const outUrl = canvas.toDataURL('image/png');
        resolve({ url: outUrl, isCutout: true });
      } catch {
        // Cross-origin tainted canvas or memory error -> safe fallback
        resolve({ url: src, isCutout: false });
      }
    };

    img.onerror = () => resolve({ url: src, isCutout: false });
    img.src = src;
  });
}

/**
 * Returns a processed transparent cutout URL when possible so only the subject
 * floats cleanly without boxy backgrounds. Falls back gracefully on CORS images.
 */
export function useSmartCutoutPhoto(photoUrl: string | null, maxDim = 320): CutoutCacheEntry | null {
  const cacheKey = photoUrl ? `${photoUrl}__${maxDim}` : null;
  const [result, setResult] = useState<CutoutCacheEntry | null>(() => {
    if (!photoUrl || !cacheKey) return null;
    return cutoutCache.get(cacheKey) || { url: photoUrl, isCutout: false };
  });

  useEffect(() => {
    if (!photoUrl || !cacheKey) {
      setResult(null);
      return;
    }

    const cached = cutoutCache.get(cacheKey);
    if (cached) {
      setResult(cached);
      return;
    }

    // Show immediate original photo while background removal runs asynchronously
    setResult({ url: photoUrl, isCutout: false });

    let active = true;
    let promise = pendingRequests.get(cacheKey);
    if (!promise) {
      promise = processCutout(photoUrl, maxDim).then((entry) => {
        cutoutCache.set(cacheKey, entry);
        pendingRequests.delete(cacheKey);
        return entry;
      });
      pendingRequests.set(cacheKey, promise);
    }

    promise.then((entry) => {
      if (active) setResult(entry);
    });

    return () => {
      active = false;
    };
  }, [photoUrl, cacheKey, maxDim]);

  return result;
}
