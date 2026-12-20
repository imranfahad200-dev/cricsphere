import { jsPDF } from 'jspdf';
import { CricketMatch, MatchInnings, MatchSquad } from '../types';
import {
  computeInningsAnalytics,
  formatDismissalLine,
  InningsAnalytics,
  resolveSafeBatterName,
  resolveSafeBowlerName,
} from './scorecardShare';

export interface ExportLayoutMetrics {
  width: number;
  height: number;
  inningsCount: number;
  innings1Batters: number;
  innings1Bowlers: number;
  innings2Batters: number;
  innings2Bowlers: number;
  hasPlayerOfMatch: boolean;
}

export function buildScorecardFilename(match: CricketMatch, ext: 'png' | 'pdf'): string {
  const teamA = match.teamA?.shortName || match.teamA?.teamName || 'team-a';
  const teamB = match.teamB?.shortName || match.teamB?.teamName || 'team-b';
  const rawBase = match.matchTitle || `${teamA}-vs-${teamB}`;
  const slug = rawBase
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return `${slug || 'match'}-scorecard.${ext}`;
}

export function computeExportLayoutMetrics(match: CricketMatch): ExportLayoutMetrics {
  const analytics1 = computeInningsAnalytics(match, 1);
  const analytics2 = match.innings2 ? computeInningsAnalytics(match, 2) : undefined;
  const hasInn2Activity = Boolean(
    analytics2 &&
      ((analytics2.innings.totalRuns ?? 0) > 0 ||
        (analytics2.innings.wickets ?? 0) > 0 ||
        (analytics2.innings.batsmen || []).length > 0 ||
        (analytics2.innings.bowlers || []).length > 0)
  );

  const width = 1240;
  const headerHeight = 250 + (match.result?.playerOfTheMatchName ? 46 : 0);

  const measureInningsBlock = (analytics: InningsAnalytics | undefined): number => {
    if (!analytics) return 0;
    const { innings, didNotBat } = analytics;
    const batRows = Math.max(1, analytics.battedBatsmen.length);
    const bowlRows = Math.max(1, (innings.bowlers || []).length);
    const fowRows = (innings.fallOfWickets || []).length;
    const partRows = (innings.partnerships || []).length;
    const dnbLines = didNotBat.length > 0 ? Math.max(1, Math.ceil(didNotBat.length / 5)) : 0;

    const inningsHeaderH = 54;
    const batTableH = 38 + batRows * 42 + 64 + (dnbLines > 0 ? 32 + dnbLines * 20 : 0);
    const bowlTableH = 38 + bowlRows * 38 + 16;
    const lowerPairsH =
      fowRows > 0 || partRows > 0 ? 64 + Math.max(fowRows, partRows, 1) * 30 + 20 : 0;

    return inningsHeaderH + batTableH + 14 + bowlTableH + (lowerPairsH > 0 ? 14 + lowerPairsH : 0) + 22;
  };

  const inn1Height = measureInningsBlock(analytics1);
  const inn2Height = hasInn2Activity ? measureInningsBlock(analytics2) : 64;
  const footerHeight = 64;

  return {
    width,
    height: headerHeight + inn1Height + inn2Height + footerHeight + 48,
    inningsCount: hasInn2Activity ? 2 : 1,
    innings1Batters: analytics1?.battedBatsmen.length ?? 0,
    innings1Bowlers: analytics1?.innings.bowlers?.length ?? 0,
    innings2Batters: analytics2?.battedBatsmen.length ?? 0,
    innings2Bowlers: analytics2?.innings.bowlers?.length ?? 0,
    hasPlayerOfMatch: Boolean(match.result?.playerOfTheMatchName),
  };
}

function fitCanvasText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (!text) return '';
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}...`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}...`;
}

function wrapCanvasText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  if (!text) return [];
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

async function tryLoadImage(src?: string): Promise<HTMLImageElement | null> {
  if (!src || typeof Image === 'undefined') return null;
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, 1000);

    const img = new Image();
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve(img);
      }
    };
    img.onerror = () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve(null);
      }
    };
    img.src = src;
  });
}

function drawTeamBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  squad: MatchSquad | undefined,
  fallbackName: string,
  loadedLogo: HTMLImageElement | null,
  accentColor: string
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, size, size, 12);
  ctx.fillStyle = '#07101f';
  ctx.fill();
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  if (loadedLogo) {
    ctx.clip();
    ctx.drawImage(loadedLogo, x, y, size, size);
    ctx.restore();
    return;
  }

  const monogram = (squad?.shortName || fallbackName || 'TM').slice(0, 3).toUpperCase();
  ctx.fillStyle = accentColor;
  ctx.font = '800 15px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(monogram, x + size / 2, y + size / 2);
  ctx.restore();
}

export async function renderFullScorecardCanvas(match: CricketMatch): Promise<HTMLCanvasElement> {
  if (typeof document === 'undefined') {
    throw new Error('Canvas rendering is only supported in a browser environment.');
  }

  const [logoA, logoB] = await Promise.all([
    tryLoadImage(match.teamA?.logo || match.teamA?.teamLogo),
    tryLoadImage(match.teamB?.logo || match.teamB?.teamLogo),
  ]);

  const metrics = computeExportLayoutMetrics(match);
  const scale = 1.5;
  const W = metrics.width;
  const padX = 32;
  const innerW = W - padX * 2;

  const analytics1 = computeInningsAnalytics(match, 1);
  const analytics2 = match.innings2 ? computeInningsAnalytics(match, 2) : undefined;
  const hasInn2Activity = metrics.inningsCount === 2 && Boolean(analytics2);

  // Measure actual wrapped Did Not Bat / Yet to Bat lines so dynamic height is 100% exact
  const probeCanvas = document.createElement('canvas');
  const probeCtx = probeCanvas.getContext('2d')!;
  probeCtx.font = '500 13px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

  const getWrappedDnbLines = (analytics: InningsAnalytics | undefined): string[] => {
    if (!analytics || analytics.didNotBat.length === 0) return [];
    const labelPrefix =
      analytics.innings.isCompleted || match.status === 'Completed' ? 'Did Not Bat' : 'Yet to Bat';
    const joined = analytics.didNotBat
      .map((p) => (p.roleTag ? `${p.name} (${p.roleTag})` : p.name))
      .join(', ');
    return wrapCanvasText(probeCtx, `${labelPrefix}: ${joined}`, innerW - 36);
  };

  const dnbLines1 = getWrappedDnbLines(analytics1);
  const dnbLines2 = getWrappedDnbLines(analytics2);

  const calcInningsExactHeight = (analytics: InningsAnalytics | undefined, dnbLines: string[]) => {
    if (!analytics) return 0;
    const batRows = Math.max(1, (analytics.innings.batsmen || []).length);
    const bowlRows = Math.max(1, (analytics.innings.bowlers || []).length);
    const fowRows = (analytics.innings.fallOfWickets || []).length;
    const partRows = (analytics.innings.partnerships || []).length;

    let h = 54; // Innings bar
    h += 12;
    h += 38 + batRows * 42 + 64; // Batting table + Extras/Total
    if (dnbLines.length > 0) {
      h += 22 + dnbLines.length * 19;
    }
    h += 14;
    h += 38 + bowlRows * 38 + 12; // Bowling table
    if (fowRows > 0 || partRows > 0) {
      h += 14;
      h += 62 + Math.max(fowRows, partRows, 1) * 30 + 14;
    }
    h += 18;
    return h;
  };

  const headerH = 248 + (match.result?.playerOfTheMatchName ? 44 : 0);
  const inn1H = calcInningsExactHeight(analytics1, dnbLines1);
  const inn2H = hasInn2Activity ? calcInningsExactHeight(analytics2, dnbLines2) : 64;
  const totalH = 28 + headerH + 18 + inn1H + inn2H + 58 + 20;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(totalH * scale);

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to acquire 2D canvas context');
  ctx.scale(scale, scale);

  // Page Background
  ctx.fillStyle = '#060c18';
  ctx.fillRect(0, 0, W, totalH);

  // Subtle top accent bar
  ctx.fillStyle = '#10b981';
  ctx.fillRect(0, 0, W, 5);

  const fontSans = 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const fontMono = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

  let y = 26;

  // ================= MATCH HERO HEADER =================
  drawRoundedRect(ctx, padX, y, innerW, headerH, 16);
  const heroGrad = ctx.createLinearGradient(padX, y, W - padX, y + headerH);
  heroGrad.addColorStop(0, '#0B111E');
  heroGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = heroGrad;
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Competition / Format / Venue meta line
  const metaParts = [
    match.tournamentName || match.boardName || match.competitionName,
    match.format ? `${match.format} · ${match.totalOvers} Ov` : `${match.totalOvers} Ov`,
    match.ballType,
    match.venue,
    match.date,
  ].filter(Boolean);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = `700 13px ${fontSans}`;
  ctx.fillStyle = match.status === 'Completed' ? '#34d399' : match.status === 'Live' ? '#f87171' : '#fbbf24';
  const statusStr = match.status === 'Completed' ? 'FINAL' : String(match.status || 'LIVE').toUpperCase();
  ctx.fillText(statusStr, padX + 24, y + 26);

  const statusWidth = ctx.measureText(statusStr).width;
  ctx.font = `500 13px ${fontSans}`;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(
    fitCanvasText(ctx, ` ·  ${metaParts.join('  ·  ')}`, innerW - 48 - statusWidth),
    padX + 24 + statusWidth,
    y + 26
  );

  // Match Title
  const teamAName = match.teamA?.teamName || (match.teamA as any)?.name || 'Team A';
  const teamBName = match.teamB?.teamName || (match.teamB as any)?.name || 'Team B';
  const titleText = match.matchTitle || `${teamAName} vs ${teamBName}`;
  ctx.font = `800 22px ${fontSans}`;
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(fitCanvasText(ctx, titleText, innerW - 48), padX + 24, y + 58);

  // Team Score Boxes (Side by side)
  const cardGap = 16;
  const teamCardW = (innerW - 48 - cardGap) / 2;
  const teamCardY = y + 84;
  const teamCardH = 98;

  const teamAInnings: MatchInnings | undefined =
    match.innings1?.battingTeamId === match.teamB?.teamId && match.teamB?.teamId
      ? match.innings2
      : match.innings1;
  const teamBInnings: MatchInnings | undefined =
    match.innings1?.battingTeamId === match.teamB?.teamId && match.teamB?.teamId
      ? match.innings1
      : match.innings2;

  const drawTeamCard = (
    cx: number,
    squad: MatchSquad | undefined,
    name: string,
    inn: MatchInnings | undefined,
    logo: HTMLImageElement | null,
    accentHex: string
  ) => {
    drawRoundedRect(ctx, cx, teamCardY, teamCardW, teamCardH, 12);
    ctx.fillStyle = '#070d1a';
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.stroke();

    drawTeamBadge(ctx, cx + 16, teamCardY + 23, 52, squad, name, logo, accentHex);

    ctx.textAlign = 'left';
    ctx.font = `700 17px ${fontSans}`;
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(fitCanvasText(ctx, name, teamCardW - 240), cx + 82, teamCardY + 38);

    ctx.font = `600 12px ${fontMono}`;
    ctx.fillStyle = '#64748b';
    ctx.fillText(squad?.shortName || 'TEAM', cx + 82, teamCardY + 62);

    ctx.textAlign = 'right';
    ctx.font = `800 30px ${fontMono}`;
    ctx.fillStyle = accentHex === '#34d399' ? '#f8fafc' : '#34d399';
    const scoreStr = inn ? `${inn.totalRuns ?? 0}-${inn.wickets ?? 0}` : '—';
    ctx.fillText(scoreStr, cx + teamCardW - 18, teamCardY + 38);

    ctx.font = `600 13px ${fontMono}`;
    ctx.fillStyle = '#94a3b8';
    const ovStr = inn ? `(${inn.oversBowled || '0.0'})` : 'Yet to Bat';
    ctx.fillText(ovStr, cx + teamCardW - 18, teamCardY + 66);
  };

  drawTeamCard(padX + 24, match.teamA, teamAName, teamAInnings, logoA, '#34d399');
  drawTeamCard(padX + 24 + teamCardW + cardGap, match.teamB, teamBName, teamBInnings, logoB, '#38bdf8');

  // Result / Toss Footer inside Hero
  const resultY = teamCardY + teamCardH + 14;
  ctx.strokeStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(padX + 24, resultY);
  ctx.lineTo(W - padX - 24, resultY);
  ctx.stroke();

  const chaseText =
    match.currentInningsNumber === 2 &&
    !match.result?.summaryText &&
    analytics2?.runsNeeded !== undefined &&
    analytics2.ballsRemaining !== undefined &&
    analytics2.runsNeeded > 0
      ? `${analytics2.battingTeamName} need ${analytics2.runsNeeded} runs in ${analytics2.ballsRemaining} balls (RRR ${analytics2.requiredRunRate})`
      : '';

  const resultLeft = match.result?.summaryText || chaseText || match.statusNote || 'Official Match Scorecard';
  ctx.textAlign = 'left';
  ctx.font = `700 14px ${fontSans}`;
  ctx.fillStyle = '#6ee7b7';
  ctx.fillText(fitCanvasText(ctx, resultLeft, innerW * 0.58), padX + 24, resultY + 26);

  if (match.toss) {
    ctx.textAlign = 'right';
    ctx.font = `500 13px ${fontSans}`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(
      fitCanvasText(
        ctx,
        `Toss: ${match.toss.winnerTeamName} opt to ${match.toss.decision.toLowerCase()}`,
        innerW * 0.38
      ),
      W - padX - 24,
      resultY + 26
    );
  }

  // Player of the Match Strip
  if (match.result?.playerOfTheMatchName) {
    const momY = resultY + 46;
    drawRoundedRect(ctx, padX + 18, momY, innerW - 36, 36, 10);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = `700 13px ${fontSans}`;
    ctx.fillStyle = '#fcd34d';
    ctx.fillText(
      fitCanvasText(ctx, `PLAYER OF THE MATCH: ${match.result.playerOfTheMatchName}`, innerW * 0.65),
      padX + 32,
      momY + 18
    );

    if (match.result.playerOfTheMatchPerformance) {
      ctx.textAlign = 'right';
      ctx.font = `700 13px ${fontMono}`;
      ctx.fillStyle = '#fde68a';
      ctx.fillText(
        fitCanvasText(ctx, match.result.playerOfTheMatchPerformance, innerW * 0.3),
        W - padX - 32,
        momY + 18
      );
    }
  }

  y += headerH + 18;

  // ================= DRAW COMPLETE CREX INNINGS HELPER =================
  const drawInningsSection = (
    analytics: InningsAnalytics,
    dnbLines: string[],
    labelPrefix: string
  ) => {
    const { innings, battingTeamName, runRate } = analytics;
    const sectionH = calcInningsExactHeight(analytics, dnbLines);

    drawRoundedRect(ctx, padX, y, innerW, sectionH, 14);
    ctx.fillStyle = '#0B111E';
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Innings Banner
    drawRoundedRect(ctx, padX, y, innerW, 54, 14);
    ctx.fillStyle = '#121C30';
    ctx.fill();
    ctx.fillRect(padX, y + 36, innerW, 18);

    ctx.textAlign = 'left';
    ctx.font = `800 16px ${fontSans}`;
    ctx.fillStyle = '#34d399';
    ctx.fillText(
      fitCanvasText(ctx, `${labelPrefix} · ${battingTeamName}`, innerW * 0.58),
      padX + 20,
      y + 27
    );

    ctx.textAlign = 'right';
    ctx.font = `800 18px ${fontMono}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(
      `${innings.totalRuns ?? 0}-${innings.wickets ?? 0} (${innings.oversBowled || '0.0'}) · CRR: ${runRate}`,
      W - padX - 20,
      y + 27
    );

    let cy = y + 66;

    // --- BATTING TABLE (CREX Columns: Batter (+Dismissal subline) | R | B | 4s | 6s | SR) ---
    const colBatterX = padX + 20;
    const colRunsX = padX + 740;
    const colBallsX = padX + 825;
    const colFoursX = padX + 910;
    const colSixesX = padX + 995;
    const colSrX = W - padX - 20;

    // Batting Header Row
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(padX + 12, cy, innerW - 24, 34);
    ctx.font = `700 12px ${fontSans}`;
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'left';
    ctx.fillText('Batter', colBatterX, cy + 17);
    ctx.textAlign = 'right';
    ctx.fillText('R', colRunsX, cy + 17);
    ctx.fillText('B', colBallsX, cy + 17);
    ctx.fillText('4s', colFoursX, cy + 17);
    ctx.fillText('6s', colSixesX, cy + 17);
    ctx.fillText('SR', colSrX, cy + 17);
    cy += 38;

    const batters = analytics.battedBatsmen;
    if (batters.length === 0) {
      ctx.textAlign = 'center';
      ctx.font = `500 13px ${fontSans}`;
      ctx.fillStyle = '#64748b';
      ctx.fillText('No batters recorded yet', W / 2, cy + 20);
      cy += 42;
    } else {
      batters.forEach((b, idx) => {
        const isNotOut = !b.isOut && b.dismissal?.type !== 'Retired Hurt';
        if (isNotOut) {
          ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
          ctx.fillRect(padX + 12, cy, innerW - 24, 42);
        } else if (idx % 2 === 1) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.5)';
          ctx.fillRect(padX + 12, cy, innerW - 24, 42);
        }
        ctx.strokeStyle = 'rgba(30, 41, 59, 0.7)';
        ctx.beginPath();
        ctx.moveTo(padX + 12, cy + 42);
        ctx.lineTo(W - padX - 12, cy + 42);
        ctx.stroke();

        const bName = `${resolveSafeBatterName(b)}${isNotOut ? '*' : ''}`;
        ctx.textAlign = 'left';
        ctx.font = isNotOut ? `800 14px ${fontSans}` : `600 14px ${fontSans}`;
        ctx.fillStyle = isNotOut ? '#ffffff' : '#cbd5e1';
        ctx.fillText(fitCanvasText(ctx, bName, 620), colBatterX, cy + 14);

        const dismissalStr = b.isOut
          ? formatDismissalLine(
              {
                type: b.dismissal?.type,
                bowlerName: b.dismissal?.bowlerName,
                fielderName: b.dismissal?.fielderName,
                description: b.dismissal?.description || (b as any).dismissalInfo,
                text: (b.dismissal as any)?.text,
                howOut: (b.dismissal as any)?.howOut,
              },
              true
            )
          : b.dismissal?.type === 'Retired Hurt'
          ? 'retired hurt'
          : 'not out';
        ctx.font = b.isOut ? `500 12px ${fontSans}` : `700 12px ${fontSans}`;
        ctx.fillStyle = b.isOut ? '#94a3b8' : b.dismissal?.type === 'Retired Hurt' ? '#fbbf24' : '#34d399';
        ctx.fillText(fitCanvasText(ctx, dismissalStr, 620), colBatterX, cy + 31);

        ctx.textAlign = 'right';
        ctx.font = `800 14px ${fontMono}`;
        ctx.fillStyle = '#ffffff';
        ctx.fillText(String(b.runs ?? 0), colRunsX, cy + 21);

        ctx.font = `500 14px ${fontMono}`;
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText(String(b.balls ?? 0), colBallsX, cy + 21);
        ctx.fillText(String(b.fours ?? 0), colFoursX, cy + 21);
        ctx.fillText(String(b.sixes ?? 0), colSixesX, cy + 21);
        ctx.fillStyle = '#94a3b8';
        ctx.fillText((Number(b.strikeRate) || 0).toFixed(1), colSrX, cy + 21);

        cy += 42;
      });
    }

    // Extras & Total strip
    ctx.fillStyle = '#090F1B';
    ctx.fillRect(padX + 12, cy, innerW - 24, 64);

    ctx.textAlign = 'left';
    ctx.font = `600 13px ${fontSans}`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Extras', colBatterX, cy + 20);

    const ex = innings.extras || { total: 0, byes: 0, legByes: 0, wides: 0, noBalls: 0, penalty: 0 };
    ctx.textAlign = 'right';
    ctx.font = `600 13px ${fontMono}`;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(
      `${ex.total ?? 0}  (b ${ex.byes ?? 0}, lb ${ex.legByes ?? 0}, w ${ex.wides ?? 0}, nb ${ex.noBalls ?? 0}, p ${ex.penalty ?? 0})`,
      colSrX,
      cy + 20
    );

    ctx.textAlign = 'left';
    ctx.font = `800 15px ${fontSans}`;
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('Total', colBatterX, cy + 46);

    ctx.textAlign = 'right';
    ctx.font = `800 15px ${fontMono}`;
    ctx.fillStyle = '#34d399';
    ctx.fillText(
      `${innings.totalRuns ?? 0}-${innings.wickets ?? 0} (${innings.oversBowled || '0.0'} Ov, CRR: ${runRate})`,
      colSrX,
      cy + 46
    );
    cy += 64;

    // Did Not Bat / Yet to Bat
    if (dnbLines.length > 0) {
      cy += 10;
      ctx.textAlign = 'left';
      ctx.font = `500 13px ${fontSans}`;
      ctx.fillStyle = '#cbd5e1';
      dnbLines.forEach((line, lIdx) => {
        ctx.fillText(line, colBatterX, cy + 10 + lIdx * 19);
      });
      cy += 12 + dnbLines.length * 19;
    }

    cy += 14;

    // --- BOWLING TABLE (Exact CREX Columns: Bowler | O | M | R | W | ER) ---
    const bColOvX = padX + 740;
    const bColMX = padX + 825;
    const bColRX = padX + 910;
    const bColWX = padX + 995;
    const bColErX = W - padX - 20;

    ctx.fillStyle = '#0F172A';
    ctx.fillRect(padX + 12, cy, innerW - 24, 34);
    ctx.font = `700 12px ${fontSans}`;
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'left';
    ctx.fillText('Bowler', colBatterX, cy + 17);
    ctx.textAlign = 'right';
    ctx.fillText('O', bColOvX, cy + 17);
    ctx.fillText('M', bColMX, cy + 17);
    ctx.fillText('R', bColRX, cy + 17);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('W', bColWX, cy + 17);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('ER', bColErX, cy + 17);
    cy += 38;

    const bowlers = innings.bowlers || [];
    if (bowlers.length === 0) {
      ctx.textAlign = 'center';
      ctx.font = `500 13px ${fontSans}`;
      ctx.fillStyle = '#64748b';
      ctx.fillText('No bowlers recorded yet', W / 2, cy + 18);
      cy += 38;
    } else {
      bowlers.forEach((bw, idx) => {
        if (idx % 2 === 1) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.5)';
          ctx.fillRect(padX + 12, cy, innerW - 24, 38);
        }
        ctx.strokeStyle = 'rgba(30, 41, 59, 0.7)';
        ctx.beginPath();
        ctx.moveTo(padX + 12, cy + 38);
        ctx.lineTo(W - padX - 12, cy + 38);
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.font = `700 14px ${fontSans}`;
        ctx.fillStyle = '#f8fafc';
        const bowlerMeta =
          (bw.wides ?? 0) > 0 || (bw.noBalls ?? 0) > 0
            ? `${resolveSafeBowlerName(bw)} (wd ${bw.wides ?? 0}, nb ${bw.noBalls ?? 0})`
            : resolveSafeBowlerName(bw);
        ctx.fillText(fitCanvasText(ctx, bowlerMeta, 580), colBatterX, cy + 19);

        ctx.textAlign = 'right';
        ctx.font = `600 14px ${fontMono}`;
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText(String(bw.overs || (bw as any).oversBowled || '0.0'), bColOvX, cy + 19);
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(String(bw.maidens ?? 0), bColMX, cy + 19);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText(String(bw.runs ?? 0), bColRX, cy + 19);
        ctx.font = `800 14px ${fontMono}`;
        ctx.fillStyle = '#34d399';
        ctx.fillText(String(bw.wickets ?? 0), bColWX, cy + 19);
        ctx.font = `500 14px ${fontMono}`;
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText((Number(bw.economy) || 0).toFixed(2), bColErX, cy + 19);

        cy += 38;
      });
    }

    // --- FALL OF WICKETS (Batter | Score | Overs) & PARTNERSHIPS ---
    const fows = innings.fallOfWickets || [];
    const parts = innings.partnerships || [];
    if (fows.length > 0 || parts.length > 0) {
      cy += 18;
      const boxGap = 16;
      const boxW = (innerW - 24 - boxGap) / 2;
      const boxH = 58 + Math.max(fows.length, parts.length, 1) * 30;

      // Left: Fall of Wickets (CREX 3-col table)
      drawRoundedRect(ctx, padX + 12, cy, boxW, boxH, 10);
      ctx.fillStyle = '#090F1B';
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.font = `700 12px ${fontSans}`;
      ctx.fillStyle = '#f8fafc';
      ctx.fillText('Fall of Wickets', padX + 26, cy + 18);

      ctx.font = `700 11px ${fontSans}`;
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('Batter', padX + 26, cy + 38);
      ctx.textAlign = 'right';
      ctx.fillText('Score', padX + 12 + boxW - 92, cy + 38);
      ctx.fillText('Overs', padX + 12 + boxW - 16, cy + 38);

      if (fows.length === 0) {
        ctx.textAlign = 'left';
        ctx.font = `500 12px ${fontSans}`;
        ctx.fillStyle = '#64748b';
        ctx.fillText('No wickets fallen', padX + 26, cy + 66);
      } else {
        fows.forEach((f, idx) => {
          const ry = cy + 62 + idx * 30;
          ctx.textAlign = 'left';
          ctx.font = `600 13px ${fontSans}`;
          ctx.fillStyle = '#e2e8f0';
          ctx.fillText(fitCanvasText(ctx, f.playerName || 'Batter', boxW - 175), padX + 26, ry);

          ctx.textAlign = 'right';
          ctx.font = `800 13px ${fontMono}`;
          ctx.fillStyle = '#ffffff';
          ctx.fillText(`${f.teamScore}-${f.wicketNumber}`, padX + 12 + boxW - 92, ry);

          ctx.font = `500 12px ${fontMono}`;
          ctx.fillStyle = '#94a3b8';
          ctx.fillText(String(f.overs || '0.0'), padX + 12 + boxW - 16, ry);
        });
      }

      // Right: Partnerships
      const rightX = padX + 12 + boxW + boxGap;
      drawRoundedRect(ctx, rightX, cy, boxW, boxH, 10);
      ctx.fillStyle = '#090F1B';
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.font = `700 12px ${fontSans}`;
      ctx.fillStyle = '#34d399';
      ctx.fillText('Partnerships', rightX + 16, cy + 18);

      if (parts.length === 0) {
        ctx.font = `500 12px ${fontSans}`;
        ctx.fillStyle = '#64748b';
        ctx.fillText('No partnerships recorded', rightX + 16, cy + 66);
      } else {
        parts.forEach((p, idx) => {
          const ry = cy + 62 + idx * 30;
          const wktLabel = p.isCurrent ? 'Current' : `${idx + 1}W`;
          ctx.textAlign = 'left';
          ctx.font = `700 12px ${fontMono}`;
          ctx.fillStyle = '#94a3b8';
          ctx.fillText(wktLabel, rightX + 16, ry);

          ctx.font = `600 13px ${fontSans}`;
          ctx.fillStyle = '#e2e8f0';
          ctx.fillText(
            fitCanvasText(ctx, `${p.batter1Name} & ${p.batter2Name}`, boxW - 180),
            rightX + 76,
            ry
          );

          ctx.textAlign = 'right';
          ctx.font = `700 13px ${fontMono}`;
          ctx.fillStyle = p.isCurrent ? '#34d399' : '#ffffff';
          ctx.fillText(`${p.runs} (${p.balls})`, rightX + boxW - 16, ry);
        });
      }
    }

    y += sectionH + 14;
  };

  if (analytics1) {
    drawInningsSection(analytics1, dnbLines1, '1st Innings');
  }

  if (hasInn2Activity && analytics2) {
    drawInningsSection(analytics2, dnbLines2, '2nd Innings');
  } else {
    drawRoundedRect(ctx, padX, y, innerW, 50, 12);
    ctx.fillStyle = '#0B111E';
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = `700 13px ${fontSans}`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`2nd Innings · ${teamBName} — Yet to Bat`, padX + 20, y + 25);
    y += 64;
  }

  // ================= FOOTER =================
  ctx.textAlign = 'left';
  ctx.font = `600 12px ${fontSans}`;
  ctx.fillStyle = '#64748b';
  ctx.fillText(
    fitCanvasText(
      ctx,
      `Official Match Scorecard · ${match.venue || 'Cricket Ground'} · ${match.date || ''}`,
      innerW * 0.7
    ),
    padX + 4,
    totalH - 28
  );

  ctx.textAlign = 'right';
  ctx.font = `600 12px ${fontMono}`;
  ctx.fillStyle = '#475569';
  ctx.fillText(`ID: ${match.id}`, W - padX - 4, totalH - 28);

  return canvas;
}

export async function generateScorecardImageBlob(match: CricketMatch): Promise<{
  blob: Blob;
  dataUrl: string;
  filename: string;
}> {
  const canvas = await renderFullScorecardCanvas(match);
  const dataUrl = canvas.toDataURL('image/png', 1.0);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to generate scorecard image'))),
      'image/png',
      1.0
    );
  });

  return {
    blob,
    dataUrl,
    filename: buildScorecardFilename(match, 'png'),
  };
}

export async function generateScorecardPdfBlob(match: CricketMatch): Promise<{
  blob: Blob;
  filename: string;
}> {
  const canvas = await renderFullScorecardCanvas(match);
  const imgData = canvas.toDataURL('image/jpeg', 0.94);

  // Continuous single-page broadcast PDF (210mm A4 width, exact proportional height so tables never cut mid-row)
  const pdfWidthMm = 210;
  const pdfHeightMm = Math.max(297, Math.ceil((canvas.height / canvas.width) * pdfWidthMm));

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [pdfWidthMm, pdfHeightMm],
    compress: true,
  });

  pdf.setFillColor(6, 12, 24);
  pdf.rect(0, 0, pdfWidthMm, pdfHeightMm, 'F');
  pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidthMm, (canvas.height / canvas.width) * pdfWidthMm);

  const blob = pdf.output('blob');
  return {
    blob,
    filename: buildScorecardFilename(match, 'pdf'),
  };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    document.body.removeChild(link);
    URL.revokeObjectURL(objectUrl);
  }, 1500);
}

export async function shareScorecardFile(
  blob: Blob,
  filename: string,
  mimeType: string,
  title: string,
  text: string
): Promise<'shared' | 'downloaded'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof File !== 'undefined') {
    try {
      const file = new File([blob], filename, { type: mimeType });
      const canShareFiles =
        typeof navigator.canShare === 'function' ? navigator.canShare({ files: [file] }) : true;
      if (canShareFiles) {
        await navigator.share({
          title,
          text,
          files: [file],
        });
        return 'shared';
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        return 'shared';
      }
      // Fallback to instant download
    }
  }

  triggerBlobDownload(blob, filename);
  return 'downloaded';
}
