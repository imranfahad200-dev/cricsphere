import React from 'react';
import { motion } from 'motion/react';
import {
  Trophy,
  Target,
  Award,
  Crown,
  Medal,
  Flame,
  TrendingUp,
  Sparkles,
  Shield,
  Star,
} from 'lucide-react';
import {
  BroadcastActiveGraphic,
  BroadcastMatchState,
  BroadcastSponsor,
  BroadcastTemplateConfig,
} from '../../../types';
import {
  TournamentBatterPerformer,
  TournamentBowlerPerformer,
  TournamentTopPerformersResult,
} from '../../../services/tournamentTopPerformerResolver';
import { CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE } from '../../../services/broadcastPlayerResolver';

interface TopPerformerGraphicProps {
  matchState: BroadcastMatchState;
  activeGraphic: BroadcastActiveGraphic;
  template: BroadcastTemplateConfig;
  sponsor?: BroadcastSponsor | null;
}

// ============================================================================
// 1. TOURNAMENT TOP 2 BATTERS GRAPHIC
// ============================================================================
export const TournamentTop2BattersGraphic: React.FC<TopPerformerGraphicProps> = ({
  matchState,
  activeGraphic,
  template,
  sponsor,
}) => {
  const data = activeGraphic?.data || {};
  const batters: TournamentBatterPerformer[] = data.batters || data.top2Batters || [];
  const teamName = data.teamName || matchState?.battingTeamName || 'Team';
  const teamLogo = data.teamLogo || matchState?.battingTeamLogo;
  const tournamentName = data.tournamentName || matchState?.competitionName || 'Tournament';

  // Fallback if data array is empty
  const p1: Partial<TournamentBatterPerformer> = batters[0] || {
    playerName: matchState?.striker?.name || 'Leading Batter',
    battingRuns: matchState?.striker?.runs ?? 0,
    average: '42.50',
    strikeRate: '145.2',
    inningsPlayed: 3,
    matchesPlayed: 3,
    fours: 12,
    sixes: 4,
    role: 'Top-Order Batter',
    rank: 1,
  };

  const p2: Partial<TournamentBatterPerformer> = batters[1] || {
    playerName: matchState?.nonStriker?.name || 'Second Batter',
    battingRuns: matchState?.nonStriker?.runs ?? 0,
    average: '35.00',
    strikeRate: '138.8',
    inningsPlayed: 3,
    matchesPlayed: 3,
    fours: 8,
    sixes: 3,
    role: 'Middle-Order Batter',
    rank: 2,
  };

  const p1Photo = p1.normalizedPhoto?.imageUrl || p1.profilePhoto || CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE;
  const p2Photo = p2.normalizedPhoto?.imageUrl || p2.profilePhoto || CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE;

  const fontClass =
    template?.typography === 'mono'
      ? 'font-mono'
      : template?.typography === 'display' || template?.typography === 'headline'
      ? 'font-sans uppercase tracking-tight'
      : 'font-sans';

  return (
    <motion.div
      initial={{ opacity: 0, y: 35, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 25, scale: 0.97 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className={`absolute bottom-8 left-1/2 -translate-x-1/2 z-40 w-full max-w-4xl px-4 select-none ${fontClass}`}
    >
      <div
        className="relative overflow-hidden rounded-2xl border-2 shadow-[0_25px_60px_rgba(0,0,0,0.85)] backdrop-blur-2xl text-white"
        style={{
          background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.96) 0%, rgba(30, 41, 59, 0.96) 100%)',
          borderColor: template.primaryColor || '#f59e0b',
        }}
      >
        {/* Top Header Bar */}
        <div
          className="flex items-center justify-between px-6 py-3 border-b"
          style={{
            backgroundColor: `${template.primaryColor || '#f59e0b'}18`,
            borderColor: `${template.primaryColor || '#f59e0b'}35`,
          }}
        >
          <div className="flex items-center gap-3">
            {teamLogo ? (
              <img
                src={teamLogo}
                alt=""
                className="w-7 h-7 rounded-full object-contain bg-slate-900 border border-slate-700 p-0.5"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
                <Trophy className="w-4 h-4" />
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black tracking-wider text-amber-400 uppercase">
                  {teamName}
                </span>
                <span className="text-[10px] text-slate-400">•</span>
                <span className="text-[11px] font-black tracking-widest text-white uppercase">
                  TOURNAMENT TOP 2 BATTERS
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-semibold">{tournamentName}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/30 uppercase tracking-wider">
              OFFICIAL STATS
            </span>
          </div>
        </div>

        {/* 2 Players Side-by-Side Grid */}
        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* PLAYER #1 (RANK 1) */}
          <div className="relative rounded-xl p-4 bg-slate-900/80 border border-amber-500/30 shadow-inner flex items-center gap-4">
            {/* Rank Crown Badge */}
            <div className="absolute top-2.5 right-2.5 flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-black text-[10px] shadow-md shadow-amber-500/40">
              <Crown className="w-3 h-3" />
              <span>#1</span>
            </div>

            {/* Photo */}
            <div className="relative shrink-0 w-24 h-28 rounded-xl overflow-hidden bg-slate-950 border-2 border-amber-500/50 shadow-md">
              <img
                src={p1Photo}
                alt={p1.playerName}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE;
                }}
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute bottom-0 inset-x-0 bg-slate-950/80 py-0.5 text-center text-[9px] font-black text-amber-400 uppercase tracking-wider">
                LEADING RUNS
              </div>
            </div>

            {/* Stats */}
            <div className="flex-1 min-w-0 pr-6">
              <h4 className="text-base font-black text-white truncate leading-tight uppercase">
                {p1.playerName}
              </h4>
              <span className="text-[10px] font-bold text-slate-400 block mb-2">
                {p1.role || 'Top-Order Batter'}
              </span>

              {/* Stat Highlights */}
              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="bg-amber-500/15 rounded-lg py-1 px-1 border border-amber-500/30">
                  <div className="text-[8px] font-black text-amber-300 uppercase">Runs</div>
                  <div className="text-base font-black text-amber-400 font-mono leading-tight">
                    {p1.battingRuns}
                  </div>
                </div>
                <div className="bg-slate-950/70 rounded-lg py-1 px-1 border border-slate-800">
                  <div className="text-[8px] font-bold text-slate-400 uppercase">Avg</div>
                  <div className="text-xs font-black text-white font-mono leading-tight">
                    {p1.average}
                  </div>
                </div>
                <div className="bg-slate-950/70 rounded-lg py-1 px-1 border border-slate-800">
                  <div className="text-[8px] font-bold text-slate-400 uppercase">S/R</div>
                  <div className="text-xs font-black text-cyan-400 font-mono leading-tight">
                    {p1.strikeRate}
                  </div>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400 font-mono px-1">
                <span>Innings: <strong className="text-slate-200">{p1.inningsPlayed || p1.matchesPlayed}</strong></span>
                <span>4s/6s: <strong className="text-slate-200">{p1.fours ?? 0}/{p1.sixes ?? 0}</strong></span>
              </div>
            </div>
          </div>

          {/* PLAYER #2 (RANK 2) */}
          <div className="relative rounded-xl p-4 bg-slate-900/80 border border-slate-700/80 shadow-inner flex items-center gap-4">
            {/* Rank Medal Badge */}
            <div className="absolute top-2.5 right-2.5 flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-300 text-slate-950 font-black text-[10px] shadow-sm">
              <Medal className="w-3 h-3" />
              <span>#2</span>
            </div>

            {/* Photo */}
            <div className="relative shrink-0 w-24 h-28 rounded-xl overflow-hidden bg-slate-950 border-2 border-slate-600 shadow-md">
              <img
                src={p2Photo}
                alt={p2.playerName}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE;
                }}
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute bottom-0 inset-x-0 bg-slate-950/80 py-0.5 text-center text-[9px] font-black text-slate-300 uppercase tracking-wider">
                RANK #2
              </div>
            </div>

            {/* Stats */}
            <div className="flex-1 min-w-0 pr-6">
              <h4 className="text-base font-black text-white truncate leading-tight uppercase">
                {p2.playerName}
              </h4>
              <span className="text-[10px] font-bold text-slate-400 block mb-2">
                {p2.role || 'Middle-Order Batter'}
              </span>

              {/* Stat Highlights */}
              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="bg-slate-800/80 rounded-lg py-1 px-1 border border-slate-700">
                  <div className="text-[8px] font-bold text-slate-300 uppercase">Runs</div>
                  <div className="text-base font-black text-white font-mono leading-tight">
                    {p2.battingRuns}
                  </div>
                </div>
                <div className="bg-slate-950/70 rounded-lg py-1 px-1 border border-slate-800">
                  <div className="text-[8px] font-bold text-slate-400 uppercase">Avg</div>
                  <div className="text-xs font-black text-white font-mono leading-tight">
                    {p2.average}
                  </div>
                </div>
                <div className="bg-slate-950/70 rounded-lg py-1 px-1 border border-slate-800">
                  <div className="text-[8px] font-bold text-slate-400 uppercase">S/R</div>
                  <div className="text-xs font-black text-cyan-400 font-mono leading-tight">
                    {p2.strikeRate}
                  </div>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400 font-mono px-1">
                <span>Innings: <strong className="text-slate-200">{p2.inningsPlayed || p2.matchesPlayed}</strong></span>
                <span>4s/6s: <strong className="text-slate-200">{p2.fours ?? 0}/{p2.sixes ?? 0}</strong></span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Sponsor / Status */}
        <div className="px-6 py-2 bg-slate-950/90 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400 font-mono">
          <div className="flex items-center gap-2">
            <span className="text-slate-500">FILTER:</span>
            <span className="text-slate-300">CURRENT TOURNAMENT MATCHES ONLY</span>
          </div>

          {sponsor ? (
            <div className="flex items-center gap-1.5">
              <span>POWERED BY:</span>
              <span className="font-bold text-white uppercase">{sponsor.name}</span>
            </div>
          ) : (
            <span className="text-slate-500">CRICSPHERE LIVE BROADCAST ENGINE</span>
          )}
        </div>
      </div>
    </motion.div>
  );
};

// ============================================================================
// 2. TOURNAMENT TOP 2 BOWLERS GRAPHIC
// ============================================================================
export const TournamentTop2BowlersGraphic: React.FC<TopPerformerGraphicProps> = ({
  matchState,
  activeGraphic,
  template,
  sponsor,
}) => {
  const data = activeGraphic?.data || {};
  const bowlers: TournamentBowlerPerformer[] = data.bowlers || data.top2Bowlers || [];
  const teamName = data.teamName || matchState?.bowlingTeamName || 'Team';
  const teamLogo = data.teamLogo || matchState?.bowlingTeamLogo;
  const tournamentName = data.tournamentName || matchState?.competitionName || 'Tournament';

  const b1: Partial<TournamentBowlerPerformer> = bowlers[0] || {
    playerName: matchState?.bowler?.name || 'Strike Bowler',
    wickets: matchState?.bowler?.wickets ?? 0,
    overs: '12.4',
    economy: '6.45',
    average: '15.20',
    strikeRate: '14.1',
    bestBowling: '3/18',
    role: 'Strike Fast Bowler',
    rank: 1,
  };

  const b2: Partial<TournamentBowlerPerformer> = bowlers[1] || {
    playerName: 'Second Bowler',
    wickets: 0,
    overs: '10.0',
    economy: '7.10',
    average: '21.00',
    strikeRate: '18.0',
    bestBowling: '2/22',
    role: 'Lead Spinner',
    rank: 2,
  };

  const b1Photo = b1.normalizedPhoto?.imageUrl || b1.profilePhoto || CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE;
  const b2Photo = b2.normalizedPhoto?.imageUrl || b2.profilePhoto || CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE;

  const fontClass =
    template?.typography === 'mono'
      ? 'font-mono'
      : template?.typography === 'display' || template?.typography === 'headline'
      ? 'font-sans uppercase tracking-tight'
      : 'font-sans';

  return (
    <motion.div
      initial={{ opacity: 0, y: 35, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 25, scale: 0.97 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className={`absolute bottom-8 left-1/2 -translate-x-1/2 z-40 w-full max-w-4xl px-4 select-none ${fontClass}`}
    >
      <div
        className="relative overflow-hidden rounded-2xl border-2 shadow-[0_25px_60px_rgba(0,0,0,0.85)] backdrop-blur-2xl text-white"
        style={{
          background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.96) 0%, rgba(20, 36, 40, 0.96) 100%)',
          borderColor: template.accentColor || '#10b981',
        }}
      >
        {/* Top Header Bar */}
        <div
          className="flex items-center justify-between px-6 py-3 border-b"
          style={{
            backgroundColor: `${template.accentColor || '#10b981'}18`,
            borderColor: `${template.accentColor || '#10b981'}35`,
          }}
        >
          <div className="flex items-center gap-3">
            {teamLogo ? (
              <img
                src={teamLogo}
                alt=""
                className="w-7 h-7 rounded-full object-contain bg-slate-900 border border-slate-700 p-0.5"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                <Target className="w-4 h-4" />
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black tracking-wider text-emerald-400 uppercase">
                  {teamName}
                </span>
                <span className="text-[10px] text-slate-400">•</span>
                <span className="text-[11px] font-black tracking-widest text-white uppercase">
                  TOURNAMENT TOP 2 BOWLERS
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-semibold">{tournamentName}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase tracking-wider">
              OFFICIAL FIGURES
            </span>
          </div>
        </div>

        {/* 2 Bowlers Side-by-Side Grid */}
        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* BOWLER #1 (RANK 1) */}
          <div className="relative rounded-xl p-4 bg-slate-900/80 border border-emerald-500/40 shadow-inner flex items-center gap-4">
            <div className="absolute top-2.5 right-2.5 flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950 font-black text-[10px] shadow-md shadow-emerald-500/40">
              <Crown className="w-3 h-3" />
              <span>#1</span>
            </div>

            {/* Photo */}
            <div className="relative shrink-0 w-24 h-28 rounded-xl overflow-hidden bg-slate-950 border-2 border-emerald-500/50 shadow-md">
              <img
                src={b1Photo}
                alt={b1.playerName}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE;
                }}
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute bottom-0 inset-x-0 bg-slate-950/80 py-0.5 text-center text-[9px] font-black text-emerald-400 uppercase tracking-wider">
                LEADING WICKETS
              </div>
            </div>

            {/* Stats */}
            <div className="flex-1 min-w-0 pr-6">
              <h4 className="text-base font-black text-white truncate leading-tight uppercase">
                {b1.playerName}
              </h4>
              <span className="text-[10px] font-bold text-slate-400 block mb-2">
                {b1.role || 'Strike Bowler'}
              </span>

              {/* Stat Highlights */}
              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="bg-emerald-500/15 rounded-lg py-1 px-1 border border-emerald-500/30">
                  <div className="text-[8px] font-black text-emerald-300 uppercase">Wickets</div>
                  <div className="text-base font-black text-emerald-400 font-mono leading-tight">
                    {b1.wickets}
                  </div>
                </div>
                <div className="bg-slate-950/70 rounded-lg py-1 px-1 border border-slate-800">
                  <div className="text-[8px] font-bold text-slate-400 uppercase">Econ</div>
                  <div className="text-xs font-black text-white font-mono leading-tight">
                    {b1.economy}
                  </div>
                </div>
                <div className="bg-slate-950/70 rounded-lg py-1 px-1 border border-slate-800">
                  <div className="text-[8px] font-bold text-slate-400 uppercase">Best</div>
                  <div className="text-xs font-black text-amber-400 font-mono leading-tight">
                    {b1.bestBowling}
                  </div>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400 font-mono px-1">
                <span>Overs: <strong className="text-slate-200">{b1.overs}</strong></span>
                <span>Avg: <strong className="text-slate-200">{b1.average}</strong></span>
              </div>
            </div>
          </div>

          {/* BOWLER #2 (RANK 2) */}
          <div className="relative rounded-xl p-4 bg-slate-900/80 border border-slate-700/80 shadow-inner flex items-center gap-4">
            <div className="absolute top-2.5 right-2.5 flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-300 text-slate-950 font-black text-[10px] shadow-sm">
              <Medal className="w-3 h-3" />
              <span>#2</span>
            </div>

            {/* Photo */}
            <div className="relative shrink-0 w-24 h-28 rounded-xl overflow-hidden bg-slate-950 border-2 border-slate-600 shadow-md">
              <img
                src={b2Photo}
                alt={b2.playerName}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE;
                }}
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute bottom-0 inset-x-0 bg-slate-950/80 py-0.5 text-center text-[9px] font-black text-slate-300 uppercase tracking-wider">
                RANK #2
              </div>
            </div>

            {/* Stats */}
            <div className="flex-1 min-w-0 pr-6">
              <h4 className="text-base font-black text-white truncate leading-tight uppercase">
                {b2.playerName}
              </h4>
              <span className="text-[10px] font-bold text-slate-400 block mb-2">
                {b2.role || 'Bowler'}
              </span>

              {/* Stat Highlights */}
              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="bg-slate-800/80 rounded-lg py-1 px-1 border border-slate-700">
                  <div className="text-[8px] font-bold text-slate-300 uppercase">Wickets</div>
                  <div className="text-base font-black text-white font-mono leading-tight">
                    {b2.wickets}
                  </div>
                </div>
                <div className="bg-slate-950/70 rounded-lg py-1 px-1 border border-slate-800">
                  <div className="text-[8px] font-bold text-slate-400 uppercase">Econ</div>
                  <div className="text-xs font-black text-white font-mono leading-tight">
                    {b2.economy}
                  </div>
                </div>
                <div className="bg-slate-950/70 rounded-lg py-1 px-1 border border-slate-800">
                  <div className="text-[8px] font-bold text-slate-400 uppercase">Best</div>
                  <div className="text-xs font-black text-amber-400 font-mono leading-tight">
                    {b2.bestBowling}
                  </div>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400 font-mono px-1">
                <span>Overs: <strong className="text-slate-200">{b2.overs}</strong></span>
                <span>Avg: <strong className="text-slate-200">{b2.average}</strong></span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Sponsor / Status */}
        <div className="px-6 py-2 bg-slate-950/90 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400 font-mono">
          <div className="flex items-center gap-2">
            <span className="text-slate-500">FILTER:</span>
            <span className="text-slate-300">CURRENT TOURNAMENT MATCHES ONLY</span>
          </div>

          {sponsor ? (
            <div className="flex items-center gap-1.5">
              <span>POWERED BY:</span>
              <span className="font-bold text-white uppercase">{sponsor.name}</span>
            </div>
          ) : (
            <span className="text-slate-500">CRICSPHERE LIVE BROADCAST ENGINE</span>
          )}
        </div>
      </div>
    </motion.div>
  );
};
