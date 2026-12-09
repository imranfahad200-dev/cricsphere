/**
 * Shared utilities for manual Easy Cricket player name formatting.
 * Guarantees the first letter of the player name (and each word) is
 * automatically capitalized while preserving spaces during live typing
 * and non-Latin characters (e.g. Urdu).
 */

export function formatCapitalizedPlayerName(raw: string): string {
  if (!raw) return '';
  return raw.replace(/(^|\s+)([^\s])/g, (_match, leadingWs: string, firstChar: string) => {
    return `${leadingWs}${firstChar.toUpperCase()}`;
  });
}

export function normalizeManualPlayerName(raw: string): string {
  const collapsed = (raw || '').trim().replace(/\s+/g, ' ');
  if (!collapsed) return '';
  return formatCapitalizedPlayerName(collapsed);
}
