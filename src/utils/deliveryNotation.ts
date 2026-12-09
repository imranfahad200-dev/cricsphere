/**
 * Crickslab & ICC-Standard Delivery Notation Formatter
 *
 * Produces unambiguous ball-by-ball badges for "This Over", broadcast graphics,
 * live commentary feeds, and public scorecards:
 * - Wides:        WD, WD+1, WD+2, WD+3, WD+4 (wide boundary), WD+5
 * - No Balls:     NB, NB+1..NB+6, NB+1B..NB+4B, NB+1LB..NB+4LB
 * - Byes:         1B, 2B, 3B, 4B, 5B, 6B
 * - Leg Byes:     1LB, 2LB, 3LB, 4LB, 5LB, 6LB
 * - Penalty:      5P
 * - Wickets:      W, W+1, WD+W, WD+1+W, NB+W, 1B+W, 1LB+W
 * - Normal balls: • (dot), 1, 2, 3, 4, 5, 6
 */

export type DeliveryBadgeKind =
  | 'wicket'
  | 'six'
  | 'four'
  | 'wide'
  | 'noball'
  | 'bye'
  | 'legbye'
  | 'penalty'
  | 'dot'
  | 'runs';

export interface FormattedDeliveryBadge {
  label: string;
  shortType?: string;
  runsCount: number;
  kind: DeliveryBadgeKind;
  isBoundary: boolean;
  tooltip: string;
}

export interface FormatDeliveryOptions {
  widePenalty?: number;
  noBallPenalty?: number;
}

export function formatDeliveryBadge(
  ball: any,
  options?: FormatDeliveryOptions
): FormattedDeliveryBadge {
  if (!ball) {
    return {
      label: '•',
      runsCount: 0,
      kind: 'dot',
      isBoundary: false,
      tooltip: 'Dot ball',
    };
  }

  const widePenalty = Math.max(1, Number(options?.widePenalty ?? 1));
  const noBallPenalty = Math.max(1, Number(options?.noBallPenalty ?? 1));

  // If this is a pre-formatted BroadcastBallRecord without DetailedBall engine component fields
  const hasEngineFields =
    ball.batterRuns !== undefined ||
    ball.wideRuns !== undefined ||
    ball.noBallRuns !== undefined ||
    ball.byeRuns !== undefined ||
    ball.legByeRuns !== undefined ||
    ball.deliveryType !== undefined;

  if (!hasEngineFields && typeof ball.text === 'string' && ball.text.trim().length > 0) {
    const rawText = ball.text.trim();
    const upperExtra = String(ball.extraType || '').toUpperCase();
    const totalRuns = Number(ball.runs ?? 0);

    if (ball.isWicket) {
      return {
        label: rawText,
        shortType: 'OUT',
        runsCount: totalRuns,
        kind: 'wicket',
        isBoundary: false,
        tooltip: 'Wicket',
      };
    }
    if (upperExtra === 'WD' || upperExtra === 'WIDE') {
      const normalizedLabel =
        rawText.toUpperCase().startsWith('WD')
          ? rawText.toUpperCase()
          : totalRuns > widePenalty
          ? `WD+${totalRuns - widePenalty}`
          : 'WD';
      return {
        label: normalizedLabel,
        shortType: 'WD',
        runsCount: totalRuns || widePenalty,
        kind: 'wide',
        isBoundary: totalRuns - widePenalty === 4,
        tooltip: normalizedLabel,
      };
    }
    if (upperExtra === 'NB' || upperExtra === 'NOBALL' || upperExtra === 'NO_BALL') {
      const normalizedLabel =
        rawText.toUpperCase().startsWith('NB')
          ? rawText.toUpperCase()
          : totalRuns > noBallPenalty
          ? `NB+${totalRuns - noBallPenalty}`
          : 'NB';
      return {
        label: normalizedLabel,
        shortType: 'NB',
        runsCount: totalRuns || noBallPenalty,
        kind: 'noball',
        isBoundary: Boolean(ball.isFour || ball.isSix),
        tooltip: normalizedLabel,
      };
    }
    if (upperExtra === 'LB' || upperExtra === 'LEGBYE' || upperExtra === 'LEG_BYE') {
      const lbCount = totalRuns > 0 ? totalRuns : 1;
      const normalizedLabel = /^\d+LB$/i.test(rawText) ? rawText.toUpperCase() : `${lbCount}LB`;
      return {
        label: normalizedLabel,
        shortType: 'LB',
        runsCount: lbCount,
        kind: 'legbye',
        isBoundary: lbCount === 4,
        tooltip: `${lbCount} Leg Bye${lbCount > 1 ? 's' : ''}`,
      };
    }
    if (upperExtra === 'B' || upperExtra === 'BYE') {
      const bCount = totalRuns > 0 ? totalRuns : 1;
      const normalizedLabel = /^\d+B$/i.test(rawText) ? rawText.toUpperCase() : `${bCount}B`;
      return {
        label: normalizedLabel,
        shortType: 'B',
        runsCount: bCount,
        kind: 'bye',
        isBoundary: bCount === 4,
        tooltip: `${bCount} Bye${bCount > 1 ? 's' : ''}`,
      };
    }
    if (upperExtra === 'P' || upperExtra === 'PENALTY') {
      return {
        label: rawText.toUpperCase(),
        shortType: 'P',
        runsCount: totalRuns,
        kind: 'penalty',
        isBoundary: false,
        tooltip: 'Penalty runs',
      };
    }
    if (ball.isSix || rawText === '6') {
      return { label: '6', runsCount: 6, kind: 'six', isBoundary: true, tooltip: '6 runs' };
    }
    if (ball.isFour || rawText === '4') {
      return { label: '4', runsCount: 4, kind: 'four', isBoundary: true, tooltip: '4 runs' };
    }
    if (rawText === '0' || rawText === '•') {
      return { label: '•', runsCount: 0, kind: 'dot', isBoundary: false, tooltip: 'Dot ball' };
    }
    return {
      label: rawText,
      runsCount: totalRuns,
      kind: 'runs',
      isBoundary: false,
      tooltip: `${rawText} runs`,
    };
  }

  // Authoritative DetailedBall / raw scoring event decomposition
  const rawExtra = String(ball.extraType || '').toLowerCase();
  const delType = String(ball.deliveryType || '').toUpperCase();

  const isWide = rawExtra === 'wide' || delType === 'WIDE';
  const isNoBall = rawExtra === 'noball' || rawExtra === 'no_ball' || delType === 'NO_BALL';
  const isBye = rawExtra === 'bye' || delType === 'BYE';
  const isLegBye = rawExtra === 'legbye' || rawExtra === 'leg_bye' || delType === 'LEG_BYE';
  const isPenalty = rawExtra === 'penalty' || delType === 'PENALTY';

  const isWicket = Boolean(ball.isWicket || ball.wicket);
  const batterRuns = Math.max(0, Number(ball.batterRuns ?? (!isWide && !isBye && !isLegBye && !isPenalty && !isNoBall ? (ball.runs ?? 0) : 0)));
  const totalRuns = Math.max(
    0,
    Number(ball.totalBallRuns ?? ball.totalDeliveryRuns ?? ball.runs ?? (batterRuns + Number(ball.extraRuns ?? 0)))
  );

  const wideRuns = isWide
    ? Math.max(widePenalty, Number(ball.wideRuns ?? (ball.extraRuns || totalRuns || widePenalty)))
    : Number(ball.wideRuns ?? 0);

  const byeRuns =
    ball.byeRuns !== undefined
      ? Math.max(0, Number(ball.byeRuns))
      : isBye
      ? Math.max(1, Number(ball.extraRuns || totalRuns || 1))
      : 0;

  const legByeRuns =
    ball.legByeRuns !== undefined
      ? Math.max(0, Number(ball.legByeRuns))
      : isLegBye
      ? Math.max(1, Number(ball.extraRuns || totalRuns || 1))
      : 0;

  const noBallRuns = isNoBall
    ? Math.max(noBallPenalty, Number(ball.noBallRuns ?? noBallPenalty))
    : Number(ball.noBallRuns ?? 0);

  const penaltyRuns = isPenalty
    ? Math.max(1, Number(ball.penaltyRuns ?? (ball.extraRuns || totalRuns || 5)))
    : Number(ball.penaltyRuns ?? 0);

  if (isWide) {
    let additional = Math.max(0, wideRuns - widePenalty);
    if (additional === 0 && Number(ball.completedRuns || 0) > 0) {
      additional = Number(ball.completedRuns);
    }
    const isWideBoundary = ball.boundaryType === 'FOUR' || additional === 4;
    const base = additional > 0 ? `WD+${additional}` : 'WD';
    const label = isWicket ? `${base}+W` : base;
    const tooltip =
      ball.commentary ||
      (isWideBoundary
        ? `Wide + 4 boundary (${wideRuns} wides)`
        : additional > 0
        ? `Wide + ${additional} extra run${additional > 1 ? 's' : ''} (${wideRuns} wides total)`
        : `Wide (${wideRuns} extra)`);

    return {
      label,
      shortType: 'WD',
      runsCount: totalRuns || wideRuns,
      kind: isWicket ? 'wicket' : 'wide',
      isBoundary: isWideBoundary,
      tooltip,
    };
  }

  if (isNoBall) {
    let base = 'NB';
    let isNbBoundary = false;
    let fallbackTooltip = `No Ball (${noBallRuns} extra)`;

    if (batterRuns > 0) {
      base = `NB+${batterRuns}`;
      isNbBoundary = batterRuns === 4 || batterRuns === 6 || ball.boundaryType === 'FOUR' || ball.boundaryType === 'SIX';
      fallbackTooltip = `No Ball + ${batterRuns} off bat (${noBallRuns + batterRuns} total)`;
    } else if (byeRuns > 0) {
      base = `NB+${byeRuns}B`;
      isNbBoundary = byeRuns === 4 || ball.boundaryType === 'FOUR';
      fallbackTooltip = `No Ball + ${byeRuns} Bye${byeRuns > 1 ? 's' : ''} (${noBallRuns + byeRuns} total)`;
    } else if (legByeRuns > 0) {
      base = `NB+${legByeRuns}LB`;
      isNbBoundary = legByeRuns === 4 || ball.boundaryType === 'FOUR';
      fallbackTooltip = `No Ball + ${legByeRuns} Leg Bye${legByeRuns > 1 ? 's' : ''} (${noBallRuns + legByeRuns} total)`;
    }

    const label = isWicket ? `${base}+W` : base;
    return {
      label,
      shortType: 'NB',
      runsCount: totalRuns || noBallRuns + batterRuns + byeRuns + legByeRuns,
      kind: isWicket ? 'wicket' : 'noball',
      isBoundary: isNbBoundary,
      tooltip: ball.commentary || fallbackTooltip,
    };
  }

  if (isBye) {
    const count = Math.max(1, byeRuns);
    const isByeBoundary = ball.boundaryType === 'FOUR' || count === 4;
    const base = `${count}B`;
    const label = isWicket ? `${base}+W` : base;
    return {
      label,
      shortType: 'B',
      runsCount: totalRuns || count,
      kind: isWicket ? 'wicket' : 'bye',
      isBoundary: isByeBoundary,
      tooltip:
        ball.commentary ||
        (isByeBoundary ? `${count} Byes (Boundary)` : `${count} Bye${count > 1 ? 's' : ''}`),
    };
  }

  if (isLegBye) {
    const count = Math.max(1, legByeRuns);
    const isLbBoundary = ball.boundaryType === 'FOUR' || count === 4;
    const base = `${count}LB`;
    const label = isWicket ? `${base}+W` : base;
    return {
      label,
      shortType: 'LB',
      runsCount: totalRuns || count,
      kind: isWicket ? 'wicket' : 'legbye',
      isBoundary: isLbBoundary,
      tooltip:
        ball.commentary ||
        (isLbBoundary ? `${count} Leg Byes (Boundary)` : `${count} Leg Bye${count > 1 ? 's' : ''}`),
    };
  }

  if (isPenalty) {
    return {
      label: `${penaltyRuns}P`,
      shortType: 'P',
      runsCount: totalRuns || penaltyRuns,
      kind: 'penalty',
      isBoundary: false,
      tooltip: ball.commentary || `${penaltyRuns} Penalty runs`,
    };
  }

  if (isWicket) {
    const label = batterRuns > 0 ? `W+${batterRuns}` : 'W';
    return {
      label,
      shortType: 'OUT',
      runsCount: totalRuns || batterRuns,
      kind: 'wicket',
      isBoundary: false,
      tooltip: ball.commentary || 'Wicket',
    };
  }

  if (batterRuns === 6) {
    return {
      label: '6',
      runsCount: 6,
      kind: 'six',
      isBoundary: true,
      tooltip: ball.commentary || '6 runs (SIX)',
    };
  }

  if (batterRuns === 4) {
    return {
      label: '4',
      runsCount: 4,
      kind: 'four',
      isBoundary: true,
      tooltip: ball.commentary || '4 runs (FOUR)',
    };
  }

  if (batterRuns === 0 && totalRuns === 0) {
    return {
      label: '•',
      runsCount: 0,
      kind: 'dot',
      isBoundary: false,
      tooltip: ball.commentary || 'Dot ball',
    };
  }

  const normalRuns = batterRuns > 0 ? batterRuns : totalRuns;
  return {
    label: String(normalRuns),
    runsCount: normalRuns,
    kind: 'runs',
    isBoundary: false,
    tooltip: ball.commentary || `${normalRuns} run${normalRuns > 1 ? 's' : ''}`,
  };
}
