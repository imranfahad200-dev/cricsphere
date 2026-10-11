import React, { useState } from 'react';
import {
  BroadcastMatchState,
  BroadcastTemplateConfig,
  BroadcastActiveGraphic,
  BroadcastSponsor,
  BroadcastGraphicType,
} from '../../../types';
import { getCricSphereTheme, CricSphereThemeStyle } from '../../../services/cricsphereBroadcastRegistry';
import {
  resolvePlayerBroadcastImage,
  CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE,
} from '../../../services/broadcastPlayerResolver';
import { CurrentOverDisplay } from './CurrentOverDisplay';
import {
  Flame,
  Zap,
  Award,
  Trophy,
  Target,
  Sparkles,
  Shield,
  Clock,
  Users,
  Coffee,
  CloudRain,
  AlertCircle,
  TrendingUp,
  Star,
  CheckCircle,
} from 'lucide-react';

interface EventGraphicProps {
  type: BroadcastGraphicType;
  matchState: BroadcastMatchState;
  activeGraphic?: BroadcastActiveGraphic | null;
  template: BroadcastTemplateConfig;
  sponsor?: BroadcastSponsor | null;
}

export const CricSphereEventGraphic: React.FC<EventGraphicProps> = ({
  type,
  matchState,
  activeGraphic,
  template,
  sponsor,
}) => {
  const themeKey = template.family || 'cricsphere_modern';
  const theme: CricSphereThemeStyle = getCricSphereTheme(themeKey);

  const {
    runs,
    wickets,
    overs,
    battingTeamName,
    bowlingTeamName,
    battingTeamShort,
    bowlingTeamShort,
    battingTeamLogo,
    bowlingTeamLogo,
    striker,
    nonStriker,
    bowler,
    target,
    runsRequired,
    ballsRemaining,
    currentOverBalls = [],
  } = matchState;

  const data = activeGraphic?.data || {};

  // Resolve Player Photo with fallback
  const targetPlayerId =
    data.dismissedBatterId || data.playerId || data.batterId || data.bowlerId || striker.id;
  const targetPlayerName =
    data.dismissedBatter || data.playerName || data.batterName || data.bowlerName || striker.name;

  const [playerPhotoSrc, setPlayerPhotoSrc] = useState<string>(() =>
    resolvePlayerBroadcastImage(targetPlayerId, {
      photoUrl: data.dismissedBatterPhoto || data.playerPhoto || data.photoUrl || data.batterPhoto || data.bowlerPhoto,
      name: targetPlayerName,
    })
  );

  // Bowler Photo if distinct
  const bowlerPlayerId = data.bowlerId || bowler.id;
  const bowlerPlayerName = data.bowlerName || bowler.name;
  const [bowlerPhotoSrc, setBowlerPhotoSrc] = useState<string>(() =>
    resolvePlayerBroadcastImage(bowlerPlayerId, {
      photoUrl: data.bowlerPhoto,
      name: bowlerPlayerName,
    })
  );

  // -------------------------------------------------------------------------
  // 1. BOUNDARIES: FOUR, SIX, STREAKS & SPONSORED BOUNDARIES
  // -------------------------------------------------------------------------
  if (
    type === 'FOUR' ||
    type === 'BOUNDARY_FOUR' ||
    type === 'SPONSORED_FOUR' ||
    type === 'SIX' ||
    type === 'BOUNDARY_SIX' ||
    type === 'SPONSORED_SIX' ||
    type === 'THREE_SIXES_STREAK' ||
    type === 'FIVE_SIXES_STREAK' ||
    type === 'SIX_SIXES_STREAK'
  ) {
    const isSix =
      type === 'SIX' ||
      type === 'BOUNDARY_SIX' ||
      type === 'SPONSORED_SIX' ||
      type.includes('SIXES');

    const streakCount =
      type === 'SIX_SIXES_STREAK' ? 6 : type === 'FIVE_SIXES_STREAK' ? 5 : type === 'THREE_SIXES_STREAK' ? 3 : 0;

    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none animate-in fade-in zoom-in-95 duration-200">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[380px] sm:w-[460px]`}
        >
          {/* TOP IMPACT BANNER */}
          <div
            className={`px-5 py-2.5 flex items-center justify-between text-white border-b ${
              isSix
                ? 'bg-gradient-to-r from-amber-600 via-yellow-500 to-amber-600 border-amber-400/50'
                : 'bg-gradient-to-r from-sky-600 via-blue-500 to-sky-600 border-sky-400/50'
            }`}
          >
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-white animate-bounce" />
              <span className="text-xl sm:text-2xl font-black uppercase tracking-widest text-slate-950">
                {streakCount > 0 ? `${streakCount} SIXES IN A ROW!` : isSix ? 'MAXIMUM SIX!' : 'BOUNDARY FOUR!'}
              </span>
            </div>
            <div className="text-right font-mono text-sm font-black text-slate-950">
              {runs}/{wickets} <span className="text-[10px] font-normal">({overs} ov)</span>
            </div>
          </div>

          {/* BATTER CARD DETAILS */}
          <div className="p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-slate-900 border-2 border-white/30 shrink-0">
                <img
                  src={playerPhotoSrc}
                  alt={targetPlayerName}
                  onError={() => setPlayerPhotoSrc(CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE)}
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="leading-tight">
                <div className="text-xs uppercase font-extrabold tracking-wider text-slate-400">
                  {battingTeamShort || battingTeamName}
                </div>
                <div className="text-base font-black text-white truncate max-w-[170px]">
                  {targetPlayerName}
                </div>
                <div className="text-[11px] font-mono text-amber-300 font-bold mt-0.5">
                  {striker.runs}* <span className="text-slate-400 text-[10px]">({striker.balls}b • {striker.fours}×4 {striker.sixes}×6)</span>
                </div>
              </div>
            </div>

            {/* SPONSOR OR STRIKE-RATE BADGE */}
            {sponsor ? (
              <div className="text-right pl-3 border-l border-white/15">
                <div className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">POWERED BY</div>
                {sponsor.logo ? (
                  <img src={sponsor.logo} alt="" className="h-6 max-w-[85px] object-contain ml-auto mt-0.5" />
                ) : (
                  <div className="text-xs font-black text-amber-300 uppercase">{sponsor.name}</div>
                )}
              </div>
            ) : (
              <div className="text-right font-mono pl-3 border-l border-white/15">
                <div className="text-[9px] uppercase tracking-wider text-slate-400">STRIKE RATE</div>
                <div className="text-sm font-black text-cyan-300">
                  {striker.balls > 0 ? ((striker.runs / striker.balls) * 100).toFixed(1) : '0.0'}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 2. WICKETS & DISMISSALS: WICKET, OUT, CAUGHT, BOWLED, LBW, STUMPED, RUN OUT, HAT-TRICK
  // -------------------------------------------------------------------------
  if (
    type === 'WICKET' ||
    type === 'OUT' ||
    type === 'WICKET_BOWLED' ||
    type === 'WICKET_CAUGHT' ||
    type === 'WICKET_LBW' ||
    type === 'WICKET_STUMPED' ||
    type === 'WICKET_RUN_OUT' ||
    type === 'CATCH_CELEBRATION' ||
    type === 'DIRECT_HIT' ||
    type === 'HAT_TRICK' ||
    type === 'SPONSORED_WICKET'
  ) {
    const dismissalType =
      type === 'WICKET_BOWLED'
        ? 'BOWLED'
        : type === 'WICKET_CAUGHT'
        ? 'CAUGHT'
        : type === 'WICKET_LBW'
        ? 'LBW'
        : type === 'WICKET_STUMPED'
        ? 'STUMPED'
        : type === 'WICKET_RUN_OUT'
        ? 'RUN OUT'
        : type === 'HAT_TRICK'
        ? 'HAT-TRICK'
        : data.dismissalType || 'OUT';

    const fielderName = data.fielderName;

    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none animate-in fade-in zoom-in-95 duration-200">
        <div
          className={`${theme.cardBg} border-2 border-rose-500/80 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[390px] sm:w-[500px]`}
        >
          {/* HEADER ALERT BANNER */}
          <div className="bg-gradient-to-r from-rose-700 via-rose-600 to-rose-700 px-5 py-2.5 flex items-center justify-between text-white border-b border-rose-400/40">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-amber-300 animate-bounce" />
              <span className="text-xl sm:text-2xl font-black uppercase tracking-widest">
                {type === 'HAT_TRICK' ? 'HAT-TRICK!' : `WICKET #${wickets || ''}!`}
              </span>
            </div>
            <div className="text-right font-mono text-sm font-black text-rose-100">
              {runs}/{wickets} <span className="text-[10px] font-normal opacity-80">({overs} ov)</span>
            </div>
          </div>

          {/* DISMISSAL BODY */}
          <div className="p-4 space-y-3">
            <div className="flex items-center gap-3.5">
              {/* DISMISSED BATTER IMAGE */}
              <div className="relative w-16 h-16 rounded-2xl overflow-hidden bg-slate-900 border-2 border-rose-500 shadow-md shrink-0">
                <img
                  src={playerPhotoSrc}
                  alt={targetPlayerName}
                  onError={() => setPlayerPhotoSrc(CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE)}
                  className="w-full h-full object-cover object-top"
                />
                <span className="absolute bottom-0 inset-x-0 bg-rose-600 text-[8px] font-black uppercase text-center py-0.5">
                  {dismissalType}
                </span>
              </div>

              {/* BATTER DISMISSAL TEXT */}
              <div className="flex-1 min-w-0">
                <div className="text-[10px] uppercase font-bold tracking-wider text-rose-400">
                  {battingTeamShort || battingTeamName}
                </div>
                <div className="text-lg font-black text-white truncate">{targetPlayerName}</div>
                <div className="text-xs text-slate-300 font-mono mt-0.5">
                  {data.runs !== undefined ? data.runs : striker.runs} runs ({data.balls !== undefined ? data.balls : striker.balls}b)
                </div>
              </div>

              {/* BOWLER THUMBNAIL */}
              <div className="flex items-center gap-2 pl-3 border-l border-white/15 shrink-0 text-right">
                <div className="leading-tight">
                  <div className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">BOWLED BY</div>
                  <div className="text-xs font-bold text-cyan-300 max-w-[100px] truncate">{bowlerPlayerName}</div>
                  <div className="text-[10px] font-mono text-slate-300 font-semibold mt-0.5">
                    {bowler.wickets}/{bowler.runs}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-900 border border-cyan-500/50 shrink-0">
                  <img
                    src={bowlerPhotoSrc}
                    alt={bowlerPlayerName}
                    onError={() => setBowlerPhotoSrc(CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE)}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              </div>
            </div>

            {/* DETAILS SUB-LINE */}
            {fielderName && (
              <div className="px-3 py-1.5 rounded-lg bg-black/40 border border-white/10 text-xs flex items-center justify-between text-slate-300">
                <span>Catch: <strong className="text-white">{fielderName}</strong></span>
                <span className="text-[10px] uppercase text-slate-400 font-bold">{bowlingTeamName}</span>
              </div>
            )}
          </div>

          {/* SPONSOR FOOTER */}
          {sponsor && (
            <div className="px-4 py-1.5 bg-black/60 border-t border-white/10 flex items-center justify-between text-[10px]">
              <span className="text-slate-400 uppercase font-bold">Wicket Partner</span>
              {sponsor.logo ? (
                <img src={sponsor.logo} alt="" className="h-4 max-w-[70px] object-contain" />
              ) : (
                <span className="font-bold text-amber-300">{sponsor.name}</span>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 3. MILESTONES: 25, 50 (Half Century), 75, 100 (Century), 150, 200, 5/10 WICKETS
  // -------------------------------------------------------------------------
  if (
    type === 'BATTER_25' ||
    type === 'BATTER_50' ||
    type === 'HALF_CENTURY' ||
    type === 'FIFTY' ||
    type === 'BATTER_75' ||
    type === 'BATTER_100' ||
    type === 'CENTURY' ||
    type === 'BATTER_150' ||
    type === 'BATTER_200' ||
    type === 'DOUBLE_CENTURY' ||
    type === 'BATTER_250_PLUS' ||
    type === 'BOWLER_5_WICKETS' ||
    type === 'FIVE_WICKETS' ||
    type === 'BOWLER_10_WICKETS' ||
    type === 'MILESTONE'
  ) {
    const isWicketMilestone = type.includes('WICKETS');
    const milestoneTitle = isWicketMilestone
      ? type.includes('10')
        ? '10 WICKETS HAUL!'
        : '5 WICKETS INNINGS HAUL!'
      : type === 'BATTER_200' || type === 'DOUBLE_CENTURY'
      ? 'DOUBLE CENTURY (200)!'
      : type === 'BATTER_150'
      ? '150 RUNS MILESTONE!'
      : type === 'BATTER_100' || type === 'CENTURY'
      ? 'CENTURY (100 RUNS)!'
      : type === 'BATTER_75'
      ? '75 RUNS MILESTONE!'
      : type === 'BATTER_25'
      ? '25 RUNS SOLID START!'
      : 'HALF CENTURY (50 RUNS)!';

    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none animate-in fade-in zoom-in-95 duration-200">
        <div
          className={`${theme.cardBg} border-2 border-amber-400/80 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[390px] sm:w-[480px]`}
        >
          {/* HEADER GOLD ACCENT */}
          <div className="bg-gradient-to-r from-amber-600 via-yellow-500 to-amber-600 px-5 py-2.5 flex items-center justify-between text-slate-950 font-black border-b border-amber-300">
            <div className="flex items-center gap-2 text-lg sm:text-xl uppercase tracking-widest">
              <Trophy className="w-5 h-5 text-slate-950 animate-bounce" />
              <span>{milestoneTitle}</span>
            </div>
            <div className="text-xs font-mono font-bold">
              {battingTeamShort || battingTeamName}
            </div>
          </div>

          {/* HERO PLAYER PRESENTATION */}
          <div className="p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="relative w-16 h-16 rounded-2xl overflow-hidden bg-slate-900 border-2 border-amber-400 shadow-md shrink-0">
                <img
                  src={playerPhotoSrc}
                  alt={targetPlayerName}
                  onError={() => setPlayerPhotoSrc(CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE)}
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="leading-tight">
                <div className="text-lg font-black text-white truncate max-w-[190px]">
                  {targetPlayerName}
                </div>
                {isWicketMilestone ? (
                  <div className="text-sm font-mono font-black text-rose-400 mt-1">
                    {bowler.wickets} Wickets • {bowler.overs} ov • Econ: {bowler.economy}
                  </div>
                ) : (
                  <div className="text-sm font-mono font-black text-amber-300 mt-1">
                    {striker.runs}* ({striker.balls}b) • {striker.fours}×4 {striker.sixes}×6
                  </div>
                )}
              </div>
            </div>

            {/* PERFORMANCE METRIC */}
            <div className="text-right font-mono pl-3 border-l border-white/15 shrink-0">
              <div className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">
                {isWicketMilestone ? 'SPELL' : 'STRIKE RATE'}
              </div>
              <div className="text-base font-black text-amber-300">
                {isWicketMilestone
                  ? `${bowler.wickets}/${bowler.runs}`
                  : striker.balls > 0
                  ? ((striker.runs / striker.balls) * 100).toFixed(1)
                  : '0.0'}
              </div>
            </div>
          </div>

          {/* SPONSOR OR MATCH CITATION */}
          {sponsor && (
            <div className="px-4 py-1.5 bg-black/60 border-t border-white/10 flex items-center justify-between text-[10px]">
              <span className="text-slate-400 uppercase font-bold">Milestone Partner</span>
              {sponsor.logo ? (
                <img src={sponsor.logo} alt="" className="h-4 max-w-[75px] object-contain" />
              ) : (
                <span className="font-bold text-amber-300">{sponsor.name}</span>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 4. PARTNERSHIP MILESTONES: 25, 50, 100, 150+, NEW & HIGHEST
  // -------------------------------------------------------------------------
  if (
    type === 'NEW_PARTNERSHIP' ||
    type === 'PARTNERSHIP_25' ||
    type === 'PARTNERSHIP_50' ||
    type === 'PARTNERSHIP_100' ||
    type === 'PARTNERSHIP_150_PLUS' ||
    type === 'HIGHEST_PARTNERSHIP' ||
    type === 'PARTNERSHIP_ENDED' ||
    type === 'CURRENT_PARTNERSHIP' ||
    type === 'PARTNERSHIP' ||
    type === 'SPONSORED_PARTNERSHIP'
  ) {
    const partRuns = matchState.partnershipRuns || 50;
    const partBalls = matchState.partnershipBalls || 34;

    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none animate-in fade-in zoom-in-95 duration-200">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[390px] sm:w-[480px]`}
        >
          {/* BANNER HEADER */}
          <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-indigo-900 px-5 py-2.5 flex items-center justify-between border-b border-indigo-400/40">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-300" />
              <span className="text-base sm:text-lg font-black uppercase tracking-wider">
                {type === 'PARTNERSHIP_100' ? '100 RUNS PARTNERSHIP!' : type === 'PARTNERSHIP_50' ? '50 RUNS PARTNERSHIP!' : 'PARTNERSHIP STAND'}
              </span>
            </div>
            <div className="font-mono text-base font-black text-indigo-200">
              {partRuns} <span className="text-xs font-normal text-slate-300">({partBalls}b)</span>
            </div>
          </div>

          {/* DUAL BATTERS BODY */}
          <div className="p-3.5 grid grid-cols-2 gap-3 text-xs font-mono">
            <div className="bg-white/5 rounded-xl p-2.5 border border-white/10 flex items-center gap-2">
              <div className="leading-tight truncate">
                <div className="text-[10px] text-amber-400 font-bold uppercase tracking-wider">Striker</div>
                <div className="font-bold text-white text-xs truncate">{striker.name}</div>
                <div className="text-sm font-black text-amber-300 mt-1">
                  {striker.runs} <span className="text-[10px] font-normal text-slate-400">({striker.balls}b)</span>
                </div>
              </div>
            </div>

            <div className="bg-white/5 rounded-xl p-2.5 border border-white/10 flex items-center gap-2">
              <div className="leading-tight truncate">
                <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Non-Striker</div>
                <div className="font-bold text-white text-xs truncate">{nonStriker.name}</div>
                <div className="text-sm font-black text-slate-100 mt-1">
                  {nonStriker.runs} <span className="text-[10px] font-normal text-slate-400">({nonStriker.balls}b)</span>
                </div>
              </div>
            </div>
          </div>

          {/* FOOTER */}
          <div className="px-4 py-1.5 bg-black/60 border-t border-white/10 flex items-center justify-between text-[10px]">
            <span className="text-slate-400">{battingTeamName} • {runs}/{wickets} ({overs} ov)</span>
            {sponsor && (
              <span className="text-amber-300 font-bold">{sponsor.name}</span>
            )}
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 5. OVER EVENTS: OVER SUMMARY, MAIDEN OVER, END OF OVER, POWERPLAY
  // -------------------------------------------------------------------------
  if (
    type === 'OVER_SUMMARY' ||
    type === 'END_OF_OVER' ||
    type === 'OVER_MAIDEN' ||
    type === 'CURRENT_OVER' ||
    type === 'LAST_OVER' ||
    type === 'POWERPLAY_END'
  ) {
    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none animate-in fade-in zoom-in-95 duration-200">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[380px] sm:w-[460px]`}
        >
          {/* HEADER */}
          <div className={`${theme.headerGradient} px-5 py-2.5 flex items-center justify-between border-b border-white/15`}>
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-cyan-300" />
              <span className="text-base sm:text-lg font-black uppercase tracking-wider">
                END OF OVER {overs}
              </span>
            </div>
            <div className="font-mono text-base font-black text-white">
              {runs}/{wickets}
            </div>
          </div>

          {/* BALLS OF OVER */}
          <div className="p-3.5 space-y-3">
            <div className="flex items-center justify-between bg-black/40 px-3 py-2 rounded-xl border border-white/10">
              <span className="text-[11px] font-bold text-slate-400 uppercase">This Over:</span>
              <CurrentOverDisplay balls={currentOverBalls} stylePreset="broadcast_capsules" maxBalls={6} />
            </div>

            <div className="flex items-center justify-between text-xs font-mono px-1">
              <div>
                <span className="text-slate-400 text-[10px] block uppercase">Bowler</span>
                <strong className="text-white text-xs">{bowler.name}</strong>{' '}
                <span className="text-rose-300">({bowler.wickets}/{bowler.runs})</span>
              </div>
              <div className="text-right">
                <span className="text-slate-400 text-[10px] block uppercase">Run Rate</span>
                <strong className="text-cyan-300 text-xs">CRR: {matchState.currentRunRate}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 6. INNINGS TRANSITIONS: INNINGS BREAK, TARGET SET, CHASE BEGINS
  // -------------------------------------------------------------------------
  if (
    type === 'INNINGS_BREAK' ||
    type === 'TARGET_SET' ||
    type === 'TARGET' ||
    type === 'CHASE_BEGINS' ||
    type === 'INNINGS_START' ||
    type === 'INNINGS_COMPLETE'
  ) {
    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none animate-in fade-in zoom-in-95 duration-200">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[390px] sm:w-[480px]`}
        >
          <div className="bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 px-5 py-2.5 flex items-center justify-between text-slate-950 font-black border-b border-amber-300">
            <div className="flex items-center gap-2 text-base sm:text-lg uppercase tracking-widest">
              <Target className="w-5 h-5 text-slate-950" />
              <span>{type === 'INNINGS_BREAK' ? 'INNINGS BREAK' : 'TARGET SET'}</span>
            </div>
            <div className="font-mono text-sm font-bold">{battingTeamName}</div>
          </div>

          <div className="p-4 text-center space-y-2">
            <div className="text-xs uppercase text-slate-400 tracking-wider font-bold">Target for {bowlingTeamName}</div>
            <div className="text-5xl font-black font-mono text-amber-300 drop-shadow">
              {target || (runs + 1)} <span className="text-lg font-normal text-slate-300 font-sans">runs</span>
            </div>
            <div className="text-xs text-slate-300 font-mono">
              Required in {matchState.totalOvers || 20} overs • RRR: {matchState.requiredRunRate || (((target || runs + 1) / (matchState.totalOvers || 20)).toFixed(2))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 7A. PLAYER OF THE MATCH (Dedicated Grand Award Card)
  // -------------------------------------------------------------------------
  if (type === 'PLAYER_OF_MATCH') {
    const potmName = data.playerName || data.batterName || data.bowlerName || striker.name;
    const potmPhoto = data.playerPhoto || playerPhotoSrc;
    const potmRole = data.playerRole || 'All-Round Masterclass';
    const potmBatting = data.battingStats || `${striker.runs} (${striker.balls}b, ${striker.fours}×4, ${striker.sixes}×6)`;
    const potmBowling = data.bowlingStats || (bowler.wickets > 0 ? `${bowler.wickets}/${bowler.runs} (${bowler.overs} ov)` : undefined);

    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none anim-fade-zoom">
        <div
          className={`${theme.cardBg} border-2 border-amber-400 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[420px] sm:w-[520px]`}
        >
          <div className="bg-gradient-to-r from-amber-600 via-yellow-500 to-amber-600 px-5 py-2.5 flex items-center justify-between text-slate-950 font-black border-b border-amber-300">
            <div className="flex items-center gap-2 text-base sm:text-lg uppercase tracking-widest">
              <Star className="w-5 h-5 text-slate-950 fill-slate-950 animate-bounce" />
              <span>PLAYER OF THE MATCH</span>
            </div>
            <span className="text-xs font-mono font-bold bg-slate-950/20 px-2 py-0.5 rounded">
              OFFICIAL AWARD
            </span>
          </div>

          <div className="p-4 flex items-center gap-4">
            <div className="relative w-20 h-20 rounded-2xl overflow-hidden bg-slate-900 border-2 border-amber-400 shadow-xl shrink-0">
              <img
                src={potmPhoto}
                alt={potmName}
                onError={() => setPlayerPhotoSrc(CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE)}
                className="w-full h-full object-cover object-top"
              />
              <span className="absolute bottom-0 inset-x-0 bg-amber-500 text-[8px] font-black uppercase text-center py-0.5 text-slate-950">
                MVP
              </span>
            </div>

            <div className="flex-1 min-w-0">
              <div className="text-[10px] uppercase font-bold text-amber-300 tracking-wider">
                {potmRole}
              </div>
              <div className="text-xl font-black text-white truncate">{potmName}</div>
              <div className="text-xs font-mono text-slate-200 mt-1 flex flex-col gap-0.5">
                <span className="text-amber-300 font-bold">🏏 Bat: {potmBatting}</span>
                {potmBowling && <span className="text-cyan-300 font-bold">⚡ Bowl: {potmBowling}</span>}
              </div>
            </div>

            {sponsor && (
              <div className="text-right pl-3 border-l border-white/15 shrink-0">
                <div className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">PRESENTED BY</div>
                {sponsor.logo ? (
                  <img src={sponsor.logo} alt="" className="h-6 max-w-[80px] object-contain ml-auto mt-0.5" />
                ) : (
                  <span className="text-xs font-black text-amber-300">{sponsor.name}</span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 7B. MATCH RESULT: MATCH WON, MATCH LOST, TIE, FINAL RESULT
  // -------------------------------------------------------------------------
  if (
    type === 'MATCH_RESULT' ||
    type === 'MATCH_SUMMARY' ||
    type === 'MATCH_WON' ||
    type === 'MATCH_LOST' ||
    type === 'MATCH_TIE' ||
    type === 'FINAL_RESULT'
  ) {
    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none anim-fade-zoom">
        <div
          className={`${theme.cardBg} border-2 border-emerald-500/80 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[390px] sm:w-[500px]`}
        >
          <div className="bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-600 px-5 py-2.5 flex items-center justify-between text-slate-950 font-black border-b border-emerald-300">
            <div className="flex items-center gap-2 text-base sm:text-lg uppercase tracking-widest">
              <Trophy className="w-5 h-5 text-slate-950 animate-bounce" />
              <span>OFFICIAL MATCH RESULT</span>
            </div>
            <span className="text-xs font-mono">{matchState.format || 'T20'}</span>
          </div>

          <div className="p-4 space-y-3">
            <div className="text-center">
              <div className="text-lg sm:text-xl font-black text-emerald-300">
                {matchState.statusNote || `${matchState.battingTeamName} won the match!`}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-black/40 p-2.5 rounded-xl border border-white/10">
              <div>
                <span className="text-[10px] text-slate-400 block uppercase font-bold">{matchState.homeTeam}</span>
                <strong className="text-white text-sm">{runs}/{wickets}</strong> ({overs} ov)
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 block uppercase font-bold">{matchState.awayTeam}</span>
                <strong className="text-white text-sm">{target ? `${target - 1}` : 'Score'}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 7C. RAIN INTERRUPTION / WEATHER DELAY
  // -------------------------------------------------------------------------
  if (type === 'RAIN_INTERRUPTION' || (type as string) === 'RAIN_DELAY') {
    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none anim-slide-up">
        <div
          className={`${theme.cardBg} border-2 border-sky-400/80 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[390px] sm:w-[480px]`}
        >
          <div className="bg-gradient-to-r from-sky-700 via-blue-600 to-sky-700 px-5 py-2.5 flex items-center justify-between text-white font-black border-b border-sky-300">
            <div className="flex items-center gap-2 text-base sm:text-lg uppercase tracking-widest">
              <CloudRain className="w-5 h-5 text-sky-200 animate-pulse" />
              <span>MATCH INTERRUPTED — WEATHER</span>
            </div>
            <span className="text-xs font-mono bg-white/20 px-2 py-0.5 rounded">DELAY</span>
          </div>

          <div className="p-4 text-center space-y-1.5">
            <div className="text-base font-bold text-sky-200">Play suspended due to rain</div>
            <div className="text-xs font-mono text-slate-300">
              Current score: <strong className="text-white">{battingTeamName} {runs}/{wickets}</strong> ({overs} ov)
            </div>
            <div className="text-[11px] font-mono text-amber-300 pt-1">
              {target ? `DLS / Revised Target Evaluation In Progress` : `Match Officials monitoring conditions`}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 7D. SUPER OVER (Shootout / Tie-Breaker)
  // -------------------------------------------------------------------------
  if (type === 'SUPER_OVER' || (type as string) === 'SUPER_OVER_RESULT') {
    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none anim-impact-slam">
        <div
          className={`${theme.cardBg} border-2 border-rose-500 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[390px] sm:w-[480px]`}
        >
          <div className="bg-gradient-to-r from-rose-700 via-red-600 to-rose-700 px-5 py-2.5 flex items-center justify-between text-white font-black border-b border-rose-400">
            <div className="flex items-center gap-2 text-base sm:text-lg uppercase tracking-widest">
              <Flame className="w-5 h-5 text-amber-300 animate-bounce" />
              <span>SUPER OVER ELIMINATOR!</span>
            </div>
            <span className="text-xs font-mono bg-black/40 px-2 py-0.5 rounded text-amber-300">TIE-BREAKER</span>
          </div>

          <div className="p-4 text-center space-y-2">
            <div className="text-sm font-bold text-slate-200 uppercase">Match Tied After Regulation Overs</div>
            <div className="text-2xl font-black text-rose-300 font-mono">1 OVER PER SIDE SHOOTOUT</div>
            <div className="text-xs font-mono text-slate-300">
              3 Batters Nominated • Maximum 2 Wickets
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 8A. EXTRAS: WIDE & NO-BALL BROADCAST CARDS
  // -------------------------------------------------------------------------
  if (type === 'WIDE' || (type as string) === 'WIDE_BALL') {
    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none anim-slide-up">
        <div
          className={`${theme.cardBg} border-2 border-amber-400/90 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans px-6 py-3 flex items-center gap-4 min-w-[340px]`}
        >
          <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-400 flex items-center justify-center font-black text-amber-300 text-sm">
            W
          </div>
          <div>
            <div className="text-lg font-black uppercase text-amber-300 tracking-wider flex items-center gap-2">
              <span>WIDE BALL (+1 EXTRA)</span>
            </div>
            <div className="text-xs text-slate-300 font-mono">
              Bowled by {data.bowlerName || bowler.name} • {runs}/{wickets} ({overs} ov)
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'NO_BALL' || (type as string) === 'NOBALL') {
    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none anim-impact-slam">
        <div
          className={`${theme.cardBg} border-2 border-purple-500/90 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans px-6 py-3 flex items-center gap-4 min-w-[360px]`}
        >
          <div className="w-9 h-9 rounded-xl bg-purple-500/20 border border-purple-400 flex items-center justify-center font-black text-purple-300 text-sm">
            NB
          </div>
          <div>
            <div className="text-lg font-black uppercase text-purple-300 tracking-wider flex items-center gap-2">
              <span>NO BALL (+1 EXTRA)</span>
              <span className="text-[10px] font-black uppercase bg-emerald-500 text-slate-950 px-2 py-0.5 rounded animate-pulse">
                FREE HIT NEXT
              </span>
            </div>
            <div className="text-xs text-slate-300 font-mono">
              Bowled by {data.bowlerName || bowler.name} • Free Hit incoming!
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 8B. DOT BALL, FREE HIT & MAIDEN OVER SPECIALS
  // -------------------------------------------------------------------------
  const isDotOrSpecial =
    (type as string) === 'DOT_BALL' ||
    (type as string) === 'FREE_HIT' ||
    (type as string) === 'MAIDEN_OVER' ||
    (type as string) === 'OVER_MAIDEN';

  if (isDotOrSpecial) {
    const isFreeHit = (type as string) === 'FREE_HIT';
    const isMaiden = (type as string) === 'MAIDEN_OVER' || (type as string) === 'OVER_MAIDEN';

    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none anim-slide-up">
        <div
          className={`${theme.cardBg} ${
            isFreeHit
              ? 'border-2 border-emerald-400'
              : isMaiden
              ? 'border-2 border-cyan-400'
              : `${theme.cardBorder} border-2`
          } ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans px-6 py-3 flex items-center gap-3.5`}
        >
          {isFreeHit ? (
            <Zap className="w-8 h-8 text-emerald-400 animate-pulse" />
          ) : isMaiden ? (
            <Shield className="w-8 h-8 text-cyan-400 animate-bounce" />
          ) : (
            <div className="w-6 h-6 rounded-full bg-slate-600/60 border border-slate-400 flex items-center justify-center font-bold text-xs text-white">
              •
            </div>
          )}

          <div>
            <div className="text-xl font-black uppercase text-white tracking-widest flex items-center gap-2">
              <span>{isFreeHit ? 'FREE HIT DELIVERY!' : isMaiden ? 'MAIDEN OVER!' : 'DOT BALL'}</span>
            </div>
            <div className="text-xs text-slate-300 font-mono mt-0.5">
              {isMaiden
                ? `${data.bowlerName || bowler.name} bowled 6 dot balls • 0 runs conceded`
                : isFreeHit
                ? `Batsman cannot be dismissed bowled, caught, or LBW!`
                : `${battingTeamShort || battingTeamName} ${runs}/{wickets} (${overs} ov)`}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 9. LIVE SCORE LOWER-THIRDS (Striker, Non-Striker, Bowler, RRR, Target Equation)
  // -------------------------------------------------------------------------
  const typeStr = type as string;
  const isEquation =
    typeStr === 'REQUIRED_RUN_RATE' ||
    typeStr === 'RUNS_REQUIRED' ||
    typeStr === 'BALLS_REMAINING' ||
    typeStr === 'WICKETS_REMAINING';

  const isPlayerCard =
    typeStr === 'STRIKER_CARD' ||
    typeStr === 'BATTER_STRIKER_CARD' ||
    typeStr === 'BATTER_CARD' ||
    typeStr === 'NON_STRIKER_CARD' ||
    typeStr === 'BATTER_NON_STRIKER_CARD' ||
    typeStr === 'BOWLER_CARD' ||
    typeStr === 'BOWLER_SPELL_CARD';

  if (isEquation || isPlayerCard) {
    const isBowler = typeStr.includes('BOWLER');
    const isStriker = typeStr.includes('STRIKER') || typeStr === 'BATTER_CARD';

    if (isEquation) {
      return (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none animate-in fade-in zoom-in-95 duration-200">
          <div
            className={`${theme.cardBg} border-2 border-amber-400/80 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans px-6 py-3 text-center`}
          >
            <div className="text-[10px] font-black uppercase text-amber-300 tracking-wider">
              MATCH EQUATION & CHASE
            </div>
            <div className="text-2xl font-black font-mono text-white mt-0.5">
              Need {runsRequired !== undefined && runsRequired > 0 ? runsRequired : 36} runs in {ballsRemaining || 24} balls
            </div>
            <div className="text-xs text-slate-300 font-mono mt-1">
              Required Run Rate: <strong className="text-amber-300 font-bold">{matchState.requiredRunRate || '9.00'}</strong> • CRR: {matchState.currentRunRate}
            </div>
          </div>
        </div>
      );
    }

    const cardPlayerName = isBowler ? bowlerPlayerName : isStriker ? striker.name : nonStriker.name;
    const cardPhotoSrc = isBowler ? bowlerPhotoSrc : playerPhotoSrc;

    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none animate-in fade-in zoom-in-95 duration-200">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[380px] sm:w-[460px] p-4 flex items-center justify-between gap-3`}
        >
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-2xl overflow-hidden bg-slate-900 border-2 border-white/20 shrink-0">
              <img
                src={cardPhotoSrc}
                alt={cardPlayerName}
                onError={() => isBowler ? setBowlerPhotoSrc(CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE) : setPlayerPhotoSrc(CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE)}
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-400">
                {isBowler ? `${bowlingTeamShort || bowlingTeamName} • BOWLER` : `${battingTeamShort || battingTeamName} • ${isStriker ? 'STRIKER' : 'NON-STRIKER'}`}
              </div>
              <div className="text-base font-black text-white truncate max-w-[170px]">{cardPlayerName}</div>
              {isBowler ? (
                <div className="text-xs font-mono text-rose-300 font-bold mt-0.5">
                  {bowler.wickets}/{bowler.runs} ({bowler.overs} ov) • Econ: {bowler.economy}
                </div>
              ) : (
                <div className="text-xs font-mono text-amber-300 font-bold mt-0.5">
                  {isStriker ? striker.runs : nonStriker.runs} runs ({isStriker ? striker.balls : nonStriker.balls}b)
                </div>
              )}
            </div>
          </div>

          <div className="text-right font-mono pl-3 border-l border-white/15">
            <div className="text-[9px] text-slate-400 uppercase font-bold">{isBowler ? 'SPELL' : 'S/R'}</div>
            <div className="text-base font-black text-cyan-300">
              {isBowler ? `${bowler.overs} ov` : (striker.balls > 0 ? ((striker.runs / striker.balls) * 100).toFixed(1) : '0.0')}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 10. SPONSOR OVERLAYS & AD LOWER THIRD
  // -------------------------------------------------------------------------
  if (
    type === 'MAIN_SPONSOR' ||
    type === 'CO_SPONSOR' ||
    type === 'MATCH_SPONSOR' ||
    type === 'TEAM_SPONSOR' ||
    type === 'PLAYER_SPONSOR' ||
    type === 'OVER_SPONSOR' ||
    type === 'BOUNDARY_SPONSOR' ||
    type === 'WICKET_SPONSOR' ||
    type === 'TOURNAMENT_SPONSOR' ||
    type === 'AD_LOWER_THIRD'
  ) {
    const sponsorTitle = type.replace(/_/g, ' ');
    const displaySponsorName = sponsor?.name || data.sponsorName || 'CricSphere Global Partner';
    const displaySponsorLogo = sponsor?.logo || data.sponsorLogo;

    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none animate-in fade-in zoom-in-95 duration-200">
        <div
          className={`${theme.cardBg} border-2 border-amber-400/80 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans px-6 py-3 flex items-center justify-between gap-6 min-w-[340px]`}
        >
          <div className="flex items-center gap-3">
            <Award className="w-7 h-7 text-amber-400" />
            <div>
              <div className="text-[10px] font-black uppercase text-amber-300 tracking-wider">
                {sponsorTitle}
              </div>
              <div className="text-lg font-black text-white">{displaySponsorName}</div>
            </div>
          </div>
          {displaySponsorLogo && (
            <img src={displaySponsorLogo} alt="" className="h-8 max-w-[100px] object-contain" />
          )}
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 11. FALLBACK CARD FOR EXTRAS (WIDE, NO BALL)
  // -------------------------------------------------------------------------
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none animate-in fade-in zoom-in-95 duration-200">
      <div
        className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans px-6 py-3 flex items-center gap-3`}
      >
        <AlertCircle className="w-6 h-6 text-amber-400" />
        <div>
          <div className="text-lg font-black uppercase text-white tracking-wide">
            {type.replace(/_/g, ' ')}
          </div>
          <div className="text-xs text-slate-300 font-mono">
            {runs}/{wickets} ({overs} ov)
          </div>
        </div>
      </div>
    </div>
  );
};
