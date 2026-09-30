import React, { useState } from 'react';
import {
  BroadcastMatchState,
  BroadcastTemplateConfig,
  BroadcastActiveGraphic,
  BroadcastSponsor,
  BroadcastGraphicType,
} from '../../../types';
import {
  Flame,
  Zap,
  Award,
  Trophy,
  Target,
  Sparkles,
  TrendingUp,
  Activity,
  AlertTriangle,
  Clock,
  Shield,
  Star,
  Users,
  CheckCircle,
  XCircle,
  HelpCircle,
  Eye,
  Umbrella,
  Volume2,
} from 'lucide-react';
import {
  resolvePlayerBroadcastImage,
  CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE,
} from '../../../services/broadcastPlayerResolver';

interface ExpandedGraphicProps {
  type: BroadcastGraphicType;
  matchState: BroadcastMatchState;
  activeGraphic?: BroadcastActiveGraphic | null;
  template: BroadcastTemplateConfig;
  sponsor?: BroadcastSponsor | null;
}

export const ExpandedBroadcastGraphic: React.FC<ExpandedGraphicProps> = ({
  type,
  matchState,
  activeGraphic,
  template,
  sponsor,
}) => {
  const data = activeGraphic?.data;
  const {
    runs,
    wickets,
    overs,
    totalOvers,
    battingTeamName,
    bowlingTeamName,
    striker,
    bowler,
    target,
    runsRequired,
    ballsRemaining,
    requiredRunRate,
    currentRunRate,
    currentOverBalls,
    competitionName,
    venue,
  } = matchState;

  const fontClass =
    template.typography === 'mono'
      ? 'font-mono'
      : template.typography === 'display' || template.typography === 'headline'
      ? 'font-sans uppercase tracking-tight'
      : 'font-sans';

  const roundedClass =
    template.borderRadius === 'none'
      ? 'rounded-none'
      : template.borderRadius === 'sm'
      ? 'rounded-sm'
      : template.borderRadius === 'lg'
      ? 'rounded-2xl'
      : template.borderRadius === 'full'
      ? 'rounded-3xl'
      : 'rounded-xl';

  // Common Player Image Resolver hook
  const activePlayerName =
    data?.playerName || data?.batterName || data?.bowlerName || striker.name;
  const activePlayerId = data?.playerId || data?.batterId || striker.id;
  const [playerPhotoSrc, setPlayerPhotoSrc] = useState<string>(() =>
    resolvePlayerBroadcastImage(activePlayerId, {
      photoUrl: data?.playerPhoto || data?.photoUrl,
      name: activePlayerName,
    })
  );

  // -------------------------------------------------------------------------
  // 1. BATTER GRAPHIC PACK (11 - 25)
  // -------------------------------------------------------------------------
  if (
    type.startsWith('BATTER_') ||
    type === 'BATTER_STRIKER_CARD' ||
    type === 'BATTER_NON_STRIKER_CARD'
  ) {
    const isFifty = type === 'BATTER_50';
    const isHundred = type === 'BATTER_100' || type === 'BATTER_150' || type === 'BATTER_200';
    const batterRuns = data?.runs !== undefined ? data.runs : striker.runs;
    const batterBalls = data?.balls !== undefined ? data.balls : striker.balls;
    const batterFours = data?.fours !== undefined ? data.fours : striker.fours;
    const batterSixes = data?.sixes !== undefined ? data.sixes : striker.sixes;
    const strikeRate =
      batterBalls > 0 ? ((batterRuns / batterBalls) * 100).toFixed(1) : '0.0';

    let titleLabel = 'BATSMAN INNINGS';
    if (type === 'BATTER_INTRO') titleLabel = 'INCOMING BATSMAN';
    else if (type === 'BATTER_50') titleLabel = 'HALF CENTURY (50)';
    else if (type === 'BATTER_75') titleLabel = '75 RUN MILESTONE';
    else if (type === 'BATTER_100') titleLabel = 'CENTURY (100) — MASTERCLASS';
    else if (type === 'BATTER_150') titleLabel = '150 RUN LANDMARK';
    else if (type === 'BATTER_200') titleLabel = 'DOUBLE CENTURY (200)';
    else if (type === 'BATTER_25') titleLabel = 'QUICKFIRE 25';
    else if (type === 'BATTER_STRIKE_RATE') titleLabel = 'STRIKE RATE SPOTLIGHT';
    else if (type === 'BATTER_BOUNDARY_STATS') titleLabel = 'BOUNDARY ATTACK METRICS';
    else if (type === 'BATTER_CAREER_RECORD') titleLabel = 'CAREER PROFILE';
    else if (type === 'BATTER_TOURNAMENT_STATS') titleLabel = 'TOURNAMENT PERFORMANCE';

    return (
      <div className={`flex flex-col items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200 select-none ${fontClass}`}>
        <div
          className={`w-full max-w-2xl ${roundedClass} border-2 overflow-hidden shadow-2xl backdrop-blur-2xl text-white`}
          style={{
            background: template.backgroundStyle,
            borderColor: template.primaryColor,
          }}
        >
          {/* Header Banner */}
          <div
            className="px-6 py-2.5 flex items-center justify-between border-b"
            style={{
              backgroundColor: `${template.primaryColor}22`,
              borderColor: `${template.primaryColor}40`,
            }}
          >
            <div className="flex items-center gap-2">
              {isHundred ? (
                <Trophy className="w-5 h-5 text-amber-300 animate-bounce" />
              ) : isFifty ? (
                <Award className="w-5 h-5 text-amber-400" />
              ) : (
                <Sparkles className="w-5 h-5" style={{ color: template.accentColor }} />
              )}
              <span className="font-black text-sm tracking-wider uppercase" style={{ color: template.primaryColor }}>
                {titleLabel}
              </span>
            </div>
            <span className="text-xs font-mono text-slate-300">
              {battingTeamName} • {runs}/{wickets} ({overs} ov)
            </span>
          </div>

          {/* Main Card Content */}
          <div className="p-5 flex items-center gap-6">
            {/* Player Headshot */}
            <div
              className="relative w-24 h-24 rounded-xl overflow-hidden border-2 shrink-0 shadow-lg bg-slate-900"
              style={{ borderColor: template.accentColor }}
            >
              <img
                src={playerPhotoSrc}
                alt={activePlayerName}
                referrerPolicy="no-referrer"
                onError={() => setPlayerPhotoSrc(CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE)}
                className="w-full h-full object-cover object-top"
              />
            </div>

            {/* Batter Figures */}
            <div className="flex-1 min-w-0">
              <div className="text-2xl font-black truncate tracking-wide text-white">
                {activePlayerName}
              </div>
              <div className="text-xs text-slate-400 font-semibold mb-3">
                {data?.role || 'Top Order Batter'} • Right Hand Bat
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                  <div className="text-2xl font-black text-white" style={{ color: template.primaryColor }}>
                    {batterRuns}
                  </div>
                  <div className="text-[10px] uppercase text-slate-400 font-bold">Runs</div>
                </div>
                <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                  <div className="text-2xl font-black text-slate-200">{batterBalls}</div>
                  <div className="text-[10px] uppercase text-slate-400 font-bold">Balls</div>
                </div>
                <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                  <div className="text-lg font-black text-emerald-400">{batterFours} × 4</div>
                  <div className="text-xs font-black text-rose-400">{batterSixes} × 6</div>
                </div>
                <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                  <div className="text-xl font-black text-cyan-400">{strikeRate}</div>
                  <div className="text-[10px] uppercase text-slate-400 font-bold">Strike Rate</div>
                </div>
              </div>
            </div>
          </div>

          {/* Sponsor Strip */}
          {sponsor && (
            <div className="px-5 py-1.5 bg-slate-950/80 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
              <span className="text-slate-400 font-medium">{sponsor.tagline || 'Proud Sponsor'}</span>
              <span className="font-bold tracking-wider" style={{ color: sponsor.accentColor || template.primaryColor }}>
                {sponsor.name}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 2. BOWLER GRAPHIC PACK (26 - 35)
  // -------------------------------------------------------------------------
  if (type.startsWith('BOWLER_')) {
    const bowlerOvers = data?.overs !== undefined ? data.overs : bowler.overs;
    const bowlerRuns = data?.runsConceded !== undefined ? data.runsConceded : (bowler.runsConceded ?? bowler.runs);
    const bowlerWickets = data?.wickets !== undefined ? data.wickets : bowler.wickets;
    const bowlerMaidens = data?.maidens !== undefined ? data.maidens : bowler.maidens || 0;
    const bowlerEco =
      bowlerOvers > 0 ? (bowlerRuns / bowlerOvers).toFixed(2) : '0.00';

    let titleLabel = 'BOWLER SPELL';
    if (type === 'BOWLER_INTRO') titleLabel = 'INCOMING BOWLER';
    else if (type === 'BOWLER_FIGURES') titleLabel = 'BOWLING FIGURES';
    else if (type === 'BOWLER_ECONOMY') titleLabel = 'ECONOMY SPOTLIGHT';
    else if (type === 'BOWLER_2_WICKETS') titleLabel = 'DOUBLE STRIKE';
    else if (type === 'BOWLER_3_WICKETS') titleLabel = '3-WICKET HAUL';
    else if (type === 'BOWLER_4_WICKETS') titleLabel = '4-WICKET MASTERCLASS';
    else if (type === 'BOWLER_5_WICKETS') titleLabel = 'FIFER (5-WICKET HAUL)';
    else if (type === 'BOWLER_HAT_TRICK') titleLabel = 'HAT-TRICK HERO';
    else if (type === 'BOWLER_TOURNAMENT_STATS') titleLabel = 'LEADING WICKET TAKER';

    return (
      <div className={`flex flex-col items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200 select-none ${fontClass}`}>
        <div
          className={`w-full max-w-2xl ${roundedClass} border-2 overflow-hidden shadow-2xl backdrop-blur-2xl text-white`}
          style={{
            background: template.backgroundStyle,
            borderColor: template.primaryColor,
          }}
        >
          <div
            className="px-6 py-2.5 flex items-center justify-between border-b"
            style={{
              backgroundColor: `${template.primaryColor}22`,
              borderColor: `${template.primaryColor}40`,
            }}
          >
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-cyan-400" />
              <span className="font-black text-sm tracking-wider uppercase" style={{ color: template.primaryColor }}>
                {titleLabel}
              </span>
            </div>
            <span className="text-xs font-mono text-slate-300">{bowlingTeamName}</span>
          </div>

          <div className="p-5 flex items-center gap-6">
            <div
              className="relative w-24 h-24 rounded-xl overflow-hidden border-2 shrink-0 shadow-lg bg-slate-900"
              style={{ borderColor: template.accentColor }}
            >
              <img
                src={playerPhotoSrc}
                alt={activePlayerName}
                referrerPolicy="no-referrer"
                onError={() => setPlayerPhotoSrc(CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE)}
                className="w-full h-full object-cover object-top"
              />
            </div>

            <div className="flex-1 min-w-0">
              <div className="text-2xl font-black truncate tracking-wide text-white">{bowler.name}</div>
              <div className="text-xs text-slate-400 font-semibold mb-3">
                {data?.bowlingType || 'Fast Medium'} • Right Arm
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                  <div className="text-2xl font-black text-cyan-400">{bowlerOvers}</div>
                  <div className="text-[10px] uppercase text-slate-400 font-bold">Overs</div>
                </div>
                <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                  <div className="text-2xl font-black text-slate-200">{bowlerMaidens}</div>
                  <div className="text-[10px] uppercase text-slate-400 font-bold">Maidens</div>
                </div>
                <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                  <div className="text-2xl font-black text-rose-400">{bowlerRuns}</div>
                  <div className="text-[10px] uppercase text-slate-400 font-bold">Runs</div>
                </div>
                <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                  <div className="text-2xl font-black text-amber-400" style={{ color: template.primaryColor }}>
                    {bowlerWickets}
                  </div>
                  <div className="text-[10px] uppercase text-slate-400 font-bold">Wickets</div>
                </div>
              </div>
            </div>
          </div>

          <div className="px-5 py-2 bg-slate-950/80 border-t border-slate-800/80 flex items-center justify-between text-xs font-mono">
            <span className="text-slate-400">
              Economy: <strong className="text-white">{bowlerEco}</strong> rpo
            </span>
            <span className="text-slate-400">
              Dots: <strong className="text-cyan-300">{data?.dotBalls || '14'}</strong>
            </span>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 3. BOUNDARY PACK WITH PLAYER (38, 39, 40, 41, 45)
  // -------------------------------------------------------------------------
  if (
    type === 'BOUNDARY_FOUR_PLAYER' ||
    type === 'BOUNDARY_SIX_PLAYER' ||
    type === 'BOUNDARY_CONSECUTIVE_FOUR' ||
    type === 'BOUNDARY_CONSECUTIVE_SIX' ||
    type === 'BOUNDARY_MILESTONE'
  ) {
    const isSix = type === 'BOUNDARY_SIX_PLAYER' || type === 'BOUNDARY_CONSECUTIVE_SIX';
    const isConsecutive =
      type === 'BOUNDARY_CONSECUTIVE_FOUR' || type === 'BOUNDARY_CONSECUTIVE_SIX';

    return (
      <div className={`flex flex-col items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200 select-none ${fontClass}`}>
        <div
          className={`w-full max-w-xl ${roundedClass} border-2 overflow-hidden shadow-2xl backdrop-blur-2xl text-white`}
          style={{
            background: isSix
              ? 'linear-gradient(135deg, #1E1B4B 0%, #0F172A 100%)'
              : 'linear-gradient(135deg, #022C22 0%, #0F172A 100%)',
            borderColor: isSix ? '#818CF8' : '#34D399',
          }}
        >
          {/* Header */}
          <div
            className={`px-6 py-3 flex items-center justify-between border-b ${
              isSix
                ? 'bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 text-white border-indigo-400/50'
                : 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 text-white border-emerald-400/50'
            }`}
          >
            <div className="flex items-center gap-2 font-black text-2xl tracking-widest uppercase">
              <Flame className="w-6 h-6 animate-pulse" />
              {isConsecutive
                ? isSix
                  ? 'BACK-TO-BACK SIXES!'
                  : 'BACK-TO-BACK FOURS!'
                : isSix
                ? 'MAXIMUM SIX!'
                : 'BOUNDARY FOUR!'}
            </div>
            <div className="font-mono text-sm font-bold text-slate-100">
              {runs}/{wickets} ({overs} ov)
            </div>
          </div>

          <div className="p-4 flex items-center gap-5">
            <div className="relative w-20 h-20 rounded-xl overflow-hidden border-2 border-white/30 shrink-0 shadow-md bg-slate-900">
              <img
                src={playerPhotoSrc}
                alt={activePlayerName}
                referrerPolicy="no-referrer"
                onError={() => setPlayerPhotoSrc(CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE)}
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div>
              <div className="text-2xl font-black text-white">{activePlayerName}</div>
              <div className="text-sm font-bold text-slate-300 mt-0.5">
                {striker.runs} <span className="text-xs text-slate-400">({striker.balls}b)</span> •{' '}
                <span className="text-emerald-400">{striker.fours}×4</span> •{' '}
                <span className="text-indigo-400">{striker.sixes}×6</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 4. SPECIFIC WICKET DISMISSALS (49 - 55)
  // -------------------------------------------------------------------------
  if (
    type === 'WICKET_BOWLED' ||
    type === 'WICKET_CAUGHT' ||
    type === 'WICKET_LBW' ||
    type === 'WICKET_RUN_OUT' ||
    type === 'WICKET_STUMPED' ||
    type === 'WICKET_HIT_WICKET' ||
    type === 'WICKET_RETIRED' ||
    type === 'WICKET_MULTIPLE'
  ) {
    let dismissalTitle = 'WICKET FALL';
    if (type === 'WICKET_BOWLED') dismissalTitle = 'BOWLED CLEAN!';
    else if (type === 'WICKET_CAUGHT') dismissalTitle = 'CAUGHT!';
    else if (type === 'WICKET_LBW') dismissalTitle = 'LBW — OUT!';
    else if (type === 'WICKET_RUN_OUT') dismissalTitle = 'DIRECT HIT RUN OUT!';
    else if (type === 'WICKET_STUMPED') dismissalTitle = 'STUMPED!';
    else if (type === 'WICKET_HIT_WICKET') dismissalTitle = 'HIT WICKET!';
    else if (type === 'WICKET_RETIRED') dismissalTitle = 'RETIRED HURT';
    else if (type === 'WICKET_MULTIPLE') dismissalTitle = 'DOUBLE STRIKE IN OVER!';

    return (
      <div className={`flex flex-col items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200 select-none ${fontClass}`}>
        <div
          className={`w-full max-w-xl ${roundedClass} border-2 border-rose-500 overflow-hidden shadow-2xl backdrop-blur-2xl text-white`}
          style={{ background: template.backgroundStyle }}
        >
          <div className="bg-gradient-to-r from-rose-700 via-rose-600 to-rose-700 px-6 py-3 flex items-center justify-between text-white border-b border-rose-400/40">
            <div className="flex items-center gap-2 font-black text-2xl tracking-widest uppercase">
              <Flame className="w-6 h-6 text-amber-300 animate-bounce" />
              {dismissalTitle}
            </div>
            <div className="font-mono text-base font-black text-rose-100">
              {runs}/{wickets} ({overs} ov)
            </div>
          </div>

          <div className="p-5 flex items-center gap-5">
            <div className="relative w-20 h-20 rounded-xl overflow-hidden border-2 border-rose-400 shrink-0 shadow-md bg-slate-900">
              <img
                src={playerPhotoSrc}
                alt={activePlayerName}
                referrerPolicy="no-referrer"
                onError={() => setPlayerPhotoSrc(CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE)}
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div>
              <div className="text-2xl font-black text-white">{activePlayerName}</div>
              <div className="text-sm font-semibold text-rose-300 mt-1">
                {striker.runs} runs off {striker.balls} balls
              </div>
              <div className="text-xs text-slate-400 mt-1 font-mono">
                Bowled by {bowler.name}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 5. MATCH EVENTS & CEREMONIAL (61 - 74)
  // -------------------------------------------------------------------------
  if (
    type === 'CAPTAIN_CARD' ||
    type === 'VICE_CAPTAIN_CARD' ||
    type === 'WICKETKEEPER_CARD' ||
    type === 'PLAYER_DEBUT' ||
    type === 'PLAYER_MILESTONE' ||
    type === 'TEAM_MILESTONE' ||
    type === 'MATCH_RECORD'
  ) {
    let titleLabel = 'SPOTLIGHT';
    if (type === 'CAPTAIN_CARD') titleLabel = 'TEAM CAPTAIN';
    else if (type === 'VICE_CAPTAIN_CARD') titleLabel = 'VICE CAPTAIN';
    else if (type === 'WICKETKEEPER_CARD') titleLabel = 'WICKET KEEPER';
    else if (type === 'PLAYER_DEBUT') titleLabel = 'TOURNAMENT DEBUT';
    else if (type === 'PLAYER_MILESTONE') titleLabel = 'CAREER MILESTONE';
    else if (type === 'TEAM_MILESTONE') titleLabel = `TEAM TOTAL ${runs} UP!`;
    else if (type === 'MATCH_RECORD') titleLabel = 'GROUND & TOURNAMENT RECORD';

    return (
      <div className={`flex flex-col items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200 select-none ${fontClass}`}>
        <div
          className={`w-full max-w-xl ${roundedClass} border-2 overflow-hidden shadow-2xl backdrop-blur-2xl text-white`}
          style={{
            background: template.backgroundStyle,
            borderColor: template.primaryColor,
          }}
        >
          <div
            className="px-6 py-2.5 flex items-center justify-between border-b"
            style={{
              backgroundColor: `${template.primaryColor}22`,
              borderColor: `${template.primaryColor}40`,
            }}
          >
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-amber-300" />
              <span className="font-black text-sm tracking-wider uppercase" style={{ color: template.primaryColor }}>
                {titleLabel}
              </span>
            </div>
            <span className="text-xs font-mono text-slate-300">{competitionName}</span>
          </div>

          <div className="p-5 flex items-center gap-5">
            <div
              className="relative w-22 h-22 rounded-xl overflow-hidden border-2 shrink-0 shadow-lg bg-slate-900"
              style={{ borderColor: template.accentColor }}
            >
              <img
                src={playerPhotoSrc}
                alt={activePlayerName}
                referrerPolicy="no-referrer"
                onError={() => setPlayerPhotoSrc(CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE)}
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div>
              <div className="text-2xl font-black text-white">{activePlayerName}</div>
              <div className="text-sm font-semibold text-slate-300 mt-1">
                {data?.highlightText || 'Key Player • High Tactical Impact'}
              </div>
              <div className="text-xs text-slate-400 mt-2 font-mono">
                {battingTeamName} vs {bowlingTeamName}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 6. DRS REVIEW RESULT (69)
  // -------------------------------------------------------------------------
  if (type === 'REVIEW_RESULT') {
    const verdict = data?.verdict || 'OUT';
    const isOut = verdict === 'OUT';

    return (
      <div className={`flex flex-col items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200 select-none ${fontClass}`}>
        <div
          className={`w-full max-w-md ${roundedClass} border-2 overflow-hidden shadow-2xl backdrop-blur-2xl text-white text-center`}
          style={{
            background: template.backgroundStyle,
            borderColor: isOut ? '#EF4444' : '#10B981',
          }}
        >
          <div className="px-6 py-3 bg-slate-900 border-b border-slate-800 text-slate-400 text-xs font-black uppercase tracking-widest">
            DRS THIRD UMPIRE VERDICT
          </div>
          <div className="p-6">
            <div
              className={`text-5xl font-black tracking-widest uppercase my-2 ${
                isOut ? 'text-rose-500 animate-pulse' : 'text-emerald-400'
              }`}
            >
              {verdict}
            </div>
            <div className="text-xs font-bold text-slate-300 uppercase tracking-wider mt-2">
              {isOut ? 'Original Decision Stands' : 'Decision Overturned — NOT OUT'}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 7. OVER & BALL RECAP (75, 76, 78, 79, 80, 82)
  // -------------------------------------------------------------------------
  if (
    type === 'OVER_CURRENT' ||
    type === 'OVER_LAST' ||
    type === 'OVER_MAIDEN' ||
    type === 'POWERPLAY' ||
    type === 'POWERPLAY_END' ||
    type === 'OVER_BY_OVER_SUMMARY'
  ) {
    let title = 'OVER SUMMARY';
    if (type === 'OVER_CURRENT') title = 'CURRENT OVER PROGRESS';
    else if (type === 'OVER_LAST') title = 'PREVIOUS OVER RECAP';
    else if (type === 'OVER_MAIDEN') title = 'MAIDEN OVER!';
    else if (type === 'POWERPLAY') title = 'POWERPLAY RESTRICTIONS ACTIVE';
    else if (type === 'POWERPLAY_END') title = 'END OF POWERPLAY';
    else if (type === 'OVER_BY_OVER_SUMMARY') title = 'OVER PROGRESSION';

    return (
      <div className={`flex flex-col items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200 select-none ${fontClass}`}>
        <div
          className={`w-full max-w-xl ${roundedClass} border-2 overflow-hidden shadow-2xl backdrop-blur-2xl text-white`}
          style={{
            background: template.backgroundStyle,
            borderColor: template.primaryColor,
          }}
        >
          <div
            className="px-6 py-2.5 flex items-center justify-between border-b"
            style={{
              backgroundColor: `${template.primaryColor}22`,
              borderColor: `${template.primaryColor}40`,
            }}
          >
            <span className="font-black text-sm tracking-wider uppercase" style={{ color: template.primaryColor }}>
              {title}
            </span>
            <span className="text-xs font-mono text-slate-300">
              {runs}/{wickets} ({overs} ov)
            </span>
          </div>

          <div className="p-5">
            <div className="flex items-center justify-center gap-2 my-2">
              {(currentOverBalls.length > 0
                ? currentOverBalls
                : [{ run: 0 }, { run: 1 }, { run: 4 }, { run: 0 }, { run: 6 }, { isWicket: true, run: 0 }]
              ).map((b, idx) => (
                <div
                  key={idx}
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-black border shadow-md ${
                    b.isWicket
                      ? 'bg-rose-600 text-white border-rose-400'
                      : b.run === 6
                      ? 'bg-indigo-600 text-white border-indigo-400'
                      : b.run === 4
                      ? 'bg-emerald-600 text-white border-emerald-400'
                      : b.run === 0
                      ? 'bg-slate-800 text-slate-400 border-slate-700'
                      : 'bg-slate-700 text-white border-slate-600'
                  }`}
                >
                  {b.isWicket ? 'W' : b.run}
                </div>
              ))}
            </div>
            <div className="text-center text-xs text-slate-400 font-mono mt-3">
              Bowler: <strong className="text-white">{bowler.name}</strong> • Current Run Rate: {currentRunRate.toFixed(2)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 8. MATCH SITUATION (83, 86, 87, 88, 90)
  // -------------------------------------------------------------------------
  if (
    type === 'REQUIRED_RUN_RATE' ||
    type === 'RUNS_REQUIRED' ||
    type === 'BALLS_REMAINING' ||
    type === 'TARGET_GRAPHIC' ||
    type === 'WIN_PROBABILITY'
  ) {
    let title = 'MATCH SITUATION';
    if (type === 'TARGET_GRAPHIC') title = 'TARGET ANNOUNCEMENT';
    else if (type === 'RUNS_REQUIRED') title = 'CHASE EQUATION';
    else if (type === 'REQUIRED_RUN_RATE') title = 'REQUIRED RUN RATE PRESSURE';
    else if (type === 'WIN_PROBABILITY') title = 'WIN PREDICTOR MODEL';

    return (
      <div className={`flex flex-col items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200 select-none ${fontClass}`}>
        <div
          className={`w-full max-w-xl ${roundedClass} border-2 overflow-hidden shadow-2xl backdrop-blur-2xl text-white`}
          style={{
            background: template.backgroundStyle,
            borderColor: template.primaryColor,
          }}
        >
          <div
            className="px-6 py-3 flex items-center justify-between border-b"
            style={{
              backgroundColor: `${template.primaryColor}22`,
              borderColor: `${template.primaryColor}40`,
            }}
          >
            <div className="flex items-center gap-2">
              <Target className="w-5 h-5" style={{ color: template.accentColor }} />
              <span className="font-black text-sm tracking-wider uppercase" style={{ color: template.primaryColor }}>
                {title}
              </span>
            </div>
            <span className="text-xs font-mono text-slate-300">{competitionName}</span>
          </div>

          <div className="p-6 text-center">
            {target ? (
              <div>
                <div className="text-sm uppercase text-slate-400 font-bold">Target To Win</div>
                <div className="text-5xl font-black my-2" style={{ color: template.primaryColor }}>
                  {target}
                </div>
                <div className="text-base text-slate-200 font-mono mt-2">
                  Need <strong className="text-cyan-300">{runsRequired || 28}</strong> runs from{' '}
                  <strong className="text-amber-300">{ballsRemaining || 18}</strong> balls
                </div>
                <div className="text-xs text-slate-400 font-mono mt-1">
                  Required Run Rate: {requiredRunRate || '9.33'} • Current: {currentRunRate.toFixed(2)}
                </div>
              </div>
            ) : (
              <div>
                <div className="text-sm uppercase text-slate-400 font-bold">Projected Score</div>
                <div className="text-5xl font-black my-2" style={{ color: template.primaryColor }}>
                  {Math.round(currentRunRate * 20)}
                </div>
                <div className="text-sm text-slate-300 font-mono">
                  At current rate of {currentRunRate.toFixed(2)} rpo
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 9. RESULT & TOURNAMENT CLOSE (93, 94, 97, 98, 99, 100)
  // -------------------------------------------------------------------------
  if (
    type === 'PLAYER_OF_MATCH' ||
    type === 'TOP_SCORER' ||
    type === 'BEST_BOWLER' ||
    type === 'WINNING_TEAM' ||
    type === 'TOURNAMENT_RESULT' ||
    type === 'END_OF_MATCH'
  ) {
    let title = 'POST MATCH PRESENTATION';
    if (type === 'PLAYER_OF_MATCH') title = 'PLAYER OF THE MATCH';
    else if (type === 'TOP_SCORER') title = 'TOP SCORER OF THE MATCH';
    else if (type === 'BEST_BOWLER') title = 'BEST BOWLING PERFORMANCE';
    else if (type === 'WINNING_TEAM') title = 'VICTORIOUS SQUAD';
    else if (type === 'TOURNAMENT_RESULT') title = 'CHAMPIONSHIP STANDINGS';
    else if (type === 'END_OF_MATCH') title = 'BROADCAST SIGN-OFF';

    return (
      <div className={`flex flex-col items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200 select-none ${fontClass}`}>
        <div
          className={`w-full max-w-2xl ${roundedClass} border-2 overflow-hidden shadow-2xl backdrop-blur-2xl text-white`}
          style={{
            background: template.backgroundStyle,
            borderColor: template.primaryColor,
          }}
        >
          <div
            className="px-6 py-3 flex items-center justify-between border-b"
            style={{
              backgroundColor: `${template.primaryColor}22`,
              borderColor: `${template.primaryColor}40`,
            }}
          >
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-300 animate-bounce" />
              <span className="font-black text-sm tracking-wider uppercase" style={{ color: template.primaryColor }}>
                {title}
              </span>
            </div>
            <span className="text-xs font-mono text-slate-300">{competitionName}</span>
          </div>

          <div className="p-6 flex items-center gap-6">
            <div
              className="relative w-28 h-28 rounded-2xl overflow-hidden border-2 shrink-0 shadow-xl bg-slate-900"
              style={{ borderColor: template.primaryColor }}
            >
              <img
                src={playerPhotoSrc}
                alt={activePlayerName}
                referrerPolicy="no-referrer"
                onError={() => setPlayerPhotoSrc(CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE)}
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="flex-1">
              <div className="text-3xl font-black text-white tracking-wide">{activePlayerName}</div>
              <div className="text-sm font-semibold text-slate-300 mt-1">
                {data?.performanceText || `${striker.runs} runs (${striker.balls}b) & match-winning impact`}
              </div>
              <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold">
                <Award className="w-4 h-4" /> Official Match Award
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Fallback generic card for any other graphic ID
  return (
    <div className={`flex flex-col items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200 select-none ${fontClass}`}>
      <div
        className={`w-full max-w-xl ${roundedClass} border-2 overflow-hidden shadow-2xl backdrop-blur-2xl text-white`}
        style={{
          background: template.backgroundStyle,
          borderColor: template.primaryColor,
        }}
      >
        <div
          className="px-6 py-2.5 flex items-center justify-between border-b"
          style={{
            backgroundColor: `${template.primaryColor}22`,
            borderColor: `${template.primaryColor}40`,
          }}
        >
          <span className="font-black text-sm tracking-wider uppercase" style={{ color: template.primaryColor }}>
            {type.replace(/_/g, ' ')}
          </span>
          <span className="text-xs font-mono text-slate-300">{competitionName}</span>
        </div>
        <div className="p-6 text-center">
          <div className="text-2xl font-black text-white mb-2">
            {battingTeamName} {runs}/{wickets}
          </div>
          <div className="text-sm text-slate-300 font-mono">
            {overs} overs • Current Run Rate: {currentRunRate.toFixed(2)}
          </div>
        </div>
      </div>
    </div>
  );
};
