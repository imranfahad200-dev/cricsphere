import React from 'react';
import { BroadcastMatchState } from '../../../types';
import { cricketEngine } from '../../../services/cricketEngine';
import { formatDeliveryBadge } from '../../../utils/deliveryNotation';
import { useSmartCutoutPhoto } from '../../../utils/playerCutout';

interface TeamPaletteInput {
  primary: string;
  secondary?: string;
  accent: string;
}

interface CommonProps {
  matchState: BroadcastMatchState;
  batPalette: TeamPaletteInput;
  bowlPalette: TeamPaletteInput;
  competitionLabel?: string;
  competitionLogo?: string;
  opacity?: number;
}

function getInitials(name?: string): string {
  if (!name) return 'CS';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 3).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function resolveRealSquads(matchState: BroadcastMatchState) {
  const match = cricketEngine.getMatch(matchState.matchId);
  if (!match) {
    return {
      teamAName: matchState.homeTeam || matchState.battingTeamName || 'TEAM A',
      teamAShort: matchState.homeShortName || matchState.battingTeamShort || 'TA',
      teamALogo: matchState.homeLogo || matchState.battingTeamLogo,
      teamAPlayers: [] as { id: string; name: string; role: string; isCaptain?: boolean; isWK?: boolean }[],
      teamBName: matchState.awayTeam || matchState.bowlingTeamName || 'TEAM B',
      teamBShort: matchState.awayShortName || matchState.bowlingTeamShort || 'TB',
      teamBLogo: matchState.awayLogo || matchState.bowlingTeamLogo,
      teamBPlayers: [] as { id: string; name: string; role: string; isCaptain?: boolean; isWK?: boolean }[],
      tossSummary: matchState.statusNote || '',
    };
  }
  const mapPlayers = (team: typeof match.teamA) => {
    const ids = (team.playingXI?.length ? team.playingXI : team.squadPlayerIds || []).slice(0, 11);
    return ids.map((id) => {
      const snap = team.playerSnapshots?.[id];
      return {
        id,
        name: snap?.name || id,
        role: snap?.role || snap?.primaryRole || 'Player',
        isCaptain: team.captainId === id,
        isWK: team.wicketkeeperId === id,
      };
    });
  };
  return {
    teamAName: match.teamA.teamName,
    teamAShort: match.teamA.shortName || getInitials(match.teamA.teamName),
    teamALogo: match.teamA.logo || match.teamA.teamLogo || matchState.homeLogo,
    teamAPlayers: mapPlayers(match.teamA),
    teamBName: match.teamB.teamName,
    teamBShort: match.teamB.shortName || getInitials(match.teamB.teamName),
    teamBLogo: match.teamB.logo || match.teamB.teamLogo || matchState.awayLogo,
    teamBPlayers: mapPlayers(match.teamB),
    tossSummary: matchState.statusNote || '',
  };
}

/**
 * Resolves deliveries for Over Summary cleanly.
 * If the current over just completed (0 balls in active over), fetches the just-completed over!
 */
function resolveOverSummaryDeliveries(matchState: BroadcastMatchState) {
  const ballsPerOver = 6;
  const rawActive = matchState.currentOverBalls || [];
  const currentLegal = matchState.legalBalls || 0;

  if (rawActive.length > 0 && !(currentLegal > 0 && currentLegal % ballsPerOver === 0 && rawActive.filter((b: any) => !b.isExtra || (b.extraType !== 'WD' && b.extraType !== 'NB')).length >= 6)) {
    const overNum = Math.floor(currentLegal / ballsPerOver) + 1;
    const runs = rawActive.reduce((sum: number, b: any) => sum + (b.totalBallRuns ?? b.runs ?? 0), 0);
    const wickets = rawActive.filter((b: any) => b.isWicket || b.wicket).length;
    return { overNum, balls: rawActive, runs, wickets, isCompleted: false };
  }

  try {
    const match = cricketEngine.getMatch(matchState.matchId);
    const inn = match?.currentInningsNumber === 2 ? match?.innings2 : match?.innings1;
    const allBalls = inn?.balls || [];
    if (allBalls.length > 0) {
      const lastBall = allBalls[allBalls.length - 1];
      const targetOver = lastBall.overNumber ?? Math.max(0, Math.floor((currentLegal - 1) / ballsPerOver));
      const ovBalls = allBalls.filter((b: any) => (b.overNumber ?? 0) === targetOver);
      const runs = ovBalls.reduce((sum: number, b: any) => sum + (b.totalBallRuns ?? b.batterRuns ?? 0), 0);
      const wickets = ovBalls.filter((b: any) => b.isWicket || b.wicket).length;
      return {
        overNum: targetOver + 1,
        balls: ovBalls,
        runs,
        wickets,
        isCompleted: true,
      };
    }
  } catch {
    // Fallback below
  }

  return {
    overNum: Math.max(1, Math.floor(currentLegal / ballsPerOver)),
    balls: rawActive,
    runs: rawActive.reduce((sum: number, b: any) => sum + (b.totalBallRuns ?? b.runs ?? 0), 0),
    wickets: rawActive.filter((b: any) => b.isWicket || b.wicket).length,
    isCompleted: rawActive.length === 0,
  };
}

// =========================================================================
// 1. TARGET & RRR CHASE SHOWCASE (Transparent, Vibrant, High-Contrast)
// =========================================================================
export const TargetChaseCard: React.FC<CommonProps> = ({
  matchState,
  batPalette,
  competitionLabel,
  competitionLogo,
  opacity = 1,
}) => {
  const target = matchState.target || 0;
  const need =
    matchState.runsRequired !== undefined
      ? Math.max(0, matchState.runsRequired)
      : target > 0
      ? Math.max(0, target - matchState.runs)
      : 0;
  const ballsLeft = Math.max(0, matchState.ballsRemaining ?? 0);
  const crr = Number.isFinite(matchState.currentRunRate) ? matchState.currentRunRate : 0;
  const rrr =
    matchState.requiredRunRate !== undefined && Number.isFinite(matchState.requiredRunRate)
      ? matchState.requiredRunRate
      : ballsLeft > 0
      ? (need / ballsLeft) * 6
      : 0;

  const isHighPressure = target > 0 && rrr > crr + 1.2;
  const progressPct = target > 0 ? Math.min(100, Math.max(0, (matchState.runs / target) * 100)) : 50;
  const primary = isHighPressure ? '#FB7185' : '#22D3EE';
  const secondary = '#FACC15';
  const textShadow = '0 2px 10px rgba(0,0,0,0.88)';

  return (
    <div
      className="bc-chase-enter pointer-events-none select-none mx-auto w-[96vw] max-w-[900px]"
      style={{ opacity }}
      role="status"
      aria-label={target > 0 ? `Target ${target}, need ${need} off ${ballsLeft} balls` : `Run rate ${crr.toFixed(2)}`}
    >
      <div
        className="relative overflow-hidden rounded-2xl backdrop-blur-md"
        style={{
          background: isHighPressure
            ? `linear-gradient(122deg, rgba(244,63,94,0.26) 0%, rgba(15,23,42,0.34) 48%, rgba(250,204,21,0.22) 100%)`
            : `linear-gradient(122deg, ${batPalette.primary}38 0%, rgba(8,20,42,0.34) 48%, rgba(34,211,238,0.26) 100%)`,
          border: `1.5px solid ${isHighPressure ? 'rgba(251,113,133,0.78)' : 'rgba(103,232,249,0.75)'}`,
          boxShadow: `0 18px 46px rgba(0,0,0,0.32), 0 0 28px ${primary}55, inset 0 1px 0 rgba(255,255,255,0.42)`,
        }}
      >
        {/* Top Competition Ribbon */}
        <div
          className="flex items-center justify-between gap-2 px-4 sm:px-6 py-1.5 border-b"
          style={{ borderColor: 'rgba(255,255,255,0.22)', background: 'rgba(0,0,0,0.16)' }}
        >
          <div className="flex items-center gap-2 min-w-0">
            {competitionLogo && (
              <img
                src={competitionLogo}
                alt={competitionLabel || 'Match'}
                className="w-4 h-4 rounded object-cover border border-white/40 shrink-0"
              />
            )}
            <span
              className="text-[10px] font-black uppercase tracking-[0.26em] truncate"
              style={{ color: secondary, textShadow }}
            >
              {target > 0 ? 'TARGET & REQUIRED RUN RATE' : 'RUN RATE ANALYTICS'}
              {competitionLabel ? ` · ${competitionLabel}` : ''}
            </span>
          </div>
          <span
            className="text-[10px] font-mono font-black text-white shrink-0"
            style={{ textShadow }}
          >
            {matchState.battingTeamShort} {matchState.runs}-{matchState.wickets} ({matchState.overs})
          </span>
        </div>

        {/* Main Hero Row */}
        <div className="relative px-4 sm:px-6 py-3.5 sm:py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* LEFT: Team Logo + Giant Hero Equation */}
          <div className="flex items-center gap-3.5 min-w-0">
            {matchState.battingTeamLogo ? (
              <img
                src={matchState.battingTeamLogo}
                alt={matchState.battingTeamShort}
                className="w-12 h-12 sm:w-14 sm:h-14 object-contain shrink-0"
                style={{ filter: `drop-shadow(0 0 12px ${primary}88)` }}
              />
            ) : (
              <div
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center font-black text-base text-white shrink-0 backdrop-blur-sm"
                style={{
                  background: `linear-gradient(135deg, ${batPalette.primary}99, ${primary}77)`,
                  border: '1.5px solid rgba(255,255,255,0.45)',
                  textShadow,
                }}
              >
                {matchState.battingTeamShort}
              </div>
            )}

            <div className="min-w-0">
              <div
                className="text-[10px] font-black uppercase tracking-[0.24em]"
                style={{ color: primary, textShadow }}
              >
                {target > 0 ? `${matchState.battingTeamName} CHASE` : `${matchState.battingTeamName} TEMPO`}
              </div>
              {target > 0 ? (
                <div
                  className="text-2xl sm:text-4xl font-black uppercase italic leading-none text-white mt-0.5 tabular-nums"
                  style={{ textShadow }}
                >
                  NEED{' '}
                  <span
                    style={{
                      background: `linear-gradient(180deg, #FFFFFF, ${secondary})`,
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      filter: `drop-shadow(0 0 14px ${secondary}88)`,
                    }}
                  >
                    {need}
                  </span>{' '}
                  <span className="text-base sm:text-xl not-italic font-extrabold text-white/95">
                    OFF {ballsLeft} BALLS
                  </span>
                </div>
              ) : (
                <div
                  className="text-2xl sm:text-4xl font-black italic uppercase leading-none text-white mt-0.5 tabular-nums"
                  style={{ textShadow }}
                >
                  CRR{' '}
                  <span style={{ color: secondary }}>{crr.toFixed(2)}</span>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: 4 Crisp Translucent Stat Tiles */}
          <div className="grid grid-cols-4 gap-2 shrink-0 w-full sm:w-auto">
            {(target > 0
              ? [
                  { label: 'TARGET', value: String(target), accent: '#FFFFFF' },
                  { label: 'NEED', value: String(need), accent: secondary },
                  { label: 'RRR', value: rrr.toFixed(2), accent: primary, pulse: isHighPressure },
                  { label: 'CRR', value: crr.toFixed(2), accent: '#34D399' },
                ]
              : [
                  { label: 'SCORE', value: `${matchState.runs}-${matchState.wickets}`, accent: '#FFFFFF' },
                  { label: 'OVERS', value: String(matchState.overs), accent: '#BAE6FD' },
                  { label: 'CRR', value: crr.toFixed(2), accent: secondary },
                  { label: 'P\'SHIP', value: String(matchState.partnershipRuns), accent: '#34D399' },
                ]
            ).map((tile) => (
              <div
                key={tile.label}
                className={`rounded-xl px-2.5 sm:px-3.5 py-2 text-center backdrop-blur-sm ${
                  tile.pulse ? 'bc-pulse-glow' : ''
                }`}
                style={{
                  background: tile.pulse ? 'rgba(244,63,94,0.3)' : 'rgba(255,255,255,0.12)',
                  border: `1px solid ${tile.pulse ? primary : 'rgba(255,255,255,0.3)'}`,
                }}
              >
                <div
                  className="text-base sm:text-xl font-black font-mono tabular-nums leading-none"
                  style={{ color: tile.accent, textShadow }}
                >
                  {tile.value}
                </div>
                <div
                  className="text-[8px] font-black uppercase tracking-[0.18em] text-white/90 mt-1"
                  style={{ textShadow }}
                >
                  {tile.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Animated Liquid Chase Progress Gauge */}
        {target > 0 && (
          <div className="px-4 sm:px-6 pb-3.5">
            <div className="relative h-2.5 rounded-full bg-black/30 border border-white/25 overflow-hidden">
              <div
                className="relative h-full rounded-full transition-all duration-700 overflow-hidden"
                style={{
                  width: `${progressPct}%`,
                  background: isHighPressure
                    ? 'linear-gradient(90deg, #F43F5E 0%, #FB923C 55%, #FACC15 100%)'
                    : `linear-gradient(90deg, ${batPalette.primary} 0%, #22D3EE 60%, #FACC15 100%)`,
                  boxShadow: `0 0 14px ${primary}`,
                }}
              >
                <div
                  className="bc-bar-shimmer absolute inset-y-0 left-0 w-1/3"
                  style={{
                    background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.68), transparent)',
                  }}
                />
              </div>
            </div>
            <div
              className="flex items-center justify-between text-[9px] font-mono font-bold text-white/90 mt-1"
              style={{ textShadow }}
            >
              <span>{matchState.runs} SCORED ({Math.round(progressPct)}%)</span>
              <span>TARGET {target}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// =========================================================================
// 2. OVER SUMMARY SHOWCASE (Transparent + Bowler Cutout + Bouncing Balls)
// =========================================================================
export const OverSummaryCard: React.FC<CommonProps & { bowlerPhotoUrl?: string | null }> = ({
  matchState,
  bowlPalette,
  bowlerPhotoUrl,
  competitionLabel,
  competitionLogo,
  opacity = 1,
}) => {
  const summary = resolveOverSummaryDeliveries(matchState);
  const cutout = useSmartCutoutPhoto(bowlerPhotoUrl || null, 280);
  const displayPhoto = cutout?.url || bowlerPhotoUrl || null;
  const textShadow = '0 2px 10px rgba(0,0,0,0.88)';

  return (
    <div
      className="bc-over-enter pointer-events-none select-none mx-auto w-[96vw] max-w-[920px]"
      style={{ opacity }}
      role="status"
      aria-label={`Over ${summary.overNum} summary: ${summary.runs} runs, ${summary.wickets} wickets`}
    >
      <div
        className="relative overflow-hidden rounded-2xl backdrop-blur-md"
        style={{
          background: `linear-gradient(120deg, rgba(16,185,129,0.22) 0%, rgba(10,20,38,0.34) 48%, ${bowlPalette.primary}38 100%)`,
          border: '1.5px solid rgba(52,211,153,0.72)',
          boxShadow: `0 18px 46px rgba(0,0,0,0.32), 0 0 26px rgba(16,185,129,0.42), inset 0 1px 0 rgba(255,255,255,0.42)`,
        }}
      >
        {/* Top Ribbon */}
        <div
          className="flex items-center justify-between gap-2 px-4 sm:px-6 py-1.5 border-b"
          style={{ borderColor: 'rgba(255,255,255,0.22)', background: 'rgba(0,0,0,0.16)' }}
        >
          <div className="flex items-center gap-2 min-w-0">
            {competitionLogo && (
              <img
                src={competitionLogo}
                alt={competitionLabel || 'Match'}
                className="w-4 h-4 rounded object-cover border border-white/40 shrink-0"
              />
            )}
            <span
              className="text-[10px] font-black uppercase tracking-[0.26em] text-emerald-300 truncate"
              style={{ textShadow }}
            >
              {summary.isCompleted ? 'END OF OVER SUMMARY' : 'CURRENT OVER TRACKER'}
              {competitionLabel ? ` · ${competitionLabel}` : ''}
            </span>
          </div>
          <span className="text-[10px] font-mono font-black text-white shrink-0" style={{ textShadow }}>
            {matchState.battingTeamShort} {matchState.runs}-{matchState.wickets} ({matchState.overs})
          </span>
        </div>

        {/* Main Row: Over Number + Bowler Cutout | Staggered Ball Badges | Over Runs Total */}
        <div className="relative px-4 sm:px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-5">
          {/* LEFT: Over Badge + Bowler Cutout */}
          <div className="flex items-center gap-3 min-w-0 shrink-0">
            <div
              className="px-3 py-1.5 rounded-xl text-center backdrop-blur-sm"
              style={{
                background: 'linear-gradient(145deg, rgba(16,185,129,0.52), rgba(14,165,233,0.42))',
                border: '1.5px solid rgba(255,255,255,0.5)',
              }}
            >
              <div className="text-[8px] font-black uppercase tracking-[0.2em] text-white/90 leading-none">
                OVER
              </div>
              <div
                className="text-2xl sm:text-3xl font-black font-mono leading-none text-white mt-0.5 tabular-nums"
                style={{ textShadow }}
              >
                {summary.overNum}
              </div>
            </div>

            {displayPhoto && (
              <div className="w-[46px] h-[56px] sm:w-[52px] sm:h-[64px] shrink-0 overflow-visible flex items-end justify-center">
                <img
                  src={displayPhoto}
                  alt={matchState.bowler.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain object-bottom bg-transparent"
                  style={{
                    filter: cutout?.isCutout
                      ? `drop-shadow(0 0 10px ${bowlPalette.accent}88) drop-shadow(0 6px 10px rgba(0,0,0,0.6))`
                      : 'drop-shadow(0 6px 10px rgba(0,0,0,0.6))',
                    WebkitMaskImage: cutout?.isCutout
                      ? undefined
                      : 'radial-gradient(ellipse 46% 52% at 50% 42%, #000 58%, transparent 98%)',
                    maskImage: cutout?.isCutout
                      ? undefined
                      : 'radial-gradient(ellipse 46% 52% at 50% 42%, #000 58%, transparent 98%)',
                  }}
                />
              </div>
            )}

            <div className="min-w-0 leading-tight">
              <div
                className="text-sm sm:text-base font-black uppercase text-white truncate max-w-[150px]"
                style={{ textShadow }}
              >
                {matchState.bowler.name}
              </div>
              <div
                className="text-[11px] font-mono font-bold text-emerald-200 mt-0.5 tabular-nums"
                style={{ textShadow }}
              >
                {matchState.bowler.wickets}-{matchState.bowler.runsConceded ?? matchState.bowler.runs} ({matchState.bowler.overs}) · ECON {matchState.bowler.economy.toFixed(1)}
              </div>
            </div>
          </div>

          {/* CENTER: Staggered Colorful Ball Spheres */}
          <div className="flex flex-wrap items-center justify-center gap-2 flex-1 min-w-0">
            {summary.balls.length > 0 ? (
              summary.balls.map((b: any, idx: number) => {
                const { label, kind } = formatDeliveryBadge(b, { widePenalty: 1, noBallPenalty: 1 });
                let bg = 'rgba(255,255,255,0.2)';
                let border = 'rgba(255,255,255,0.48)';
                let glow = 'rgba(255,255,255,0.18)';
                let color = '#FFFFFF';
                if (kind === 'six') {
                  bg = 'linear-gradient(135deg, #10B981, #059669)';
                  border = '#A7F3D0';
                  glow = 'rgba(16,185,129,0.8)';
                } else if (kind === 'four') {
                  bg = 'linear-gradient(135deg, #0EA5E9, #2563EB)';
                  border = '#BAE6FD';
                  glow = 'rgba(14,165,233,0.8)';
                } else if (kind === 'wicket') {
                  bg = 'linear-gradient(135deg, #F43F5E, #BE123C)';
                  border = '#FECDD3';
                  glow = 'rgba(244,63,94,0.85)';
                } else if (kind === 'wide' || kind === 'noball' || kind === 'bye' || kind === 'legbye') {
                  bg = 'linear-gradient(135deg, #FACC15, #F59E0B)';
                  border = '#FEF08A';
                  glow = 'rgba(250,204,21,0.75)';
                  color = '#0B1324';
                }

                return (
                  <div
                    key={b?.id || idx}
                    className="bc-ball-drop min-w-[36px] h-[36px] sm:min-w-[42px] sm:h-[42px] px-2 rounded-full flex items-center justify-center font-mono font-black text-xs sm:text-sm backdrop-blur-sm tabular-nums"
                    style={{
                      animationDelay: `${0.08 + idx * 0.08}s`,
                      background: bg,
                      border: `1.5px solid ${border}`,
                      color,
                      boxShadow: `0 0 14px ${glow}, 0 4px 10px rgba(0,0,0,0.35)`,
                    }}
                  >
                    {label}
                  </div>
                );
              })
            ) : (
              <span className="text-xs font-bold uppercase tracking-widest text-white/80" style={{ textShadow }}>
                Over Ready
              </span>
            )}
          </div>

          {/* RIGHT: Over Runs / Wickets Summary Pod */}
          <div className="shrink-0 pl-3 sm:border-l border-white/25 text-center">
            <div
              className="text-3xl sm:text-4xl font-black font-mono italic leading-none text-white tabular-nums"
              style={{
                background: 'linear-gradient(180deg, #FFFFFF, #6EE7B7)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: 'drop-shadow(0 0 14px rgba(52,211,153,0.65))',
              }}
            >
              {summary.runs}
            </div>
            <div
              className="text-[9px] font-black uppercase tracking-[0.2em] text-emerald-200 mt-0.5"
              style={{ textShadow }}
            >
              RUNS {summary.wickets > 0 ? `· ${summary.wickets} WKT` : ''}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// =========================================================================
// 3. MATCHUP VERSUS CARD (Split Dual Translucent Clash + Glowing VS Core)
// =========================================================================
export const MatchupVersusCard: React.FC<CommonProps> = ({
  matchState,
  batPalette,
  bowlPalette,
  competitionLabel,
  competitionLogo,
  opacity = 1,
}) => {
  const squads = resolveRealSquads(matchState);
  const textShadow = '0 3px 12px rgba(0,0,0,0.88)';

  return (
    <div
      className="pointer-events-none select-none mx-auto w-[96vw] max-w-[940px] flex flex-col items-center gap-2.5"
      style={{ opacity }}
      role="status"
      aria-label={`${squads.teamAName} versus ${squads.teamBName}`}
    >
      {/* Floating Competition Header Pill */}
      <div
        className="flex items-center gap-2 px-4 py-1 rounded-full backdrop-blur-md"
        style={{
          background: 'rgba(10,18,36,0.38)',
          border: '1px solid rgba(255,255,255,0.35)',
          boxShadow: '0 6px 20px rgba(0,0,0,0.28)',
        }}
      >
        {competitionLogo && (
          <img
            src={competitionLogo}
            alt={competitionLabel || 'Tournament'}
            className="w-4 h-4 rounded object-cover border border-white/40"
          />
        )}
        <span
          className="text-[10px] font-black uppercase tracking-[0.28em] text-amber-300"
          style={{ textShadow }}
        >
          {competitionLabel || 'MATCHUP SHOWDOWN'} · {matchState.format}
        </span>
      </div>

      {/* Two Opposing Translucent Team Wings + Glowing VS Core */}
      <div className="relative w-full flex flex-col sm:flex-row items-stretch justify-center gap-2 sm:gap-0">
        {/* TEAM A WING */}
        <div
          className="bc-vs-left-clash relative flex-1 min-w-0 rounded-2xl sm:rounded-r-none px-4 sm:px-6 py-4 flex items-center justify-center sm:justify-end gap-3.5 backdrop-blur-md overflow-hidden"
          style={{
            background: `linear-gradient(115deg, ${batPalette.primary}52 0%, rgba(8,18,38,0.34) 100%)`,
            border: `1.5px solid ${batPalette.accent}B0`,
            boxShadow: `0 16px 40px rgba(0,0,0,0.32), 0 0 26px ${batPalette.primary}55`,
          }}
        >
          <div className="text-center sm:text-right min-w-0">
            <div
              className="text-[10px] font-black uppercase tracking-[0.24em]"
              style={{ color: batPalette.accent, textShadow }}
            >
              {squads.teamAShort}
            </div>
            <div
              className="text-lg sm:text-2xl font-black uppercase tracking-tight leading-tight text-white truncate"
              style={{ textShadow }}
            >
              {squads.teamAName}
            </div>
          </div>

          {squads.teamALogo ? (
            <img
              src={squads.teamALogo}
              alt={squads.teamAShort}
              className="w-12 h-12 sm:w-16 sm:h-16 object-contain shrink-0"
              style={{ filter: `drop-shadow(0 0 14px ${batPalette.accent}88)` }}
            />
          ) : (
            <div
              className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center text-lg sm:text-xl font-black text-white shrink-0"
              style={{
                background: `linear-gradient(135deg, ${batPalette.primary}CC, rgba(0,0,0,0.4))`,
                border: `2px solid ${batPalette.accent}`,
                textShadow,
              }}
            >
              {squads.teamAShort.slice(0, 3)}
            </div>
          )}
        </div>

        {/* ELECTRIC CENTER VS CORE */}
        <div className="relative z-20 flex items-center justify-center -my-3 sm:my-0 sm:-mx-6 shrink-0">
          <div
            className="bc-vs-core-slam w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center font-black italic text-xl sm:text-2xl text-slate-950 select-none"
            style={{
              background: 'linear-gradient(135deg, #FEF08A 0%, #FACC15 45%, #FB923C 100%)',
              border: '3px solid #FFFFFF',
              boxShadow: '0 0 28px rgba(250,204,21,0.9), 0 0 50px rgba(251,146,60,0.55)',
            }}
          >
            VS
          </div>
        </div>

        {/* TEAM B WING */}
        <div
          className="bc-vs-right-clash relative flex-1 min-w-0 rounded-2xl sm:rounded-l-none px-4 sm:px-6 py-4 flex items-center justify-center sm:justify-start gap-3.5 backdrop-blur-md overflow-hidden"
          style={{
            background: `linear-gradient(245deg, ${bowlPalette.primary}52 0%, rgba(8,18,38,0.34) 100%)`,
            border: `1.5px solid ${bowlPalette.accent}B0`,
            boxShadow: `0 16px 40px rgba(0,0,0,0.32), 0 0 26px ${bowlPalette.primary}55`,
          }}
        >
          {squads.teamBLogo ? (
            <img
              src={squads.teamBLogo}
              alt={squads.teamBShort}
              className="w-12 h-12 sm:w-16 sm:h-16 object-contain shrink-0"
              style={{ filter: `drop-shadow(0 0 14px ${bowlPalette.accent}88)` }}
            />
          ) : (
            <div
              className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center text-lg sm:text-xl font-black text-white shrink-0"
              style={{
                background: `linear-gradient(135deg, ${bowlPalette.primary}CC, rgba(0,0,0,0.4))`,
                border: `2px solid ${bowlPalette.accent}`,
                textShadow,
              }}
            >
              {squads.teamBShort.slice(0, 3)}
            </div>
          )}

          <div className="text-center sm:text-left min-w-0">
            <div
              className="text-[10px] font-black uppercase tracking-[0.24em]"
              style={{ color: bowlPalette.accent, textShadow }}
            >
              {squads.teamBShort}
            </div>
            <div
              className="text-lg sm:text-2xl font-black uppercase tracking-tight leading-tight text-white truncate"
              style={{ textShadow }}
            >
              {squads.teamBName}
            </div>
          </div>
        </div>
      </div>

      {/* Subtle Translucent Venue / Context Ribbon */}
      {(matchState.venue || squads.tossSummary) && (
        <div
          className="px-4 py-1 rounded-full text-[11px] font-bold text-white/95 backdrop-blur-md text-center truncate max-w-[90%]"
          style={{
            background: 'rgba(0,0,0,0.28)',
            border: '1px solid rgba(255,255,255,0.24)',
            textShadow,
          }}
        >
          {squads.tossSummary || matchState.venue}
        </div>
      )}
    </div>
  );
};

// =========================================================================
// 4. PLAYING XI / SQUAD SHOWCASE (Separate Transparent Glass Team Wings)
// =========================================================================
export const PlayingXISquadCard: React.FC<CommonProps & { focusMode?: 'both' | 'batting' | 'bowling' }> = ({
  matchState,
  batPalette,
  bowlPalette,
  competitionLabel,
  competitionLogo,
  opacity = 1,
  focusMode = 'both',
}) => {
  const squads = resolveRealSquads(matchState);
  const textShadow = '0 2px 8px rgba(0,0,0,0.88)';

  const displayA =
    squads.teamAPlayers.length > 0
      ? squads.teamAPlayers
      : [
          { id: 's1', name: matchState.striker.name, role: 'Batter', isCaptain: false, isWK: false },
          { id: 's2', name: matchState.nonStriker.name, role: 'Batter', isCaptain: false, isWK: false },
        ];
  const displayB =
    squads.teamBPlayers.length > 0
      ? squads.teamBPlayers
      : [{ id: 'b1', name: matchState.bowler.name, role: 'Bowler', isCaptain: false, isWK: false }];

  const sides = [
    {
      key: 'A',
      name: squads.teamAName,
      short: squads.teamAShort,
      logo: squads.teamALogo,
      players: displayA,
      palette: batPalette,
      animClass: 'bc-squad-wing-left',
    },
    {
      key: 'B',
      name: squads.teamBName,
      short: squads.teamBShort,
      logo: squads.teamBLogo,
      players: displayB,
      palette: bowlPalette,
      animClass: 'bc-squad-wing-right',
    },
  ].filter((_, idx) => {
    if (focusMode === 'batting') return idx === 0;
    if (focusMode === 'bowling') return idx === 1;
    return true;
  });

  return (
    <div
      className="pointer-events-none select-none mx-auto w-[96vw] max-w-[1040px] flex flex-col gap-2"
      style={{ opacity }}
      role="status"
      aria-label={`Playing XI Squad: ${squads.teamAName} vs ${squads.teamBName}`}
    >
      {/* Slim Transparent Header */}
      <div
        className="flex items-center justify-between px-4 sm:px-5 py-1.5 rounded-full backdrop-blur-md"
        style={{
          background: 'linear-gradient(90deg, rgba(10,18,36,0.42), rgba(24,38,70,0.34), rgba(10,18,36,0.42))',
          border: '1px solid rgba(255,255,255,0.34)',
          boxShadow: '0 8px 24px rgba(0,0,0,0.28)',
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          {competitionLogo && (
            <img
              src={competitionLogo}
              alt={competitionLabel || 'Tournament'}
              className="w-4 h-4 rounded object-cover border border-white/40 shrink-0"
            />
          )}
          <span
            className="text-[10px] font-black uppercase tracking-[0.26em] text-cyan-200 truncate"
            style={{ textShadow }}
          >
            PLAYING XI · {competitionLabel || 'OFFICIAL SQUADS'}
          </span>
        </div>
        <span
          className="text-[10px] font-mono font-black text-amber-300 uppercase shrink-0"
          style={{ textShadow }}
        >
          {matchState.format}
        </span>
      </div>

      {/* Separate Translucent Team Squad Wings (gap reveals live video between them!) */}
      <div className={`grid ${sides.length === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'} gap-2.5 sm:gap-3.5`}>
        {sides.map((side) => (
          <div
            key={side.key}
            className={`${side.animClass} rounded-2xl overflow-hidden backdrop-blur-md`}
            style={{
              background: `linear-gradient(155deg, ${side.palette.primary}38 0%, rgba(8,16,34,0.36) 65%, rgba(0,0,0,0.3) 100%)`,
              border: `1.5px solid ${side.palette.accent}A8`,
              boxShadow: `0 16px 40px rgba(0,0,0,0.32), 0 0 22px ${side.palette.primary}44, inset 0 1px 0 rgba(255,255,255,0.34)`,
            }}
          >
            {/* Team Header */}
            <div
              className="flex items-center justify-between gap-2.5 px-3.5 py-2 border-b"
              style={{
                borderColor: 'rgba(255,255,255,0.22)',
                background: `linear-gradient(90deg, ${side.palette.primary}55, transparent)`,
              }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {side.logo ? (
                  <img
                    src={side.logo}
                    alt={side.short}
                    className="w-7 h-7 object-contain shrink-0"
                    style={{ filter: `drop-shadow(0 0 8px ${side.palette.accent}88)` }}
                  />
                ) : (
                  <span
                    className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase text-white shrink-0"
                    style={{
                      background: `${side.palette.primary}99`,
                      border: `1px solid ${side.palette.accent}`,
                      textShadow,
                    }}
                  >
                    {side.short}
                  </span>
                )}
                <span
                  className="text-xs sm:text-sm font-black uppercase tracking-wide text-white truncate"
                  style={{ textShadow }}
                >
                  {side.name}
                </span>
              </div>
              <span
                className="text-[9px] font-black uppercase tracking-[0.2em] shrink-0"
                style={{ color: side.palette.accent, textShadow }}
              >
                {side.players.length} XI
              </span>
            </div>

            {/* Staggered Player List */}
            <div className="p-2.5 sm:p-3 grid grid-cols-2 gap-x-2.5 gap-y-1">
              {side.players.slice(0, 11).map((p, idx) => (
                <div
                  key={`${p.id}_${idx}`}
                  className="bc-player-row-in flex items-center justify-between gap-1 px-2 py-1 rounded-lg min-w-0"
                  style={{
                    animationDelay: `${0.08 + idx * 0.035}s`,
                    background: 'rgba(255,255,255,0.08)',
                    border: '1px solid rgba(255,255,255,0.14)',
                  }}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="text-[10px] font-mono font-black w-4 text-center shrink-0 tabular-nums"
                      style={{ color: side.palette.accent, textShadow }}
                    >
                      {idx + 1}
                    </span>
                    <span
                      className="text-[10px] sm:text-[11px] font-bold text-white truncate"
                      style={{ textShadow }}
                    >
                      {p.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    {p.isCaptain && (
                      <span className="px-1 rounded text-[8px] font-black bg-amber-400 text-slate-950 leading-tight">
                        C
                      </span>
                    )}
                    {p.isWK && (
                      <span className="px-1 rounded text-[8px] font-black bg-cyan-300 text-slate-950 leading-tight">
                        WK
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
