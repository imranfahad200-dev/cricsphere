import React, { useState } from 'react';
import {
  BroadcastMatchState,
  BroadcastTemplateConfig,
  BroadcastActiveGraphic,
  BroadcastSponsor,
  BroadcastGraphicType,
} from '../../../types';
import { getCricSphereTheme, CricSphereThemeStyle } from '../../../services/cricsphereBroadcastRegistry';
import { FileText, Trophy, Shield, Users, BarChart2 } from 'lucide-react';

interface ScorecardGraphicProps {
  type: BroadcastGraphicType;
  matchState: BroadcastMatchState;
  activeGraphic?: BroadcastActiveGraphic | null;
  template: BroadcastTemplateConfig;
  sponsor?: BroadcastSponsor | null;
}

export const CricSphereScorecardGraphic: React.FC<ScorecardGraphicProps> = ({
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
  } = matchState;

  const data = activeGraphic?.data || {};

  // -------------------------------------------------------------------------
  // 1. BATTING SCORECARD
  // -------------------------------------------------------------------------
  if (type === 'BATTING_SCORECARD') {
    const batsmenList = data.batsmen || [
      { name: striker.name, runs: striker.runs, balls: striker.balls, fours: striker.fours, sixes: striker.sixes, sr: striker.strikeRate, status: 'not out *' },
      { name: nonStriker.name, runs: nonStriker.runs, balls: nonStriker.balls, fours: nonStriker.fours, sixes: nonStriker.sixes, sr: nonStriker.strikeRate, status: 'not out' },
      { name: 'M. Kamran', runs: 34, balls: 22, fours: 3, sixes: 1, sr: 154.5, status: 'c & b Bowler' },
      { name: 'H. Tariq', runs: 18, balls: 14, fours: 2, sixes: 0, sr: 128.6, status: 'b Bowler' },
      { name: 'U. Shinwari', runs: 9, balls: 6, fours: 1, sixes: 0, sr: 150.0, status: 'run out' },
    ];

    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none animate-in fade-in zoom-in-95 duration-200">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[440px] sm:w-[560px]`}
        >
          {/* HEADER */}
          <div className={`${theme.headerGradient} px-5 py-2.5 flex items-center justify-between border-b border-white/15`}>
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-amber-300" />
              <span className="text-sm font-black uppercase tracking-wider text-white">
                {battingTeamName} — BATTING SCORECARD
              </span>
            </div>
            <div className="font-mono text-sm font-black text-amber-300">
              {runs}/{wickets} <span className="text-xs font-normal text-slate-300">({overs} ov)</span>
            </div>
          </div>

          {/* TABLE */}
          <div className="p-3 font-mono text-xs overflow-x-auto">
            <div className="grid grid-cols-12 text-[10px] uppercase font-bold text-slate-400 pb-1.5 border-b border-white/10 px-2">
              <span className="col-span-5">Batter</span>
              <span className="col-span-2 text-right">R (B)</span>
              <span className="col-span-2 text-right">4s / 6s</span>
              <span className="col-span-3 text-right">SR</span>
            </div>

            <div className="space-y-1 mt-1.5">
              {batsmenList.slice(0, 6).map((b: any, idx: number) => (
                <div
                  key={idx}
                  className="grid grid-cols-12 items-center px-2 py-1 rounded-lg hover:bg-white/5 border-b border-white/5 text-xs"
                >
                  <div className="col-span-5 truncate pr-2">
                    <span className="font-bold text-white truncate block">{b.name}</span>
                    <span className="text-[9px] text-slate-400 block truncate">{b.status || 'batting'}</span>
                  </div>
                  <div className="col-span-2 text-right font-black text-amber-300">
                    {b.runs} <span className="text-[10px] text-slate-400 font-normal">({b.balls})</span>
                  </div>
                  <div className="col-span-2 text-right text-slate-300 text-[11px]">
                    {b.fours || 0} / {b.sixes || 0}
                  </div>
                  <div className="col-span-3 text-right font-bold text-cyan-300">
                    {b.sr || (b.balls > 0 ? ((b.runs / b.balls) * 100).toFixed(1) : '0.0')}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* FOOTER */}
          <div className="px-4 py-2 bg-black/60 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-300 font-mono">
            <span>Extras: <strong>12</strong> (w 6, nb 2, b 2, lb 2)</span>
            <span>CRR: <strong className="text-cyan-300">{matchState.currentRunRate}</strong></span>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 2. BOWLING SCORECARD
  // -------------------------------------------------------------------------
  if (type === 'BOWLING_SCORECARD') {
    const bowlersList = data.bowlers || [
      { name: bowler.name, overs: bowler.overs, maidens: bowler.maidens, runs: bowler.runs, wickets: bowler.wickets, econ: bowler.economy },
      { name: 'K. Shah', overs: '4.0', maidens: 0, runs: 28, wickets: 2, econ: 7.0 },
      { name: 'S. Afridi', overs: '3.0', maidens: 0, runs: 24, wickets: 1, econ: 8.0 },
      { name: 'T. Ahmed', overs: '3.2', maidens: 0, runs: 31, wickets: 0, econ: 9.3 },
    ];

    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none animate-in fade-in zoom-in-95 duration-200">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[440px] sm:w-[560px]`}
        >
          {/* HEADER */}
          <div className={`${theme.headerGradient} px-5 py-2.5 flex items-center justify-between border-b border-white/15`}>
            <div className="flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-cyan-300" />
              <span className="text-sm font-black uppercase tracking-wider text-white">
                {bowlingTeamName} — BOWLING FIGURES
              </span>
            </div>
            <div className="font-mono text-xs font-bold text-slate-300">
              {overs} OVERS
            </div>
          </div>

          {/* TABLE */}
          <div className="p-3 font-mono text-xs overflow-x-auto">
            <div className="grid grid-cols-12 text-[10px] uppercase font-bold text-slate-400 pb-1.5 border-b border-white/10 px-2">
              <span className="col-span-5">Bowler</span>
              <span className="col-span-2 text-right">O (M)</span>
              <span className="col-span-2 text-right">R</span>
              <span className="col-span-1 text-right">W</span>
              <span className="col-span-2 text-right">ECON</span>
            </div>

            <div className="space-y-1 mt-1.5">
              {bowlersList.map((bw: any, idx: number) => (
                <div
                  key={idx}
                  className="grid grid-cols-12 items-center px-2 py-1.5 rounded-lg hover:bg-white/5 border-b border-white/5 text-xs"
                >
                  <div className="col-span-5 font-bold text-white truncate pr-2">
                    {bw.name}
                  </div>
                  <div className="col-span-2 text-right text-slate-300">
                    {bw.overs} <span className="text-[10px] text-slate-400">({bw.maidens || 0})</span>
                  </div>
                  <div className="col-span-2 text-right text-slate-200 font-bold">
                    {bw.runs}
                  </div>
                  <div className="col-span-1 text-right font-black text-rose-400">
                    {bw.wickets}
                  </div>
                  <div className="col-span-2 text-right font-bold text-cyan-300">
                    {bw.econ || '7.5'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* FOOTER */}
          <div className="px-4 py-2 bg-black/60 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-300 font-mono">
            <span>Wickets Taken: <strong className="text-rose-400">{wickets}</strong></span>
            <span>Total Conceded: <strong className="text-white">{runs}</strong></span>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 3. FULL SCORECARD (Combined Batting + Bowling + Totals)
  // -------------------------------------------------------------------------
  if ((type as string) === 'FULL_SCORECARD' || (type as string) === 'FULL_SCOREBOARD') {
    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none animate-in fade-in zoom-in-95 duration-200">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[460px] sm:w-[600px]`}
        >
          <div className={`${theme.headerGradient} px-5 py-2.5 flex items-center justify-between border-b border-white/15`}>
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-amber-300" />
              <span className="text-sm font-black uppercase tracking-wider text-white">
                {battingTeamName} — FULL SCORECARD
              </span>
            </div>
            <div className="font-mono text-sm font-black text-amber-300">
              {runs}/{wickets} <span className="text-xs font-normal text-slate-300">({overs} ov)</span>
            </div>
          </div>

          <div className="p-3 space-y-3 font-mono text-xs max-h-72 overflow-y-auto">
            {/* Top 3 Batters */}
            <div className="bg-white/5 rounded-xl p-2.5 border border-white/10">
              <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">Key Batters</div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">{striker.name}*</span>
                  <span className="text-amber-300 font-bold">{striker.runs} ({striker.balls}b, {striker.fours}×4, {striker.sixes}×6)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">{nonStriker.name}</span>
                  <span className="text-slate-100 font-bold">{nonStriker.runs} ({nonStriker.balls}b)</span>
                </div>
              </div>
            </div>

            {/* Bowling highlights */}
            <div className="bg-white/5 rounded-xl p-2.5 border border-white/10">
              <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">Key Bowlers ({bowlingTeamName})</div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-cyan-300">{bowler.name}</span>
                <span className="text-rose-300 font-bold">{bowler.wickets} wkt / {bowler.runs} runs ({bowler.overs} ov)</span>
              </div>
            </div>
          </div>

          <div className="px-4 py-2 bg-black/60 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-300 font-mono">
            <span>CRR: <strong className="text-cyan-300">{matchState.currentRunRate}</strong></span>
            {target && <span>Target: <strong className="text-amber-300">{target}</strong></span>}
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 4. FALL OF WICKETS
  // -------------------------------------------------------------------------
  if (type === 'FALL_OF_WICKETS') {
    const fowList = data.fow || [
      { wkt: 1, score: 28, over: '3.4', batter: 'A. Raza' },
      { wkt: 2, score: 64, over: '8.2', batter: 'M. Kamran' },
      { wkt: 3, score: 112, over: '13.5', batter: 'H. Tariq' },
      { wkt: 4, score: 148, over: '17.1', batter: 'U. Shinwari' },
    ];

    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none animate-in fade-in zoom-in-95 duration-200">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[440px] sm:w-[540px]`}
        >
          <div className={`${theme.headerGradient} px-5 py-2.5 flex items-center justify-between border-b border-white/15`}>
            <div className="flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-rose-400" />
              <span className="text-sm font-black uppercase tracking-wider text-white">
                FALL OF WICKETS — {battingTeamName}
              </span>
            </div>
            <span className="text-xs font-mono font-bold text-rose-300">{wickets} DOWN</span>
          </div>

          <div className="p-3 text-xs font-mono space-y-1.5">
            {fowList.map((item: any, idx: number) => (
              <div
                key={idx}
                className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-white/5 border border-white/5"
              >
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-rose-600/30 text-rose-300 font-bold flex items-center justify-center text-[10px] border border-rose-500/40">
                    {item.wkt}
                  </span>
                  <span className="font-bold text-white">{item.batter}</span>
                </div>
                <div className="text-right">
                  <span className="text-amber-300 font-black text-sm">{item.score}</span>
                  <span className="text-slate-400 text-[10px] ml-1.5">({item.over} ov)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 5. EXTRAS BREAKDOWN
  // -------------------------------------------------------------------------
  if (type === 'EXTRAS' || type === 'EXTRAS_BREAKDOWN') {
    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none animate-in fade-in zoom-in-95 duration-200">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[400px] sm:w-[480px]`}
        >
          <div className={`${theme.headerGradient} px-5 py-2.5 flex items-center justify-between border-b border-white/15`}>
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-amber-300" />
              <span className="text-sm font-black uppercase tracking-wider text-white">
                EXTRAS BREAKDOWN
              </span>
            </div>
            <span className="text-xs font-mono font-black text-amber-300">TOTAL: 14</span>
          </div>

          <div className="p-4 grid grid-cols-4 gap-2 text-center font-mono text-xs">
            <div className="p-2 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-slate-400 uppercase">Wides</div>
              <div className="text-lg font-black text-amber-300 mt-0.5">8</div>
            </div>
            <div className="p-2 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-slate-400 uppercase">No Balls</div>
              <div className="text-lg font-black text-purple-300 mt-0.5">2</div>
            </div>
            <div className="p-2 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-slate-400 uppercase">Leg Byes</div>
              <div className="text-lg font-black text-cyan-300 mt-0.5">3</div>
            </div>
            <div className="p-2 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-slate-400 uppercase">Byes</div>
              <div className="text-lg font-black text-slate-300 mt-0.5">1</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 6. INNINGS SUMMARY & MATCH SUMMARY
  // -------------------------------------------------------------------------
  if (
    type === 'INNINGS_SUMMARY' ||
    type === 'MATCH_SUMMARY' ||
    type === 'END_OF_MATCH'
  ) {
    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none animate-in fade-in zoom-in-95 duration-200">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[440px] sm:w-[540px]`}
        >
          <div className={`${theme.headerGradient} px-5 py-2.5 flex items-center justify-between border-b border-white/15`}>
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-300" />
              <span className="text-sm font-black uppercase tracking-wider text-white">
                {type === 'INNINGS_SUMMARY' ? 'INNINGS SUMMARY' : 'MATCH SUMMARY'}
              </span>
            </div>
            <span className="text-xs font-mono font-bold text-cyan-300">{data.format || 'T20 Match'}</span>
          </div>

          <div className="p-4 space-y-3 font-mono text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10">
              <div>
                <div className="font-bold text-white text-sm">{battingTeamName}</div>
                <div className="text-slate-400 text-[10px] mt-0.5">Top: {striker.name} ({striker.runs} off {striker.balls})</div>
              </div>
              <div className="text-right">
                <div className="text-xl font-black text-amber-300">{runs}/{wickets}</div>
                <div className="text-[10px] text-slate-400">{overs} overs (CRR {matchState.currentRunRate})</div>
              </div>
            </div>

            {target && (
              <div className="text-center p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 font-bold">
                Target set: {target} runs
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 7. PARTNERSHIP BREAKDOWN / PARTNERSHIP CARD
  // -------------------------------------------------------------------------
  if (type === 'PARTNERSHIP_CARD' || (type as string) === 'PARTNERSHIP_BREAKDOWN') {
    const defaultPartnerships = [
      { wkt: '1st', runs: 42, balls: 26, b1: striker.name, b1Runs: 24, b2: nonStriker.name, b2Runs: 16 },
      { wkt: '2nd', runs: 68, balls: 41, b1: striker.name, b1Runs: 38, b2: 'M. Kamran', b2Runs: 28 },
      { wkt: '3rd', runs: 35, balls: 19, b1: nonStriker.name, b1Runs: 21, b2: 'H. Tariq', b2Runs: 14 },
    ];
    const partnershipsList = data.partnerships || defaultPartnerships;

    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none anim-slide-up">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[440px] sm:w-[540px]`}
        >
          <div className={`${theme.headerGradient} px-5 py-2.5 flex items-center justify-between border-b border-white/15`}>
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-300" />
              <span className="text-sm font-black uppercase tracking-wider text-white">
                {battingTeamName} — PARTNERSHIP BREAKDOWN
              </span>
            </div>
            <span className="text-xs font-mono font-bold text-amber-300">
              {runs}/{wickets} ({overs} ov)
            </span>
          </div>

          <div className="p-3 space-y-2 font-mono text-xs bg-black/40">
            {partnershipsList.slice(0, 4).map((p: any, idx: number) => (
              <div key={idx} className="p-2 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between">
                <div>
                  <span className="font-bold text-amber-300 mr-2">{p.wkt} Wkt Stand</span>
                  <span className="text-slate-300 text-[11px]">{p.b1} ({p.b1Runs}) & {p.b2} ({p.b2Runs})</span>
                </div>
                <div className="text-right">
                  <span className="font-black text-white text-sm">{p.runs} runs</span>
                  <span className="text-[10px] text-slate-400 ml-1">({p.balls}b)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 8. BATTING / BOWLING ANALYSIS & PLAYER STATISTICS
  // -------------------------------------------------------------------------
  if (type === 'BATTING_ANALYSIS') {
    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none anim-slide-up">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[420px] sm:w-[500px] p-4`}
        >
          <div className={`${theme.headerGradient} -m-4 mb-3 px-5 py-2.5 flex items-center justify-between border-b border-white/15`}>
            <div className="flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-amber-300" />
              <span className="text-sm font-black uppercase tracking-wider text-white">
                BATTING ATTACK ANALYSIS
              </span>
            </div>
            <span className="text-xs font-mono text-cyan-300">{battingTeamShort || battingTeamName}</span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
            <div className="p-2 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-slate-400 uppercase">Boundary %</div>
              <div className="text-lg font-black text-amber-300 mt-0.5">58.4%</div>
            </div>
            <div className="p-2 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-slate-400 uppercase">Dot Ball %</div>
              <div className="text-lg font-black text-rose-300 mt-0.5">34.2%</div>
            </div>
            <div className="p-2 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-slate-400 uppercase">Run Rate</div>
              <div className="text-lg font-black text-cyan-300 mt-0.5">{matchState.currentRunRate}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'BOWLING_ANALYSIS') {
    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none anim-slide-up">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[420px] sm:w-[500px] p-4`}
        >
          <div className={`${theme.headerGradient} -m-4 mb-3 px-5 py-2.5 flex items-center justify-between border-b border-white/15`}>
            <div className="flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-cyan-300" />
              <span className="text-sm font-black uppercase tracking-wider text-white">
                BOWLING ATTACK FIGURES
              </span>
            </div>
            <span className="text-xs font-mono text-rose-300">{bowlingTeamShort || bowlingTeamName}</span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
            <div className="p-2 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-slate-400 uppercase">Dots Bowled</div>
              <div className="text-lg font-black text-cyan-300 mt-0.5">42 dots</div>
            </div>
            <div className="p-2 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-slate-400 uppercase">Boundaries Conc.</div>
              <div className="text-lg font-black text-amber-300 mt-0.5">14 (4s/6s)</div>
            </div>
            <div className="p-2 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-slate-400 uppercase">Economy Avg</div>
              <div className="text-lg font-black text-rose-300 mt-0.5">{(runs / Math.max(1, parseFloat(String(overs)) || 1)).toFixed(2)}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Fallback Player Statistics
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 select-none anim-fade-zoom">
      <div
        className={`${theme.cardBg} ${theme.cardBorder} border-2 ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[420px] sm:w-[500px] p-4`}
      >
        <div className="text-xs uppercase font-extrabold text-amber-400 tracking-wider mb-1 flex items-center gap-1.5">
          <FileText className="w-4 h-4" />
          <span>{type.replace(/_/g, ' ')}</span>
        </div>
        <div className="text-xl font-black text-white">{battingTeamName}</div>
        <div className="text-sm text-cyan-300 font-mono mt-1 font-bold">
          {runs} runs / {wickets} wickets in {overs} overs (CRR: {matchState.currentRunRate})
        </div>
      </div>
    </div>
  );
};
