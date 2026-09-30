import React from 'react';
import { motion } from 'motion/react';
import { Award, Target, Flame, Shield, TrendingUp, Trophy, Star, Sparkles, User } from 'lucide-react';
import {
  BroadcastActiveGraphic,
  BroadcastMatchState,
  BroadcastSponsor,
  BroadcastTemplateConfig,
} from '../../../types';
import { resolvePlayerBroadcastImage, CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE } from '../../../services/broadcastPlayerResolver';

interface GraphicProps {
  matchState: BroadcastMatchState;
  activeGraphic: BroadcastActiveGraphic;
  template: BroadcastTemplateConfig;
  sponsor?: BroadcastSponsor;
}

// --------------------------------------------------------------------------
// 1. INNINGS BEST BOWLER GRAPHIC
// --------------------------------------------------------------------------
export const InningsBestBowlerGraphic: React.FC<GraphicProps> = ({
  matchState,
  activeGraphic,
  template,
  sponsor,
}) => {
  const data = activeGraphic.data || {};
  const bowlerName = data.bowlerName || data.name || 'Leading Bowler';
  const bowlerId = data.bowlerId || data.playerId;
  const photoUrl = resolvePlayerBroadcastImage(bowlerId, {
    photoUrl: data.bowlerPhoto || data.playerPhoto,
    name: bowlerName,
  });

  const teamName = data.teamName || 'Bowling Team';
  const teamLogo = data.teamLogo;
  const wickets = data.wickets ?? 0;
  const runs = data.runs ?? 0;
  const overs = data.overs ?? '0.0';
  const maidens = data.maidens ?? 0;
  const economy = data.economy ?? '0.00';
  const competition = data.competitionName || matchState.competitionName || 'Championship Match';
  const inningsNum = data.inningsNumber || 1;

  const accentColor = template.accentColor || '#10b981';

  return (
    <motion.div
      initial={{ opacity: 0, y: 40, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 30, scale: 0.96 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="absolute bottom-12 left-1/2 -translate-x-1/2 z-40 w-full max-w-2xl px-4"
    >
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border border-emerald-500/30 shadow-[0_20px_50px_rgba(0,0,0,0.85)] backdrop-blur-xl">
        {/* Top Header Bar */}
        <div className="flex items-center justify-between px-5 py-2.5 bg-gradient-to-r from-emerald-950/90 via-slate-900 to-slate-950 border-b border-emerald-500/20">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-400">
              <Award className="w-3.5 h-3.5" />
            </div>
            <span className="text-[11px] font-black tracking-widest text-emerald-300 uppercase">
              Innings {inningsNum} • Best Bowling Figures
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {competition}
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[9px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              OFFICIAL
            </span>
          </div>
        </div>

        {/* Main Body */}
        <div className="flex items-center gap-5 p-5">
          {/* Player Photo Frame */}
          <div className="relative shrink-0">
            <div className="w-24 h-28 rounded-xl overflow-hidden bg-slate-900 border-2 border-emerald-500/40 shadow-inner relative group">
              <img
                src={photoUrl}
                alt={bowlerName}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE;
                }}
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
            </div>
            {teamLogo && (
              <div className="absolute -bottom-2 -right-2 w-7 h-7 rounded-full bg-slate-900 border border-slate-700 p-0.5 shadow-md">
                <img src={teamLogo} alt={teamName} className="w-full h-full object-contain" />
              </div>
            )}
          </div>

          {/* Center Info */}
          <div className="flex-1 min-w-0">
            <div className="text-[11px] font-bold text-emerald-400 tracking-wider uppercase mb-0.5">
              {teamName}
            </div>
            <h2 className="text-2xl font-black text-white tracking-tight truncate leading-tight uppercase">
              {bowlerName}
            </h2>

            {/* Bowling Key Figures */}
            <div className="grid grid-cols-5 gap-2 mt-3 pt-3 border-t border-slate-800">
              <div className="text-center bg-slate-900/60 rounded-lg py-1.5 px-1 border border-slate-800/80">
                <div className="text-[9px] font-bold text-slate-400 uppercase">Overs</div>
                <div className="text-sm font-black text-white font-mono">{overs}</div>
              </div>
              <div className="text-center bg-slate-900/60 rounded-lg py-1.5 px-1 border border-slate-800/80">
                <div className="text-[9px] font-bold text-slate-400 uppercase">Maidens</div>
                <div className="text-sm font-black text-white font-mono">{maidens}</div>
              </div>
              <div className="text-center bg-slate-900/60 rounded-lg py-1.5 px-1 border border-slate-800/80">
                <div className="text-[9px] font-bold text-slate-400 uppercase">Runs</div>
                <div className="text-sm font-black text-white font-mono">{runs}</div>
              </div>
              <div className="text-center bg-emerald-500/15 rounded-lg py-1.5 px-1 border border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.15)]">
                <div className="text-[9px] font-black text-emerald-300 uppercase">Wickets</div>
                <div className="text-base font-black text-emerald-400 font-mono">{wickets}</div>
              </div>
              <div className="text-center bg-slate-900/60 rounded-lg py-1.5 px-1 border border-slate-800/80">
                <div className="text-[9px] font-bold text-slate-400 uppercase">Economy</div>
                <div className="text-sm font-black text-white font-mono">{economy}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Sponsor Banner */}
        {sponsor && (
          <div className="px-5 py-1 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
            <span className="font-semibold">{sponsor.tagline || 'Official Broadcast Partner'}</span>
            <span className="font-bold text-white uppercase">{sponsor.name}</span>
          </div>
        )}
      </div>
    </motion.div>
  );
};

// --------------------------------------------------------------------------
// 2. FEATURED BATTER / TOP SCORER GRAPHIC
// --------------------------------------------------------------------------
export const FeaturedBatterGraphic: React.FC<GraphicProps> = ({
  matchState,
  activeGraphic,
  template,
  sponsor,
}) => {
  const data = activeGraphic.data || {};
  const batterName = data.batterName || data.name || 'Leading Scorer';
  const batterId = data.batterId || data.playerId;
  const photoUrl = resolvePlayerBroadcastImage(batterId, {
    photoUrl: data.batterPhoto || data.playerPhoto,
    name: batterName,
  });

  const teamName = data.teamName || 'Batting Team';
  const teamLogo = data.teamLogo;
  const runs = data.runs ?? 0;
  const balls = data.balls ?? 0;
  const fours = data.fours ?? 0;
  const sixes = data.sixes ?? 0;
  const strikeRate = data.strikeRate ?? (balls > 0 ? ((runs / balls) * 100).toFixed(1) : '0.0');
  const isOut = data.isOut;
  const inningsNum = data.inningsNumber || 1;

  return (
    <motion.div
      initial={{ opacity: 0, y: 40, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 30, scale: 0.96 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="absolute bottom-12 left-1/2 -translate-x-1/2 z-40 w-full max-w-2xl px-4"
    >
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border border-amber-500/30 shadow-[0_20px_50px_rgba(0,0,0,0.85)] backdrop-blur-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-2.5 bg-gradient-to-r from-amber-950/80 via-slate-900 to-slate-950 border-b border-amber-500/20">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-400">
              <Trophy className="w-3.5 h-3.5" />
            </div>
            <span className="text-[11px] font-black tracking-widest text-amber-300 uppercase">
              Innings {inningsNum} • Top Run-Scorer (#1 Batting Performance)
            </span>
          </div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            {isOut ? 'DISMISSED' : 'NOT OUT *'}
          </span>
        </div>

        {/* Content */}
        <div className="flex items-center gap-5 p-5">
          {/* Photo */}
          <div className="relative shrink-0">
            <div className="w-24 h-28 rounded-xl overflow-hidden bg-slate-900 border-2 border-amber-500/40 shadow-inner relative group">
              <img
                src={photoUrl}
                alt={batterName}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE;
                }}
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
            </div>
            {teamLogo && (
              <div className="absolute -bottom-2 -right-2 w-7 h-7 rounded-full bg-slate-900 border border-slate-700 p-0.5 shadow-md">
                <img src={teamLogo} alt={teamName} className="w-full h-full object-contain" />
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="flex-1 min-w-0">
            <div className="text-[11px] font-bold text-amber-400 tracking-wider uppercase mb-0.5">
              {teamName}
            </div>
            <h2 className="text-2xl font-black text-white tracking-tight truncate leading-tight uppercase flex items-center gap-2">
              <span>{batterName}</span>
              {!isOut && <span className="text-amber-400 text-lg">*</span>}
            </h2>

            <div className="grid grid-cols-4 gap-2 mt-3 pt-3 border-t border-slate-800">
              <div className="text-center bg-amber-500/15 rounded-lg py-1.5 px-1 border border-amber-500/40 shadow-[0_0_12px_rgba(245,158,11,0.15)]">
                <div className="text-[9px] font-black text-amber-300 uppercase">Runs</div>
                <div className="text-lg font-black text-amber-400 font-mono">
                  {runs}
                  {!isOut ? '*' : ''}
                </div>
              </div>
              <div className="text-center bg-slate-900/60 rounded-lg py-1.5 px-1 border border-slate-800/80">
                <div className="text-[9px] font-bold text-slate-400 uppercase">Balls</div>
                <div className="text-sm font-black text-white font-mono">{balls}</div>
              </div>
              <div className="text-center bg-slate-900/60 rounded-lg py-1.5 px-1 border border-slate-800/80">
                <div className="text-[9px] font-bold text-slate-400 uppercase">4s / 6s</div>
                <div className="text-sm font-black text-white font-mono">
                  {fours} / {sixes}
                </div>
              </div>
              <div className="text-center bg-slate-900/60 rounded-lg py-1.5 px-1 border border-slate-800/80">
                <div className="text-[9px] font-bold text-slate-400 uppercase">Strike Rate</div>
                <div className="text-sm font-black text-white font-mono">{strikeRate}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Sponsor Banner */}
        {sponsor && (
          <div className="px-5 py-1 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
            <span className="font-semibold">{sponsor.tagline || 'Power Hitting Partner'}</span>
            <span className="font-bold text-white uppercase">{sponsor.name}</span>
          </div>
        )}
      </div>
    </motion.div>
  );
};

// --------------------------------------------------------------------------
// 3. TOP 5 BATTERS LEADERBOARD GRAPHIC (INNINGS END)
// --------------------------------------------------------------------------
export const Top5BattersGraphic: React.FC<GraphicProps> = ({
  matchState,
  activeGraphic,
  template,
  sponsor,
}) => {
  const data = activeGraphic.data || {};
  const batters: any[] = data.batters || [];
  const inningsNum = data.inningsNumber || 1;
  const battingTeamName = data.battingTeamName || 'Batting Team';
  const totalScore = data.totalScore || '';

  return (
    <motion.div
      initial={{ opacity: 0, y: 40, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 30, scale: 0.97 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="absolute bottom-10 left-1/2 -translate-x-1/2 z-40 w-full max-w-3xl px-4"
    >
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border border-slate-700/60 shadow-[0_25px_60px_rgba(0,0,0,0.9)] backdrop-blur-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3 bg-gradient-to-r from-blue-950/90 via-slate-900 to-slate-950 border-b border-blue-500/20">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-blue-500/20 border border-blue-400/40 text-blue-400">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-black tracking-widest text-blue-300 uppercase">
                TOP 5 BATTERS — INNINGS {inningsNum}
              </h3>
              <p className="text-[10px] text-slate-400 font-semibold">{battingTeamName}</p>
            </div>
          </div>
          {totalScore && (
            <div className="px-3 py-1 rounded-lg bg-slate-900/80 border border-slate-750 text-right">
              <span className="text-[10px] text-slate-400 block uppercase font-bold">Innings Total</span>
              <span className="text-sm font-black text-white font-mono">{totalScore}</span>
            </div>
          )}
        </div>

        {/* Leaderboard Table */}
        <div className="p-4 divide-y divide-slate-800/80">
          {batters.slice(0, 5).map((b, idx) => {
            const photo = resolvePlayerBroadcastImage(b.playerId, {
              photoUrl: b.photoUrl,
              name: b.name,
            });

            return (
              <motion.div
                key={b.playerId || idx}
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.25, delay: idx * 0.05 }}
                className={`flex items-center justify-between py-2 px-3 rounded-xl transition-colors ${
                  idx === 0 ? 'bg-amber-500/10 border border-amber-500/20 my-1' : 'hover:bg-slate-900/40'
                }`}
              >
                {/* Left: Rank, Photo, Name */}
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-black shrink-0 font-mono ${
                      idx === 0
                        ? 'bg-amber-500 text-slate-950 shadow-[0_0_10px_rgba(245,158,11,0.5)]'
                        : idx === 1
                        ? 'bg-slate-300 text-slate-950'
                        : idx === 2
                        ? 'bg-amber-700 text-white'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    #{idx + 1}
                  </div>

                  <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-700 bg-slate-900 shrink-0">
                    <img
                      src={photo}
                      alt={b.name}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE;
                      }}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>

                  <div className="truncate">
                    <div className="text-sm font-bold text-white truncate flex items-center gap-1.5">
                      <span>{b.name}</span>
                      {!b.isOut && <span className="text-amber-400 font-black text-xs">*</span>}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {b.howOut || (!b.isOut ? 'not out' : 'dismissed')}
                    </div>
                  </div>
                </div>

                {/* Right: Detailed Batting Figures */}
                <div className="flex items-center gap-4 text-right shrink-0">
                  <div className="w-14">
                    <div className="text-[9px] text-slate-400 uppercase font-bold">Balls</div>
                    <div className="text-xs font-bold text-slate-200 font-mono">{b.balls}</div>
                  </div>
                  <div className="w-14">
                    <div className="text-[9px] text-slate-400 uppercase font-bold">4s / 6s</div>
                    <div className="text-xs font-bold text-slate-200 font-mono">
                      {b.fours}/{b.sixes}
                    </div>
                  </div>
                  <div className="w-16">
                    <div className="text-[9px] text-slate-400 uppercase font-bold">S. Rate</div>
                    <div className="text-xs font-bold text-slate-300 font-mono">{b.strikeRate}</div>
                  </div>
                  <div className="w-14 text-right">
                    <div className="text-[9px] text-amber-400 uppercase font-black">Runs</div>
                    <div className="text-base font-black text-amber-400 font-mono">
                      {b.runs}
                      {!b.isOut ? '*' : ''}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
};

// --------------------------------------------------------------------------
// 4. OVER-END PERFORMANCE GRAPHIC (BATTER 30+ / BOWLER 3+ WICKETS)
// --------------------------------------------------------------------------
export const OverEndPerformanceGraphic: React.FC<GraphicProps> = ({
  matchState,
  activeGraphic,
  template,
  sponsor,
}) => {
  const isBowler = activeGraphic.type === 'BOWLER_3_WICKETS';
  const data = activeGraphic.data || {};

  const playerName = isBowler ? data.bowlerName || data.name : data.batterName || data.name;
  const playerId = isBowler ? data.bowlerId || data.playerId : data.batterId || data.playerId;
  const photoUrl = resolvePlayerBroadcastImage(playerId, {
    photoUrl: isBowler ? data.bowlerPhoto || data.playerPhoto : data.batterPhoto || data.playerPhoto,
    name: playerName,
  });

  const teamName = data.teamName || (isBowler ? 'Bowling Team' : 'Batting Team');
  const teamLogo = data.teamLogo;

  return (
    <motion.div
      initial={{ opacity: 0, y: 35, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 25, scale: 0.97 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="absolute bottom-12 left-1/2 -translate-x-1/2 z-40 w-full max-w-xl px-4"
    >
      <div
        className={`relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border ${
          isBowler ? 'border-emerald-500/40 shadow-[0_20px_50px_rgba(16,185,129,0.15)]' : 'border-amber-500/40 shadow-[0_20px_50px_rgba(245,158,11,0.15)]'
        } shadow-[0_20px_50px_rgba(0,0,0,0.85)] backdrop-blur-xl`}
      >
        {/* Top Banner */}
        <div
          className={`flex items-center justify-between px-5 py-2 border-b ${
            isBowler
              ? 'bg-gradient-to-r from-emerald-950/90 via-slate-900 to-slate-950 border-emerald-500/20'
              : 'bg-gradient-to-r from-amber-950/90 via-slate-900 to-slate-950 border-amber-500/20'
          }`}
        >
          <div className="flex items-center gap-2">
            <div
              className={`flex items-center justify-center w-5 h-5 rounded-full ${
                isBowler ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
              }`}
            >
              <Flame className="w-3 h-3" />
            </div>
            <span
              className={`text-[10px] font-black tracking-widest uppercase ${
                isBowler ? 'text-emerald-300' : 'text-amber-300'
              }`}
            >
              {isBowler ? '3+ Wickets Impact Spell' : '30+ Runs Impact Batting'}
            </span>
          </div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            {data.oversBowled ? `Over ${data.oversBowled}` : 'Match Performance'}
          </span>
        </div>

        {/* Content */}
        <div className="flex items-center gap-4 p-4">
          <div className="w-20 h-24 rounded-xl overflow-hidden bg-slate-900 border border-slate-750 shrink-0 relative">
            <img
              src={photoUrl}
              alt={playerName}
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE;
              }}
              className="w-full h-full object-cover object-top"
            />
            {teamLogo && (
              <img
                src={teamLogo}
                alt={teamName}
                className="absolute bottom-1 right-1 w-5 h-5 object-contain"
              />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
              {teamName}
            </div>
            <h2 className="text-xl font-black text-white tracking-tight truncate leading-tight uppercase">
              {playerName}
            </h2>

            {/* Figures */}
            {isBowler ? (
              <div className="grid grid-cols-4 gap-2 mt-2 pt-2 border-t border-slate-800">
                <div className="text-center bg-emerald-500/15 rounded py-1 px-1 border border-emerald-500/30">
                  <span className="text-[8px] font-black text-emerald-300 uppercase block">Wickets</span>
                  <span className="text-base font-black text-emerald-400 font-mono">{data.wickets}</span>
                </div>
                <div className="text-center bg-slate-900/60 rounded py-1 px-1 border border-slate-800">
                  <span className="text-[8px] font-bold text-slate-400 uppercase block">Runs</span>
                  <span className="text-xs font-black text-white font-mono">{data.runs}</span>
                </div>
                <div className="text-center bg-slate-900/60 rounded py-1 px-1 border border-slate-800">
                  <span className="text-[8px] font-bold text-slate-400 uppercase block">Overs</span>
                  <span className="text-xs font-black text-white font-mono">{data.overs}</span>
                </div>
                <div className="text-center bg-slate-900/60 rounded py-1 px-1 border border-slate-800">
                  <span className="text-[8px] font-bold text-slate-400 uppercase block">Econ</span>
                  <span className="text-xs font-black text-white font-mono">{data.economy}</span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-2 mt-2 pt-2 border-t border-slate-800">
                <div className="text-center bg-amber-500/15 rounded py-1 px-1 border border-amber-500/30">
                  <span className="text-[8px] font-black text-amber-300 uppercase block">Runs</span>
                  <span className="text-base font-black text-amber-400 font-mono">
                    {data.runs}
                    {!data.isOut ? '*' : ''}
                  </span>
                </div>
                <div className="text-center bg-slate-900/60 rounded py-1 px-1 border border-slate-800">
                  <span className="text-[8px] font-bold text-slate-400 uppercase block">Balls</span>
                  <span className="text-xs font-black text-white font-mono">{data.balls}</span>
                </div>
                <div className="text-center bg-slate-900/60 rounded py-1 px-1 border border-slate-800">
                  <span className="text-[8px] font-bold text-slate-400 uppercase block">4s / 6s</span>
                  <span className="text-xs font-black text-white font-mono">
                    {data.fours}/{data.sixes}
                  </span>
                </div>
                <div className="text-center bg-slate-900/60 rounded py-1 px-1 border border-slate-800">
                  <span className="text-[8px] font-bold text-slate-400 uppercase block">S. Rate</span>
                  <span className="text-xs font-black text-white font-mono">{data.strikeRate}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

// --------------------------------------------------------------------------
// 5. BOARD OVERALL PERFORMANCE GRAPHIC (MVP, TOP 5 BATTERS, BOWLERS, KEEPERS)
// --------------------------------------------------------------------------
export const BoardPerformanceGraphic: React.FC<GraphicProps> = ({
  matchState,
  activeGraphic,
  template,
  sponsor,
}) => {
  const type = activeGraphic.type;
  const data = activeGraphic.data || {};
  const boardName = data.boardName || 'Official Cricket Board';

  // A. TOP PERFORMER / MVP
  if (type === 'BOARD_TOP_PERFORMER') {
    const photo = resolvePlayerBroadcastImage(data.playerId, {
      photoUrl: data.photoUrl,
      name: data.name,
    });

    return (
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 30, scale: 0.96 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="absolute bottom-12 left-1/2 -translate-x-1/2 z-40 w-full max-w-2xl px-4"
      >
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border border-indigo-500/40 shadow-[0_25px_60px_rgba(0,0,0,0.9)] backdrop-blur-xl">
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-2.5 bg-gradient-to-r from-indigo-950/90 via-slate-900 to-slate-950 border-b border-indigo-500/20">
            <div className="flex items-center gap-2">
              <div className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <span className="text-[11px] font-black tracking-widest text-indigo-300 uppercase">
                {boardName} • Overall Top Performing Player (MVP)
              </span>
            </div>
            <span className="px-2 py-0.5 rounded text-[9px] font-black bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              BOARD LEADER
            </span>
          </div>

          <div className="flex items-center gap-5 p-5">
            <div className="w-24 h-28 rounded-xl overflow-hidden bg-slate-900 border-2 border-indigo-500/40 shrink-0 relative">
              <img
                src={photo}
                alt={data.name}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE;
                }}
                className="w-full h-full object-cover object-top"
              />
              {data.teamLogo && (
                <img
                  src={data.teamLogo}
                  alt={data.teamName}
                  className="absolute bottom-1 right-1 w-6 h-6 object-contain"
                />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="text-[11px] font-bold text-indigo-400 uppercase tracking-wider mb-0.5">
                {data.teamName} • {data.primaryRole}
              </div>
              <h2 className="text-2xl font-black text-white tracking-tight truncate leading-tight uppercase">
                {data.name}
              </h2>

              <div className="grid grid-cols-4 gap-2 mt-3 pt-3 border-t border-slate-800">
                <div className="text-center bg-indigo-500/20 rounded-lg py-1.5 px-1 border border-indigo-500/40">
                  <div className="text-[9px] font-black text-indigo-300 uppercase">MVP Score</div>
                  <div className="text-base font-black text-indigo-400 font-mono">{data.mvpScore} pts</div>
                </div>
                <div className="text-center bg-slate-900/60 rounded-lg py-1.5 px-1 border border-slate-800/80">
                  <div className="text-[9px] font-bold text-slate-400 uppercase">Runs</div>
                  <div className="text-sm font-black text-white font-mono">{data.runs}</div>
                </div>
                <div className="text-center bg-slate-900/60 rounded-lg py-1.5 px-1 border border-slate-800/80">
                  <div className="text-[9px] font-bold text-slate-400 uppercase">Wickets</div>
                  <div className="text-sm font-black text-white font-mono">{data.wickets}</div>
                </div>
                <div className="text-center bg-slate-900/60 rounded-lg py-1.5 px-1 border border-slate-800/80">
                  <div className="text-[9px] font-bold text-slate-400 uppercase">Dismissals</div>
                  <div className="text-sm font-black text-white font-mono">
                    {(data.catches || 0) + (data.stumpings || 0)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  // B. TOP 5 BATTERS / BOWLERS / KEEPERS LEADERBOARDS
  const items: any[] = data.batters || data.bowlers || data.wicketkeepers || [];
  const title =
    type === 'BOARD_TOP_BATTERS'
      ? 'BOARD TOP 5 BATTERS — HISTORICAL STATS'
      : type === 'BOARD_TOP_BOWLERS'
      ? 'BOARD TOP 5 BOWLERS — HISTORICAL STATS'
      : 'BOARD TOP 5 WICKETKEEPERS — HISTORICAL STATS';

  return (
    <motion.div
      initial={{ opacity: 0, y: 40, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 30, scale: 0.97 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="absolute bottom-10 left-1/2 -translate-x-1/2 z-40 w-full max-w-3xl px-4"
    >
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border border-slate-700/60 shadow-[0_25px_60px_rgba(0,0,0,0.9)] backdrop-blur-xl">
        <div className="flex items-center justify-between px-6 py-3 bg-gradient-to-r from-purple-950/90 via-slate-900 to-slate-950 border-b border-purple-500/20">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-purple-500/20 border border-purple-400/40 text-purple-400">
              <Trophy className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-black tracking-widest text-purple-300 uppercase">{title}</h3>
              <p className="text-[10px] text-slate-400 font-semibold">{boardName}</p>
            </div>
          </div>
        </div>

        <div className="p-4 divide-y divide-slate-800/80">
          {items.slice(0, 5).map((item, idx) => {
            const photo = resolvePlayerBroadcastImage(item.playerId, {
              photoUrl: item.photoUrl,
              name: item.name,
            });

            return (
              <div
                key={item.playerId || idx}
                className="flex items-center justify-between py-2 px-3 rounded-xl hover:bg-slate-900/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-black shrink-0 font-mono ${
                      idx === 0 ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    #{idx + 1}
                  </div>
                  <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-700 bg-slate-900 shrink-0">
                    <img
                      src={photo}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE;
                      }}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="truncate">
                    <div className="text-sm font-bold text-white truncate">{item.name}</div>
                    <div className="text-[10px] text-slate-400 truncate">{item.teamName}</div>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-right shrink-0">
                  <div className="w-14">
                    <div className="text-[9px] text-slate-400 uppercase font-bold">Matches</div>
                    <div className="text-xs font-bold text-slate-200 font-mono">{item.matches}</div>
                  </div>

                  {type === 'BOARD_TOP_BATTERS' && (
                    <>
                      <div className="w-14">
                        <div className="text-[9px] text-slate-400 uppercase font-bold">Avg</div>
                        <div className="text-xs font-bold text-slate-200 font-mono">{item.average}</div>
                      </div>
                      <div className="w-16">
                        <div className="text-[9px] text-slate-400 uppercase font-bold">S. Rate</div>
                        <div className="text-xs font-bold text-slate-200 font-mono">{item.strikeRate}</div>
                      </div>
                      <div className="w-14 text-right">
                        <div className="text-[9px] text-amber-400 uppercase font-black">Runs</div>
                        <div className="text-base font-black text-amber-400 font-mono">{item.runs}</div>
                      </div>
                    </>
                  )}

                  {type === 'BOARD_TOP_BOWLERS' && (
                    <>
                      <div className="w-14">
                        <div className="text-[9px] text-slate-400 uppercase font-bold">Overs</div>
                        <div className="text-xs font-bold text-slate-200 font-mono">{item.overs}</div>
                      </div>
                      <div className="w-16">
                        <div className="text-[9px] text-slate-400 uppercase font-bold">Econ</div>
                        <div className="text-xs font-bold text-slate-200 font-mono">{item.economy}</div>
                      </div>
                      <div className="w-14 text-right">
                        <div className="text-[9px] text-emerald-400 uppercase font-black">Wkts</div>
                        <div className="text-base font-black text-emerald-400 font-mono">{item.wickets}</div>
                      </div>
                    </>
                  )}

                  {type === 'BOARD_TOP_KEEPERS' && (
                    <>
                      <div className="w-14">
                        <div className="text-[9px] text-slate-400 uppercase font-bold">Catches</div>
                        <div className="text-xs font-bold text-slate-200 font-mono">{item.catches}</div>
                      </div>
                      <div className="w-14">
                        <div className="text-[9px] text-slate-400 uppercase font-bold">Stumpings</div>
                        <div className="text-xs font-bold text-slate-200 font-mono">{item.stumpings}</div>
                      </div>
                      <div className="w-16 text-right">
                        <div className="text-[9px] text-indigo-400 uppercase font-black">Total</div>
                        <div className="text-base font-black text-indigo-400 font-mono">
                          {item.dismissals}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
};
