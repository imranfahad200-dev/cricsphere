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

  // Hide non-batting sections (bowling, fall of wickets, partnerships) when sharing batting-only image
  const nonBattingNodes = Array.from(
    element.querySelectorAll<HTMLElement>('[data-capture-non-batting="true"]')
  );
  const previousNonBatting = nonBattingNodes.map((el) => ({
    el,
    display: el.style.display,
  }));
  const battingGridNodes = Array.from(
    element.querySelectorAll<HTMLElement>('[data-capture-batting-grid="true"]')
  );
  const previousGrids = battingGridNodes.map((el) => ({
    el,
    gridTemplateColumns: el.style.gridTemplateColumns,
  }));
  const battingColNodes = Array.from(
    element.querySelectorAll<HTMLElement>('[data-capture-batting-col="true"]')
  );
  const previousCols = battingColNodes.map((el) => ({
    el,
    gridColumn: el.style.gridColumn,
    width: el.style.width,
  }));
  const previousElementSize = {
    width: element.style.width,
    maxWidth: element.style.maxWidth,
  };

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

  const isBattingOnly = nonBattingNodes.length > 0;
  const rawWidth = Math.max(
    element.offsetWidth,
    element.getBoundingClientRect().width
  );
  const targetWidth = isBattingOnly && rawWidth > 680 ? 680 : rawWidth;

  try {
    if (isBattingOnly) {
      nonBattingNodes.forEach((el) => {
        el.style.display = 'none';
      });
      battingGridNodes.forEach((el) => {
        el.style.gridTemplateColumns = 'minmax(0, 1fr)';
      });
      battingColNodes.forEach((el) => {
        el.style.gridColumn = '1 / -1';
        el.style.width = '100%';
      });
      if (rawWidth > 680) {
        element.style.width = `${targetWidth}px`;
        element.style.maxWidth = `${targetWidth}px`;
      }
    }

    // Measure expanded height cleanly before capture
    scrollContainers.forEach((el) => {
      el.style.overflowX = 'visible';
      el.style.overflowY = 'visible';
      el.style.maxHeight = 'none';
    });

    const measuredWidth = Math.max(
      targetWidth,
      element.scrollWidth,
      element.offsetWidth,
      element.getBoundingClientRect().width
    );
    const targetHeight = Math.max(
      element.scrollHeight,
      element.offsetHeight,
      element.getBoundingClientRect().height
    );

    const filterNode = (node: HTMLElement) => {
      if (node?.dataset?.captureIgnore === 'true') {
        return false;
      }
      if (node?.dataset?.captureNonBatting === 'true') {
        return false;
      }
      return true;
    };

    const computedStyle = window.getComputedStyle(element);
    const themeBg =
      computedStyle.backgroundColor && computedStyle.backgroundColor !== 'rgba(0, 0, 0, 0)'
        ? computedStyle.backgroundColor
        : computedStyle.getPropertyValue('--cs-surface').trim() || '#0B111E';

    const baseOptions = {
      cacheBust: true,
      pixelRatio,
      backgroundColor: themeBg,
      width: Math.ceil(measuredWidth),
      height: Math.ceil(targetHeight),
      filter: filterNode,
      style: {
        margin: '0',
        maxWidth: 'none',
        width: `${Math.ceil(measuredWidth)}px`,
        height: `${Math.ceil(targetHeight)}px`,
        overflow: 'visible',
        boxShadow: 'none',
      },
    };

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
    previousNonBatting.forEach(({ el, display }) => {
      el.style.display = display;
    });
    previousGrids.forEach(({ el, gridTemplateColumns }) => {
      el.style.gridTemplateColumns = gridTemplateColumns;
    });
    previousCols.forEach(({ el, gridColumn, width }) => {
      el.style.gridColumn = gridColumn;
      el.style.width = width;
    });
    element.style.width = previousElementSize.width;
    element.style.maxWidth = previousElementSize.maxWidth;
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
