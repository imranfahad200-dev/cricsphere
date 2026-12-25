import React, { useEffect, useMemo, useState } from 'react';
import { BroadcastActiveGraphic, BroadcastMatchState } from '../../../types';
import {
  BroadcastScorecardPayload,
  buildMatchScorecardData,
} from '../../../utils/broadcastScorecard';
import {
  BroadcastPackageTheme,
  getBroadcastPackage,
} from '../../../services/broadcastPackageRegistry';

export type BroadcastScorecardMode = 'FULL' | 'BATTING' | 'BOWLING';

interface TeamPaletteInput {
  primary: string;
  secondary?: string;
  accent: string;
}

interface BroadcastScorecardGraphicProps {
  mode: BroadcastScorecardMode;
  matchState: BroadcastMatchState;
  activeGraphic?: BroadcastActiveGraphic | null;
  batPalette: TeamPaletteInput;
  bowlPalette: TeamPaletteInput;
  competitionLabel?: string;
  competitionLogo?: string;
  opacity?: number;
  broadcastPackage?: BroadcastPackageTheme;
}

const DEFAULT_PHASE_SECONDS = 10;

function getInitials(name?: string): string {
  if (!name) return 'CS';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 3).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function isValidPayload(data: any): data is BroadcastScorecardPayload {
  return Boolean(
    data &&
      typeof data === 'object' &&
      Array.isArray(data.batters) &&
      Array.isArray(data.bowlers) &&
      typeof data.totalRuns === 'number'
  );
}

export const BroadcastScorecardGraphic: React.FC<BroadcastScorecardGraphicProps> = ({
  mode,
  matchState,
  activeGraphic,
  batPalette,
  bowlPalette,
  competitionLabel,
  competitionLogo,
  opacity = 1,
  broadcastPackage,
}) => {
  const pkg = broadcastPackage || getBroadcastPackage('apex_contrast');
  const styleSpec = pkg.scorecardStyle;
  const copy = pkg.copy;
  const isLight = Boolean(styleSpec.isLight);

  const scorecard = useMemo<BroadcastScorecardPayload>(() => {
    const incoming = activeGraphic?.data?.scorecard;
    if (isValidPayload(incoming) && (incoming.batters.length > 0 || incoming.bowlers.length > 0)) {
      return incoming;
    }
    const preferredInnings = activeGraphic?.data?.inningsNumber as 1 | 2 | undefined;
    return buildMatchScorecardData(matchState.matchId, matchState, preferredInnings);
  }, [activeGraphic?.data, matchState]);

  const phaseSeconds =
    Number(activeGraphic?.data?.flipPhaseSeconds) > 0
      ? Number(activeGraphic?.data?.flipPhaseSeconds)
      : DEFAULT_PHASE_SECONDS;
  const cycleSeconds = phaseSeconds * 2;
  const isLoopingPreview =
    !activeGraphic?.durationSeconds || activeGraphic.durationSeconds >= 900;

  // Phase 0 = BATTING (0..10s), Phase 1 = BOWLING (10..20s)
  const [phase, setPhase] = useState<0 | 1>(() => {
    if (mode === 'BOWLING') return 1;
    if (mode === 'BATTING') return 0;
    if (!isLoopingPreview && activeGraphic?.startedAt) {
      const elapsed = Math.max(0, (Date.now() - activeGraphic.startedAt) / 1000);
      return elapsed >= phaseSeconds ? 1 : 0;
    }
    return 0;
  });

  const [phaseEpoch, setPhaseEpoch] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(phaseSeconds);

  useEffect(() => {
    if (mode === 'BATTING') {
      setPhase(0);
      return;
    }
    if (mode === 'BOWLING') {
      setPhase(1);
      return;
    }

    const origin =
      !isLoopingPreview && activeGraphic?.startedAt ? activeGraphic.startedAt : Date.now();

    const syncClock = () => {
      const elapsedRaw = Math.max(0, (Date.now() - origin) / 1000);
      const elapsedInCycle = isLoopingPreview
        ? elapsedRaw % cycleSeconds
        : Math.min(cycleSeconds - 0.01, elapsedRaw);
      const nextPhase: 0 | 1 = elapsedInCycle >= phaseSeconds ? 1 : 0;
      const elapsedInPhase = nextPhase === 0 ? elapsedInCycle : elapsedInCycle - phaseSeconds;
      const remaining = Math.max(0, Math.ceil(phaseSeconds - elapsedInPhase));

      setSecondsLeft(remaining);
      setPhase((prev) => {
        if (prev !== nextPhase) {
          setPhaseEpoch((e) => e + 1);
          return nextPhase;
        }
        return prev;
      });
    };

    syncClock();
    const timer = window.setInterval(syncClock, 200);
    return () => window.clearInterval(timer);
  }, [mode, activeGraphic?.id, activeGraphic?.startedAt, isLoopingPreview, phaseSeconds, cycleSeconds]);

  const primary = pkg.autoLogoColors ? batPalette.primary || styleSpec.primaryAccent : styleSpec.primaryAccent;
  const accent = pkg.autoLogoColors ? batPalette.accent || styleSpec.secondaryAccent : styleSpec.secondaryAccent;
  const bowlPrimary = pkg.autoLogoColors ? bowlPalette.primary || styleSpec.bowlPrimaryAccent : styleSpec.bowlPrimaryAccent;
  const bowlAccent = pkg.autoLogoColors ? bowlPalette.accent || styleSpec.bowlSecondaryAccent : styleSpec.bowlSecondaryAccent;

  const visibleBatters = scorecard.batters.slice(0, 11);
  const isDenseBatting = visibleBatters.length >= 9;

  const visibleBowlers = scorecard.bowlers.slice(0, 8);
  const maxWickets = useMemo(
    () => Math.max(1, ...visibleBowlers.map((b) => b.wickets || 0)),
    [visibleBowlers]
  );

  const bestBowlerId = useMemo(() => {
    if (!scorecard.bowlers.length) return null;
    const sorted = [...scorecard.bowlers].sort((a, b) => {
      if (b.wickets !== a.wickets) return b.wickets - a.wickets;
      return a.economy - b.economy;
    });
    return sorted[0].wickets > 0 ? sorted[0].id : null;
  }, [scorecard.bowlers]);

  const inningsLabel = scorecard.inningsNumber === 2 ? '2ND INNINGS' : '1ST INNINGS';
  const compText = competitionLabel || matchState.competitionName || copy.matchUpdateLabel;

  const textShadowCrisp = isLight
    ? 'none'
    : '0 2px 10px rgba(0, 0, 0, 0.96), 0 1px 2px rgba(0, 0, 0, 0.95)';
  const rowDividerClass = isLight ? 'divide-slate-900/12' : 'divide-white/[0.12]';
  const headerBorderClass = isLight ? 'border-slate-900/18' : 'border-white/25';
  const subtleBorderClass = isLight ? 'border-slate-900/15' : 'border-white/20';

  const glassFaceStyle = (tintPrimary: string, tintSecondary: string): React.CSSProperties => ({
    background: isLight
      ? styleSpec.backdropBg
      : `linear-gradient(145deg, ${tintPrimary}2c 0%, rgba(5, 11, 23, 0.62) 34%, rgba(3, 8, 18, 0.72) 68%, ${tintSecondary}22 100%)`,
    border: `1px solid ${styleSpec.borderColor}`,
    clipPath: styleSpec.clipPath,
    backdropFilter: 'blur(22px) saturate(165%)',
    WebkitBackdropFilter: 'blur(22px) saturate(165%)',
    boxShadow: isLight
      ? '0 24px 60px rgba(15, 23, 42, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.9)'
      : `0 24px 64px rgba(0, 0, 0, 0.56), inset 0 1px 0 rgba(255, 255, 255, 0.30), 0 0 42px ${tintPrimary}26`,
  });

  const renderPhaseRail = (isActiveFace: boolean, railKey: string, gradA: string, gradB: string) => (
    <div className={`relative h-[4px] w-full overflow-hidden ${isLight ? 'bg-slate-900/10' : 'bg-white/15'}`}>
      {isActiveFace && mode === 'FULL' ? (
        <div
          key={railKey}
          className="cs-bc-progress absolute inset-0"
          style={
            {
              '--cs-bc-phase-ms': `${phaseSeconds * 1000}ms`,
              background: `linear-gradient(90deg, ${gradA} 0%, ${isLight ? gradB : '#ffffff'} 55%, ${gradB} 100%)`,
              boxShadow: `0 0 14px ${gradA}`,
            } as React.CSSProperties
          }
        />
      ) : (
        <div
          className="h-full w-full"
          style={{ background: `linear-gradient(90deg, ${gradA} 0%, ${gradB} 100%)` }}
        />
      )}
    </div>
  );

  const renderGlassSheen = () => (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="cs-bc-sheen absolute inset-y-0 w-1/4"
        style={{
          background: isLight
            ? 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.45) 50%, transparent 100%)'
            : 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.14) 50%, transparent 100%)',
        }}
      />
    </div>
  );

  const renderCornerAccents = (colorA: string, colorB: string) => {
    if (styleSpec.cornerStyle === 'bevel_bar') {
      return (
        <div
          className="pointer-events-none absolute bottom-0 inset-x-0 h-[3px]"
          style={{ background: `linear-gradient(90deg, ${colorA}, ${colorB}, ${colorA})` }}
        />
      );
    }
    if (styleSpec.cornerStyle === 'underline') {
      return (
        <div
          className="pointer-events-none absolute bottom-0 inset-x-0 h-[4px]"
          style={{ background: `linear-gradient(90deg, ${colorA} 0%, ${colorB} 100%)` }}
        />
      );
    }
    if (styleSpec.cornerStyle === 'glow_dots') {
      return (
        <>
          <span
            className="pointer-events-none absolute top-2.5 right-3 h-2 w-2 rounded-full"
            style={{ backgroundColor: colorA, boxShadow: `0 0 10px ${colorA}` }}
          />
          <span
            className="pointer-events-none absolute bottom-2.5 left-3 h-2 w-2 rounded-full"
            style={{ backgroundColor: colorB, boxShadow: `0 0 10px ${colorB}` }}
          />
        </>
      );
    }
    if (styleSpec.cornerStyle === 'slant_edge' || styleSpec.cornerStyle === 'hairline') {
      return (
        <div
          className="pointer-events-none absolute bottom-0 inset-x-0 h-[2px] opacity-85"
          style={{ background: `linear-gradient(90deg, transparent, ${colorA}, ${colorB}, transparent)` }}
        />
      );
    }
    return (
      <>
        <span
          className="pointer-events-none absolute top-0 left-0 h-5 w-5 border-t-2 border-l-2 rounded-tl-2xl opacity-90"
          style={{ borderColor: colorA }}
        />
        <span
          className="pointer-events-none absolute bottom-0 right-0 h-5 w-5 border-b-2 border-r-2 rounded-br-2xl opacity-90"
          style={{ borderColor: colorB }}
        />
      </>
    );
  };

  const battingGridCols = 'minmax(0, 2.25fr) 58px 50px 44px 44px 74px';
  const bowlingGridCols = 'minmax(0, 2fr) 62px 48px 56px 56px 76px';
  const milestoneTextColor = isLight ? '#B45309' : '#FCD34D';
  const highRateTextColor = isLight ? '#047857' : '#6EE7B7';
  const wicketHighlightColor = isLight ? '#0369A1' : '#7DD3FC';

  // =========================================================================
  // FRONT FACE — BATTING SIDE (0s → 10s)
  // =========================================================================
  const renderBattingFace = (isActiveFace: boolean) => (
    <div
      className={`relative flex h-full w-full flex-col overflow-hidden ${styleSpec.borderRadiusClass}`}
      style={glassFaceStyle(primary, accent)}
    >
      {renderGlassSheen()}
      {renderCornerAccents(accent, primary)}
      {renderPhaseRail(isActiveFace, `bat_${phaseEpoch}_${activeGraphic?.id || 'pv'}`, primary, accent)}

      {/* Header */}
      <div
        className={`relative flex items-center justify-between gap-4 px-5 py-3 border-b ${subtleBorderClass}`}
        style={{
          background: isLight
            ? styleSpec.headerBgTint
            : `linear-gradient(90deg, ${primary}48 0%, rgba(4, 9, 20, 0.28) 58%, rgba(255,255,255,0.04) 100%)`,
        }}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className={`cs-bc-crest flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 shadow-lg ${
              isLight ? 'border-slate-900/20' : 'border-white/60'
            }`}
            style={{
              background: `linear-gradient(135deg, ${primary}dd, ${accent}bb)`,
              boxShadow: `0 0 22px ${primary}66`,
            }}
          >
            {scorecard.battingTeamLogo ? (
              <img
                src={scorecard.battingTeamLogo}
                alt={scorecard.battingTeamName}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-sm font-black tracking-tight text-white">
                {scorecard.battingTeamShort || getInitials(scorecard.battingTeamName)}
              </span>
            )}
          </div>

          <div className="min-w-0">
            <div
              className={`flex items-center gap-2 text-[11px] font-extrabold uppercase ${styleSpec.letterSpacingClass} truncate`}
              style={{ color: styleSpec.textSecondary, textShadow: textShadowCrisp }}
            >
              {competitionLogo && (
                <img
                  src={competitionLogo}
                  alt={compText}
                  className="h-4 w-4 rounded-sm object-cover shrink-0 border border-white/30"
                />
              )}
              <span className="truncate">{compText}</span>
              <span className="opacity-55">·</span>
              <span>{inningsLabel}</span>
              <span className="opacity-55">·</span>
              <span style={{ color: isLight ? primary : accent }}>{copy.battingCardTitle}</span>
            </div>
            <div className="mt-1 flex items-baseline gap-2.5 min-w-0">
              <h2
                className={`text-2xl sm:text-[28px] truncate leading-none ${styleSpec.headingFontClass}`}
                style={{ color: styleSpec.textPrimary, textShadow: textShadowCrisp }}
              >
                {scorecard.battingTeamName}
              </h2>
              <span
                className="text-xs font-bold uppercase tracking-wider shrink-0 hidden sm:inline"
                style={{ color: styleSpec.textMuted, textShadow: textShadowCrisp }}
              >
                vs {scorecard.bowlingTeamShort}
              </span>
            </div>
          </div>
        </div>

        {/* Hero translucent score + phase timer */}
        <div className="cs-bc-score flex items-center gap-4 shrink-0 text-right">
          {mode === 'FULL' && (
            <div
              className={`hidden sm:flex flex-col items-end pr-4 border-r ${subtleBorderClass}`}
              style={{ textShadow: textShadowCrisp }}
            >
              <span
                className="text-[10.5px] font-extrabold uppercase tracking-[0.18em]"
                style={{ color: styleSpec.textSecondary }}
              >
                {copy.part1Tag}
              </span>
              <span
                className="mt-0.5 text-lg font-black font-mono tabular-nums leading-none"
                style={{ color: isLight ? primary : accent }}
              >
                {isActiveFace ? `${secondsLeft}s` : '10s'}
              </span>
              <span
                className="mt-0.5 text-[10px] font-bold uppercase tracking-wider"
                style={{ color: styleSpec.textMuted }}
              >
                {copy.nextBowlingHint}
              </span>
            </div>
          )}

          <div style={{ textShadow: textShadowCrisp }}>
            <div className="flex items-baseline justify-end leading-none">
              <span
                className="text-4xl sm:text-[46px] font-black font-mono tabular-nums tracking-tight"
                style={{ color: styleSpec.textPrimary }}
              >
                {scorecard.totalRuns}
                <span style={{ color: styleSpec.textMuted }} className="font-bold">
                  /
                </span>
                {scorecard.wickets}
              </span>
            </div>
            <div
              className="mt-1 flex items-center justify-end gap-2.5 text-[13px] font-mono tabular-nums font-bold"
              style={{ color: styleSpec.textPrimary }}
            >
              <span>
                {copy.oversShort} <strong>{scorecard.overs}</strong>
                <span style={{ color: styleSpec.textMuted }}>/{scorecard.maxOvers}</span>
              </span>
              <span className="opacity-45">·</span>
              <span>
                {copy.crrLabel}{' '}
                <strong style={{ color: isLight ? primary : accent }}>
                  {scorecard.currentRunRate}
                </strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Batting Table */}
      <div className="relative flex-1 px-4 pt-2 pb-1.5" style={{ textShadow: textShadowCrisp }}>
        <div
          className={`grid items-center px-3.5 py-1.5 rounded-t-lg text-[11.5px] sm:text-[12.5px] font-black uppercase tracking-[0.14em] border-b ${headerBorderClass}`}
          style={{
            gridTemplateColumns: battingGridCols,
            color: styleSpec.textSecondary,
            background: isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(15, 23, 42, 0.42)',
          }}
        >
          <span>Batter</span>
          <span className="text-right" style={{ color: milestoneTextColor }}>
            R
          </span>
          <span className="text-right">B</span>
          <span className="text-right">4s</span>
          <span className="text-right">6s</span>
          <span className="text-right">SR</span>
        </div>

        <div className={`divide-y ${rowDividerClass}`}>
          {visibleBatters.length === 0 ? (
            <div
              className="px-4 py-8 text-center text-base font-bold"
              style={{ color: styleSpec.textSecondary }}
            >
              No batting figures recorded yet.
            </div>
          ) : (
            visibleBatters.map((b, idx) => {
              const isActive = !b.isOut && (b.isStriker || b.isNonStriker);
              const rowPad = isDenseBatting ? 'py-[5px]' : 'py-[8px]';
              return (
                <div
                  key={`${b.id}_${idx}_${phaseEpoch}`}
                  className={`cs-bc-row grid items-center px-3.5 ${rowPad}`}
                  style={{
                    gridTemplateColumns: battingGridCols,
                    animationDelay: `${80 + idx * 32}ms`,
                    background: isActive
                      ? isLight
                        ? `linear-gradient(90deg, ${primary}26 0%, rgba(255,255,255,0.45) 70%)`
                        : `linear-gradient(90deg, ${primary}4d 0%, rgba(15, 23, 42, 0.34) 60%, rgba(15, 23, 42, 0.24) 100%)`
                      : idx % 2 === 1
                      ? styleSpec.rowAltBg
                      : styleSpec.rowBaseBg,
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0 pr-3">
                    <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center">
                      {b.isStriker && !b.isOut ? (
                        <span
                          className="cs-bc-strike-dot h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: accent, boxShadow: `0 0 12px ${accent}` }}
                        />
                      ) : !b.isOut ? (
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: primary }}
                        />
                      ) : (
                        <span
                          className="h-1.5 w-1.5 rounded-full opacity-45"
                          style={{ backgroundColor: styleSpec.textMuted }}
                        />
                      )}
                    </span>
                    <div className="flex items-baseline gap-2.5 min-w-0">
                      <span
                        className={`truncate font-black leading-tight ${
                          isDenseBatting ? 'text-[14.5px]' : 'text-[16px] sm:text-[17px]'
                        }`}
                        style={{ color: styleSpec.textPrimary }}
                      >
                        {b.name}
                      </span>
                      <span
                        className={`truncate leading-tight ${
                          isDenseBatting ? 'text-[11px]' : 'text-[12px]'
                        } ${!b.isOut ? 'font-extrabold' : 'font-semibold'}`}
                        style={{ color: !b.isOut ? highRateTextColor : styleSpec.textMuted }}
                      >
                        {b.dismissal}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`text-right font-mono tabular-nums font-black leading-none ${
                      isDenseBatting ? 'text-[16.5px]' : 'text-[19px] sm:text-[20px]'
                    }`}
                    style={{ color: b.runs >= 50 ? milestoneTextColor : styleSpec.textPrimary }}
                  >
                    {b.runs}
                  </span>
                  <span
                    className={`text-right font-mono tabular-nums font-bold leading-none ${
                      isDenseBatting ? 'text-[13.5px]' : 'text-[15px] sm:text-[16px]'
                    }`}
                    style={{ color: styleSpec.textSecondary }}
                  >
                    {b.balls}
                  </span>
                  <span
                    className={`text-right font-mono tabular-nums font-bold leading-none ${
                      isDenseBatting ? 'text-[13.5px]' : 'text-[15px] sm:text-[16px]'
                    }`}
                    style={{ color: styleSpec.textSecondary }}
                  >
                    {b.fours}
                  </span>
                  <span
                    className={`text-right font-mono tabular-nums font-bold leading-none ${
                      isDenseBatting ? 'text-[13.5px]' : 'text-[15px] sm:text-[16px]'
                    }`}
                    style={{ color: styleSpec.textSecondary }}
                  >
                    {b.sixes}
                  </span>
                  <span
                    className={`text-right font-mono tabular-nums font-extrabold leading-none ${
                      isDenseBatting ? 'text-[13.5px]' : 'text-[15px] sm:text-[16px]'
                    }`}
                    style={{
                      color: b.strikeRate >= 150 ? highRateTextColor : styleSpec.textPrimary,
                    }}
                  >
                    {b.strikeRate.toFixed(1)}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Footer Strip */}
      <div
        className={`relative mt-auto flex flex-wrap items-center justify-between gap-3 border-t ${subtleBorderClass} px-5 py-2.5 text-[13px]`}
        style={{
          color: styleSpec.textPrimary,
          textShadow: textShadowCrisp,
          background: isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(6, 12, 26, 0.45)',
        }}
      >
        <div className="flex items-center gap-2">
          <span
            className="font-black uppercase tracking-[0.14em] text-[11.5px]"
            style={{ color: styleSpec.textMuted }}
          >
            {copy.extrasLabel}
          </span>
          <span className="font-mono tabular-nums font-black text-[15px]">
            {scorecard.extrasTotal}
          </span>
          <span className="text-[12px] font-mono font-semibold" style={{ color: styleSpec.textMuted }}>
            ({scorecard.extrasBreakdown})
          </span>
        </div>

        <div className="flex items-center gap-4">
          {scorecard.target && (
            <span
              className="text-[12.5px] font-extrabold uppercase tracking-wider"
              style={{ color: milestoneTextColor }}
            >
              {copy.targetLabel} {scorecard.target}
              {scorecard.requiredRunRate ? ` · ${copy.rrrLabel} ${scorecard.requiredRunRate}` : ''}
            </span>
          )}
          <div className="flex items-center gap-2">
            <span
              className="font-black uppercase tracking-[0.14em] text-[11.5px]"
              style={{ color: styleSpec.textMuted }}
            >
              {copy.totalLabel}
            </span>
            <span className="font-mono tabular-nums font-black text-[17px]">
              {scorecard.totalRuns}/{scorecard.wickets}
            </span>
            <span className="text-[12.5px] font-mono font-semibold" style={{ color: styleSpec.textMuted }}>
              ({scorecard.overs} ov)
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  // =========================================================================
  // BACK FACE — BOWLING SIDE (10s → 20s)
  // =========================================================================
  const renderBowlingFace = (isActiveFace: boolean) => (
    <div
      className={`relative flex h-full w-full flex-col overflow-hidden ${styleSpec.borderRadiusClass}`}
      style={glassFaceStyle(bowlPrimary, bowlAccent)}
    >
      {renderGlassSheen()}
      {renderCornerAccents(bowlAccent, bowlPrimary)}
      {renderPhaseRail(isActiveFace, `bowl_${phaseEpoch}_${activeGraphic?.id || 'pv'}`, bowlPrimary, bowlAccent)}

      {/* Header */}
      <div
        className={`relative flex items-center justify-between gap-4 px-5 py-3 border-b ${subtleBorderClass}`}
        style={{
          background: isLight
            ? 'rgba(29, 78, 216, 0.08)'
            : `linear-gradient(90deg, ${bowlPrimary}4c 0%, rgba(4, 9, 20, 0.28) 58%, rgba(255,255,255,0.04) 100%)`,
        }}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 shadow-lg ${
              isLight ? 'border-slate-900/20' : 'border-white/60'
            }`}
            style={{
              background: `linear-gradient(135deg, ${bowlPrimary}dd, ${bowlAccent}bb)`,
              boxShadow: `0 0 22px ${bowlPrimary}66`,
            }}
          >
            {scorecard.bowlingTeamLogo ? (
              <img
                src={scorecard.bowlingTeamLogo}
                alt={scorecard.bowlingTeamName}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-sm font-black tracking-tight text-white">
                {scorecard.bowlingTeamShort || getInitials(scorecard.bowlingTeamName)}
              </span>
            )}
          </div>

          <div className="min-w-0">
            <div
              className={`flex items-center gap-2 text-[11px] font-extrabold uppercase ${styleSpec.letterSpacingClass} truncate`}
              style={{ color: styleSpec.textSecondary, textShadow: textShadowCrisp }}
            >
              {competitionLogo && (
                <img
                  src={competitionLogo}
                  alt={compText}
                  className="h-4 w-4 rounded-sm object-cover shrink-0 border border-white/30"
                />
              )}
              <span className="truncate">{compText}</span>
              <span className="opacity-55">·</span>
              <span>{inningsLabel}</span>
              <span className="opacity-55">·</span>
              <span style={{ color: isLight ? bowlPrimary : bowlAccent }}>{copy.bowlingCardTitle}</span>
            </div>
            <div className="mt-1 flex items-baseline gap-2.5 min-w-0">
              <h2
                className={`text-2xl sm:text-[28px] truncate leading-none ${styleSpec.headingFontClass}`}
                style={{ color: styleSpec.textPrimary, textShadow: textShadowCrisp }}
              >
                {scorecard.bowlingTeamName}
              </h2>
              <span
                className="text-xs font-bold uppercase tracking-wider shrink-0 hidden sm:inline"
                style={{ color: styleSpec.textMuted, textShadow: textShadowCrisp }}
              >
                vs {scorecard.battingTeamShort}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0 text-right">
          {mode === 'FULL' && (
            <div
              className={`hidden sm:flex flex-col items-end pr-4 border-r ${subtleBorderClass}`}
              style={{ textShadow: textShadowCrisp }}
            >
              <span
                className="text-[10.5px] font-extrabold uppercase tracking-[0.18em]"
                style={{ color: styleSpec.textSecondary }}
              >
                {copy.part2Tag}
              </span>
              <span
                className="mt-0.5 text-lg font-black font-mono tabular-nums leading-none"
                style={{ color: isLight ? bowlPrimary : bowlAccent }}
              >
                {isActiveFace ? `${secondsLeft}s` : '10s'}
              </span>
              <span
                className="mt-0.5 text-[10px] font-bold uppercase tracking-wider"
                style={{ color: styleSpec.textMuted }}
              >
                {copy.bowlingSideHint}
              </span>
            </div>
          )}

          <div style={{ textShadow: textShadowCrisp }}>
            <div
              className="text-3xl sm:text-[38px] font-black font-mono tabular-nums tracking-tight leading-none"
              style={{ color: styleSpec.textPrimary }}
            >
              {scorecard.battingTeamShort}{' '}
              <span>
                {scorecard.totalRuns}
                <span style={{ color: styleSpec.textMuted }} className="font-bold">
                  /
                </span>
                {scorecard.wickets}
              </span>
            </div>
            <div
              className="mt-1 flex items-center justify-end gap-2.5 text-[13px] font-mono tabular-nums font-bold"
              style={{ color: styleSpec.textPrimary }}
            >
              <span>
                {copy.oversShort} <strong>{scorecard.overs}</strong>
                <span style={{ color: styleSpec.textMuted }}>/{scorecard.maxOvers}</span>
              </span>
              <span className="opacity-45">·</span>
              <span>
                {copy.extrasLabel.toUpperCase()} <strong>{scorecard.extrasTotal}</strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bowling Table */}
      <div className="relative flex-1 px-4 pt-2 pb-1.5" style={{ textShadow: textShadowCrisp }}>
        <div
          className={`grid items-center px-3.5 py-1.5 rounded-t-lg text-[11.5px] sm:text-[12.5px] font-black uppercase tracking-[0.14em] border-b ${headerBorderClass}`}
          style={{
            gridTemplateColumns: bowlingGridCols,
            color: styleSpec.textSecondary,
            background: isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(15, 23, 42, 0.42)',
          }}
        >
          <span>Bowler</span>
          <span className="text-right">O</span>
          <span className="text-right">M</span>
          <span className="text-right">R</span>
          <span className="text-right" style={{ color: wicketHighlightColor }}>
            W
          </span>
          <span className="text-right">ECON</span>
        </div>

        <div className={`divide-y ${rowDividerClass}`}>
          {visibleBowlers.length === 0 ? (
            <div
              className="px-4 py-8 text-center text-base font-bold"
              style={{ color: styleSpec.textSecondary }}
            >
              No bowling figures recorded yet.
            </div>
          ) : (
            visibleBowlers.map((bw, idx) => {
              const isBest = bestBowlerId === bw.id;
              const barWidth = bw.wickets > 0 ? Math.min(100, (bw.wickets / maxWickets) * 100) : 0;
              return (
                <div
                  key={`${bw.id}_${idx}_${phaseEpoch}`}
                  className="cs-bc-row-right relative grid items-center px-3.5 py-[9px] overflow-hidden"
                  style={{
                    gridTemplateColumns: bowlingGridCols,
                    animationDelay: `${95 + idx * 42}ms`,
                    background: bw.isActive
                      ? isLight
                        ? `linear-gradient(90deg, ${bowlPrimary}24 0%, rgba(255,255,255,0.45) 70%)`
                        : `linear-gradient(90deg, ${bowlPrimary}4c 0%, rgba(15, 23, 42, 0.34) 65%, rgba(15, 23, 42, 0.24) 100%)`
                      : isBest
                      ? isLight
                        ? 'linear-gradient(90deg, rgba(245, 158, 11, 0.18) 0%, transparent 75%)'
                        : 'linear-gradient(90deg, rgba(251, 191, 36, 0.24) 0%, rgba(15, 23, 42, 0.28) 70%)'
                      : idx % 2 === 1
                      ? styleSpec.rowAltBg
                      : styleSpec.rowBaseBg,
                  }}
                >
                  {barWidth > 0 && (
                    <div
                      className="pointer-events-none absolute inset-y-0 left-0 opacity-20 transition-all duration-700"
                      style={{
                        width: `${barWidth * 0.45}%`,
                        background: isBest
                          ? 'linear-gradient(90deg, #fbbf24, transparent)'
                          : `linear-gradient(90deg, ${bowlPrimary}, transparent)`,
                      }}
                    />
                  )}

                  <div className="relative flex items-center gap-2.5 min-w-0 pr-3">
                    <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center">
                      {bw.isActive ? (
                        <span
                          className="cs-bc-strike-dot h-2.5 w-2.5 rounded-full"
                          style={{
                            backgroundColor: bowlAccent,
                            boxShadow: `0 0 12px ${bowlAccent}`,
                          }}
                        />
                      ) : isBest ? (
                        <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(252,211,77,0.9)]" />
                      ) : (
                        <span
                          className="h-1.5 w-1.5 rounded-full opacity-45"
                          style={{ backgroundColor: styleSpec.textMuted }}
                        />
                      )}
                    </span>
                    <span
                      className="truncate text-[16px] sm:text-[17px] font-black leading-tight"
                      style={{ color: styleSpec.textPrimary }}
                    >
                      {bw.name}
                    </span>
                    {isBest && (
                      <span
                        className="text-[11px] font-extrabold uppercase tracking-wider shrink-0"
                        style={{ color: milestoneTextColor }}
                      >
                        {copy.bestBowlerTag}
                      </span>
                    )}
                  </div>

                  <span
                    className="relative text-right font-mono tabular-nums text-[15px] sm:text-[16px] font-bold leading-none"
                    style={{ color: styleSpec.textSecondary }}
                  >
                    {bw.overs}
                  </span>
                  <span
                    className="relative text-right font-mono tabular-nums text-[15px] sm:text-[16px] font-bold leading-none"
                    style={{ color: styleSpec.textSecondary }}
                  >
                    {bw.maidens}
                  </span>
                  <span
                    className="relative text-right font-mono tabular-nums text-[15px] sm:text-[16px] font-bold leading-none"
                    style={{ color: styleSpec.textSecondary }}
                  >
                    {bw.runs}
                  </span>
                  <span
                    className="relative text-right font-mono tabular-nums text-[19px] sm:text-[21px] font-black leading-none"
                    style={{
                      color:
                        bw.wickets >= 3
                          ? milestoneTextColor
                          : bw.wickets > 0
                          ? wicketHighlightColor
                          : styleSpec.textPrimary,
                    }}
                  >
                    {bw.wickets}
                  </span>
                  <span
                    className="relative text-right font-mono tabular-nums text-[15px] sm:text-[16px] font-extrabold leading-none"
                    style={{
                      color: bw.economy <= 6.5 ? highRateTextColor : styleSpec.textPrimary,
                    }}
                  >
                    {bw.economy.toFixed(2)}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Footer */}
      <div
        className={`relative mt-auto flex flex-col gap-1.5 border-t ${subtleBorderClass} px-5 py-2.5 text-[13px]`}
        style={{
          color: styleSpec.textPrimary,
          textShadow: textShadowCrisp,
          background: isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(6, 12, 26, 0.45)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="font-black uppercase tracking-[0.14em] text-[11.5px]"
              style={{ color: styleSpec.textMuted }}
            >
              {copy.partnershipLabel}
            </span>
            <span className="font-mono tabular-nums font-black text-[15px]">
              {scorecard.partnershipRuns ?? 0} runs
            </span>
            <span className="text-[12px] font-mono font-semibold" style={{ color: styleSpec.textMuted }}>
              ({scorecard.partnershipBalls ?? 0} balls)
            </span>
          </div>

          <div className="flex items-center gap-4">
            {scorecard.target && (
              <span
                className="text-[12.5px] font-extrabold uppercase tracking-wider"
                style={{ color: milestoneTextColor }}
              >
                {copy.targetLabel} {scorecard.target}
                {scorecard.runsRequired !== undefined && scorecard.ballsRemaining !== undefined
                  ? ` · ${copy.needWord} ${scorecard.runsRequired} (${scorecard.ballsRemaining}b)`
                  : ''}
              </span>
            )}
            <span className="text-[12.5px] font-mono font-bold" style={{ color: styleSpec.textSecondary }}>
              {copy.extrasLabel}{' '}
              <strong style={{ color: styleSpec.textPrimary }} className="text-[14px]">
                {scorecard.extrasTotal}
              </strong>
            </span>
          </div>
        </div>

        {scorecard.fallOfWickets.length > 0 && (
          <div
            className={`flex flex-wrap items-center gap-x-3.5 gap-y-1 pt-1 border-t ${subtleBorderClass} text-[12px] font-mono tabular-nums`}
            style={{ color: styleSpec.textPrimary }}
          >
            <span
              className="font-sans font-black uppercase tracking-[0.14em] text-[11px]"
              style={{ color: styleSpec.textMuted }}
            >
              {copy.fowLabel}
            </span>
            {scorecard.fallOfWickets.map((f, i) => (
              <span key={`${f.wicketNumber}_${i}`} className="whitespace-nowrap">
                <strong style={{ color: milestoneTextColor }}>{f.score}</strong>{' '}
                <span className="font-sans font-bold">{f.playerName}</span>{' '}
                <span style={{ color: styleSpec.textMuted }}>({f.overs})</span>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  // Single-face modes
  if (mode === 'BATTING') {
    return (
      <div className="cs-bc-card w-full select-none" style={{ opacity }}>
        {renderBattingFace(true)}
      </div>
    );
  }
  if (mode === 'BOWLING') {
    return (
      <div className="cs-bc-card w-full select-none" style={{ opacity }}>
        {renderBowlingFace(true)}
      </div>
    );
  }

  // FULL MODE: Transparent 3D Flipping Prism (10s Batting → smooth flip → 10s Bowling)
  const isFlipped = phase === 1;
  const maxRows = Math.max(visibleBatters.length, visibleBowlers.length, 3);
  const rowStepPx = isDenseBatting ? 34 : 42;
  const prismMinHeight = Math.min(
    590,
    Math.max(320, 152 + maxRows * rowStepPx + (scorecard.fallOfWickets.length > 0 ? 34 : 0))
  );
  const phaseLabelShadow = '0 2px 10px rgba(0, 0, 0, 0.96), 0 1px 2px rgba(0, 0, 0, 0.95)';

  return (
    <div
      className="cs-bc-card cs-bc-perspective relative w-full select-none bg-transparent"
      style={{ opacity }}
    >
      <div className="mb-2 flex items-center justify-center gap-4 text-[11.5px] font-black uppercase tracking-[0.2em]">
        <span
          className={`flex items-center gap-2 transition-opacity duration-300 ${
            !isFlipped ? 'opacity-100 text-white' : 'opacity-60 text-slate-100'
          }`}
          style={{ textShadow: phaseLabelShadow }}
        >
          <span
            className="h-2.5 w-2.5 rounded-full transition-all duration-300"
            style={{
              backgroundColor: !isFlipped ? accent : 'rgba(255,255,255,0.5)',
              boxShadow: !isFlipped ? `0 0 12px ${accent}` : 'none',
            }}
          />
          {copy.battingCardTitle} ({!isFlipped ? `${secondsLeft}s` : '10s'})
        </span>
        <span className="text-white/60" aria-hidden="true" style={{ textShadow: phaseLabelShadow }}>
          ⇄
        </span>
        <span
          className={`flex items-center gap-2 transition-opacity duration-300 ${
            isFlipped ? 'opacity-100 text-white' : 'opacity-60 text-slate-100'
          }`}
          style={{ textShadow: phaseLabelShadow }}
        >
          <span
            className="h-2.5 w-2.5 rounded-full transition-all duration-300"
            style={{
              backgroundColor: isFlipped ? bowlAccent : 'rgba(255,255,255,0.5)',
              boxShadow: isFlipped ? `0 0 12px ${bowlAccent}` : 'none',
            }}
          />
          {copy.bowlingCardTitle} ({isFlipped ? `${secondsLeft}s` : '10s'})
        </span>
      </div>

      <div
        className={`cs-bc-prism ${isFlipped ? 'is-flipped' : ''}`}
        style={{ minHeight: `${prismMinHeight}px` }}
      >
        <div
          className="cs-bc-face cs-bc-face-front w-full h-full"
          style={{ minHeight: `${prismMinHeight}px` }}
        >
          {renderBattingFace(!isFlipped)}
        </div>
        <div className="cs-bc-face cs-bc-face-back w-full h-full">
          {renderBowlingFace(isFlipped)}
        </div>
      </div>
    </div>
  );
};
