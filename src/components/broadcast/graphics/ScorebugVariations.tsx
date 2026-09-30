import React from 'react';
import {
  BroadcastMatchState,
  BroadcastTemplateConfig,
  BroadcastOverlayConfig,
  BroadcastSponsor,
} from '../../../types';
import {
  getInternationalBranding,
  InternationalThemeBranding,
} from '../../../services/internationalBroadcastThemes';
import { CurrentOverDisplay } from './CurrentOverDisplay';
import { Radio, Trophy, Shield, Zap, Sparkles } from 'lucide-react';

export interface ScorebugProps {
  matchState: BroadcastMatchState;
  overlayConfig?: BroadcastOverlayConfig;
  template: BroadcastTemplateConfig;
  activeSponsor?: BroadcastSponsor | null;
}

/**
 * Reusable International Television Broadcaster Corner Bug (Watermark & Live Status)
 */
export const InternationalBroadcasterBug: React.FC<{ branding: InternationalThemeBranding }> = ({
  branding,
}) => (
  <div className="absolute top-3 right-4 md:top-5 md:right-6 z-30 flex items-center gap-2 bg-black/75 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/20 shadow-2xl select-none">
    <div
      className="w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center animate-pulse"
      style={{ borderColor: branding.broadcasterDotColor }}
    >
      <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: branding.broadcasterDotColor }} />
    </div>
    <span className="text-white font-black text-xs md:text-sm tracking-wider uppercase font-sans">
      {branding.broadcasterName}
    </span>
    <span
      className="text-white text-[9px] font-black uppercase px-2 py-0.5 rounded shadow tracking-widest font-mono"
      style={{ backgroundColor: branding.broadcasterDotColor }}
    >
      {branding.broadcasterBadge}
    </span>
  </div>
);

/**
 * Helper to render the signature international concentric target-ring delivery dots
 */
export const renderInternationalBallDots = (
  balls: any[],
  dotRingColor: string,
  maxBalls: number = 6
) => {
  const list =
    balls && balls.length > 0
      ? balls
      : [
          { ballNumber: 1, text: '•', runs: 0, isWicket: false, isFour: false, isSix: false, isExtra: false },
          { ballNumber: 2, text: '•', runs: 0, isWicket: false, isFour: false, isSix: false, isExtra: false },
          { ballNumber: 3, text: '1', runs: 1, isWicket: false, isFour: false, isSix: false, isExtra: false },
          { ballNumber: 4, text: '•', runs: 0, isWicket: false, isFour: false, isSix: false, isExtra: false },
        ];

  return list.slice(0, maxBalls).map((b, idx) => {
    const isDot = b.runs === 0 && !b.isWicket && !b.isExtra;
    return (
      <div key={idx} className="flex items-center justify-center">
        {isDot ? (
          <div
            className="w-4 h-4 rounded-full border flex items-center justify-center transition-all"
            style={{ borderColor: `${dotRingColor}C0` }}
          >
            <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: dotRingColor }} />
          </div>
        ) : b.isWicket ? (
          <div className="w-4 h-4 rounded-full bg-rose-600 text-white font-mono text-[9px] font-black border border-rose-300 flex items-center justify-center shadow animate-pulse">
            W
          </div>
        ) : b.isSix ? (
          <div className="w-4 h-4 rounded-full bg-amber-400 text-slate-950 font-mono text-[9px] font-black border border-amber-200 flex items-center justify-center shadow">
            6
          </div>
        ) : b.isFour ? (
          <div className="w-4 h-4 rounded-full bg-sky-400 text-slate-950 font-mono text-[9px] font-black border border-sky-200 flex items-center justify-center shadow">
            4
          </div>
        ) : (
          <div className="w-4 h-4 rounded-full bg-white/20 text-white font-mono text-[9px] font-black border border-white/40 flex items-center justify-center">
            {b.runs}
          </div>
        )}
      </div>
    );
  });
};

/**
 * 1. Standard International Broadcast Lower Third Scorebug
 * Authentic ICC / Star Sports / Sky Sports presentation:
 * - Dual circular 3D metallic medallions (Team crest on left, Broadcaster/Tournament crest on right)
 * - Broadcaster corner live bug with animated indicator
 * - Beveled score pod with Powerplay badge
 * - White/Light contrast toss & context box
 * - Central purple/navy batter pod with active striker bat icon (🏏) and venue bar with filigree
 * - Bowler spell figures and concentric target-ring delivery dots
 */
export const StandardScorebug: React.FC<ScorebugProps> = (props) => {
  return <InternationalModernScorebug {...props} />;
};

/**
 * 2. Modern International Broadcast Lower-Third Scorebug (Flagship)
 */
export const InternationalModernScorebug: React.FC<ScorebugProps> = ({
  matchState,
  template,
  activeSponsor,
}) => {
  const {
    battingTeamShort,
    battingTeamName,
    battingTeamLogo,
    bowlingTeamShort,
    bowlingTeamName,
    runs,
    wickets,
    overs,
    striker,
    nonStriker,
    bowler,
    currentOverBalls,
    venue,
    competitionName,
    statusNote,
    powerplayActive,
  } = matchState;

  const branding = getInternationalBranding(template?.family || 'intl_tamasha_stream');

  const tossText = statusNote?.toUpperCase().includes('TOSS')
    ? statusNote.replace(/Toss:?\s*/i, '').trim()
    : bowlingTeamShort || bowlingTeamName || branding.defaultCountryTeam;

  const teamCode =
    battingTeamShort ||
    (battingTeamName ? battingTeamName.slice(0, 3).toUpperCase() : branding.shortCode);

  const scoreGradient =
    template.backgroundStyle ||
    `linear-gradient(135deg, ${template.primaryColor || '#1D4ED8'} 0%, ${template.secondaryColor || '#0F172A'} 100%)`;
  const teamColor = template.accentColor || branding.teamCodeColor;
  const scoreNumberColor = branding.scoreColor || '#FDE047';

  return (
    <div className="w-full flex flex-col items-center select-none font-sans drop-shadow-2xl">
      {/* Top Right Television Broadcaster Corner Bug */}
      <InternationalBroadcasterBug branding={branding} />

      {/* Main Broadcast Lower Third Bar */}
      <div className="flex items-center justify-center max-w-6xl w-full px-2">
        {/* LEFT CIRCULAR TEAM/BOARD EMBLEM MEDALLION */}
        <div className="relative -mr-3 z-20 shrink-0">
          <div
            className={`w-12 h-12 md:w-14 md:h-14 rounded-full bg-gradient-to-br ${branding.leftMedallionRingGradient} p-[2.5px] shadow-[0_0_20px_rgba(0,0,0,0.85)] flex items-center justify-center`}
          >
            <div className="w-full h-full rounded-full bg-gradient-to-tr from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center overflow-hidden border border-white/40">
              {battingTeamLogo ? (
                <img src={battingTeamLogo} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="flex flex-col items-center justify-center text-center">
                  <span className="text-sm leading-none">{branding.leftMedallionIcon}</span>
                  <span className="text-[8px] font-black text-white tracking-tighter uppercase leading-none mt-0.5">
                    {teamCode}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* COMPOSITE LOWER-THIRD BODY */}
        <div className="flex items-stretch rounded-xl overflow-hidden shadow-[0_15px_35px_rgba(0,0,0,0.7)] border border-white/15 backdrop-blur-md">
          {/* 1. SCORE POD */}
          <div
            className="relative px-4 py-1.5 flex flex-col justify-center min-w-[130px] md:min-w-[160px] pl-5 border-r border-white/10"
            style={{ background: scoreGradient }}
          >
            {(powerplayActive ?? true) && (
              <div
                className="absolute top-1 right-1.5 text-white text-[9px] font-black w-4 h-4 rounded flex items-center justify-center shadow-md border border-white/20"
                style={{ backgroundColor: branding.powerplayBadgeBg }}
              >
                {branding.powerplayBadgeText}
              </div>
            )}

            <div className="flex items-baseline gap-2">
              <span
                className="font-black text-sm md:text-base tracking-wider uppercase font-mono"
                style={{ color: teamColor }}
              >
                {teamCode}
              </span>
              <span
                className="font-black text-xl md:text-2xl font-mono tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]"
                style={{ color: scoreNumberColor }}
              >
                {runs}-{wickets}
              </span>
            </div>

            <div
              className="text-[11px] md:text-xs font-mono font-bold tracking-wider"
              style={{ color: teamColor }}
            >
              {overs} <span className="text-[10px] uppercase font-sans tracking-widest opacity-90">OVERS</span>
            </div>
          </div>

          {/* 2. TOSS / CONTEXT BOX */}
          <div className="bg-white px-3 py-1.5 flex flex-col justify-center items-center text-center min-w-[85px] md:min-w-[105px] border-r border-slate-200 shadow-inner">
            <span className="text-slate-500 text-[9px] font-black uppercase tracking-wider leading-tight font-sans">
              {branding.tossLabel}
            </span>
            <span className="text-slate-900 font-black text-xs md:text-sm uppercase tracking-tight truncate max-w-[100px] leading-tight font-sans">
              {tossText}
            </span>
          </div>

          {/* 3. BATTERS & VENUE INFO POD */}
          <div className="relative bg-[#1A093D] px-4 py-1.5 flex flex-col justify-between min-w-[320px] md:min-w-[450px] border-r border-white/10 overflow-hidden">
            <div className="relative z-10 flex items-center justify-between py-0.5">
              {/* Batter 1 */}
              <div className="flex items-center gap-2 text-xs md:text-sm">
                <span className="font-black text-white uppercase tracking-wide truncate max-w-[110px]">
                  {striker?.name ? striker.name.split(' ').pop() || striker.name : 'Striker'}
                </span>
                <span className="font-mono font-black text-white ml-1">{striker?.runs ?? 0}</span>
                <span className="font-mono text-purple-200 text-xs">{striker?.balls ?? 0}</span>
              </div>

              <div className="h-4 w-[1px] bg-white/20 mx-3" />

              {/* Batter 2 with strike indicator */}
              <div className="flex items-center gap-2 text-xs md:text-sm">
                <span className="text-amber-400 font-bold text-xs">🏏</span>
                <span className="font-black text-white uppercase tracking-wide truncate max-w-[110px]">
                  {nonStriker?.name ? nonStriker.name.split(' ').pop() || nonStriker.name : 'Non-Striker'}
                </span>
                <span className="font-mono font-black text-white ml-1">{nonStriker?.runs ?? 0}</span>
                <span className="font-mono text-purple-200 text-xs">{nonStriker?.balls ?? 0}</span>
              </div>
            </div>

            {/* Venue Sub-Line */}
            <div className="relative z-10 border-t border-white/10 pt-0.5 text-center">
              <span className="text-[10px] md:text-[11px] font-black text-purple-200/90 uppercase tracking-widest truncate block">
                {venue || competitionName || 'INTERNATIONAL CRICKET STADIUM'}
              </span>
            </div>
          </div>

          {/* 4. BOWLER & OVER DELIVERY DOTS POD */}
          <div className="bg-[#13072E] px-4 py-1.5 flex flex-col justify-between min-w-[160px] md:min-w-[195px] pr-5">
            <div className="flex items-center justify-between text-xs md:text-sm">
              <span className="font-black text-white uppercase tracking-wide truncate max-w-[95px]">
                {bowler?.name ? bowler.name.split(' ').pop() || bowler.name : 'Bowler'}
              </span>
              <span className="font-mono font-bold text-white text-xs">
                {bowler?.wickets ?? 0}-{bowler?.runsConceded ?? bowler?.runs ?? 0}{' '}
                <span className="text-cyan-300 text-[11px] font-mono">{bowler?.overs ?? '0.0'}</span>
              </span>
            </div>

            <div className="flex items-center justify-end gap-1.5 pt-0.5">
              {renderInternationalBallDots(currentOverBalls || [], branding.dotBallTargetRingColor)}
            </div>
          </div>
        </div>

        {/* RIGHT CIRCULAR TOURNAMENT / BROADCASTER EMBLEM MEDALLION */}
        <div className="relative -ml-3 z-20 shrink-0">
          <div
            className={`w-12 h-12 md:w-14 md:h-14 rounded-full bg-gradient-to-br ${branding.rightMedallionRingGradient} p-[2.5px] shadow-[0_0_20px_rgba(0,0,0,0.85)] flex items-center justify-center`}
          >
            <div className="w-full h-full rounded-full bg-gradient-to-tr from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center overflow-hidden border border-white/40">
              <div className="w-7 h-7 rounded-full border border-amber-300/80 flex items-center justify-center text-amber-300 text-xs font-serif font-black shadow-inner">
                {branding.rightMedallionIcon}
              </div>
            </div>
          </div>
        </div>
      </div>

      {activeSponsor && (
        <div className="mt-1 px-4 py-0.5 rounded-full bg-black/60 border border-white/10 text-[10px] text-amber-300 flex items-center gap-1.5 font-bold shadow-md">
          <span className="text-slate-400 uppercase tracking-widest text-[9px]">OFFICIAL PARTNER:</span>
          <span>{activeSponsor.name}</span>
        </div>
      )}
    </div>
  );
};

/**
 * 3. International Compact Capsule Scorebug
 * Sleek floating capsule with broadcaster badge, metallic team medallion, score pod, striker with active bat icon, and target rings
 */
export const CompactScorebug: React.FC<ScorebugProps> = ({
  matchState,
  template,
  activeSponsor,
}) => {
  const {
    battingTeamShort,
    battingTeamName,
    battingTeamLogo,
    runs,
    wickets,
    overs,
    striker,
    bowler,
    target,
    runsRequired,
    ballsRemaining,
    currentOverBalls,
  } = matchState;

  const branding = getInternationalBranding(template?.family);
  const teamCode = battingTeamShort || (battingTeamName ? battingTeamName.slice(0, 3).toUpperCase() : branding.shortCode);

  return (
    <div className="w-full flex flex-col items-center select-none font-sans drop-shadow-2xl">
      <InternationalBroadcasterBug branding={branding} />

      <div className="flex items-center gap-2 bg-gradient-to-r from-slate-950 via-[#13072E] to-slate-950 border-2 border-white/20 rounded-2xl px-4 py-2 shadow-2xl backdrop-blur-xl">
        {/* Team Medallion */}
        <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${branding.leftMedallionRingGradient} p-[2px] shadow-lg shrink-0`}>
          <div className="w-full h-full rounded-full bg-slate-950 flex items-center justify-center overflow-hidden border border-white/40">
            {battingTeamLogo ? (
              <img src={battingTeamLogo} alt="" className="w-full h-full object-cover" />
            ) : (
              <span className="text-xs font-black text-amber-300">{branding.leftMedallionIcon}</span>
            )}
          </div>
        </div>

        {/* Score & Overs */}
        <div className="border-r border-white/15 pr-3">
          <div className="flex items-baseline gap-1.5 font-mono">
            <span className="font-black text-sm text-cyan-400">{teamCode}</span>
            <span className="font-black text-xl text-yellow-300">{runs}-{wickets}</span>
          </div>
          <div className="text-[10px] font-mono text-slate-300 font-bold">
            {overs} <span className="opacity-75">OVERS</span>
          </div>
        </div>

        {/* Batter on Crease */}
        <div className="border-r border-white/15 pr-3 text-xs">
          <div className="flex items-center gap-1 font-bold text-white">
            <span className="text-amber-400">🏏</span>
            <span className="truncate max-w-[100px]">{striker?.name ? striker.name.split(' ').pop() : 'Batter'}</span>
            <span className="font-mono text-amber-300 font-black ml-1">{striker?.runs ?? 0}*</span>
          </div>
          <div className="text-[10px] font-mono text-purple-200">
            Bowler: {bowler?.name ? bowler.name.split(' ').pop() : 'Bowler'} {bowler?.wickets ?? 0}-{bowler?.runsConceded ?? bowler?.runs ?? 0}
          </div>
        </div>

        {/* Delivery Dots / Equation */}
        <div className="flex items-center gap-1 pl-1">
          {target && runsRequired !== undefined ? (
            <div className="font-mono text-[10px] text-cyan-300 font-bold bg-cyan-950/60 px-2 py-1 rounded border border-cyan-700/50">
              Need {runsRequired} off {ballsRemaining}b
            </div>
          ) : (
            <div className="flex items-center gap-1">
              {renderInternationalBallDots(currentOverBalls || [], branding.dotBallTargetRingColor, 4)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * 4. International Premium Champions Scorebug (Stadium Luxury 4K)
 */
export const PremiumScorebug: React.FC<ScorebugProps> = (props) => {
  const branding = getInternationalBranding(props.template?.family);
  return (
    <div className="w-full flex flex-col items-center">
      <div className="w-full max-w-6xl p-0.5 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-500 shadow-[0_0_60px_rgba(245,158,11,0.35)]">
        <InternationalModernScorebug {...props} />
      </div>
    </div>
  );
};

/**
 * 5. International Minimalist Broadcast Ribbon
 */
export const MinimalScorebug: React.FC<ScorebugProps> = ({ matchState, template }) => {
  const branding = getInternationalBranding(template?.family);
  const { battingTeamShort, battingTeamName, runs, wickets, overs, striker, bowler, currentOverBalls } = matchState;
  const teamCode = battingTeamShort || (battingTeamName ? battingTeamName.slice(0, 3).toUpperCase() : branding.shortCode);

  return (
    <div className="w-full flex flex-col items-center select-none font-sans drop-shadow-2xl">
      <InternationalBroadcasterBug branding={branding} />

      <div className="w-full max-w-5xl bg-slate-950/95 border-y-2 border-white/20 px-6 py-2 flex items-center justify-between text-white backdrop-blur-xl shadow-2xl">
        <div className="flex items-center gap-4">
          <div className="w-8 h-8 rounded-full border border-amber-300 flex items-center justify-center text-xs">
            {branding.leftMedallionIcon}
          </div>
          <div className="flex items-baseline gap-2 font-mono">
            <span className="font-black text-lg text-cyan-300">{teamCode}</span>
            <span className="font-black text-2xl text-yellow-300">{runs}-{wickets}</span>
            <span className="text-xs text-slate-300 font-bold ml-1">({overs} ov)</span>
          </div>
        </div>

        <div className="flex items-center gap-6 text-xs font-mono">
          <div className="flex items-center gap-1.5">
            <span className="text-amber-400">🏏</span>
            <span className="font-bold text-white">{striker?.name}</span>
            <span className="font-black text-amber-300">{striker?.runs}*</span>
            <span className="text-slate-400">({striker?.balls})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">BOWL:</span>
            <span className="font-bold text-white">{bowler?.name}</span>
            <span className="text-rose-400 font-bold">{bowler?.wickets}-{bowler?.runsConceded ?? bowler?.runs}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {renderInternationalBallDots(currentOverBalls || [], branding.dotBallTargetRingColor, 6)}
        </div>
      </div>
    </div>
  );
};

/**
 * 6. International Vertical-Safe Mobile Overlay (9:16 Mobile & TikTok/Reels Stream Safe)
 */
export const VerticalSafeScorebug: React.FC<ScorebugProps> = ({ matchState, template }) => {
  const branding = getInternationalBranding(template?.family);
  const { battingTeamShort, battingTeamName, runs, wickets, overs, striker, bowler, target, runsRequired, ballsRemaining, currentOverBalls } = matchState;
  const teamCode = battingTeamShort || (battingTeamName ? battingTeamName.slice(0, 3).toUpperCase() : branding.shortCode);

  return (
    <div className="w-full max-w-sm mx-auto bg-gradient-to-b from-slate-950 via-[#1A093D] to-slate-950 border-2 border-white/20 rounded-3xl p-4 shadow-2xl backdrop-blur-2xl text-white select-none font-sans space-y-3">
      {/* Top Station Header */}
      <div className="flex items-center justify-between border-b border-white/15 pb-2 text-[10px] font-black uppercase tracking-wider">
        <span className="flex items-center gap-1 text-cyan-300">
          <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
          {branding.broadcasterName}
        </span>
        <span className="bg-amber-400 text-slate-950 px-2 py-0.5 rounded font-mono">
          {branding.broadcasterBadge}
        </span>
      </div>

      {/* Main Score Row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className={`w-11 h-11 rounded-full bg-gradient-to-br ${branding.leftMedallionRingGradient} p-[2px] shadow-md flex items-center justify-center`}>
            <div className="w-full h-full rounded-full bg-slate-950 flex items-center justify-center text-sm font-black text-amber-300">
              {branding.leftMedallionIcon}
            </div>
          </div>
          <div>
            <div className="font-black text-lg text-cyan-300 font-mono">{teamCode}</div>
            <div className="text-[11px] font-mono text-slate-300">{overs} OVERS</div>
          </div>
        </div>

        <div className="text-right font-mono">
          <div className="text-3xl font-black text-yellow-300 drop-shadow">{runs}-{wickets}</div>
          {target && runsRequired !== undefined && (
            <div className="text-[10px] text-cyan-300 font-bold">Need {runsRequired} ({ballsRemaining}b)</div>
          )}
        </div>
      </div>

      {/* Active Batters & Bowlers */}
      <div className="bg-black/40 rounded-xl p-2.5 border border-white/10 text-xs space-y-1.5 font-mono">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1 text-white font-bold truncate max-w-[140px]">
            <span className="text-amber-400">🏏</span> {striker?.name}
          </span>
          <span className="font-black text-amber-300">{striker?.runs}* <span className="text-[10px] text-slate-400 font-normal">({striker?.balls}b)</span></span>
        </div>
        <div className="flex items-center justify-between border-t border-white/10 pt-1">
          <span className="text-slate-300 truncate max-w-[140px]">{bowler?.name}</span>
          <span className="font-bold text-rose-400">{bowler?.wickets}-{bowler?.runsConceded ?? bowler?.runs} <span className="text-[10px] text-cyan-300">({bowler?.overs})</span></span>
        </div>
      </div>

      {/* Delivery Dots */}
      <div className="flex items-center justify-center gap-2 pt-1 border-t border-white/10">
        {renderInternationalBallDots(currentOverBalls || [], branding.dotBallTargetRingColor, 6)}
      </div>
    </div>
  );
};

/**
 * 7. International Television Top Ribbon Ticker
 */
export const TopBarScorebug: React.FC<ScorebugProps> = ({ matchState, template }) => {
  const branding = getInternationalBranding(template?.family);
  const { battingTeamShort, battingTeamName, runs, wickets, overs, striker, bowler, target, runsRequired, competitionName } = matchState;
  const teamCode = battingTeamShort || (battingTeamName ? battingTeamName.slice(0, 3).toUpperCase() : branding.shortCode);

  return (
    <div className="w-full bg-slate-950/95 border-b-2 border-white/20 text-white px-6 py-2 shadow-2xl flex items-center justify-between font-sans select-none backdrop-blur-xl">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5 bg-black/60 px-2.5 py-1 rounded border border-white/10 text-xs font-black uppercase text-amber-300">
          <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
          {branding.broadcasterName}
        </div>
        <span className="text-slate-400 text-xs uppercase font-bold truncate max-w-xs">{competitionName}</span>
        <span className="text-slate-600">|</span>
        <div className="flex items-baseline gap-2 font-mono">
          <span className="font-black text-cyan-300 text-base">{teamCode}</span>
          <span className="font-black text-2xl text-yellow-300">{runs}-{wickets}</span>
          <span className="text-xs text-slate-300 font-bold">({overs} ov)</span>
        </div>
      </div>

      <div className="flex items-center gap-6 font-mono text-xs">
        <div className="flex items-center gap-1.5">
          <span className="text-amber-400">🏏</span>
          <span className="font-bold text-white">{striker?.name}</span>
          <span className="font-black text-amber-300">{striker?.runs}*</span>
          <span className="text-slate-400">({striker?.balls})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-slate-400">BOWL:</span>
          <span className="font-bold text-white">{bowler?.name}</span>
          <span className="font-bold text-rose-400">{bowler?.wickets}-{bowler?.runsConceded ?? bowler?.runs}</span>
        </div>
        {target && (
          <div className="bg-cyan-950 text-cyan-300 font-bold px-3 py-1 rounded border border-cyan-700/60">
            Target {target} • Need {runsRequired}
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * 8. International 16:9 Cinematic Widescreen Scorebug
 */
export const WideScorebug: React.FC<ScorebugProps> = (props) => {
  return <InternationalModernScorebug {...props} />;
};

/**
 * 9. International 2nd Innings Chase & Target Equation Scorebug
 */
export const ChaseScorebug: React.FC<ScorebugProps> = ({ matchState, template, activeSponsor }) => {
  const branding = getInternationalBranding(template?.family);
  const { runs, wickets, overs, target, runsRequired, ballsRemaining, requiredRunRate, currentRunRate, battingTeamName, striker } = matchState;

  return (
    <div className="w-full flex flex-col items-center select-none font-sans drop-shadow-2xl">
      <InternationalBroadcasterBug branding={branding} />

      <div className="w-full max-w-5xl rounded-2xl bg-gradient-to-r from-slate-950 via-[#1A093D] to-slate-950 border-2 border-amber-400/80 p-4 shadow-2xl backdrop-blur-2xl text-white">
        <div className="flex items-center justify-between border-b border-white/15 pb-2.5">
          <div className="flex items-center gap-3">
            <span className="text-xs font-black uppercase px-2.5 py-1 rounded bg-amber-500 text-slate-950 tracking-wider">
              CHASE EQUATION
            </span>
            <span className="font-black text-xl text-white uppercase">{battingTeamName}</span>
            <span className="font-mono font-black text-2xl text-yellow-300">{runs}-{wickets} <span className="text-sm font-normal text-slate-300">({overs} ov)</span></span>
          </div>

          <div className="flex items-center gap-4 font-mono text-sm">
            <div>
              <span className="text-slate-400 text-xs">CRR: </span>
              <strong className="text-white">{currentRunRate.toFixed(2)}</strong>
            </div>
            <div className="bg-amber-500/20 px-3 py-1 rounded-xl border border-amber-400/40 text-amber-300 font-black">
              RRR: {requiredRunRate || '9.00'}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-3">
          <div className="flex items-center gap-2">
            <span className="text-amber-400 font-bold">🏏</span>
            <span className="text-sm font-bold text-white">{striker?.name}</span>
            <span className="font-mono font-black text-amber-300 text-sm">{striker?.runs}* ({striker?.balls}b)</span>
          </div>

          <div className="text-right">
            <span className="text-xs uppercase text-slate-400 mr-2">TARGET: {target || 180}</span>
            <span className="text-xl font-black text-amber-300 font-mono tracking-tight">
              NEED {runsRequired ?? 36} RUNS FROM {ballsRemaining ?? 24} BALLS
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * 10. International Head-to-Head Comparison Scorebug
 */
export const TeamVsTeamScorebug: React.FC<ScorebugProps> = ({ matchState, template }) => {
  const branding = getInternationalBranding(template?.family);
  const { battingTeamName, bowlingTeamName, runs, wickets, overs, striker, bowler } = matchState;

  return (
    <div className="w-full flex flex-col items-center select-none font-sans drop-shadow-2xl">
      <InternationalBroadcasterBug branding={branding} />

      <div className="w-full max-w-5xl rounded-2xl bg-gradient-to-r from-slate-950 via-[#1A093D] to-slate-950 border-2 border-white/20 p-4 shadow-2xl backdrop-blur-2xl text-white flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="text-center font-black">
            <div className="text-sm text-slate-300 uppercase">{bowlingTeamName}</div>
            <div className="text-[10px] text-slate-400 font-mono uppercase">Fielding</div>
          </div>
          <div className="text-amber-400 font-black text-2xl font-serif">VS</div>
          <div className="text-center font-black">
            <div className="text-sm uppercase text-cyan-300">{battingTeamName}</div>
            <div className="text-xl font-black text-yellow-300 font-mono">{runs}-{wickets} <span className="text-xs text-slate-300 font-normal">({overs} ov)</span></div>
          </div>
        </div>

        <div className="flex items-center gap-6 font-mono text-xs border-l border-white/15 pl-6">
          <div>
            <span className="text-amber-400">🏏</span> <span className="font-bold text-white">{striker?.name}:</span> <span className="text-amber-300 font-black">{striker?.runs}*</span> ({striker?.balls}b)
          </div>
          <div>
            <span className="text-slate-400">BOWL:</span> <span className="font-bold text-white">{bowler?.name}:</span> <span className="text-rose-400 font-black">{bowler?.wickets}-{bowler?.runsConceded ?? bowler?.runs}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * 11. International Match Status & Delay Headline Banner
 */
export const MatchStatusScorebug: React.FC<ScorebugProps> = ({ matchState, template }) => {
  const branding = getInternationalBranding(template?.family);
  const { matchStatus, statusNote, competitionName, venue } = matchState;

  return (
    <div className="w-full flex flex-col items-center select-none font-sans drop-shadow-2xl">
      <InternationalBroadcasterBug branding={branding} />

      <div className="w-full max-w-4xl rounded-2xl bg-gradient-to-r from-slate-950 via-[#13072E] to-slate-950 border-2 border-amber-400/80 p-4 shadow-2xl backdrop-blur-2xl text-white flex items-center justify-between">
        <div>
          <div className="text-xs font-black uppercase text-amber-400 tracking-wider">
            {competitionName} • {venue}
          </div>
          <div className="text-2xl font-black tracking-tight text-white mt-0.5 uppercase">
            {matchStatus || 'MATCH IN PROGRESS'}
          </div>
        </div>
        {statusNote && (
          <div className="font-mono text-xs text-amber-200 bg-amber-500/20 px-4 py-2 rounded-xl border border-amber-400/40">
            {statusNote}
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// CRICSPHERE PROFESSIONAL SCOREBUG SUITE (6 DISTINCT COMPOSITIONS)
// ============================================================================

/**
 * STYLE A: Compact Horizontal Television Scorebug
 * Streamlined continuous TV bar with high-density live ticker layout
 */
export const StyleA_CompactHorizontalScorebug: React.FC<ScorebugProps> = ({
  matchState,
  template,
  activeSponsor,
}) => {
  const {
    battingTeamShort,
    battingTeamName,
    battingTeamLogo,
    runs,
    wickets,
    overs,
    currentRunRate,
    target,
    requiredRunRate,
    runsRequired,
    ballsRemaining,
    striker,
    nonStriker,
    bowler,
    partnershipRuns,
    currentOverBalls,
    matchStatus,
  } = matchState;

  const teamCode = battingTeamShort || (battingTeamName ? battingTeamName.slice(0, 3).toUpperCase() : 'BATT');

  return (
    <div className="w-full flex flex-col items-center select-none font-sans drop-shadow-2xl">
      <div className="flex items-stretch rounded-xl overflow-hidden bg-slate-950/95 border border-white/20 shadow-2xl backdrop-blur-xl text-white max-w-5xl w-full">
        {/* LIVE BADGE & LOGO */}
        <div className="bg-rose-600 px-3 py-1.5 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-white shrink-0">
          <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
          <span>LIVE</span>
        </div>

        {/* TEAM CREST & SCORE */}
        <div className="flex items-center gap-2.5 px-3.5 py-1.5 bg-gradient-to-r from-slate-900 to-slate-850 border-r border-white/10 shrink-0">
          {battingTeamLogo ? (
            <img src={battingTeamLogo} alt="" className="w-7 h-7 rounded-full object-cover border border-white/30" />
          ) : (
            <div className="w-7 h-7 rounded-full bg-sky-600 text-white font-black text-xs flex items-center justify-center border border-sky-400">
              {teamCode.slice(0, 2)}
            </div>
          )}
          <span className="font-black text-sm text-sky-400 font-mono tracking-wider">{teamCode}</span>
          <div className="flex items-baseline gap-1 font-mono">
            <span className="font-black text-xl text-yellow-300">{runs}-{wickets}</span>
            <span className="text-xs text-slate-300 font-bold">({overs})</span>
          </div>
        </div>

        {/* BATSMEN STRIP */}
        <div className="flex items-center gap-4 px-3.5 py-1.5 border-r border-white/10 text-xs shrink-0 font-mono">
          <div className="flex items-center gap-1">
            <span className="text-amber-400 font-bold">🏏</span>
            <span className="text-white font-bold truncate max-w-[85px]">{striker?.name ? striker.name.split(' ').pop() : 'Striker'}</span>
            <span className="font-black text-amber-300">{striker?.runs ?? 0}*</span>
            <span className="text-slate-400 text-[10px]">({striker?.balls ?? 0})</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-slate-300 truncate max-w-[80px]">{nonStriker?.name ? nonStriker.name.split(' ').pop() : 'Non-Striker'}</span>
            <span className="font-bold text-white">{nonStriker?.runs ?? 0}</span>
            <span className="text-slate-400 text-[10px]">({nonStriker?.balls ?? 0})</span>
          </div>
        </div>

        {/* BOWLER */}
        <div className="flex items-center gap-2 px-3 py-1.5 border-r border-white/10 text-xs font-mono shrink-0">
          <span className="text-slate-400 text-[10px] uppercase font-bold">BOWL:</span>
          <span className="font-bold text-white truncate max-w-[85px]">{bowler?.name ? bowler.name.split(' ').pop() : 'Bowler'}</span>
          <span className="font-black text-rose-400">{bowler?.wickets ?? 0}-{bowler?.runsConceded ?? bowler?.runs ?? 0}</span>
          <span className="text-[10px] text-cyan-300">({bowler?.overs ?? '0.0'})</span>
        </div>

        {/* CURRENT OVER & CRR / RRR */}
        <div className="flex-1 flex items-center justify-between px-3 py-1.5 gap-2 text-xs">
          <CurrentOverDisplay balls={currentOverBalls || []} stylePreset="broadcast_capsules" maxBalls={6} />
          <div className="flex items-center gap-2 font-mono text-[11px] text-right shrink-0">
            {target ? (
              <span className="text-amber-300 font-bold bg-amber-500/20 px-2 py-0.5 rounded border border-amber-500/40">
                Need {runsRequired} off {ballsRemaining}b (RRR {requiredRunRate || '9.0'})
              </span>
            ) : (
              <span className="text-slate-300 font-bold">CRR <strong className="text-white">{currentRunRate.toFixed(2)}</strong></span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * STYLE B: Premium Layered Television Scorebug
 * Multi-tiered championship presentation with gold accents and duel metrics
 */
export const StyleB_PremiumLayeredScorebug: React.FC<ScorebugProps> = ({
  matchState,
  template,
  activeSponsor,
}) => {
  const {
    battingTeamShort,
    battingTeamName,
    battingTeamLogo,
    runs,
    wickets,
    overs,
    currentRunRate,
    target,
    requiredRunRate,
    runsRequired,
    ballsRemaining,
    striker,
    nonStriker,
    bowler,
    partnershipRuns,
    currentOverBalls,
    competitionName,
  } = matchState;

  const teamCode = battingTeamShort || (battingTeamName ? battingTeamName.slice(0, 3).toUpperCase() : 'BATT');

  return (
    <div className="w-full flex flex-col items-center select-none font-sans drop-shadow-2xl">
      <div className="w-full max-w-4xl rounded-2xl bg-gradient-to-b from-[#18181B] to-[#09090B] border-2 border-amber-400/70 p-2.5 shadow-[0_15px_40px_rgba(0,0,0,0.8)] text-white space-y-2">
        {/* TOP LAYER: TOURNAMENT / SPONSOR / CHASE HEADER */}
        <div className="flex items-center justify-between px-2 pb-1.5 border-b border-white/15 text-[11px]">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-black text-[10px] uppercase tracking-wider flex items-center gap-1">
              <Trophy className="w-3 h-3" /> {competitionName || 'CHAMPIONSHIP'}
            </span>
            <span className="flex items-center gap-1 text-rose-400 font-black uppercase text-[10px]">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" /> LIVE BROADCAST
            </span>
          </div>
          {target ? (
            <div className="font-mono text-amber-300 font-bold bg-amber-950/70 px-2.5 py-0.5 rounded-full border border-amber-500/40">
              TARGET {target} • NEED {runsRequired} FROM {ballsRemaining} BALLS (RRR {requiredRunRate || '9.0'})
            </div>
          ) : (
            <div className="font-mono text-slate-300 text-xs">
              CRR: <strong className="text-white">{currentRunRate.toFixed(2)}</strong> • PARTNERSHIP: <strong className="text-amber-300">{partnershipRuns || 0}</strong>
            </div>
          )}
        </div>

        {/* BOTTOM LAYER: MAIN SCORE + BATTERS + BOWLER + THIS OVER */}
        <div className="grid grid-cols-12 gap-3 items-center">
          {/* SCORE PILLAR */}
          <div className="col-span-4 flex items-center gap-3 bg-white/5 p-2 rounded-xl border border-white/10">
            {battingTeamLogo ? (
              <img src={battingTeamLogo} alt="" className="w-11 h-11 rounded-xl object-cover border border-amber-400/80 shadow-md" />
            ) : (
              <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-amber-600 to-yellow-400 text-slate-950 font-black text-sm flex items-center justify-center border border-yellow-200">
                {teamCode}
              </div>
            )}
            <div>
              <div className="text-[11px] font-black uppercase text-amber-400">{battingTeamName || teamCode}</div>
              <div className="flex items-baseline gap-1.5 font-mono">
                <span className="text-3xl font-black text-white tracking-tight leading-none">{runs}/{wickets}</span>
                <span className="text-xs text-amber-300 font-bold">({overs} ov)</span>
              </div>
            </div>
          </div>

          {/* ACTIVE PLAYERS PILLAR */}
          <div className="col-span-5 flex flex-col justify-between h-full bg-white/5 p-2 rounded-xl border border-white/10 text-xs font-mono">
            <div className="flex items-center justify-between">
              <span className="text-white font-bold flex items-center gap-1">
                <span className="text-amber-400">🏏</span> {striker?.name ? striker.name.split(' ').pop() : 'Striker'}
              </span>
              <span className="font-black text-amber-300">{striker?.runs ?? 0}* <span className="text-slate-400 text-[10px]">({striker?.balls ?? 0}b)</span></span>
            </div>
            <div className="flex items-center justify-between border-t border-white/10 pt-1">
              <span className="text-slate-300">{nonStriker?.name ? nonStriker.name.split(' ').pop() : 'Non-Striker'}</span>
              <span className="font-bold text-white">{nonStriker?.runs ?? 0} <span className="text-slate-400 text-[10px]">({nonStriker?.balls ?? 0}b)</span></span>
            </div>
          </div>

          {/* BOWLER & OVER PILLAR */}
          <div className="col-span-3 flex flex-col justify-between h-full bg-white/5 p-2 rounded-xl border border-white/10 text-xs">
            <div className="flex items-center justify-between font-mono">
              <span className="text-slate-300 truncate font-bold">{bowler?.name ? bowler.name.split(' ').pop() : 'Bowler'}</span>
              <span className="text-rose-400 font-black">{bowler?.wickets ?? 0}-{bowler?.runsConceded ?? bowler?.runs ?? 0}</span>
            </div>
            <div className="pt-1 flex items-center justify-end">
              <CurrentOverDisplay balls={currentOverBalls || []} stylePreset="premium_animated" maxBalls={6} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * STYLE C: Minimal Modern Scorebug
 * Scandinavian typographic framing, high data density, floating ticker aesthetic
 */
export const StyleC_MinimalModernScorebug: React.FC<ScorebugProps> = ({
  matchState,
  template,
  activeSponsor,
}) => {
  const {
    battingTeamShort,
    battingTeamName,
    runs,
    wickets,
    overs,
    currentRunRate,
    striker,
    bowler,
    target,
    runsRequired,
    ballsRemaining,
    currentOverBalls,
  } = matchState;

  const teamCode = battingTeamShort || (battingTeamName ? battingTeamName.slice(0, 3).toUpperCase() : 'BATT');

  return (
    <div className="w-full flex flex-col items-center select-none font-mono drop-shadow-2xl">
      <div className="flex items-center gap-4 bg-slate-950/90 border border-slate-700/80 rounded-full px-5 py-2 shadow-2xl backdrop-blur-xl text-white text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-black text-cyan-400 uppercase tracking-wider">{teamCode}</span>
          <span className="text-lg font-black text-white">{runs}/{wickets}</span>
          <span className="text-slate-400">({overs})</span>
        </div>

        <span className="text-slate-600">|</span>

        <div className="flex items-center gap-1.5">
          <span className="text-amber-400">🏏</span>
          <span className="font-bold text-slate-200">{striker?.name ? striker.name.split(' ').pop() : 'Striker'}</span>
          <span className="font-black text-amber-300">{striker?.runs}*</span>
          <span className="text-[10px] text-slate-400">({striker?.balls})</span>
        </div>

        <span className="text-slate-600">|</span>

        <div className="flex items-center gap-1.5">
          <span className="text-slate-400">B:</span>
          <span className="text-slate-200">{bowler?.name ? bowler.name.split(' ').pop() : 'Bowler'}</span>
          <span className="font-bold text-rose-400">{bowler?.wickets}-{bowler?.runsConceded ?? bowler?.runs}</span>
        </div>

        <span className="text-slate-600">|</span>

        <CurrentOverDisplay balls={currentOverBalls || []} stylePreset="minimal_ticker" maxBalls={6} />

        {target && (
          <span className="bg-amber-500/20 text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-500/40 text-[10px]">
            Need {runsRequired} ({ballsRemaining}b)
          </span>
        )}
      </div>
    </div>
  );
};

/**
 * STYLE D: Team-Colour Scorebug
 * Dynamic two-tone background celebrating team identities with high-contrast score
 */
export const StyleD_TeamColourScorebug: React.FC<ScorebugProps> = ({
  matchState,
  template,
  activeSponsor,
}) => {
  const {
    battingTeamShort,
    battingTeamName,
    battingTeamLogo,
    bowlingTeamShort,
    bowlingTeamName,
    runs,
    wickets,
    overs,
    striker,
    nonStriker,
    bowler,
    currentRunRate,
    target,
    currentOverBalls,
  } = matchState;

  const batCode = battingTeamShort || (battingTeamName ? battingTeamName.slice(0, 3).toUpperCase() : 'BAT');
  const bowlCode = bowlingTeamShort || (bowlingTeamName ? bowlingTeamName.slice(0, 3).toUpperCase() : 'BOWL');

  return (
    <div className="w-full flex flex-col items-center select-none font-sans drop-shadow-2xl">
      <div className="flex items-stretch rounded-2xl overflow-hidden shadow-2xl border-2 border-white/20 max-w-4xl w-full">
        {/* BATTING TEAM SIDE (Primary Team Color) */}
        <div className="flex-1 bg-gradient-to-r from-sky-700 via-blue-800 to-indigo-900 p-3 text-white flex items-center justify-between border-r-2 border-white/20">
          <div className="flex items-center gap-3">
            {battingTeamLogo ? (
              <img src={battingTeamLogo} alt="" className="w-10 h-10 rounded-full object-cover border-2 border-white shadow" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-white text-blue-900 font-black flex items-center justify-center text-sm shadow">
                {batCode.slice(0, 2)}
              </div>
            )}
            <div>
              <div className="text-xs font-black uppercase tracking-wider text-sky-200">{battingTeamName}</div>
              <div className="flex items-baseline gap-2 font-mono">
                <span className="text-3xl font-black text-yellow-300 drop-shadow">{runs}/{wickets}</span>
                <span className="text-xs text-sky-100 font-bold font-mono">({overs} ov)</span>
              </div>
            </div>
          </div>

          <div className="text-right text-xs font-mono">
            <div className="text-white font-bold truncate max-w-[120px]">{striker?.name} <span className="text-yellow-300 font-black">{striker?.runs}*</span></div>
            <div className="text-sky-200 truncate max-w-[120px]">{nonStriker?.name} <span className="font-bold">{nonStriker?.runs}</span></div>
          </div>
        </div>

        {/* BOWLING TEAM SIDE (Secondary Team Color) */}
        <div className="flex-1 bg-gradient-to-r from-slate-900 via-slate-850 to-slate-950 p-3 text-white flex items-center justify-between">
          <div className="text-xs font-mono">
            <div className="text-slate-400 text-[10px] uppercase font-bold">{bowlingTeamName} (Fielding)</div>
            <div className="text-white font-bold truncate max-w-[120px]">{bowler?.name}</div>
            <div className="text-rose-400 font-bold">{bowler?.wickets}-{bowler?.runsConceded ?? bowler?.runs} <span className="text-slate-400">({bowler?.overs})</span></div>
          </div>

          <div className="flex flex-col items-end gap-1">
            <CurrentOverDisplay balls={currentOverBalls || []} stylePreset="team_colour" maxBalls={6} teamColor="#38BDF8" />
            <div className="text-[10px] font-mono text-slate-300 font-bold">
              CRR: <strong className="text-white">{currentRunRate.toFixed(2)}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * STYLE E: Dark Stadium Scorebug
 * Pure OLED pitch black matrix with radiant floodlight neon green & cyan LED numbers
 */
export const StyleE_DarkStadiumScorebug: React.FC<ScorebugProps> = ({
  matchState,
  template,
  activeSponsor,
}) => {
  const {
    battingTeamShort,
    battingTeamName,
    runs,
    wickets,
    overs,
    striker,
    bowler,
    target,
    currentOverBalls,
  } = matchState;

  const teamCode = battingTeamShort || (battingTeamName ? battingTeamName.slice(0, 3).toUpperCase() : 'BATT');

  return (
    <div className="w-full flex flex-col items-center select-none font-mono drop-shadow-[0_0_30px_rgba(34,197,94,0.3)]">
      <div className="w-full max-w-4xl bg-black border-2 border-emerald-500 rounded-2xl p-3 shadow-2xl text-white">
        <div className="flex items-center justify-between border-b border-emerald-950 pb-2">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span className="text-emerald-400 font-black text-sm uppercase tracking-widest">STADIUM LED SCOREBOARD</span>
          </div>
          <span className="text-emerald-300 text-xs font-bold uppercase">{battingTeamName}</span>
        </div>

        <div className="flex items-center justify-between pt-2">
          <div className="flex items-baseline gap-3">
            <span className="text-cyan-400 font-black text-xl uppercase">{teamCode}</span>
            <span className="text-4xl font-black text-emerald-400 tracking-tight">{runs}</span>
            <span className="text-2xl text-slate-400">/</span>
            <span className="text-3xl font-black text-rose-400">{wickets}</span>
            <span className="text-sm font-bold text-slate-400">OVERS: {overs}</span>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <div>
              <span className="text-slate-400">BAT: </span>
              <span className="text-emerald-300 font-bold">{striker?.name?.split(' ').pop()}</span>
              <span className="text-white font-black ml-1">{striker?.runs}*</span>
            </div>
            <div>
              <span className="text-slate-400">BOWL: </span>
              <span className="text-cyan-300 font-bold">{bowler?.name?.split(' ').pop()}</span>
              <span className="text-rose-400 font-black ml-1">{bowler?.wickets}-{bowler?.runsConceded ?? bowler?.runs}</span>
            </div>
          </div>

          <CurrentOverDisplay balls={currentOverBalls || []} stylePreset="simple_balls" maxBalls={6} />
        </div>
      </div>
    </div>
  );
};

/**
 * STYLE F: Tournament & Sponsor Commercial Scorebug
 * Commercial television presentation with prominent partner banner and gold trophy badge
 */
export const StyleF_TournamentSponsorScorebug: React.FC<ScorebugProps> = ({
  matchState,
  template,
  activeSponsor,
}) => {
  const {
    battingTeamShort,
    battingTeamName,
    battingTeamLogo,
    runs,
    wickets,
    overs,
    striker,
    bowler,
    target,
    runsRequired,
    ballsRemaining,
    currentOverBalls,
    competitionName,
  } = matchState;

  const teamCode = battingTeamShort || (battingTeamName ? battingTeamName.slice(0, 3).toUpperCase() : 'BATT');
  const sponsorName = activeSponsor?.name || 'CRICSPHERE OFFICIAL BROADCAST';

  return (
    <div className="w-full flex flex-col items-center select-none font-sans drop-shadow-2xl">
      <div className="w-full max-w-5xl rounded-2xl overflow-hidden bg-slate-950 border-2 border-amber-500 shadow-2xl text-white">
        {/* TOP SPONSOR & TOURNAMENT MARQUEE */}
        <div className="bg-gradient-to-r from-amber-600 via-yellow-500 to-amber-600 px-4 py-1 flex items-center justify-between text-slate-950 text-xs font-black uppercase tracking-wider">
          <div className="flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5" />
            <span>{competitionName || 'TOURNAMENT PREMIER LEAGUE'}</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="opacity-75 text-[10px]">POWERED BY</span>
            <span className="underline decoration-slate-950">{sponsorName}</span>
          </div>
        </div>

        {/* MAIN SCOREBAR BODY */}
        <div className="p-3 bg-gradient-to-r from-slate-950 via-[#111827] to-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {battingTeamLogo ? (
              <img src={battingTeamLogo} alt="" className="w-10 h-10 rounded-full object-cover border border-amber-400" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-amber-500 text-slate-950 font-black flex items-center justify-center text-sm">
                {teamCode.slice(0, 2)}
              </div>
            )}
            <div>
              <div className="text-[10px] text-amber-400 font-bold uppercase">{battingTeamName}</div>
              <div className="flex items-baseline gap-2 font-mono">
                <span className="text-2xl font-black text-white">{runs}-{wickets}</span>
                <span className="text-xs text-amber-300 font-bold">({overs} ov)</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono border-x border-white/10 px-4">
            <div>
              <span className="text-amber-400">🏏</span> <strong className="text-white">{striker?.name?.split(' ').pop()}</strong>
              <span className="text-amber-300 font-black ml-1">{striker?.runs}* ({striker?.balls}b)</span>
            </div>
            <div>
              <span className="text-slate-400">BOWL:</span> <strong className="text-white">{bowler?.name?.split(' ').pop()}</strong>
              <span className="text-rose-400 font-black ml-1">{bowler?.wickets}-{bowler?.runsConceded ?? bowler?.runs}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <CurrentOverDisplay balls={currentOverBalls || []} stylePreset="broadcast_capsules" maxBalls={6} />
            {target && (
              <div className="text-right text-[11px] font-mono text-amber-300 font-bold">
                Target {target} • Need {runsRequired}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

