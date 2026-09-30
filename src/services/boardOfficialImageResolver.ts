import { BoardOfficial, CricketBoard } from '../types';

/**
 * CricSphere Official Silhouette:
 * Crisp, clean vector silhouette of a cricket board official / dignitary wearing a formal blazer & tie.
 * Guaranteed safe fallback when official or board photo is missing.
 */
export const CRICSPHERE_OFFICIAL_SILHOUETTE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="100%" height="100%">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1e293b"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
    <linearGradient id="crestGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#64748b"/>
      <stop offset="100%" stop-color="#475569"/>
    </linearGradient>
    <linearGradient id="goldAcc" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fbbf24"/>
      <stop offset="100%" stop-color="#d97706"/>
    </linearGradient>
  </defs>
  <!-- Background Circle -->
  <rect width="240" height="240" rx="120" fill="url(#bgGrad)"/>
  
  <!-- Outer Crest Ring -->
  <circle cx="120" cy="120" r="112" fill="none" stroke="url(#goldAcc)" stroke-width="3" stroke-dasharray="6,4" opacity="0.4"/>
  <circle cx="120" cy="120" r="106" fill="none" stroke="#334155" stroke-width="1.5"/>

  <!-- Head / Face Silhouette -->
  <circle cx="120" cy="84" r="38" fill="url(#crestGrad)"/>

  <!-- Formal Suit & Collar Silhouette -->
  <path d="M60 216 C60 162, 85 142, 120 142 C155 142, 180 162, 180 216 Z" fill="url(#crestGrad)"/>
  
  <!-- Shirt V-Neck & Tie -->
  <polygon points="120,146 104,178 136,178" fill="#e2e8f0"/>
  <polygon points="120,158 124,196 120,214 116,196" fill="url(#goldAcc)"/>
  
  <!-- Official Board Lapel Pin Badge -->
  <circle cx="92" cy="180" r="4" fill="url(#goldAcc)"/>
</svg>
`);

/**
 * BoardOfficialImageResolver
 * Strict priority resolution adhering to Section 17 of CricSphere broadcast specs:
 * 1. Current approved official photo
 * 2. Approved Board logo / photo
 * 3. CricSphere official silhouette
 * 
 * NEVER returns a player image or random unrelated image.
 */
export class BoardOfficialImageResolver {
  public static resolve(official?: BoardOfficial | null, board?: CricketBoard | null): string {
    // 1. Current approved official photo
    if (official?.photo && typeof official.photo === 'string' && official.photo.trim().length > 5) {
      return official.photo.trim();
    }

    // 2. Approved Board photo / logo
    if (board?.logo && typeof board.logo === 'string' && board.logo.trim().length > 5) {
      return board.logo.trim();
    }

    // 3. CricSphere official silhouette fallback
    return CRICSPHERE_OFFICIAL_SILHOUETTE;
  }

  public static isSilhouette(url?: string | null): boolean {
    if (!url) return true;
    return url === CRICSPHERE_OFFICIAL_SILHOUETTE || url.startsWith('data:image/svg+xml');
  }
}
