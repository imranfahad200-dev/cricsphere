import { toBlob } from 'html-to-image';
import { CricketMatch } from '../types';
import { buildScorecardFilename, triggerBlobDownload } from './scorecardExport';

export type ScorecardCaptureOutcome = 'shared' | 'downloaded' | 'cancelled';

/**
 * Captures the exact full DOM height & width of the rendered scorecard container
 * (like a crisp retina screenshot containing only the scorecard).
 */
export async function captureScorecardElementToBlob(
  element: HTMLElement
): Promise<Blob> {
  const pixelRatio = Math.min(2.5, Math.max(2, typeof window !== 'undefined' ? window.devicePixelRatio || 2 : 2));

  // Temporarily remove horizontal scroll clipping so tables render in full without scrollbars
  const scrollContainers = Array.from(
    element.querySelectorAll<HTMLElement>('[data-capture-expand="true"]')
  );
  const previousStyles = scrollContainers.map((el) => ({
    el,
    overflowX: el.style.overflowX,
    overflowY: el.style.overflowY,
    maxHeight: el.style.maxHeight,
  }));

  const targetWidth = Math.max(
    element.scrollWidth,
    element.offsetWidth,
    element.getBoundingClientRect().width
  );

  // Measure expanded height cleanly before capture
  scrollContainers.forEach((el) => {
    el.style.overflowX = 'visible';
    el.style.overflowY = 'visible';
    el.style.maxHeight = 'none';
  });

  const targetHeight = Math.max(
    element.scrollHeight,
    element.offsetHeight,
    element.getBoundingClientRect().height
  );

  const filterNode = (node: HTMLElement) => {
    if (node?.dataset?.captureIgnore === 'true') {
      return false;
    }
    return true;
  };

  const baseOptions = {
    cacheBust: true,
    pixelRatio,
    backgroundColor: '#0B111E',
    width: Math.ceil(targetWidth),
    height: Math.ceil(targetHeight),
    filter: filterNode,
    style: {
      margin: '0',
      maxWidth: 'none',
      width: `${Math.ceil(targetWidth)}px`,
      height: `${Math.ceil(targetHeight)}px`,
      overflow: 'visible',
      boxShadow: 'none',
    },
  };

  try {
    let blob: Blob | null = null;
    try {
      blob = await toBlob(element, baseOptions);
    } catch {
      // Retry skipping external webfonts if a cross-origin stylesheet blocks SVG serialization
      blob = await toBlob(element, { ...baseOptions, skipFonts: true });
    }

    if (!blob) {
      throw new Error('Could not generate scorecard image');
    }
    return blob;
  } finally {
    previousStyles.forEach(({ el, overflowX, overflowY, maxHeight }) => {
      el.style.overflowX = overflowX;
      el.style.overflowY = overflowY;
      el.style.maxHeight = maxHeight;
    });
  }
}

/**
 * Generates an exact PNG screenshot of the scorecard element and shares it via
 * native Web Share API (on phones/supported browsers) or downloads it directly.
 */
export async function shareOrDownloadScorecardImage(
  element: HTMLElement,
  match: CricketMatch
): Promise<ScorecardCaptureOutcome> {
  const blob = await captureScorecardElementToBlob(element);
  const filename = buildScorecardFilename(match, 'png');
  const teamA = match.teamA?.shortName || match.teamA?.teamName || 'Team A';
  const teamB = match.teamB?.shortName || match.teamB?.teamName || 'Team B';
  const title = match.matchTitle || `${teamA} vs ${teamB} Scorecard`;

  if (typeof navigator !== 'undefined' && typeof File !== 'undefined') {
    const file = new File([blob], filename, { type: 'image/png' });
    const nav = navigator as Navigator & {
      canShare?: (data?: ShareData) => boolean;
    };

    if (nav.share && (!nav.canShare || nav.canShare({ files: [file] }))) {
      try {
        await nav.share({
          files: [file],
          title,
          text: `${title} — Match Scorecard`,
        });
        return 'shared';
      } catch (err: any) {
        if (err?.name === 'AbortError') {
          return 'cancelled';
        }
        // Fallback to direct download if sharing fails on the device/browser
      }
    }
  }

  triggerBlobDownload(blob, filename);
  return 'downloaded';
}
