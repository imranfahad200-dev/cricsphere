import { db } from './db';
import { boardService } from './boardService';

/**
 * CricSphere High-Definition SVG Player Silhouette
 * Clean, modern, athletic cricket batter silhouette with helmet.
 * Used as the broadcast-safe fallback when a player does not have an uploaded photo.
 */
export const CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="100%" height="100%">
  <defs>
    <linearGradient id="cricBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#1e293b"/>
    </linearGradient>
    <linearGradient id="cricAccent" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38bdf8"/>
      <stop offset="100%" stop-color="#0284c7"/>
    </linearGradient>
  </defs>
  <rect width="240" height="240" rx="120" fill="url(#cricBg)"/>
  <!-- Helmet & Head -->
  <circle cx="120" cy="80" r="34" fill="#64748b"/>
  <!-- Helmet Grill / Visor -->
  <path d="M126 70 H148 C153 70 156 75 154 80 L146 96 C143 100 138 102 133 102 H124 Z" fill="url(#cricAccent)"/>
  <line x1="126" y1="84" x2="148" y2="84" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/>
  <line x1="126" y1="92" x2="142" y2="92" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/>
  <!-- Athletic Shoulders & Jersey Silhouette -->
  <path d="M64 195 C64 150 90 134 120 134 C150 134 176 150 176 195 C176 206 170 214 160 216 C134 220 106 220 80 216 C70 214 64 206 64 195 Z" fill="#94a3b8"/>
  <!-- CricSphere Badge on Jersey -->
  <circle cx="120" cy="162" r="8" fill="url(#cricAccent)"/>
</svg>
`);

// Memory cache for preloaded image URLs to avoid duplicate network checks
const preloadedUrls = new Set<string>();
const resolvedImageCache = new Map<string, NormalizedPlayerImage>();

/**
 * Normalized player photo representation for broadcast graphics
 */
export interface NormalizedPlayerImage {
  playerId: string;
  imageId?: string;
  imageUrl: string;
  imageSource: 'universal_upload' | 'player_profile' | 'board_registry' | 'fallback_silhouette';
  mimeType?: string;
  width?: number;
  height?: number;
  aspectRatio: number;
  exists: boolean;
  accessible: boolean;
}

/**
 * Invalidate cached photo for a player (e.g. when uploaded photo is updated)
 */
export function invalidatePlayerImageCache(playerId?: string): void {
  if (!playerId) {
    resolvedImageCache.clear();
    preloadedUrls.clear();
    return;
  }
  const key = String(playerId);
  resolvedImageCache.delete(key);
}

/**
 * Determine MIME type from data URL or extension
 */
function detectMimeType(url: string): string {
  if (url.startsWith('data:image/svg+xml')) return 'image/svg+xml';
  if (url.startsWith('data:image/webp')) return 'image/webp';
  if (url.startsWith('data:image/jpeg') || url.startsWith('data:image/jpg')) return 'image/jpeg';
  if (url.startsWith('data:image/png')) return 'image/png';
  if (url.endsWith('.webp')) return 'image/webp';
  if (url.endsWith('.png')) return 'image/png';
  if (url.endsWith('.svg')) return 'image/svg+xml';
  return 'image/jpeg';
}

/**
 * Preload player images into browser cache so broadcast graphics render instantaneously
 * without loading flashes or pop-in.
 */
export function preloadPlayerImage(url?: string): void {
  if (!url || typeof window === 'undefined') return;
  if (preloadedUrls.has(url)) return;
  preloadedUrls.add(url);

  try {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.src = url;
  } catch (e) {
    // Ignore preload failures in background
  }
}

/**
 * Preload multiple player images simultaneously (e.g. at match start or over transitions)
 */
export function preloadPlayerImages(urls: (string | undefined)[]): void {
  urls.forEach((u) => {
    if (u) preloadPlayerImage(u);
  });
}

/**
 * Centralized CricSphere Player Profile Image Resolver returning full NormalizedPlayerImage
 */
export function resolvePlayerImage(
  playerId?: string | number,
  playerHint?: { photoUrl?: string; name?: string; imageId?: string }
): NormalizedPlayerImage {
  const pid = playerId !== undefined && playerId !== null ? String(playerId) : 'unknown';

  // Check memory cache
  const cacheKey = `${pid}_${playerHint?.name || ''}_${playerHint?.photoUrl || ''}`;
  if (resolvedImageCache.has(cacheKey)) {
    return resolvedImageCache.get(cacheKey)!;
  }

  // 1. Check explicit playerHint photoUrl
  if (playerHint?.photoUrl && typeof playerHint.photoUrl === 'string') {
    const trimmed = playerHint.photoUrl.trim();
    if (trimmed.length > 5 && !trimmed.includes('undefined') && !trimmed.includes('null')) {
      preloadPlayerImage(trimmed);
      const res: NormalizedPlayerImage = {
        playerId: pid,
        imageId: playerHint.imageId,
        imageUrl: trimmed,
        imageSource: trimmed.startsWith('data:') ? 'universal_upload' : 'player_profile',
        mimeType: detectMimeType(trimmed),
        width: 400,
        height: 400,
        aspectRatio: 1,
        exists: true,
        accessible: true,
      };
      resolvedImageCache.set(cacheKey, res);
      return res;
    }
  }

  // 2. Lookup registered player in Board Service or CricSphere Database
  if (pid && pid !== 'unknown') {
    try {
      // First check board service
      const boardPlayer = boardService.getPlayerById(pid);
      if (boardPlayer?.photoUrl && typeof boardPlayer.photoUrl === 'string') {
        const trimmed = boardPlayer.photoUrl.trim();
        if (trimmed.length > 5 && !trimmed.includes('undefined') && !trimmed.includes('null')) {
          preloadPlayerImage(trimmed);
          const res: NormalizedPlayerImage = {
            playerId: pid,
            imageUrl: trimmed,
            imageSource: 'board_registry',
            mimeType: detectMimeType(trimmed),
            width: 400,
            height: 400,
            aspectRatio: 1,
            exists: true,
            accessible: true,
          };
          resolvedImageCache.set(cacheKey, res);
          return res;
        }
      }

      // Then check central db
      const dbPlayer = db.getPlayer(pid);
      if (dbPlayer?.photoUrl && typeof dbPlayer.photoUrl === 'string') {
        const trimmed = dbPlayer.photoUrl.trim();
        if (trimmed.length > 5 && !trimmed.includes('undefined') && !trimmed.includes('null')) {
          preloadPlayerImage(trimmed);
          const res: NormalizedPlayerImage = {
            playerId: pid,
            imageUrl: trimmed,
            imageSource: 'player_profile',
            mimeType: detectMimeType(trimmed),
            width: 400,
            height: 400,
            aspectRatio: 1,
            exists: true,
            accessible: true,
          };
          resolvedImageCache.set(cacheKey, res);
          return res;
        }
      }

      // Also check by name
      if (playerHint?.name) {
        const candidateName = playerHint.name.trim().toLowerCase();
        const allBoardPlayers = boardService.getAllPlayers ? boardService.getAllPlayers() : [];
        const foundBoard = allBoardPlayers.find((p) => p.name?.trim().toLowerCase() === candidateName);
        if (foundBoard?.photoUrl && typeof foundBoard.photoUrl === 'string') {
          const trimmed = foundBoard.photoUrl.trim();
          if (trimmed.length > 5) {
            preloadPlayerImage(trimmed);
            const res: NormalizedPlayerImage = {
              playerId: pid,
              imageUrl: trimmed,
              imageSource: 'board_registry',
              mimeType: detectMimeType(trimmed),
              width: 400,
              height: 400,
              aspectRatio: 1,
              exists: true,
              accessible: true,
            };
            resolvedImageCache.set(cacheKey, res);
            return res;
          }
        }

        const allPlayers = db.getState()?.players || [];
        const found = allPlayers.find(
          (p) => p.name?.trim().toLowerCase() === candidateName
        );
        if (found?.photoUrl && typeof found.photoUrl === 'string') {
          const trimmed = found.photoUrl.trim();
          if (trimmed.length > 5) {
            preloadPlayerImage(trimmed);
            const res: NormalizedPlayerImage = {
              playerId: pid,
              imageUrl: trimmed,
              imageSource: 'player_profile',
              mimeType: detectMimeType(trimmed),
              width: 400,
              height: 400,
              aspectRatio: 1,
              exists: true,
              accessible: true,
            };
            resolvedImageCache.set(cacheKey, res);
            return res;
          }
        }
      }
    } catch (e) {
      console.warn('[BroadcastPlayerResolver] DB player resolution error:', e);
    }
  }

  // 3. Fallback: Authoritative CricSphere high-definition cricket silhouette
  const fallback: NormalizedPlayerImage = {
    playerId: pid,
    imageUrl: CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE,
    imageSource: 'fallback_silhouette',
    mimeType: 'image/svg+xml',
    width: 240,
    height: 240,
    aspectRatio: 1,
    exists: false,
    accessible: true,
  };
  resolvedImageCache.set(cacheKey, fallback);
  return fallback;
}

/**
 * Centralized CricSphere Player Broadcast Image Resolver (String URL return)
 */
export function resolvePlayerBroadcastImage(
  playerId?: string | number,
  playerHint?: { photoUrl?: string; name?: string }
): string {
  return resolvePlayerImage(playerId, playerHint).imageUrl;
}

/**
 * Unified Player Image Resolver object & service API
 */
export const PlayerImageResolver = {
  resolve: resolvePlayerImage,
  resolveUrl: resolvePlayerBroadcastImage,
  invalidate: invalidatePlayerImageCache,
  preload: preloadPlayerImage,
  preloadAll: preloadPlayerImages,
};

/**
 * Sanitizes player data for public broadcast feeds.
 * Strictly strips sensitive personal information (CNIC, phone, address, medical notes, etc.)
 * Exposes ONLY public sports fields.
 */
export function sanitizeBroadcastPlayer(player: any): {
  id: string;
  name: string;
  photoUrl: string;
  teamId?: string;
  teamName?: string;
  battingStyle?: string;
  bowlingStyle?: string;
  primaryRole?: string;
} {
  if (!player) {
    return {
      id: 'unknown',
      name: 'Player',
      photoUrl: CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE,
    };
  }

  return {
    id: player.id || player.playerId || 'unknown',
    name: player.name || 'Player',
    photoUrl: resolvePlayerBroadcastImage(player.id || player.playerId, player),
    teamId: player.teamId,
    teamName: player.teamName,
    battingStyle: player.battingStyle,
    bowlingStyle: player.bowlingStyle,
    primaryRole: player.primaryRole,
  };
}
