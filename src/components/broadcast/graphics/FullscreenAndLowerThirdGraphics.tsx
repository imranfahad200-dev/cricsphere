import React, { useState } from 'react';
import {
  BroadcastMatchState,
  BroadcastTemplateConfig,
  BroadcastActiveGraphic,
  BroadcastSponsor,
} from '../../../types';
import {
  Sparkles,
  Flame,
  Award,
  Zap,
  Target,
  Trophy,
  Users,
  Clock,
  Shield,
  AlertCircle,
  HelpCircle,
  Coffee,
  CloudRain,
  Radio,
} from 'lucide-react';
import {
  resolvePlayerBroadcastImage,
  CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE,
} from '../../../services/broadcastPlayerResolver';
import { getInternationalBranding } from '../../../services/internationalBroadcastThemes';
import {
  InternationalBroadcasterBug,
  renderInternationalBallDots,
} from './ScorebugVariations';

interface GraphicSubProps {
  matchState: BroadcastMatchState;
  activeGraphic?: BroadcastActiveGraphic | null;
  template: BroadcastTemplateConfig;
  sponsor?: BroadcastSponsor | null;
}

/**
 * Wicket Celebration & Fall-of-Wicket Card
 * Displays dismissed player photo, bowler photo, dismissal details, and match situation
 */
export const WicketGraphic: React.FC<GraphicSubProps> = ({
  matchState,
  activeGraphic,
  template,
  sponsor,
}) => {
  const { runs, wickets, overs, striker, bowler, battingTeamName, bowlingTeamName } = matchState;
  const data = activeGraphic?.data;

  const dismissedId = data?.dismissedBatterId || data?.playerId;
  const dismissedName = data?.dismissedBatter || data?.playerName || striker.name;
  const dismissedRuns = data?.runs !== undefined ? data.runs : striker.runs;
  const dismissedBalls = data?.balls !== undefined ? data.balls : striker.balls;
  const dismissalType = data?.dismissalType || 'OUT';

  const bowlerId = data?.bowlerId || bowler.id;
  const bowlerName = data?.bowlerName || bowler.name;

  // Resolve player images using centralized resolver with fallback protection
  const [batterImgSrc, setBatterImgSrc] = useState<string>(() =>
    resolvePlayerBroadcastImage(dismissedId, {
      photoUrl: data?.dismissedBatterPhoto || data?.playerPhoto,
      name: dismissedName,
    })
  );

  const [bowlerImgSrc, setBowlerImgSrc] = useState<string>(() =>
    resolvePlayerBroadcastImage(bowlerId, {
      photoUrl: data?.bowlerPhoto,
      name: bowlerName,
    })
  );

  return (
    <div className="flex flex-col items-center justify-center p-4 select-none animate-in fade-in zoom-in-95 duration-200">
      <div
        className="w-full max-w-xl rounded-2xl border-2 border-rose-500/90 shadow-[0_0_60px_rgba(244,63,94,0.4)] overflow-hidden backdrop-blur-2xl text-white font-sans"
        style={{ backgroundColor: `${template.backgroundColor}F5` }}
      >
        {/* TOP IMPACT BADGE */}
        <div className="bg-gradient-to-r from-rose-700 via-rose-600 to-rose-700 px-6 py-3.5 flex items-center justify-between text-white border-b border-rose-400/40">
          <div className="flex items-center gap-2.5">
            <Flame className="w-6 h-6 text-amber-300 animate-bounce" />
            <span className="text-2xl font-black uppercase tracking-widest">
              WICKET {wickets ? `#${wickets}` : ''}!
            </span>
          </div>
          <div className="text-right font-mono text-base font-black text-rose-100">
            {runs}/{wickets} <span className="text-xs font-normal opacity-80">({overs} ov)</span>
          </div>
        </div>

        {/* DETAILS BODY */}
        <div className="p-6 space-y-4">
          <div className="flex items-center gap-4 border-b border-slate-800 pb-4">
            {/* DISMISSED BATTER PHOTO */}
            <div className="relative w-20 h-20 rounded-2xl overflow-hidden bg-slate-900 border-2 border-rose-500/80 shadow-md shrink-0">
              <img
                src={batterImgSrc}
                alt={dismissedName}
                referrerPolicy="no-referrer"
                onError={() => setBatterImgSrc(CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE)}
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute bottom-0 inset-x-0 bg-rose-600/90 text-[9px] font-black uppercase text-center py-0.5 tracking-wider">
                OUT
              </div>
            </div>

            {/* BATTER INFO */}
            <div className="flex-1 min-w-0">
              <div className="text-[11px] uppercase tracking-wider text-rose-400 font-bold">
                {battingTeamName}
              </div>
              <div className="text-2xl font-black text-white truncate">{dismissedName}</div>
              <div className="text-xs text-slate-300 font-mono mt-0.5 truncate">
                {dismissalType} {bowlerName ? `b ${bowlerName}` : ''}
              </div>
            </div>

            {/* SCORE RUNS */}
            <div className="text-right font-mono shrink-0">
              <div className="text-3xl font-black text-amber-400">{dismissedRuns}</div>
              <div className="text-xs text-slate-400">({dismissedBalls}b)</div>
            </div>
          </div>

          {/* BOWLER INFO BAR */}
          <div className="flex items-center justify-between text-xs text-slate-300 bg-slate-900/80 px-4 py-2.5 rounded-xl border border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full overflow-hidden bg-slate-800 border border-slate-700 shrink-0">
                <img
                  src={bowlerImgSrc}
                  alt={bowlerName}
                  referrerPolicy="no-referrer"
                  onError={() => setBowlerImgSrc(CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE)}
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div>
                <div className="text-[10px] uppercase text-slate-400 font-bold">Bowler</div>
                <div className="font-extrabold text-white">{bowlerName}</div>
              </div>
            </div>
            <div className="text-right font-mono">
              <div className="text-slate-400 text-[10px] uppercase">{bowlingTeamName}</div>
              <div className="text-emerald-400 font-bold">
                {bowler.wickets}w - {bowler.runs}r ({bowler.overs} ov)
              </div>
            </div>
          </div>

          {sponsor && (
            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
              <span className="uppercase text-[10px] tracking-wider text-slate-500">Wicket Partner</span>
              <span className="font-bold text-amber-300 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" />
                {sponsor.name}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * Boundary 4 & 6 Celebrations
 * Displays high-impact animations, batter photo, name, team, and match score
 */
export const BoundaryGraphic: React.FC<GraphicSubProps & { isSix?: boolean }> = ({
  matchState,
  activeGraphic,
  template,
  sponsor,
  isSix,
}) => {
  const { striker, runs, wickets, overs, battingTeamName, battingTeamLogo, competitionName } = matchState;
  const data = activeGraphic?.data;

  const batterId = data?.batterId || striker.id;
  const batterName = data?.batter || data?.batterName || striker.name;
  const batterRuns = striker.runs;
  const batterBalls = striker.balls;

  const title = isSix ? 'MAXIMUM SIX!' : 'FOUR! BOUNDARY';
  const themeGradient = isSix
    ? 'from-amber-500 via-yellow-400 to-amber-600 text-slate-950'
    : 'from-sky-500 via-blue-500 to-indigo-600 text-white';

  const [batterImgSrc, setBatterImgSrc] = useState<string>(() =>
    resolvePlayerBroadcastImage(batterId, {
      photoUrl: data?.batterPhoto || data?.playerPhoto,
      name: batterName,
    })
  );

  return (
    <div className="flex flex-col items-center justify-center p-4 select-none animate-in fade-in slide-in-from-bottom-8 duration-200">
      <div
        className="w-full max-w-lg rounded-2xl border-2 border-white/20 shadow-[0_0_50px_rgba(245,158,11,0.35)] overflow-hidden backdrop-blur-2xl text-white font-sans"
        style={{ backgroundColor: `${template.backgroundColor}F0` }}
      >
        {/* HEADER BAR */}
        <div className={`px-6 py-3.5 flex items-center justify-between bg-gradient-to-r ${themeGradient} shadow-md`}>
          <div className="flex items-center gap-3">
            <Zap className="w-8 h-8 animate-spin shrink-0" />
            <div>
              <div className="text-2xl font-black uppercase tracking-wider">{title}</div>
              <div className="text-[10px] font-bold tracking-widest uppercase opacity-90">
                {competitionName || 'CricSphere Premier Match'}
              </div>
            </div>
          </div>
          <div className="text-right font-mono font-black text-3xl">
            {isSix ? '6' : '4'}
          </div>
        </div>

        {/* BATSMAN PHOTO & STATS */}
        <div className="p-5 flex items-center gap-4">
          {/* BATTER PHOTO */}
          <div className="relative w-18 h-18 rounded-2xl overflow-hidden bg-slate-900 border-2 border-amber-400/70 shadow-lg shrink-0">
            <img
              src={batterImgSrc}
              alt={batterName}
              referrerPolicy="no-referrer"
              onError={() => setBatterImgSrc(CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE)}
              className="w-full h-full object-cover object-top"
            />
            {battingTeamLogo && (
              <img
                src={battingTeamLogo}
                alt="team"
                className="absolute bottom-1 right-1 w-5 h-5 rounded-full border border-white/40 bg-slate-900"
              />
            )}
          </div>

          {/* BATTER DETAILS */}
          <div className="flex-1 min-w-0">
            <div className="text-[11px] uppercase text-amber-400 font-bold tracking-wider">
              {battingTeamName}
            </div>
            <div className="text-xl font-black text-white truncate">{batterName}</div>
            <div className="text-xs text-slate-300 font-mono mt-0.5">
              Score: <span className="text-white font-bold">{runs}/{wickets}</span> ({overs} ov)
            </div>
          </div>

          {/* INDIVIDUAL RUNS */}
          <div className="text-right font-mono shrink-0">
            <div className="text-2xl font-black text-amber-400">
              {batterRuns}*
            </div>
            <div className="text-xs text-slate-400">({batterBalls} balls)</div>
          </div>
        </div>

        {sponsor && (
          <div className="px-4 py-2 bg-slate-900/80 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span className="text-[10px] uppercase font-bold text-slate-500">Boundary Partner</span>
            <span className="font-bold text-amber-300 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              {sponsor.name}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Streak Sixes Celebration (3, 5, or 6 Consecutive Sixes)
 */
export const StreakSixesGraphic: React.FC<
  GraphicSubProps & { streakCount: 3 | 5 | 6 }
> = ({ matchState, activeGraphic, template, streakCount }) => {
  const { striker, runs, wickets, overs, battingTeamName, battingTeamLogo } = matchState;
  const data = activeGraphic?.data;

  const batterId = data?.batterId || striker.id;
  const batterName = data?.batter || data?.batterName || striker.name;

  const headlines: Record<number, string> = {
    3: 'THREE SIXES IN A ROW!',
    5: 'FIVE SIXES IN A ROW!',
    6: 'SIX SIXES IN A ROW! HISTORY MADE!',
  };

  const [batterImgSrc, setBatterImgSrc] = useState<string>(() =>
    resolvePlayerBroadcastImage(batterId, {
      photoUrl: data?.batterPhoto || data?.playerPhoto,
      name: batterName,
    })
  );

  return (
    <div className="flex flex-col items-center justify-center p-4 select-none animate-in fade-in zoom-in-95 duration-200">
      <div
        className="w-full max-w-xl rounded-2xl border-2 border-amber-400 shadow-[0_0_70px_rgba(245,158,11,0.5)] overflow-hidden backdrop-blur-2xl text-white font-sans"
        style={{ backgroundColor: `${template.backgroundColor}F5` }}
      >
        {/* BANNER */}
        <div className="bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-600 px-6 py-4 flex items-center justify-between text-slate-950 font-black">
          <div className="flex items-center gap-2.5">
            <Flame className="w-7 h-7 text-rose-600 animate-bounce" />
            <span className="text-xl md:text-2xl uppercase tracking-wider">
              {headlines[streakCount] || 'CONSECUTIVE MAXIMUMS!'}
            </span>
          </div>
          <Sparkles className="w-6 h-6 text-slate-950 animate-spin" />
        </div>

        {/* CONTENT */}
        <div className="p-6 space-y-4">
          <div className="flex items-center gap-4">
            <div className="relative w-20 h-20 rounded-2xl overflow-hidden bg-slate-900 border-2 border-amber-400 shadow-xl shrink-0">
              <img
                src={batterImgSrc}
                alt={batterName}
                referrerPolicy="no-referrer"
                onError={() => setBatterImgSrc(CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE)}
                className="w-full h-full object-cover object-top"
              />
              {battingTeamLogo && (
                <img
                  src={battingTeamLogo}
                  alt="team"
                  className="absolute bottom-1 right-1 w-5 h-5 rounded-full border border-white/50"
                />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="text-xs uppercase text-amber-400 font-bold tracking-wider">
                {battingTeamName}
              </div>
              <div className="text-2xl font-black text-white truncate">{batterName}</div>
              <div className="text-xs text-slate-400 font-mono mt-0.5">
                Match Score: {runs}/{wickets} ({overs} ov)
              </div>
            </div>

            <div className="text-right font-mono shrink-0">
              <div className="text-3xl font-black text-amber-400">{striker.runs}*</div>
              <div className="text-xs text-slate-400">({striker.balls}b, {striker.sixes}x 6s)</div>
            </div>
          </div>

          {/* STREAK BALLS SEQUENCE BADGES */}
          <div className="bg-slate-900/90 rounded-xl p-3 border border-amber-400/30 flex items-center justify-between">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Consecutive Deliveries:
            </div>
            <div className="flex items-center gap-2">
              {Array.from({ length: streakCount }).map((_, idx) => (
                <div
                  key={idx}
                  className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-400 to-yellow-600 text-slate-950 font-black font-mono flex items-center justify-center text-sm shadow-[0_0_12px_rgba(245,158,11,0.6)] animate-pulse"
                >
                  6
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Hat-Trick Celebration Graphic
 * 3 Wickets in 3 Deliveries by the same Bowler
 */
export const HatTrickGraphic: React.FC<GraphicSubProps> = ({
  matchState,
  activeGraphic,
  template,
}) => {
  const { bowler, runs, wickets, overs, bowlingTeamName } = matchState;
  const data = activeGraphic?.data;

  const bowlerId = data?.bowlerId || bowler.id;
  const bowlerName = data?.bowlerName || bowler.name;

  const [bowlerImgSrc, setBowlerImgSrc] = useState<string>(() =>
    resolvePlayerBroadcastImage(bowlerId, {
      photoUrl: data?.bowlerPhoto,
      name: bowlerName,
    })
  );

  const wicketsList: Array<{ name: string; type: string }> = data?.wicketsSequence || [
    { name: 'Wicket 1', type: 'Out' },
    { name: 'Wicket 2', type: 'Out' },
    { name: 'Wicket 3', type: 'Out' },
  ];

  return (
    <div className="flex flex-col items-center justify-center p-4 select-none animate-in fade-in zoom-in-95 duration-200">
      <div
        className="w-full max-w-xl rounded-2xl border-2 border-purple-500 shadow-[0_0_70px_rgba(168,85,247,0.45)] overflow-hidden backdrop-blur-2xl text-white font-sans"
        style={{ backgroundColor: `${template.backgroundColor}F5` }}
      >
        {/* TOP IMPACT BANNER */}
        <div className="bg-gradient-to-r from-purple-700 via-indigo-600 to-purple-700 px-6 py-4 flex items-center justify-between text-white border-b border-purple-400/40">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-7 h-7 text-amber-300 animate-bounce" />
            <span className="text-2xl font-black uppercase tracking-widest">
              HAT-TRICK!
            </span>
          </div>
          <div className="font-mono text-sm font-black text-purple-200">
            {runs}/{wickets} ({overs} ov)
          </div>
        </div>

        {/* BOWLER PROFILE */}
        <div className="p-6 space-y-4">
          <div className="flex items-center gap-4">
            <div className="relative w-20 h-20 rounded-2xl overflow-hidden bg-slate-900 border-2 border-purple-400 shadow-xl shrink-0">
              <img
                src={bowlerImgSrc}
                alt={bowlerName}
                referrerPolicy="no-referrer"
                onError={() => setBowlerImgSrc(CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE)}
                className="w-full h-full object-cover object-top"
              />
            </div>

            <div className="flex-1 min-w-0">
              <div className="text-xs uppercase text-purple-400 font-bold tracking-wider">
                {bowlingTeamName}
              </div>
              <div className="text-2xl font-black text-white truncate">{bowlerName}</div>
              <div className="text-xs text-slate-300 font-mono mt-0.5">
                Figures: <strong className="text-amber-400">{bowler.wickets}w - {bowler.runs}r</strong> ({bowler.overs} ov)
              </div>
            </div>

            <div className="text-right shrink-0">
              <span className="px-3 py-1 rounded-full bg-purple-500/30 border border-purple-400 text-purple-200 text-xs font-black uppercase tracking-wider">
                3 IN 3 BALLS
              </span>
            </div>
          </div>

          {/* 3 WICKETS LIST */}
          <div className="grid grid-cols-3 gap-2 pt-2">
            {wicketsList.slice(0, 3).map((w, idx) => (
              <div
                key={idx}
                className="bg-slate-900/90 p-2.5 rounded-xl border border-purple-500/30 text-center"
              >
                <div className="text-[10px] font-black text-purple-400 uppercase">
                  Wicket #{idx + 1}
                </div>
                <div className="text-xs font-bold text-white truncate mt-0.5">{w.name}</div>
                <div className="text-[10px] text-slate-400 font-mono truncate">{w.type}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Batter Graphics (Intro, Update, Milestone, Batter Out)
 */
export const BatterGraphic: React.FC<GraphicSubProps> = ({
  matchState,
  activeGraphic,
  template,
  sponsor,
}) => {
  const { striker } = matchState;
  const type = activeGraphic?.type || 'BATTER_UPDATE';
  const isMilestone = type === 'BATTER_MILESTONE';

  let badgeTitle = 'BATTER IN FOCUS';
  if (isMilestone) badgeTitle = striker.runs >= 100 ? 'HUNDRED! 100 RUNS' : striker.runs >= 50 ? 'FIFTY! 50 RUNS' : 'BATTING MILESTONE';

  return (
    <div className="flex flex-col items-center justify-center p-4 select-none animate-in fade-in zoom-in-95 duration-200">
      <div
        className="w-full max-w-xl rounded-2xl border border-slate-700/80 shadow-2xl overflow-hidden backdrop-blur-2xl text-white font-sans"
        style={{ backgroundColor: `${template.backgroundColor}F5` }}
      >
        <div
          className="px-6 py-3 flex items-center justify-between border-b border-slate-700/60"
          style={{ backgroundColor: `${template.primaryColor}25` }}
        >
          <div className="flex items-center gap-2">
            {isMilestone ? <Trophy className="w-5 h-5 text-amber-400 animate-pulse" /> : <Award className="w-5 h-5 text-cyan-400" />}
            <span className="font-black text-sm uppercase tracking-wider" style={{ color: template.primaryColor }}>
              {badgeTitle}
            </span>
          </div>
          <span className="text-xs font-mono text-slate-400 uppercase">CricSphere Official</span>
        </div>

        <div className="p-6 flex items-center justify-between">
          <div>
            <div className="text-3xl font-black text-white">{striker.name}</div>
            <div className="text-xs text-slate-400 uppercase tracking-wider mt-1">
              Top Order Batter • Strike Rate: {striker.strikeRate.toFixed(1)}
            </div>
          </div>
          <div className="text-right font-mono">
            <div className="text-4xl font-black text-amber-400">{striker.runs}</div>
            <div className="text-xs text-slate-400">Balls: {striker.balls}</div>
          </div>
        </div>

        <div className="grid grid-cols-4 bg-slate-900/60 border-t border-slate-800 text-center py-3 text-xs font-mono">
          <div>
            <div className="text-slate-400 text-[10px]">FOURS</div>
            <div className="text-base font-bold text-white">{striker.fours}</div>
          </div>
          <div>
            <div className="text-slate-400 text-[10px]">SIXES</div>
            <div className="text-base font-bold text-white">{striker.sixes}</div>
          </div>
          <div>
            <div className="text-slate-400 text-[10px]">STRIKE RATE</div>
            <div className="text-base font-bold text-cyan-400">{striker.strikeRate.toFixed(0)}</div>
          </div>
          <div>
            <div className="text-slate-400 text-[10px]">DOTS / 1s</div>
            <div className="text-base font-bold text-slate-300">
              {Math.max(0, striker.balls - striker.fours - striker.sixes)}
            </div>
          </div>
        </div>

        {sponsor && (
          <div className="px-6 py-2 bg-slate-950/80 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
            <span className="text-[10px] uppercase tracking-wider">Milestone Powered By</span>
            <span className="font-bold text-amber-300">{sponsor.name}</span>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Bowler Graphics (Spell, Wickets, Milestones)
 */
export const BowlerGraphic: React.FC<GraphicSubProps> = ({
  matchState,
  activeGraphic,
  template,
  sponsor,
}) => {
  const { bowler } = matchState;
  const isMilestone = activeGraphic?.type === 'BOWLER_MILESTONE';

  return (
    <div className="flex flex-col items-center justify-center p-4 select-none animate-in fade-in zoom-in-95 duration-200">
      <div
        className="w-full max-w-xl rounded-2xl border border-slate-700/80 shadow-2xl overflow-hidden backdrop-blur-2xl text-white font-sans"
        style={{ backgroundColor: `${template.backgroundColor}F5` }}
      >
        <div
          className="px-6 py-3 flex items-center justify-between border-b border-slate-700/60"
          style={{ backgroundColor: `${template.accentColor}30` }}
        >
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-rose-400" />
            <span className="font-black text-sm uppercase tracking-wider text-rose-300">
              {isMilestone ? 'BOWLER MILESTONE!' : 'BOWLER SPELL FIGURES'}
            </span>
          </div>
          <span className="text-xs font-mono text-slate-400">Active Bowler</span>
        </div>

        <div className="p-6 flex items-center justify-between">
          <div>
            <div className="text-3xl font-black text-white">{bowler.name}</div>
            <div className="text-xs text-slate-400 uppercase tracking-wider mt-1">
              Current Spell • Economy: {bowler.economy.toFixed(2)}
            </div>
          </div>
          <div className="text-right font-mono">
            <div className="text-4xl font-black text-rose-400">
              {bowler.wickets} <span className="text-slate-500 text-2xl">/</span> {bowler.runs}
            </div>
            <div className="text-xs text-slate-400">Overs: {bowler.overs}</div>
          </div>
        </div>

        <div className="grid grid-cols-4 bg-slate-900/60 border-t border-slate-800 text-center py-3 text-xs font-mono">
          <div>
            <div className="text-slate-400 text-[10px]">OVERS</div>
            <div className="text-base font-bold text-white">{bowler.overs}</div>
          </div>
          <div>
            <div className="text-slate-400 text-[10px]">MAIDENS</div>
            <div className="text-base font-bold text-white">{bowler.maidens}</div>
          </div>
          <div>
            <div className="text-slate-400 text-[10px]">RUNS CONCEDED</div>
            <div className="text-base font-bold text-amber-400">{bowler.runs}</div>
          </div>
          <div>
            <div className="text-slate-400 text-[10px]">ECONOMY</div>
            <div className="text-base font-bold text-cyan-400">{bowler.economy.toFixed(2)}</div>
          </div>
        </div>

        {sponsor && (
          <div className="px-6 py-2 bg-slate-950/80 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
            <span className="text-[10px] uppercase">Official Bowling Partner</span>
            <span className="font-bold text-amber-300">{sponsor.name}</span>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Partnership Graphic with Batter Comparison Bars
 */
export const PartnershipGraphic: React.FC<GraphicSubProps> = ({
  matchState,
  template,
  sponsor,
}) => {
  const { striker, nonStriker, partnershipRuns, partnershipBalls } = matchState;

  const totalRuns = Math.max(1, striker.runs + nonStriker.runs);
  const strikerPercent = Math.round((striker.runs / totalRuns) * 100);
  const nonStrikerPercent = 100 - strikerPercent;

  return (
    <div className="flex flex-col items-center justify-center p-4 select-none animate-in fade-in duration-200">
      <div
        className="w-full max-w-xl rounded-2xl border border-slate-700/80 shadow-2xl overflow-hidden backdrop-blur-2xl text-white font-sans"
        style={{ backgroundColor: `${template.backgroundColor}F5` }}
      >
        <div className="bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-900 px-6 py-3 flex items-center justify-between border-b border-indigo-500/30">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-400" />
            <span className="font-black text-sm uppercase tracking-wider text-indigo-200">
              CURRENT PARTNERSHIP
            </span>
          </div>
          <div className="font-mono text-sm font-black text-amber-400">
            {partnershipRuns} RUNS <span className="text-xs text-slate-400">({partnershipBalls} balls)</span>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-extrabold text-lg text-white">{striker.name}</div>
              <div className="text-xs text-slate-400 font-mono">{striker.runs} runs ({striker.balls} balls)</div>
            </div>
            <div className="text-right">
              <div className="font-extrabold text-lg text-slate-200">{nonStriker.name}</div>
              <div className="text-xs text-slate-400 font-mono">{nonStriker.runs} runs ({nonStriker.balls} balls)</div>
            </div>
          </div>

          {/* CONTRIBUTION PROGRESS BAR */}
          <div className="space-y-1">
            <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden flex">
              <div style={{ width: `${strikerPercent}%` }} className="bg-amber-500 h-full transition-all" />
              <div style={{ width: `${nonStrikerPercent}%` }} className="bg-sky-500 h-full transition-all" />
            </div>
            <div className="flex justify-between text-[10px] font-mono text-slate-400">
              <span>{strikerPercent}% contribution</span>
              <span>{nonStrikerPercent}% contribution</span>
            </div>
          </div>
        </div>

        {sponsor && (
          <div className="px-6 py-2 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span className="text-[10px] uppercase">Partnership Partner</span>
            <span className="font-bold text-amber-300">{sponsor.name}</span>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Over Summary Graphic (End of Over Breakdown)
 */
export const OverSummaryGraphic: React.FC<GraphicSubProps> = ({
  matchState,
  template,
}) => {
  const { currentOverBalls, bowler, runs, wickets, overs } = matchState;

  const overRuns = currentOverBalls.reduce((acc, b) => acc + b.runs, 0);
  const overWickets = currentOverBalls.filter((b) => b.isWicket).length;

  return (
    <div className="flex flex-col items-center justify-center p-4 select-none animate-in fade-in duration-200">
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-700/80 shadow-2xl overflow-hidden backdrop-blur-2xl text-white font-sans"
        style={{ backgroundColor: `${template.backgroundColor}F5` }}
      >
        <div className="px-6 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-cyan-400" />
            <span className="font-black text-sm uppercase tracking-wider text-white">END OF OVER</span>
          </div>
          <span className="text-xs font-mono font-bold text-amber-400">Total: {runs}/{wickets}</span>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-400 uppercase font-bold">Bowler</div>
              <div className="text-xl font-black text-white">{bowler.name}</div>
            </div>
            <div className="text-right font-mono">
              <div className="text-xl font-bold text-rose-400">{overRuns} Runs • {overWickets} Wickets</div>
              <div className="text-xs text-slate-400">Overs: {overs}</div>
            </div>
          </div>

          <div className="flex items-center gap-2 justify-center py-2 bg-slate-900/50 rounded-xl border border-slate-800">
            {currentOverBalls.map((b, i) => (
              <span
                key={i}
                className={`w-8 h-8 rounded-full flex items-center justify-center font-mono text-xs font-bold border ${
                  b.isWicket
                    ? 'bg-rose-600 text-white border-rose-500 font-black animate-pulse'
                    : b.isSix
                    ? 'bg-amber-500 text-slate-950 border-amber-400 font-black'
                    : b.isFour
                    ? 'bg-sky-500 text-white border-sky-400 font-black'
                    : b.runs > 0
                    ? 'bg-slate-700 text-white border-slate-600'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                {b.text}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Match Situation & Projected Score
 */
export const MatchSituationGraphic: React.FC<GraphicSubProps> = ({
  matchState,
  template,
}) => {
  const { currentRunRate, requiredRunRate, target, runsRequired, ballsRemaining, runs, overs, totalOvers } = matchState;

  const projectedCurrent = Math.round(currentRunRate * totalOvers);
  const projected8 = Math.round(runs + (totalOvers - parseFloat(overs || '0')) * 8);
  const projected10 = Math.round(runs + (totalOvers - parseFloat(overs || '0')) * 10);

  return (
    <div className="flex flex-col items-center justify-center p-4 select-none animate-in fade-in duration-200">
      <div
        className="w-full max-w-xl rounded-2xl border border-slate-700/80 shadow-2xl overflow-hidden backdrop-blur-2xl text-white font-sans"
        style={{ backgroundColor: `${template.backgroundColor}F5` }}
      >
        <div className="px-6 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-amber-400" />
            <span className="font-black text-sm uppercase tracking-wider text-white">MATCH SITUATION</span>
          </div>
          <span className="text-xs font-mono text-cyan-400">CRR: {currentRunRate.toFixed(2)}</span>
        </div>

        <div className="p-6 space-y-4">
          {target !== undefined && runsRequired !== undefined ? (
            <div className="text-center p-4 rounded-xl bg-cyan-950/40 border border-cyan-800/60 font-mono space-y-1">
              <div className="text-xs uppercase text-cyan-300 font-bold">Target Equation</div>
              <div className="text-3xl font-black text-white">
                Need {runsRequired} runs from {ballsRemaining} balls
              </div>
              <div className="text-xs text-slate-400">
                Required Run Rate: <strong className="text-amber-400">{requiredRunRate || 'N/A'}</strong> RPO
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3 text-center font-mono">
              <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase">At Current RR</div>
                <div className="text-2xl font-black text-amber-400 mt-1">{projectedCurrent}</div>
              </div>
              <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase">At 8.00 RPO</div>
                <div className="text-2xl font-black text-sky-400 mt-1">{projected8}</div>
              </div>
              <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase">At 10.00 RPO</div>
                <div className="text-2xl font-black text-emerald-400 mt-1">{projected10}</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * Innings Break Graphic
 */
export const InningsBreakGraphic: React.FC<GraphicSubProps> = ({ matchState, template }) => {
  const { battingTeamName, runs, wickets, overs, totalOvers } = matchState;
  const target = runs + 1;

  return (
    <div className="flex flex-col items-center justify-center p-4 select-none animate-in fade-in duration-200">
      <div
        className="w-full max-w-xl rounded-2xl border-2 border-amber-500/80 shadow-[0_0_50px_rgba(245,158,11,0.25)] overflow-hidden backdrop-blur-2xl text-white font-sans"
        style={{ backgroundColor: `${template.backgroundColor}F5` }}
      >
        <div className="bg-gradient-to-r from-amber-600 to-amber-700 px-6 py-4 flex items-center justify-between text-slate-950 font-black">
          <span className="text-xl uppercase tracking-wider">INNINGS BREAK</span>
          <span className="font-mono text-sm uppercase">1st Innings Complete</span>
        </div>

        <div className="p-6 text-center space-y-4">
          <div>
            <div className="text-sm font-bold text-amber-400 uppercase">{battingTeamName}</div>
            <div className="text-5xl font-black font-mono my-2 text-white">
              {runs} <span className="text-slate-500 text-3xl">/</span> {wickets}
            </div>
            <div className="text-xs text-slate-400 font-mono">Completed {overs} of {totalOvers} Overs</div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 font-mono">
            <div className="text-xs uppercase text-slate-400">Target for 2nd Innings</div>
            <div className="text-3xl font-black text-cyan-400 mt-1">{target} RUNS</div>
            <div className="text-xs text-slate-400 mt-1">Required Run Rate: {(target / totalOvers).toFixed(2)} RPO</div>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Official Match Result Graphic
 */
export const MatchResultGraphic: React.FC<GraphicSubProps> = ({ matchState, template }) => {
  const { matchTitle, competitionName, matchStatus, statusNote, homeTeam, awayTeam } = matchState;

  return (
    <div className="flex flex-col items-center justify-center p-4 select-none animate-in fade-in zoom-in-95 duration-300">
      <div
        className="w-full max-w-2xl rounded-2xl border-2 border-emerald-500/80 shadow-[0_0_60px_rgba(16,185,129,0.3)] overflow-hidden backdrop-blur-2xl text-white font-sans"
        style={{ backgroundColor: `${template.backgroundColor}F5` }}
      >
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 px-6 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2">
            <Trophy className="w-6 h-6 text-amber-300 animate-bounce" />
            <span className="text-2xl font-black uppercase tracking-wider">MATCH COMPLETED</span>
          </div>
          <span className="text-xs font-mono font-bold opacity-80 uppercase">{competitionName}</span>
        </div>

        <div className="p-6 text-center space-y-4">
          <div className="text-slate-400 text-xs uppercase tracking-wider">{matchTitle}</div>
          <div className="text-2xl font-black text-emerald-400 leading-snug">
            {statusNote || matchStatus || `${homeTeam} vs ${awayTeam}`}
          </div>
          <div className="text-xs text-slate-500 font-mono uppercase tracking-widest">
            Official CricSphere Broadcast Result Verified
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Toss & Playing XI Graphics
 */
export const TossAndTeamGraphic: React.FC<GraphicSubProps> = ({ matchState, template }) => {
  const { homeTeam, awayTeam, venue, statusNote } = matchState;

  return (
    <div className="flex flex-col items-center justify-center p-4 select-none animate-in fade-in duration-200">
      <div
        className="w-full max-w-xl rounded-2xl border border-slate-700/80 shadow-2xl overflow-hidden backdrop-blur-2xl text-white font-sans"
        style={{ backgroundColor: `${template.backgroundColor}F5` }}
      >
        <div className="px-6 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Radio className="w-5 h-5 text-amber-400" />
            <span className="font-black text-sm uppercase tracking-wider text-white">MATCH TOSS & SQUAD</span>
          </div>
          <span className="text-xs text-slate-400">{venue}</span>
        </div>

        <div className="p-6 text-center space-y-3">
          <div className="text-xl font-bold text-slate-300">
            {homeTeam} <span className="text-amber-400 font-normal">vs</span> {awayTeam}
          </div>
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 font-mono text-sm text-cyan-300">
            {statusNote || 'Toss completed. Match underway.'}
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Reviews / Drinks / Delay Graphics
 */
export const ReviewAndDelayGraphic: React.FC<GraphicSubProps> = ({ activeGraphic, template }) => {
  const type = activeGraphic?.type;
  let title = 'DECISION PENDING';
  let subtitle = 'Third Umpire Review in Progress';
  let Icon = HelpCircle;
  let color = 'text-amber-400';

  if (type === 'DRINKS_BREAK') {
    title = 'DRINKS BREAK';
    subtitle = 'Strategic Interval (2 Minutes)';
    Icon = Coffee;
    color = 'text-cyan-400';
  } else if (type === 'RAIN_DELAY') {
    title = 'RAIN DELAY';
    subtitle = 'Play Suspended • Covers on Field';
    Icon = CloudRain;
    color = 'text-sky-400';
  }

  return (
    <div className="flex flex-col items-center justify-center p-4 select-none animate-in fade-in duration-200">
      <div
        className="w-full max-w-md rounded-2xl border border-slate-700/80 shadow-2xl overflow-hidden backdrop-blur-2xl text-white font-sans p-6 text-center space-y-3"
        style={{ backgroundColor: `${template.backgroundColor}F5` }}
      >
        <Icon className={`w-12 h-12 mx-auto ${color} animate-pulse`} />
        <div className="text-2xl font-black uppercase tracking-wider text-white">{title}</div>
        <div className="text-xs text-slate-400 font-mono">{subtitle}</div>
      </div>
    </div>
  );
};

/**
 * PSL / Franchise League Fullscreen Matchup & Versus Graphic
 * Faithful recreation of Screenshot 1:
 * - Geometric emerald green diagonal angular slashes backdrop
 * - Top title: "PAKISTAN SUPER LEAGUE (PSL 11)"
 * - Team 1 (Multan Sultans) and Team 2 (Islamabad United) large crests
 * - Floating "MATCH 40" navy capsule
 * - Split dual-color banner: vibrant green left, metallic chrome 3D "Vs" medallion, royal cobalt blue right
 * - Bottom pill: "LIVE FROM NATIONAL STADIUM KARACHI"
 * - Bottom right "CricksLab" broadcast technology watermark
 */
export const LeagueVersusMatchupGraphic: React.FC<GraphicSubProps> = ({
  matchState,
  template,
  activeGraphic,
}) => {
  const {
    homeTeam,
    awayTeam,
    battingTeamName,
    bowlingTeamName,
    venue,
    competitionName,
    matchTitle,
  } = matchState;

  const data = activeGraphic?.data;

  // Resolve team names
  const team1Name = data?.team1Name || homeTeam || battingTeamName || 'MULTAN SULTANS';
  const team2Name = data?.team2Name || awayTeam || bowlingTeamName || 'ISLAMABAD UNITED';

  // Match title / number badge
  const matchNumberText =
    data?.matchNumberText ||
    data?.matchLabel ||
    (matchTitle && matchTitle.includes('Match') ? matchTitle.toUpperCase() : 'MATCH 40');

  // Venue text
  const venueText =
    data?.venueText ||
    (venue ? `LIVE FROM ${venue.toUpperCase()}` : 'LIVE FROM NATIONAL STADIUM KARACHI');

  // Competition headline
  const headline = data?.competitionHeadline || competitionName || 'PAKISTAN SUPER LEAGUE (PSL 11)';

  return (
    <div className="relative w-full h-full min-h-[500px] md:min-h-[580px] flex flex-col items-center justify-between p-6 select-none overflow-hidden font-sans">
      {/* 1. BACKGROUND: Deep Emerald Green with angled diagonal graphic slashes */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#012213] via-[#023B1E] to-[#01160B] -z-10 overflow-hidden">
        {/* Angled geometric slashes */}
        <div className="absolute -top-24 -left-20 w-[140%] h-[140%] opacity-25 pointer-events-none transform -rotate-12">
          <div className="w-full h-24 bg-gradient-to-r from-emerald-400/0 via-emerald-400/40 to-emerald-400/0 my-10" />
          <div className="w-full h-36 bg-gradient-to-r from-emerald-500/0 via-emerald-600/30 to-emerald-500/0 my-8" />
          <div className="w-full h-16 bg-gradient-to-r from-emerald-300/0 via-emerald-300/20 to-emerald-300/0 my-12" />
          <div className="w-full h-44 bg-gradient-to-r from-emerald-900/0 via-emerald-500/20 to-emerald-900/0 my-6" />
        </div>
        {/* Subtle radial center highlight */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.15)_0,transparent_70%)] pointer-events-none" />
      </div>

      {/* 2. TOP HEADLINE: TOURNAMENT / LEAGUE NAME */}
      <div className="pt-2 text-center z-10 animate-in fade-in slide-in-from-top-4 duration-300">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-white uppercase tracking-tight drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)]">
          {headline}
        </h1>
      </div>

      {/* 3. CENTER DUAL CRESTS (TEAM 1 VS TEAM 2) */}
      <div className="w-full max-w-4xl flex items-center justify-around my-auto px-4 z-10 animate-in zoom-in-95 duration-400">
        {/* LEFT TEAM CREST: Multan Sultans Style Equestrian Badge */}
        <div className="flex flex-col items-center group transition-transform duration-300 hover:scale-105">
          <div className="relative w-44 h-44 sm:w-56 sm:h-56 md:w-64 md:h-64 flex items-center justify-center filter drop-shadow-[0_10px_25px_rgba(0,0,0,0.7)]">
            <svg viewBox="0 0 200 200" className="w-full h-full">
              <defs>
                <linearGradient id="multanGold" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FDE047" />
                  <stop offset="100%" stopColor="#EAB308" />
                </linearGradient>
                <linearGradient id="multanGreen" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#10B981" />
                  <stop offset="100%" stopColor="#047857" />
                </linearGradient>
              </defs>
              <path
                d="M100 20 C60 20 40 45 40 85 C40 120 70 145 100 155 C130 145 160 120 160 85 C160 45 140 20 100 20 Z"
                fill="#0b2447"
                stroke="url(#multanGold)"
                strokeWidth="6"
              />
              <path
                d="M75 80 L95 65 L115 65 L125 55 L155 52 L125 60 L135 75 L110 95 L95 105 L80 100 Z"
                fill="#FDE047"
              />
              <circle cx="102" cy="55" r="7" fill="#FDE047" />
              <rect x="55" y="115" width="90" height="20" rx="3" fill="#047857" stroke="#FDE047" strokeWidth="2" />
              <text x="100" y="129" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="900" letterSpacing="1">
                MULTAN
              </text>
              <text
                x="100"
                y="150"
                textAnchor="middle"
                fill="#22C55E"
                stroke="#FACC15"
                strokeWidth="1.5"
                fontSize="24"
                fontWeight="1000"
                letterSpacing="0.5"
                style={{ fontFamily: 'Impact, sans-serif' }}
              >
                SULTANS
              </text>
            </svg>
          </div>
        </div>

        {/* RIGHT TEAM CREST: Islamabad United Style Lion Sunburst Shield */}
        <div className="flex flex-col items-center group transition-transform duration-300 hover:scale-105">
          <div className="relative w-44 h-44 sm:w-56 sm:h-56 md:w-64 md:h-64 flex items-center justify-center filter drop-shadow-[0_10px_25px_rgba(0,0,0,0.7)]">
            <svg viewBox="0 0 200 200" className="w-full h-full">
              <defs>
                <linearGradient id="unitedRed" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#EF4444" />
                  <stop offset="100%" stopColor="#B91C1C" />
                </linearGradient>
                <linearGradient id="unitedOrange" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#F97316" />
                  <stop offset="100%" stopColor="#EA580C" />
                </linearGradient>
              </defs>
              <circle cx="100" cy="95" r="72" fill="#FFFFFF" stroke="#DC2626" strokeWidth="5" />
              <circle cx="100" cy="95" r="66" fill="url(#unitedOrange)" />
              <path
                d="M100 45 L108 65 L125 52 L120 72 L140 68 L128 85 L145 92 L128 102 L142 115 L122 118 L128 135 L108 125 L100 142 L92 125 L72 135 L78 118 L58 115 L72 102 L55 92 L72 85 L60 68 L80 72 L75 52 L92 65 Z"
                fill="#FEE2E2"
                stroke="#DC2626"
                strokeWidth="2"
              />
              <circle cx="100" cy="95" r="24" fill="#FFFFFF" stroke="#DC2626" strokeWidth="2" />
              <circle cx="92" cy="92" r="3" fill="#DC2626" />
              <circle cx="108" cy="92" r="3" fill="#DC2626" />
              <polygon points="100,97 96,104 104,104" fill="#DC2626" />
              <path d="M 60 48 Q 100 32 140 48" fill="none" id="islamabadCurve" />
              <text fill="#B91C1C" fontSize="13" fontWeight="900" fontStyle="italic" textAnchor="middle">
                <textPath href="#islamabadCurve" startOffset="50%">
                  Islamabad
                </textPath>
              </text>
              <path d="M 50 145 Q 100 168 150 145" fill="none" id="unitedCurve" />
              <text fill="#DC2626" fontSize="20" fontWeight="900" fontStyle="italic" textAnchor="middle">
                <textPath href="#unitedCurve" startOffset="50%">
                  United
                </textPath>
              </text>
            </svg>
          </div>
        </div>
      </div>

      {/* 4. CENTRAL COMPOSITE TEAM BANNER WITH 3D METALLIC 'Vs' MEDALLION */}
      <div className="w-full max-w-4xl flex flex-col items-center z-20 pb-4">
        {/* Floating MATCH pill badge */}
        <div className="relative -mb-3.5 z-30">
          <div className="bg-gradient-to-r from-[#0F1B3E] via-[#16224D] to-[#0F1B3E] text-white px-7 py-1.5 rounded-full border-2 border-[#223573] shadow-lg font-black text-sm md:text-base tracking-widest uppercase">
            {matchNumberText}
          </div>
        </div>

        {/* DUAL-COLOR SPLIT TEAM BANNER */}
        <div className="relative w-full flex items-stretch rounded-2xl overflow-visible shadow-[0_15px_40px_rgba(0,0,0,0.7)]">
          {/* LEFT HALF: Vibrant Emerald Green for Team 1 */}
          <div className="flex-1 bg-gradient-to-r from-[#00A651] to-[#009146] text-white py-4 md:py-5 px-6 rounded-l-2xl flex items-center justify-center border-y-2 border-l-2 border-emerald-400/40">
            <span className="text-lg sm:text-2xl md:text-3xl font-black uppercase tracking-wider text-center drop-shadow-md">
              {team1Name}
            </span>
          </div>

          {/* CENTER 3D METALLIC CHROME 'Vs' MEDALLION */}
          <div className="relative z-20 -mx-6 md:-mx-8 flex items-center justify-center shrink-0">
            <div className="w-14 h-14 md:w-16 md:h-16 rounded-full bg-gradient-to-b from-white via-[#E2E8F0] to-[#94A3B8] p-[3px] shadow-[0_8px_25px_rgba(0,0,0,0.6)] border border-slate-300 flex items-center justify-center transform hover:rotate-12 transition-transform">
              <div className="w-full h-full rounded-full bg-gradient-to-b from-[#F8FAFC] via-[#CBD5E1] to-[#64748B] flex items-center justify-center shadow-inner">
                <span
                  className="text-2xl md:text-3xl font-black text-[#0F172A] tracking-tighter"
                  style={{
                    textShadow: '0 1px 0 #FFF, 0 -1px 0 #94A3B8, 1px 0 0 #CBD5E1',
                    fontFamily: 'serif',
                    fontStyle: 'italic',
                  }}
                >
                  Vs
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT HALF: Deep Royal Cobalt Blue for Team 2 */}
          <div className="flex-1 bg-gradient-to-r from-[#0A2268] to-[#0D2B75] text-white py-4 md:py-5 px-6 rounded-r-2xl flex items-center justify-center border-y-2 border-r-2 border-blue-400/30">
            <span className="text-lg sm:text-2xl md:text-3xl font-black uppercase tracking-wider text-center drop-shadow-md">
              {team2Name}
            </span>
          </div>
        </div>

        {/* 5. BOTTOM VENUE CAPSULE STRIP */}
        <div className="mt-2 w-full flex justify-center">
          <div className="bg-[#0A1128]/95 border border-[#1A2652] text-white px-8 py-2 rounded-xl shadow-xl">
            <span className="text-xs sm:text-sm md:text-base font-black tracking-wider uppercase text-center block">
              {venueText}
            </span>
          </div>
        </div>
      </div>

      {/* 6. BOTTOM RIGHT BRANDING WATERMARK (CricksLab Style) */}
      <div className="absolute bottom-4 right-6 z-20 flex items-center gap-1 opacity-90 hover:opacity-100 transition-opacity">
        <span className="text-white font-extrabold text-base md:text-lg tracking-tight">Cricks</span>
        <span className="text-[#22C55E] font-extrabold text-base md:text-lg tracking-tight">Lab</span>
        <div className="w-2 h-2 rounded-full bg-[#22C55E] ml-0.5 animate-pulse" />
      </div>
    </div>
  );
};

/**
 * Extras Broadcast Graphic (No Ball with Free Hit indicator, Wide, Penalty)
 * High-voltage television presentation
 */
export const ExtrasGraphic: React.FC<GraphicSubProps & { extraKind?: 'no_ball' | 'wide' | 'free_hit' }> = ({
  matchState,
  activeGraphic,
  template,
  sponsor,
  extraKind = 'no_ball',
}) => {
  const { bowler, striker, runs, wickets, overs, battingTeamName, bowlingTeamName, competitionName } = matchState;
  const data = activeGraphic?.data;

  const kind =
    extraKind ||
    (activeGraphic?.type === 'EXTRA_WIDE' || activeGraphic?.type === 'WIDE'
      ? 'wide'
      : activeGraphic?.type === 'FREE_HIT'
      ? 'free_hit'
      : 'no_ball');

  const bowlerId = data?.bowlerId || bowler.id;
  const bowlerName = data?.bowlerName || bowler.name;

  const [bowlerImgSrc, setBowlerImgSrc] = useState<string>(() =>
    resolvePlayerBroadcastImage(bowlerId, {
      photoUrl: data?.bowlerPhoto,
      name: bowlerName,
    })
  );

  const isNoBall = kind === 'no_ball';
  const isWide = kind === 'wide';
  const isFreeHit = kind === 'free_hit';

  const badgeTitle = isFreeHit
    ? '⚡ FREE HIT DELIVERY!'
    : isNoBall
    ? '⚠️ NO BALL! (+1 RUN)'
    : '↔️ WIDE BALL! (+1 RUN)';

  const bannerGradient = isFreeHit
    ? 'from-amber-500 via-orange-500 to-rose-600 text-slate-950 font-black'
    : isNoBall
    ? 'from-rose-600 via-red-600 to-amber-600 text-white font-black'
    : 'from-cyan-600 via-sky-600 to-blue-600 text-white font-black';

  return (
    <div className="flex flex-col items-center justify-center p-4 select-none animate-in fade-in slide-in-from-bottom-8 duration-200">
      <div
        className="w-full max-w-lg rounded-2xl border-2 border-white/20 shadow-[0_0_50px_rgba(239,68,68,0.35)] overflow-hidden backdrop-blur-2xl text-white font-sans"
        style={{ backgroundColor: `${template.backgroundColor}F5` }}
      >
        {/* TOP ALERT HEADER */}
        <div className={`px-6 py-3.5 flex items-center justify-between bg-gradient-to-r ${bannerGradient} shadow-md`}>
          <div className="flex items-center gap-3">
            <Zap className="w-8 h-8 animate-bounce shrink-0" />
            <div>
              <div className="text-xl md:text-2xl font-black uppercase tracking-wider">{badgeTitle}</div>
              <div className="text-[10px] font-bold tracking-widest uppercase opacity-90">
                {competitionName || 'Match Deliveries'} • Extra Conceded
              </div>
            </div>
          </div>
          <div className="text-right font-mono font-black text-2xl">
            {isNoBall ? 'NB' : isWide ? 'WD' : 'FH'}
          </div>
        </div>

        {/* FREE HIT FLASH BANNER IF NO BALL */}
        {isNoBall && (
          <div className="px-6 py-2 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-slate-950 flex items-center justify-between font-black text-xs uppercase tracking-wider animate-pulse shadow-inner">
            <span className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-slate-950" />
              FREE HIT NEXT BALL
            </span>
            <span className="font-mono text-[11px] bg-slate-950 text-amber-300 px-2 py-0.5 rounded">
              NO WICKET POSSIBLE (EXCEPT RUN OUT)
            </span>
          </div>
        )}

        {/* BOWLER DETAILS */}
        <div className="p-5 flex items-center gap-4">
          <div className="relative w-18 h-18 rounded-2xl overflow-hidden bg-slate-900 border-2 border-white/30 shadow-lg shrink-0">
            <img
              src={bowlerImgSrc}
              alt={bowlerName}
              referrerPolicy="no-referrer"
              onError={() => setBowlerImgSrc(CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE)}
              className="w-full h-full object-cover object-top"
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="text-[11px] uppercase text-rose-400 font-bold tracking-wider">
              {bowlingTeamName} (Bowling)
            </div>
            <div className="text-xl font-black text-white truncate">{bowlerName}</div>
            <div className="text-xs text-slate-300 font-mono mt-0.5">
              Spell: {bowler.wickets}w - {bowler.runs}r ({bowler.overs} ov)
            </div>
          </div>

          <div className="text-right font-mono shrink-0">
            <div className="text-xl font-black text-white">
              {runs}/{wickets}
            </div>
            <div className="text-xs text-slate-400">({overs} ov)</div>
          </div>
        </div>

        {sponsor && (
          <div className="px-4 py-2 bg-slate-900/80 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span className="text-[10px] uppercase font-bold text-slate-500">Official Partner</span>
            <span className="font-bold text-amber-300 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              {sponsor.name}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Milestone Celebration Graphic (Fifty 50*, Century 100*, Five Wickets 5W, Major Landmark)
 */
export const MilestoneCelebrationGraphic: React.FC<
  GraphicSubProps & { milestoneKind?: 'fifty' | 'century' | 'five_wickets' | 'generic' }
> = ({ matchState, activeGraphic, template, sponsor, milestoneKind = 'fifty' }) => {
  const { striker, bowler, runs, wickets, overs, battingTeamName, bowlingTeamName, competitionName } = matchState;
  const data = activeGraphic?.data;

  const isBowlerMilestone = milestoneKind === 'five_wickets' || activeGraphic?.type === 'FIVE_WICKETS';
  const isCentury = milestoneKind === 'century' || activeGraphic?.type === 'CENTURY';
  const isFifty = milestoneKind === 'fifty' || activeGraphic?.type === 'FIFTY';

  const playerId = isBowlerMilestone
    ? data?.bowlerId || bowler.id
    : data?.batterId || striker.id;
  const playerName = isBowlerMilestone
    ? data?.bowlerName || bowler.name
    : data?.batterName || striker.name;

  const [photoSrc, setPhotoSrc] = useState<string>(() =>
    resolvePlayerBroadcastImage(playerId, {
      photoUrl: data?.photoUrl || (isBowlerMilestone ? data?.bowlerPhoto : data?.batterPhoto),
      name: playerName,
    })
  );

  let title = 'MAJOR MILESTONE REACHED';
  let badgeColor = 'from-amber-500 via-yellow-400 to-amber-500 text-slate-950';

  if (isCentury) {
    title = 'CENTURY! 100 RUNS MASTERCLASS';
    badgeColor = 'from-yellow-400 via-amber-300 to-yellow-500 text-slate-950';
  } else if (isFifty) {
    title = 'FIFTY! 50 RUNS HALF-CENTURY';
    badgeColor = 'from-amber-500 via-yellow-400 to-amber-600 text-slate-950';
  } else if (isBowlerMilestone) {
    title = 'FIVE WICKETS HAUL! (5W)';
    badgeColor = 'from-purple-600 via-indigo-500 to-purple-700 text-white';
  }

  return (
    <div className="flex flex-col items-center justify-center p-4 select-none animate-in fade-in zoom-in-95 duration-200">
      <div
        className="w-full max-w-xl rounded-2xl border-2 border-amber-400/80 shadow-[0_0_60px_rgba(245,158,11,0.4)] overflow-hidden backdrop-blur-2xl text-white font-sans"
        style={{ backgroundColor: `${template.backgroundColor}F5` }}
      >
        {/* TOP CELEBRATION BANNER */}
        <div className={`px-6 py-4 flex items-center justify-between bg-gradient-to-r ${badgeColor} font-black shadow-lg`}>
          <div className="flex items-center gap-3">
            <Trophy className="w-8 h-8 animate-bounce shrink-0" />
            <div>
              <div className="text-xl md:text-2xl uppercase tracking-wider">{title}</div>
              <div className="text-[10px] uppercase font-bold tracking-widest opacity-90">
                {competitionName || 'Championship Milestone'} • Standing Ovation
              </div>
            </div>
          </div>
          <Sparkles className="w-6 h-6 animate-spin" />
        </div>

        {/* PLAYER CARD AND STATS */}
        <div className="p-6 flex items-center gap-5">
          <div className="relative w-24 h-24 rounded-2xl overflow-hidden bg-slate-900 border-2 border-amber-400 shadow-xl shrink-0">
            <img
              src={photoSrc}
              alt={playerName}
              referrerPolicy="no-referrer"
              onError={() => setPhotoSrc(CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE)}
              className="w-full h-full object-cover object-top"
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="text-xs uppercase text-amber-400 font-bold tracking-wider">
              {isBowlerMilestone ? bowlingTeamName : battingTeamName}
            </div>
            <div className="text-2xl font-black text-white truncate">{playerName}</div>

            {isBowlerMilestone ? (
              <div className="text-sm text-slate-300 font-mono mt-1">
                Figures: <strong className="text-amber-400 text-lg">{bowler.wickets}w - {bowler.runs}r</strong> ({bowler.overs} ov)
              </div>
            ) : (
              <div className="text-sm text-slate-300 font-mono mt-1">
                Score: <strong className="text-amber-400 text-xl">{striker.runs}*</strong> ({striker.balls} balls, {striker.fours}×4, {striker.sixes}×6)
              </div>
            )}
          </div>

          <div className="text-right font-mono shrink-0">
            <div className="text-2xl font-black text-white">
              {runs}/{wickets}
            </div>
            <div className="text-xs text-slate-400">({overs} ov)</div>
          </div>
        </div>

        {sponsor && (
          <div className="px-6 py-2.5 bg-slate-900/90 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span className="text-[10px] uppercase font-bold text-slate-500">Milestone Powered By</span>
            <span className="font-bold text-amber-300 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              {sponsor.name}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

