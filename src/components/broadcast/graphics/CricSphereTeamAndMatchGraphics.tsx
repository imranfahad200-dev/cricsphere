import React from 'react';
import {
  BroadcastMatchState,
  BroadcastTemplateConfig,
  BroadcastActiveGraphic,
  BroadcastSponsor,
  BroadcastGraphicType,
} from '../../../types';
import { getCricSphereTheme, CricSphereThemeStyle } from '../../../services/cricsphereBroadcastRegistry';
import {
  Trophy,
  Shield,
  MapPin,
  Calendar,
  Clock,
  Award,
  Users,
  Swords,
  TrendingUp,
  Flame,
  CheckCircle,
  Sparkles,
  BarChart2,
  Medal,
} from 'lucide-react';

interface TeamAndMatchGraphicProps {
  type: BroadcastGraphicType;
  matchState: BroadcastMatchState;
  activeGraphic?: BroadcastActiveGraphic | null;
  template: BroadcastTemplateConfig;
  sponsor?: BroadcastSponsor | null;
}

export const CricSphereTeamAndMatchGraphic: React.FC<TeamAndMatchGraphicProps> = ({
  type,
  matchState,
  activeGraphic,
  template,
  sponsor,
}) => {
  const themeKey = template.family || 'cricsphere_modern';
  const theme: CricSphereThemeStyle = getCricSphereTheme(themeKey);

  const {
    homeTeam,
    awayTeam,
    homeShortName,
    awayShortName,
    homeLogo,
    awayLogo,
    matchTitle,
    venue,
    format,
    competitionName,
  } = matchState;

  const data = activeGraphic?.data || {};

  // -------------------------------------------------------------------------
  // 1. MATCH INTRO & TEAM A VS TEAM B
  // -------------------------------------------------------------------------
  if (
    type === 'MATCH_INTRO' ||
    type === 'MATCH_PREVIEW' ||
    type === 'TEAM_A_VS_TEAM_B' ||
    type === 'MATCHUP_VERSUS_LEAGUE'
  ) {
    return (
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 select-none animate-in fade-in zoom-in-95 duration-200">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[420px] sm:w-[540px]`}
        >
          {/* TOURNAMENT HEADER */}
          <div className={`${theme.headerGradient} px-5 py-2.5 flex items-center justify-between border-b border-white/15`}>
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-black uppercase tracking-wider text-white">
                {competitionName || 'CRICSPHERE PREMIER TOURNAMENT'}
              </span>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 font-bold uppercase">
              {format || 'T20'}
            </span>
          </div>

          {/* DUAL TEAMS FACE-OFF */}
          <div className="p-5 flex items-center justify-between gap-4">
            {/* Team A */}
            <div className="flex-1 text-center flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-white/10 border-2 border-white/20 p-1 flex items-center justify-center mb-2 shadow-lg">
                {homeLogo ? (
                  <img src={homeLogo} alt="" className="w-full h-full object-cover rounded-xl" />
                ) : (
                  <Shield className="w-8 h-8 text-sky-400" />
                )}
              </div>
              <div className="font-black text-sm uppercase text-white truncate max-w-[130px]">
                {homeTeam}
              </div>
              <div className="text-[10px] font-mono font-bold text-slate-400">
                {homeShortName}
              </div>
            </div>

            {/* VS Emblem */}
            <div className="flex flex-col items-center px-3">
              <div className="w-9 h-9 rounded-full bg-rose-500/20 border border-rose-400/50 flex items-center justify-center font-black text-rose-400 text-xs shadow-md">
                VS
              </div>
              <div className="text-[9px] uppercase tracking-wider text-slate-400 font-bold mt-1">
                LIVE
              </div>
            </div>

            {/* Team B */}
            <div className="flex-1 text-center flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-white/10 border-2 border-white/20 p-1 flex items-center justify-center mb-2 shadow-lg">
                {awayLogo ? (
                  <img src={awayLogo} alt="" className="w-full h-full object-cover rounded-xl" />
                ) : (
                  <Shield className="w-8 h-8 text-emerald-400" />
                )}
              </div>
              <div className="font-black text-sm uppercase text-white truncate max-w-[130px]">
                {awayTeam}
              </div>
              <div className="text-[10px] font-mono font-bold text-slate-400">
                {awayShortName}
              </div>
            </div>
          </div>

          {/* VENUE FOOTER */}
          <div className="px-4 py-2 bg-black/50 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-300">
            <span className="flex items-center gap-1.5 truncate max-w-[60%]">
              <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <strong className="truncate">{venue || 'National Cricket Stadium'}</strong>
            </span>
            {sponsor && (
              <span className="text-[10px] text-amber-300 font-bold uppercase truncate max-w-[35%]">
                {sponsor.name}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 2. TEAM LOGOS (Transparent Dual Emblem Showcase)
  // -------------------------------------------------------------------------
  if (type === 'TEAM_LOGOS') {
    return (
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 select-none animate-in fade-in zoom-in-95 duration-200">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[380px] sm:w-[480px] p-5`}
        >
          <div className="text-center text-xs font-black uppercase tracking-widest text-amber-400 mb-4">
            OFFICIAL TEAM IDENTITIES
          </div>
          <div className="flex items-center justify-around gap-6">
            <div className="flex flex-col items-center">
              <div className="w-20 h-20 rounded-2xl bg-white/10 border-2 border-white/20 p-2 flex items-center justify-center shadow-lg">
                {homeLogo ? (
                  <img src={homeLogo} alt="" className="w-full h-full object-contain" />
                ) : (
                  <Shield className="w-10 h-10 text-sky-400" />
                )}
              </div>
              <div className="font-black text-sm uppercase text-white mt-2">{homeTeam}</div>
              <div className="text-[10px] font-mono text-slate-400">{homeShortName}</div>
            </div>

            <div className="text-2xl font-black text-amber-400 font-mono">VS</div>

            <div className="flex flex-col items-center">
              <div className="w-20 h-20 rounded-2xl bg-white/10 border-2 border-white/20 p-2 flex items-center justify-center shadow-lg">
                {awayLogo ? (
                  <img src={awayLogo} alt="" className="w-full h-full object-contain" />
                ) : (
                  <Shield className="w-10 h-10 text-emerald-400" />
                )}
              </div>
              <div className="font-black text-sm uppercase text-white mt-2">{awayTeam}</div>
              <div className="text-[10px] font-mono text-slate-400">{awayShortName}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 3. PLAYING XI, SQUAD & TEAM LINEUP
  // -------------------------------------------------------------------------
  const typeStr = type as string;
  const isPlayingXIGroup =
    typeStr === 'PLAYING_XI' ||
    typeStr === 'TEAM_LINEUP' ||
    typeStr === 'TEAM_SHEET' ||
    typeStr === 'BATTING_XI' ||
    typeStr === 'BOWLING_XI' ||
    typeStr === 'SQUAD' ||
    typeStr === 'TEAM_SQUAD' ||
    typeStr === 'SQUAD_LINEUP';

  if (isPlayingXIGroup) {
    const isBatting = typeStr === 'BATTING_XI' || !typeStr.includes('BOWLING');
    const targetTeamName = isBatting ? matchState.battingTeamName : matchState.bowlingTeamName;
    const targetTeamLogo = isBatting ? matchState.battingTeamLogo : matchState.bowlingTeamLogo;
    const playersList: string[] = data.playingXI || data.lineup || [
      '1. Z. Farooq (C)',
      '2. A. Raza (WK)',
      '3. M. Kamran',
      '4. H. Tariq',
      '5. U. Shinwari',
      '6. B. Asif',
      '7. S. Afridi',
      '8. K. Shah',
      '9. N. Ali',
      '10. T. Ahmed',
      '11. W. Riaz',
    ];

    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none animate-in fade-in zoom-in-95 duration-200">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[420px] sm:w-[500px]`}
        >
          {/* HEADER */}
          <div className={`${theme.headerGradient} px-5 py-2.5 flex items-center justify-between border-b border-white/15`}>
            <div className="flex items-center gap-2.5">
              {targetTeamLogo ? (
                <img src={targetTeamLogo} alt="" className="w-6 h-6 rounded-full object-cover" />
              ) : (
                <Shield className="w-5 h-5 text-sky-400" />
              )}
              <span className="text-sm font-black uppercase tracking-wider text-white">
                {targetTeamName} — {type.replace(/_/g, ' ')}
              </span>
            </div>
            <span className="text-xs font-mono font-bold text-slate-300">
              {playersList.length} PLAYERS
            </span>
          </div>

          {/* PLAYERS LIST (2 COLUMNS) */}
          <div className="p-4 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs font-mono bg-black/30 max-h-56 overflow-y-auto">
            {playersList.map((p, idx) => (
              <div key={idx} className="flex items-center gap-1.5 text-slate-200 truncate py-0.5 border-b border-white/5">
                <span className="text-slate-400 text-[10px] w-4">{idx + 1}.</span>
                <span className="font-semibold truncate">
                  {typeof p === 'string' ? p.replace(/^\d+\.\s*/, '') : (p as any).name}
                </span>
              </div>
            ))}
          </div>

          {/* FOOTER */}
          <div className="px-4 py-1.5 bg-black/60 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-400">
            <span>Official Squad Registry Certified</span>
            {sponsor && <span className="text-amber-300 font-bold">{sponsor.name}</span>}
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 4. TEAM COMPARISON / HEAD TO HEAD
  // -------------------------------------------------------------------------
  if (typeStr === 'TEAM_COMPARISON' || typeStr === 'HEAD_TO_HEAD') {
    const compRows = [
      { label: 'Matches Played', teamA: '12', teamB: '12' },
      { label: 'Wins', teamA: '8', teamB: '7' },
      { label: 'Win %', teamA: '66.7%', teamB: '58.3%' },
      { label: 'Avg 1st Inn Score', teamA: '184', teamB: '176' },
      { label: 'Highest Total', teamA: '218/4', teamB: '209/6' },
      { label: 'Recent Form', teamA: 'W W L W W', teamB: 'W L W W L' },
    ];

    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none animate-in fade-in zoom-in-95 duration-200">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[420px] sm:w-[520px]`}
        >
          <div className={`${theme.headerGradient} px-5 py-2.5 flex items-center justify-between border-b border-white/15`}>
            <div className="flex items-center gap-2">
              <Swords className="w-5 h-5 text-amber-400" />
              <span className="text-sm font-black uppercase tracking-wider">TEAM COMPARISON</span>
            </div>
            <span className="text-xs font-mono font-bold text-amber-300">HEAD TO HEAD</span>
          </div>

          <div className="p-4 space-y-2 text-xs font-mono">
            <div className="grid grid-cols-12 font-bold text-slate-400 pb-1.5 border-b border-white/10 uppercase text-[10px]">
              <span className="col-span-4 text-left">{homeShortName}</span>
              <span className="col-span-4 text-center">Metric</span>
              <span className="col-span-4 text-right">{awayShortName}</span>
            </div>
            {compRows.map((r, idx) => (
              <div key={idx} className="grid grid-cols-12 py-1 border-b border-white/5 items-center">
                <span className="col-span-4 font-black text-amber-300 text-left">{r.teamA}</span>
                <span className="col-span-4 text-slate-400 text-center text-[10px] uppercase font-bold">{r.label}</span>
                <span className="col-span-4 font-black text-cyan-300 text-right">{r.teamB}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 5. TOSS RESULT
  // -------------------------------------------------------------------------
  if (typeStr === 'TOSS' || typeStr === 'TOSS_RESULT') {
    const tossWinner = data.tossWinner || matchState.homeTeam;
    const tossDecision = data.tossDecision || 'bat';

    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none animate-in fade-in zoom-in-95 duration-200">
        <div
          className={`${theme.cardBg} border-2 border-amber-400/80 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[390px] sm:w-[480px]`}
        >
          <div className="bg-gradient-to-r from-amber-600 via-yellow-500 to-amber-600 px-5 py-2.5 flex items-center justify-between text-slate-950 font-black border-b border-amber-300">
            <span className="text-base font-black uppercase tracking-widest">OFFICIAL TOSS RESULT</span>
            <span className="text-xs font-mono uppercase">{format}</span>
          </div>

          <div className="p-5 text-center space-y-1">
            <div className="text-sm font-bold text-slate-300 uppercase">Toss Won By</div>
            <div className="text-2xl font-black text-amber-300">{tossWinner}</div>
            <div className="text-xs text-slate-200 font-mono mt-1">
              Elected to <strong className="text-white uppercase">{tossDecision}</strong> first
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 6. OFFICIALS & MATCH REFEREES
  // -------------------------------------------------------------------------
  if (typeStr === 'OFFICIALS' || typeStr === 'MATCH_OFFICIALS') {
    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none animate-in fade-in zoom-in-95 duration-200">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[400px] sm:w-[500px]`}
        >
          <div className={`${theme.headerGradient} px-5 py-2.5 flex items-center justify-between border-b border-white/15`}>
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-400" />
              <span className="text-sm font-black uppercase tracking-wider">MATCH OFFICIALS</span>
            </div>
            <span className="text-xs font-mono text-slate-300">CERTIFIED</span>
          </div>
          <div className="p-4 grid grid-cols-2 gap-3 text-xs font-mono bg-black/40">
            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-slate-400 uppercase font-bold">On-Field Umpire 1</div>
              <div className="text-white font-bold text-sm mt-0.5">M. Erasmus</div>
            </div>
            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-slate-400 uppercase font-bold">On-Field Umpire 2</div>
              <div className="text-white font-bold text-sm mt-0.5">R. Tucker</div>
            </div>
            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-slate-400 uppercase font-bold">TV / 3rd Umpire</div>
              <div className="text-cyan-300 font-bold text-sm mt-0.5">C. Gaffaney</div>
            </div>
            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-slate-400 uppercase font-bold">Match Referee</div>
              <div className="text-amber-300 font-bold text-sm mt-0.5">R. Madugalle</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 7. VENUE & CONDITIONS
  // -------------------------------------------------------------------------
  if (typeStr === 'VENUE' || typeStr === 'VENUE_CARD' || typeStr === 'MATCH_INFORMATION' || typeStr === 'MATCH_CONDITIONS') {
    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none animate-in fade-in zoom-in-95 duration-200">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[400px] sm:w-[500px]`}
        >
          <div className={`${theme.headerGradient} px-5 py-2.5 flex items-center justify-between border-b border-white/15`}>
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-rose-400" />
              <span className="text-sm font-black uppercase tracking-wider">{venue || 'Venue & Pitch Report'}</span>
            </div>
            <span className="text-xs font-mono text-amber-300">{format} MATCH</span>
          </div>
          <div className="p-4 grid grid-cols-3 gap-2.5 text-center text-xs font-mono bg-black/40">
            <div className="p-2 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-slate-400 uppercase">Boundary</div>
              <div className="font-bold text-white mt-0.5">68m - 74m</div>
            </div>
            <div className="p-2 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-slate-400 uppercase">Pitch Deck</div>
              <div className="font-bold text-amber-300 mt-0.5">Hard & Fast</div>
            </div>
            <div className="p-2 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-slate-400 uppercase">Weather</div>
              <div className="font-bold text-cyan-300 mt-0.5">28°C Clear</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 8. TOURNAMENT INTRO, STANDINGS, POINTS TABLE
  // -------------------------------------------------------------------------
  if (
    type === 'TOURNAMENT_INTRO' ||
    type === 'LEAGUE_INTRO' ||
    type === 'POINTS_TABLE' ||
    type === 'TOURNAMENT_POINTS_TABLE' ||
    type === 'STANDINGS' ||
    type === 'NRR_ANALYSIS'
  ) {
    const tableData = [
      { team: 'Lahore Warriors', p: 7, w: 6, l: 1, pts: 12, nrr: '+1.428', qual: true },
      { team: 'Karachi Kings', p: 7, w: 5, l: 2, pts: 10, nrr: '+0.890', qual: true },
      { team: 'Rawalpindi Rhinos', p: 7, w: 4, l: 3, pts: 8, nrr: '+0.210', qual: false },
      { team: 'Peshawar Stars', p: 7, w: 3, l: 4, pts: 6, nrr: '-0.320', qual: false },
    ];

    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none animate-in fade-in zoom-in-95 duration-200">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[440px] sm:w-[560px]`}
        >
          <div className={`${theme.headerGradient} px-5 py-2.5 flex items-center justify-between border-b border-white/15`}>
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              <span className="text-sm font-black uppercase tracking-wider">
                {competitionName || 'TOURNAMENT STANDINGS'}
              </span>
            </div>
            <span className="text-xs font-mono font-bold text-amber-300">POINTS TABLE</span>
          </div>

          <div className="p-3 text-xs font-mono bg-black/40">
            <div className="grid grid-cols-12 text-[10px] uppercase font-bold text-slate-400 pb-1 border-b border-white/10 px-2">
              <span className="col-span-5">Team</span>
              <span className="col-span-1 text-center">P</span>
              <span className="col-span-1 text-center">W</span>
              <span className="col-span-1 text-center">L</span>
              <span className="col-span-2 text-center">PTS</span>
              <span className="col-span-2 text-right">NRR</span>
            </div>
            <div className="space-y-1 mt-1">
              {tableData.map((row, idx) => (
                <div
                  key={idx}
                  className={`grid grid-cols-12 items-center px-2 py-1 rounded-lg ${
                    row.qual ? 'bg-emerald-500/10 border border-emerald-500/20' : 'hover:bg-white/5'
                  }`}
                >
                  <span className="col-span-5 font-bold truncate flex items-center gap-1.5">
                    {row.qual && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                    {row.team}
                  </span>
                  <span className="col-span-1 text-center text-slate-400">{row.p}</span>
                  <span className="col-span-1 text-center font-bold text-emerald-400">{row.w}</span>
                  <span className="col-span-1 text-center text-rose-400">{row.l}</span>
                  <span className="col-span-2 text-center font-black text-amber-300 text-sm">{row.pts}</span>
                  <span className="col-span-2 text-right font-mono text-[11px] text-cyan-300">{row.nrr}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 9A. TOURNAMENT LEADERBOARDS & TOP PERFORMERS
  // -------------------------------------------------------------------------
  const isLeaderboardGroup =
    typeStr === 'TOP_RUN_SCORER' ||
    typeStr === 'TOP_WICKET_TAKER' ||
    typeStr === 'MOST_SIXES' ||
    typeStr === 'BEST_ECONOMY' ||
    typeStr === 'BEST_STRIKE_RATE' ||
    typeStr === 'PLAYER_LEADERBOARD' ||
    typeStr === 'TEAM_LEADERBOARD' ||
    typeStr === 'TOURNAMENT_TOP_2_BATTERS' ||
    typeStr === 'TOURNAMENT_TOP_2_BOWLERS';

  if (isLeaderboardGroup) {
    const isWickets = typeStr === 'TOP_WICKET_TAKER' || typeStr.includes('BOWLER');
    const isSixes = typeStr === 'MOST_SIXES';
    const isEconomy = typeStr === 'BEST_ECONOMY';
    const boardTitle =
      typeStr === 'TOP_RUN_SCORER' || typeStr === 'TOURNAMENT_TOP_2_BATTERS'
        ? 'TOURNAMENT LEADING RUN SCORERS'
        : typeStr === 'TOP_WICKET_TAKER' || typeStr === 'TOURNAMENT_TOP_2_BOWLERS'
        ? 'TOURNAMENT LEADING WICKET TAKERS'
        : typeStr === 'MOST_SIXES'
        ? 'MAXIMUM SIXES LEADERBOARD'
        : typeStr === 'BEST_ECONOMY'
        ? 'BEST BOWLING ECONOMY LEADERS'
        : typeStr === 'TEAM_LEADERBOARD'
        ? 'TEAM POWER RANKINGS'
        : 'TOURNAMENT LEADERBOARD';

    const defaultLeaderboard = isWickets
      ? [
          { rank: 1, name: 'S. Afridi', team: 'LHE', value: '14 Wkts', sub: 'Econ: 6.80' },
          { rank: 2, name: 'H. Rauf', team: 'LHE', value: '12 Wkts', sub: 'Econ: 7.20' },
          { rank: 3, name: 'N. Shah', team: 'ISL', value: '11 Wkts', sub: 'Econ: 7.45' },
          { rank: 4, name: 'M. Amir', team: 'KHI', value: '10 Wkts', sub: 'Econ: 7.10' },
        ]
      : isSixes
      ? [
          { rank: 1, name: 'F. Zaman', team: 'LHE', value: '18 Sixes', sub: 'SR: 168.4' },
          { rank: 2, name: 'K. Pollard', team: 'KHI', value: '15 Sixes', sub: 'SR: 174.2' },
          { rank: 3, name: 'I. Wasim', team: 'ISL', value: '12 Sixes', sub: 'SR: 155.0' },
          { rank: 4, name: 'S. Ayub', team: 'PES', value: '11 Sixes', sub: 'SR: 151.8' },
        ]
      : [
          { rank: 1, name: 'B. Azam', team: 'PES', value: '348 Runs', sub: 'Avg: 58.0' },
          { rank: 2, name: 'M. Rizwan', team: 'MUL', value: '312 Runs', sub: 'Avg: 52.0' },
          { rank: 3, name: 'F. Zaman', team: 'LHE', value: '286 Runs', sub: 'Avg: 47.6' },
          { rank: 4, name: 'S. Malik', team: 'KHI', value: '245 Runs', sub: 'Avg: 40.8' },
        ];

    const leadersList = data.leaders || data.topPerformers || defaultLeaderboard;

    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none anim-slide-up">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[420px] sm:w-[520px]`}
        >
          <div className={`${theme.headerGradient} px-5 py-2.5 flex items-center justify-between border-b border-white/15`}>
            <div className="flex items-center gap-2">
              <Medal className="w-5 h-5 text-amber-400" />
              <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-white">
                {boardTitle}
              </span>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 font-bold uppercase">
              OFFICIAL
            </span>
          </div>

          <div className="p-3 space-y-1.5 font-mono text-xs bg-black/40">
            {leadersList.slice(0, 4).map((item: any, idx: number) => (
              <div
                key={idx}
                className={`flex items-center justify-between px-3 py-1.5 rounded-xl border ${
                  idx === 0
                    ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                    : 'bg-white/5 border-white/5 text-slate-200'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center font-black text-[10px] ${
                      idx === 0
                        ? 'bg-amber-400 text-slate-950 shadow-md'
                        : 'bg-white/10 text-slate-400'
                    }`}
                  >
                    {item.rank || idx + 1}
                  </span>
                  <div className="truncate">
                    <span className="font-bold text-white text-xs truncate block">{item.name}</span>
                    <span className="text-[9px] text-slate-400 uppercase">{item.team} • {item.sub}</span>
                  </div>
                </div>

                <div className="text-right pl-3 shrink-0">
                  <span className="font-black text-sm text-cyan-300">{item.value}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 9B. UPCOMING MATCHES FIXTURE CARD
  // -------------------------------------------------------------------------
  if (typeStr === 'UPCOMING_MATCHES' || typeStr === 'UPCOMING_MATCH') {
    const nextMatch = data.upcomingMatch || {
      matchup: `${awayTeam} vs ${homeTeam}`,
      time: 'Tomorrow, 7:30 PM PKT',
      stage: 'Group Stage • Match 14',
      venue: venue || 'Gaddafi Stadium, Lahore',
    };

    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none anim-slide-up">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[400px] sm:w-[500px]`}
        >
          <div className={`${theme.headerGradient} px-5 py-2.5 flex items-center justify-between border-b border-white/15`}>
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-cyan-300" />
              <span className="text-sm font-black uppercase tracking-wider text-white">
                NEXT MATCH FIXTURE
              </span>
            </div>
            <span className="text-xs font-mono font-bold text-slate-300">{format || 'T20'}</span>
          </div>

          <div className="p-4 text-center space-y-1.5">
            <div className="text-xs font-mono text-cyan-300 uppercase font-bold">{nextMatch.stage}</div>
            <div className="text-xl font-black text-white">{nextMatch.matchup}</div>
            <div className="text-xs font-mono text-amber-300 flex items-center justify-center gap-1.5 mt-1">
              <Clock className="w-3.5 h-3.5" />
              <span>{nextMatch.time}</span>
            </div>
            <div className="text-[11px] text-slate-400 font-mono mt-0.5">{nextMatch.venue}</div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 9C. TOURNAMENT RESULTS ROUNDUP
  // -------------------------------------------------------------------------
  if (typeStr === 'TOURNAMENT_RESULTS' || typeStr === 'RESULTS_ROUNDUP') {
    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none anim-slide-up">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[420px] sm:w-[520px]`}
        >
          <div className={`${theme.headerGradient} px-5 py-2.5 flex items-center justify-between border-b border-white/15`}>
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              <span className="text-sm font-black uppercase tracking-wider text-white">
                RECENT TOURNAMENT RESULTS
              </span>
            </div>
            <span className="text-xs font-mono font-bold text-amber-300">COMPLETED</span>
          </div>

          <div className="p-3 space-y-1.5 font-mono text-xs bg-black/40">
            <div className="p-2 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between">
              <div>
                <span className="text-white font-bold">LHE 189/5 beat KHI 174/8</span>
                <span className="text-[10px] text-slate-400 block">Match 12 • Lahore won by 15 runs</span>
              </div>
              <span className="text-emerald-400 font-bold text-xs">WON</span>
            </div>
            <div className="p-2 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between">
              <div>
                <span className="text-white font-bold">PES 165/4 beat ISL 164/9</span>
                <span className="text-[10px] text-slate-400 block">Match 11 • Peshawar won by 6 wickets</span>
              </div>
              <span className="text-emerald-400 font-bold text-xs">WON</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 9D. KNOCKOUT MATCHUPS & CHAMPION CELEBRATION
  // -------------------------------------------------------------------------
  const isKnockoutGroup =
    typeStr === 'SEMI_FINAL_MATCHUP' ||
    typeStr === 'FINAL_MATCHUP' ||
    typeStr === 'CHAMPION_CELEBRATION' ||
    typeStr === 'CHAMPIONS_CUP' ||
    typeStr === 'QUALIFICATION_STATUS';

  if (isKnockoutGroup) {
    const isChampion = typeStr === 'CHAMPION_CELEBRATION' || typeStr === 'CHAMPIONS_CUP';
    const isQual = typeStr === 'QUALIFICATION_STATUS';

    if (isQual) {
      return (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none anim-slide-up">
          <div
            className={`${theme.cardBg} border-2 border-emerald-400 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[420px] sm:w-[500px] p-5`}
          >
            <div className="flex items-center gap-2 text-emerald-400 font-black text-xs uppercase tracking-wider mb-2">
              <CheckCircle className="w-4 h-4" />
              <span>PLAYOFF QUALIFICATION STATUS</span>
            </div>
            <div className="text-xl font-black text-white">{homeTeam}: QUALIFIED FOR PLAYOFFS!</div>
            <div className="text-xs font-mono text-slate-300 mt-1">
              Top 2 finish guaranteed • Secured place in Qualifier 1
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none anim-champions-flip">
        <div
          className={`${theme.cardBg} border-2 border-amber-400 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[420px] sm:w-[540px] text-center p-6`}
        >
          <div className="w-16 h-16 rounded-full bg-amber-400/20 border-2 border-amber-400 mx-auto flex items-center justify-center mb-3">
            <Trophy className="w-9 h-9 text-amber-400 animate-bounce" />
          </div>
          <div className="text-xs font-black uppercase tracking-widest text-amber-400 mb-1">
            {isChampion ? 'CHAMPIONS OF THE TOURNAMENT' : 'CHAMPIONSHIP KNOCKOUT'}
          </div>
          <div className="text-2xl font-black text-white uppercase drop-shadow">
            {isChampion ? `${matchState.battingTeamName}` : `${homeTeam} VS ${awayTeam}`}
          </div>
          <div className="text-xs font-mono text-slate-300 mt-2">
            {isChampion ? 'OFFICIAL TROPHY PRESENTATION CEREMONY' : 'ROAD TO THE GRAND FINALE'}
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 10. DEFAULT CARD FOR OTHER MATCH ITEMS
  // -------------------------------------------------------------------------
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none anim-fade-zoom">
      <div
        className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[390px] sm:w-[480px] p-4 text-center`}
      >
        <div className="text-xs uppercase font-extrabold text-cyan-400 tracking-wider mb-1">
          {type.replace(/_/g, ' ')}
        </div>
        <div className="text-lg font-black text-white">{matchTitle || `${homeTeam} vs ${awayTeam}`}</div>
        <div className="text-xs text-slate-300 font-mono mt-1">{venue} • {format} Match</div>
      </div>
    </div>
  );
};

