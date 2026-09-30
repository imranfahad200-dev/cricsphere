import React, { useState } from 'react';
import {
  BroadcastMatchState,
  BroadcastTemplateConfig,
  BroadcastActiveGraphic,
  BroadcastSponsor,
  BroadcastGraphicType,
  TournamentTeam,
} from '../../../types';
import { cricketEngine } from '../../../services/cricketEngine';
import { tournamentFormulaService } from '../../../services/tournamentFormulaService';
import {
  resolvePlayerBroadcastImage,
  CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE,
} from '../../../services/broadcastPlayerResolver';
import {
  Trophy,
  Award,
  Medal,
  Users,
  Shield,
  Star,
  CheckCircle2,
  Calendar,
  Sparkles,
  ExternalLink,
  Crown,
  Flame,
} from 'lucide-react';

interface TournamentAndTeamGraphicProps {
  type: BroadcastGraphicType;
  matchState: BroadcastMatchState;
  activeGraphic?: BroadcastActiveGraphic | null;
  template: BroadcastTemplateConfig;
  sponsor?: BroadcastSponsor | null;
}

export const TournamentAndTeamGraphic: React.FC<TournamentAndTeamGraphicProps> = ({
  type,
  matchState,
  activeGraphic,
  template,
  sponsor,
}) => {
  const data = activeGraphic?.data || {};
  const currentMatch = cricketEngine.getMatch(matchState.matchId);
  const tournamentId =
    data.tournamentId || currentMatch?.tournamentId || cricketEngine.getTournaments()[0]?.id;
  const tournament = tournamentId ? cricketEngine.getTournament(tournamentId) : cricketEngine.getTournaments()[0];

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

  // -------------------------------------------------------------------------
  // 1. TOURNAMENT POINTS TABLE & POOL TABLES
  // -------------------------------------------------------------------------
  if (
    type === 'POINTS_TABLE' ||
    type === 'TOURNAMENT_POINTS_TABLE' ||
    type === 'POOL_POINTS_TABLE' ||
    type === 'POOL_A_POINTS_TABLE' ||
    type === 'POOL_B_POINTS_TABLE'
  ) {
    const isPoolA = type === 'POOL_A_POINTS_TABLE';
    const isPoolB = type === 'POOL_B_POINTS_TABLE';
    const isPoolTable = isPoolA || isPoolB || type === 'POOL_POINTS_TABLE';

    let poolTitle = 'POINTS TABLE';
    let teamsList: TournamentTeam[] = [];

    if (tournament && tournament.pools && tournament.pools.length > 0 && isPoolTable) {
      const poolIndex = isPoolB ? 1 : 0;
      const targetPool = tournament.pools[poolIndex] || tournament.pools[0];
      poolTitle = `${targetPool.name.toUpperCase()} STANDINGS`;
      teamsList = cricketEngine.getPoolStandings(tournament.id, targetPool.id);
    } else if (tournament) {
      poolTitle = `${tournament.name.toUpperCase()} STANDINGS`;
      teamsList = [...cricketEngine.getTeams()].sort((a, b) => {
        if (b.stats.points !== a.stats.points) return b.stats.points - a.stats.points;
        if (b.stats.netRunRate !== a.stats.netRunRate) return b.stats.netRunRate - a.stats.netRunRate;
        return b.stats.matchesWon - a.stats.matchesWon;
      });
    } else {
      teamsList = cricketEngine.getTeams();
    }

    const qualifierCutoff = tournament?.pools && isPoolTable ? 2 : 4;

    return (
      <div className={`flex flex-col items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200 select-none ${fontClass}`}>
        <div
          className={`w-full max-w-4xl ${roundedClass} border-2 overflow-hidden shadow-2xl backdrop-blur-2xl text-white`}
          style={{
            background: template.backgroundStyle,
            borderColor: template.primaryColor,
          }}
        >
          {/* Header */}
          <div
            className="px-6 py-3.5 flex items-center justify-between border-b"
            style={{
              backgroundColor: `${template.primaryColor}22`,
              borderColor: `${template.primaryColor}40`,
            }}
          >
            <div className="flex items-center gap-3">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center text-white"
                style={{ backgroundColor: template.primaryColor }}
              >
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-black text-base tracking-wider" style={{ color: template.primaryColor }}>
                  {data.title || poolTitle}
                </h3>
                <span className="text-[11px] font-mono text-slate-400">
                  {matchState.competitionName || 'Official League Championship'} • Top {qualifierCutoff} Qualify
                </span>
              </div>
            </div>

            {sponsor && (
              <div className="flex items-center gap-2 bg-slate-900/80 px-3 py-1.5 rounded-lg border border-slate-700">
                <span className="text-[10px] uppercase font-bold text-slate-400">Sponsored by</span>
                <span className="text-xs font-black text-amber-300">{sponsor.name}</span>
              </div>
            )}
          </div>

          {/* Table Header */}
          <div className="grid grid-cols-12 gap-2 px-6 py-2.5 bg-slate-900/90 text-slate-400 font-mono text-xs font-bold uppercase tracking-wider border-b border-slate-800">
            <div className="col-span-1 text-center">Pos</div>
            <div className="col-span-4">Team</div>
            <div className="col-span-1 text-center">P</div>
            <div className="col-span-1 text-center">W</div>
            <div className="col-span-1 text-center">L</div>
            <div className="col-span-1 text-center">NR</div>
            <div className="col-span-1 text-center">Pts</div>
            <div className="col-span-2 text-right">NRR</div>
          </div>

          {/* Standings Rows */}
          <div className="divide-y divide-slate-800/80 max-h-96 overflow-y-auto">
            {teamsList.slice(0, 8).map((team, idx) => {
              const isQualified = idx < qualifierCutoff;
              const isCurrentMatchTeam =
                team.id === matchState.battingTeamId || team.id === matchState.bowlingTeamId;

              return (
                <div
                  key={team.id}
                  className={`grid grid-cols-12 gap-2 px-6 py-2.5 items-center text-sm font-sans transition-all ${
                    isCurrentMatchTeam
                      ? 'bg-indigo-950/40 font-bold border-l-4'
                      : isQualified
                      ? 'bg-slate-900/30'
                      : 'hover:bg-slate-900/20'
                  }`}
                  style={{
                    borderLeftColor: isCurrentMatchTeam ? template.primaryColor : undefined,
                  }}
                >
                  <div className="col-span-1 flex items-center justify-center">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ${
                        isQualified
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                          : 'text-slate-400'
                      }`}
                    >
                      {idx + 1}
                    </span>
                  </div>

                  <div className="col-span-4 flex items-center gap-2.5">
                    {team.logo ? (
                      <img
                        src={team.logo}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-6 h-6 rounded-full object-contain bg-slate-950 border border-slate-700"
                      />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-[10px] font-bold text-slate-300">
                        {team.shortName.substring(0, 2)}
                      </div>
                    )}
                    <span className="truncate font-semibold text-slate-100">{team.name}</span>
                    {isCurrentMatchTeam && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-indigo-500/30 text-indigo-300 border border-indigo-500/40">
                        LIVE
                      </span>
                    )}
                  </div>

                  <div className="col-span-1 text-center font-mono text-slate-300 text-xs">{team.stats.matchesPlayed}</div>
                  <div className="col-span-1 text-center font-mono text-emerald-400 font-bold text-xs">{team.stats.matchesWon}</div>
                  <div className="col-span-1 text-center font-mono text-rose-400 text-xs">{team.stats.matchesLost}</div>
                  <div className="col-span-1 text-center font-mono text-slate-400 text-xs">{team.stats.noResult}</div>
                  <div
                    className="col-span-1 text-center font-mono text-base font-black"
                    style={{ color: template.accentColor || '#FBBF24' }}
                  >
                    {team.stats.points}
                  </div>
                  <div
                    className={`col-span-2 text-right font-mono text-xs font-semibold ${
                      team.stats.netRunRate >= 0 ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {team.stats.netRunRate >= 0 ? `+${team.stats.netRunRate.toFixed(3)}` : team.stats.netRunRate.toFixed(3)}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer with qualification line indicator */}
          <div className="px-6 py-2.5 bg-slate-950/90 border-t border-slate-800 text-[11px] flex items-center justify-between text-slate-400">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
              <span>Green rows indicate official qualification zone</span>
            </div>
            <span className="font-mono">CRICSPHERE AUTHORITATIVE ENGINE</span>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 2. KNOCKOUT BRACKET GRAPHIC
  // -------------------------------------------------------------------------
  if (type === 'KNOCKOUT_BRACKET') {
    const formula = tournamentFormulaService.getFormula(tournament?.formulaId || 'FORMULA_2_QF');
    const pairings = tournament?.crossPoolPairings || [
      {
        id: 'qf1',
        stage: 'Quarter Final 1',
        code: 'QF1',
        slotA: { code: 'A1', teamName: 'Pool A Winner' },
        slotB: { code: 'B2', teamName: 'Pool B Runner-Up' },
        status: 'SCHEDULED',
      },
      {
        id: 'qf2',
        stage: 'Quarter Final 2',
        code: 'QF2',
        slotA: { code: 'B1', teamName: 'Pool B Winner' },
        slotB: { code: 'A2', teamName: 'Pool A Runner-Up' },
        status: 'SCHEDULED',
      },
      {
        id: 'sf1',
        stage: 'Semi Final 1',
        code: 'SF1',
        slotA: { code: 'W-QF1', teamName: 'Winner QF1' },
        slotB: { code: 'W-QF2', teamName: 'Winner QF2' },
        status: 'SCHEDULED',
      },
      {
        id: 'final',
        stage: 'Grand Final',
        code: 'GF',
        slotA: { code: 'W-SF1', teamName: 'Winner SF1' },
        slotB: { code: 'W-SF2', teamName: 'Winner SF2' },
        status: 'SCHEDULED',
      },
    ];

    return (
      <div className={`flex flex-col items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200 select-none ${fontClass}`}>
        <div
          className={`w-full max-w-5xl ${roundedClass} border-2 overflow-hidden shadow-2xl backdrop-blur-2xl text-white`}
          style={{
            background: template.backgroundStyle,
            borderColor: template.primaryColor,
          }}
        >
          {/* Header */}
          <div
            className="px-6 py-3.5 flex items-center justify-between border-b"
            style={{
              backgroundColor: `${template.primaryColor}22`,
              borderColor: `${template.primaryColor}40`,
            }}
          >
            <div className="flex items-center gap-3">
              <Crown className="w-6 h-6 text-amber-400" />
              <div>
                <h3 className="font-black text-base tracking-wider" style={{ color: template.primaryColor }}>
                  KNOCKOUT PLAYOFF BRACKET
                </h3>
                <span className="text-[11px] font-mono text-slate-400">
                  {tournament?.name || 'Championship Tournament'} • Formula: {formula.name}
                </span>
              </div>
            </div>
            <span className="px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-lg text-xs font-bold uppercase">
              Championship Road
            </span>
          </div>

          {/* Bracket Grid */}
          <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            {pairings.slice(0, 6).map((matchSlot: any, idx: number) => {
              const isGrandFinal = matchSlot.code === 'GF' || matchSlot.stage?.toLowerCase().includes('final');

              return (
                <div
                  key={matchSlot.id || idx}
                  className={`p-4 rounded-xl border transition-all ${
                    isGrandFinal
                      ? 'bg-gradient-to-br from-amber-950/40 to-slate-900 border-amber-500/50 shadow-lg shadow-amber-500/10'
                      : 'bg-slate-900/60 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">
                      {matchSlot.stage || `Knockout #${idx + 1}`}
                    </span>
                    {isGrandFinal && (
                      <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-black text-[9px] uppercase">
                        TROPHY MATCH
                      </span>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded bg-slate-800 text-[10px] font-mono font-bold flex items-center justify-center text-slate-300">
                          {matchSlot.slotA?.code || 'A'}
                        </span>
                        <span className="text-xs font-bold text-slate-100 truncate max-w-[130px]">
                          {matchSlot.slotA?.teamName || 'TBD'}
                        </span>
                      </div>
                      <span className="text-xs font-mono font-black text-amber-400">
                        {matchSlot.slotA?.score || '-'}
                      </span>
                    </div>

                    <div className="text-center text-[10px] font-mono text-slate-500 font-bold uppercase">vs</div>

                    <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded bg-slate-800 text-[10px] font-mono font-bold flex items-center justify-center text-slate-300">
                          {matchSlot.slotB?.code || 'B'}
                        </span>
                        <span className="text-xs font-bold text-slate-100 truncate max-w-[130px]">
                          {matchSlot.slotB?.teamName || 'TBD'}
                        </span>
                      </div>
                      <span className="text-xs font-mono font-black text-amber-400">
                        {matchSlot.slotB?.score || '-'}
                      </span>
                    </div>
                  </div>

                  {matchSlot.winnerTeamName && (
                    <div className="mt-3 text-[11px] text-center font-bold text-emerald-400 bg-emerald-950/30 p-1.5 rounded border border-emerald-800/40">
                      Winner: {matchSlot.winnerTeamName}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Footer */}
          <div className="px-6 py-2.5 bg-slate-950/90 border-t border-slate-800 text-[11px] text-center text-slate-400 font-mono">
            AUTOMATIC PROGRESSION CALCULATED VIA CRICSPHERE TOURNAMENT FORMULA SERVICE
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 3. PLAYING XI & TEAM SQUADS
  // -------------------------------------------------------------------------
  if (type === 'PLAYING_XI' || type === 'TEAM_SQUAD') {
    const isBattingTeam = data.teamRole !== 'bowling';
    const targetSquad = isBattingTeam
      ? currentMatch?.teamA.teamId === matchState.battingTeamId ? currentMatch?.teamA : currentMatch?.teamB
      : currentMatch?.teamA.teamId === matchState.bowlingTeamId ? currentMatch?.teamA : currentMatch?.teamB;

    const teamName = targetSquad?.teamName || (isBattingTeam ? matchState.battingTeamName : matchState.bowlingTeamName);
    const teamLogo = targetSquad?.teamLogo || targetSquad?.logo;
    const playingXI = targetSquad?.playingXI || [
      '1. Open Batter (c)',
      '2. Aggressive Opener',
      '3. Top Order Anchor',
      '4. Middle Order Batter',
      '5. Wicketkeeper Batter (wk)',
      '6. Finisher & All-rounder',
      '7. Bowling All-rounder',
      '8. Lead Spinner',
      '9. Strike Fast Bowler',
      '10. Medium Pacer',
      '11. Death Overs Specialist',
    ];

    return (
      <div className={`flex flex-col items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200 select-none ${fontClass}`}>
        <div
          className={`w-full max-w-2xl ${roundedClass} border-2 overflow-hidden shadow-2xl backdrop-blur-2xl text-white`}
          style={{
            background: template.backgroundStyle,
            borderColor: template.primaryColor,
          }}
        >
          {/* Header */}
          <div
            className="px-6 py-3 flex items-center justify-between border-b"
            style={{
              backgroundColor: `${template.primaryColor}22`,
              borderColor: `${template.primaryColor}40`,
            }}
          >
            <div className="flex items-center gap-3">
              {teamLogo ? (
                <img src={teamLogo} alt="" className="w-8 h-8 rounded-full object-contain bg-slate-900 border border-slate-700" />
              ) : (
                <Shield className="w-7 h-7 text-indigo-400" />
              )}
              <div>
                <h3 className="font-black text-base uppercase tracking-wider" style={{ color: template.primaryColor }}>
                  {teamName} — PLAYING XI
                </h3>
                <span className="text-[11px] font-mono text-slate-400">
                  {matchState.competitionName || 'Official Match Sheet'}
                </span>
              </div>
            </div>
            <span className="px-2.5 py-1 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded text-xs font-bold">
              OFFICIAL LINEUP
            </span>
          </div>

          {/* XI List */}
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {playingXI.map((player: any, idx: number) => {
              const playerName = typeof player === 'string' ? player : player.name || `Player ${idx + 1}`;
              const isCaptain = playerName.toLowerCase().includes('(c)');
              const isWicketkeeper = playerName.toLowerCase().includes('(wk)');

              return (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900/60 border border-slate-800 text-xs"
                >
                  <div className="flex items-center gap-2 truncate">
                    <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-300 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span className="font-semibold text-slate-100 truncate">{playerName}</span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {isCaptain && (
                      <span className="px-1.5 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded text-[9px] font-black">
                        CAPT
                      </span>
                    )}
                    {isWicketkeeper && (
                      <span className="px-1.5 py-0.5 bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 rounded text-[9px] font-black">
                        WK
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer */}
          <div className="px-6 py-2.5 bg-slate-950/90 border-t border-slate-800 text-[11px] flex items-center justify-between text-slate-400 font-mono">
            <span>TOSS: {currentMatch?.toss?.winnerTeamName ? `${currentMatch.toss.winnerTeamName} elected to ${currentMatch.toss.decision}` : 'Confirmed'}</span>
            <span>CAPTAIN CERTIFIED</span>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 4. PLAYER PROFILE / RECORD / CAREER GRAPHIC
  // -------------------------------------------------------------------------
  if (type === 'PLAYER_PROFILE' || type === 'PLAYER_RECORD' || type === 'PLAYER_CAREER') {
    const playerName = data.playerName || matchState.striker.name;
    const playerId = data.playerId || matchState.striker.id;
    const photoUrl = resolvePlayerBroadcastImage(playerId, { photoUrl: data.playerPhoto, name: playerName });

    return (
      <div className={`flex flex-col items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200 select-none ${fontClass}`}>
        <div
          className={`w-full max-w-2xl ${roundedClass} border-2 overflow-hidden shadow-2xl backdrop-blur-2xl text-white`}
          style={{
            background: template.backgroundStyle,
            borderColor: template.primaryColor,
          }}
        >
          {/* Header */}
          <div
            className="px-6 py-3 flex items-center justify-between border-b"
            style={{
              backgroundColor: `${template.primaryColor}22`,
              borderColor: `${template.primaryColor}40`,
            }}
          >
            <div className="flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-400" />
              <span className="font-black text-sm uppercase tracking-wider" style={{ color: template.primaryColor }}>
                {type === 'PLAYER_CAREER' ? 'CAREER MILESTONE SPOTLIGHT' : 'PLAYER SPOTLIGHT & BIOGRAPHY'}
              </span>
            </div>
            <span className="text-xs font-mono text-slate-300">{data.teamName || matchState.battingTeamName}</span>
          </div>

          {/* Profile Body */}
          <div className="p-6 flex items-center gap-6">
            <div
              className="relative w-32 h-36 rounded-2xl overflow-hidden border-2 shrink-0 shadow-2xl bg-slate-900"
              style={{ borderColor: template.primaryColor }}
            >
              <img
                src={photoUrl}
                alt={playerName}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE;
                }}
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute bottom-0 inset-x-0 bg-slate-950/80 backdrop-blur-sm py-0.5 text-center text-[10px] font-mono text-slate-300 border-t border-slate-800">
                #{data.jerseyNumber || '18'}
              </div>
            </div>

            <div className="flex-1">
              <h2 className="text-2xl font-black text-white tracking-wide">{playerName}</h2>
              <div className="text-xs font-bold text-amber-400 uppercase tracking-wider mt-0.5">
                {data.role || 'All-Rounder / Top Order Batter'}
              </div>

              <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Matches</div>
                  <div className="text-lg font-black text-white font-mono">{data.matches || '42'}</div>
                </div>
                <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Runs</div>
                  <div className="text-lg font-black text-emerald-400 font-mono">{data.runs || '1,420'}</div>
                </div>
                <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Strike Rate</div>
                  <div className="text-lg font-black text-cyan-400 font-mono">{data.strikeRate || '148.5'}</div>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-3 text-xs text-slate-300 font-mono">
                <span>Bat: <strong className="text-white">{data.battingStyle || 'Right Hand'}</strong></span>
                <span>•</span>
                <span>Bowl: <strong className="text-white">{data.bowlingStyle || 'Right-arm Fast'}</strong></span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 5. SPONSOR SPOTLIGHT GRAPHIC
  // -------------------------------------------------------------------------
  if (type === 'SPONSOR_GRAPHIC' || type === 'SPONSOR_SPOTLIGHT') {
    const sponsorName = data.sponsorName || sponsor?.name || 'Premier Championship Partner';
    const sponsorLogo = data.sponsorLogo || sponsor?.logoUrl;
    const bannerUrl = data.bannerUrl || sponsor?.bannerUrl;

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
              <Sparkles className="w-5 h-5 text-amber-400" />
              <span className="font-black text-xs uppercase tracking-widest text-amber-300">
                Official Broadcast Commercial Partner
              </span>
            </div>
            <span className="text-[10px] font-mono text-slate-400">CRICSPHERE AD NETWORK</span>
          </div>

          <div className="p-6 text-center space-y-3">
            {sponsorLogo ? (
              <img
                src={sponsorLogo}
                alt={sponsorName}
                referrerPolicy="no-referrer"
                className="h-16 mx-auto object-contain bg-white/10 p-2 rounded-xl"
              />
            ) : bannerUrl ? (
              <img
                src={bannerUrl}
                alt={sponsorName}
                referrerPolicy="no-referrer"
                className="max-h-24 w-full object-cover rounded-xl"
              />
            ) : (
              <div className="text-3xl font-black text-white tracking-wider uppercase">
                {sponsorName}
              </div>
            )}
            <p className="text-sm font-semibold text-slate-300">
              {data.tagline || 'Proudly powering cricket broadcast excellence across regional and national leagues.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
