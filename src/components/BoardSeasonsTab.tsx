import React from 'react';
import { BoardSeason, CricketBoard, BoardCompetition } from '../types';
import { Calendar, Sun, CheckCircle, Shield, Trophy } from 'lucide-react';

interface BoardSeasonsTabProps {
  seasons: BoardSeason[];
  competitions: BoardCompetition[];
  board: CricketBoard;
}

export const BoardSeasonsTab: React.FC<BoardSeasonsTabProps> = ({
  seasons,
  competitions,
  board,
}) => {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="p-6 bg-slate-900 border border-slate-800 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Sun className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-black text-white">Board Seasons & Cricket Calendar</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Annual sporting calendars, daylight scheduling windows, and official sanctioned seasonal records.
            </p>
          </div>
        </div>
      </div>

      {/* Seasons Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {seasons.map((season) => {
          const seasonComps = competitions.filter(
            (c) => c.seasonId === season.id || c.season === season.year
          );

          return (
            <div
              key={season.id}
              className="p-5 rounded-2xl border border-slate-800 bg-slate-900 space-y-4 shadow-lg"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xl font-black text-white font-mono">{season.year}</span>
                  {season.isActive ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" />
                      Current Active Season
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-slate-800 text-slate-400">
                      Archived
                    </span>
                  )}
                </div>

                <span className="text-xs text-slate-400 font-mono">
                  {season.startDate} → {season.endDate}
                </span>
              </div>

              <div>
                <h4 className="font-bold text-white text-base">{season.name}</h4>
                <p className="text-xs text-slate-400 mt-1">
                  Official sanctioned championship and league window for {board.name}.
                </p>
              </div>

              {/* Linked competitions */}
              <div className="p-3 bg-slate-950/70 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-amber-400" />
                    Sanctioned Competitions
                  </span>
                  <span className="text-white font-mono">{seasonComps.length} Active</span>
                </div>

                {seasonComps.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {seasonComps.map((c) => (
                      <span
                        key={c.id}
                        className="px-2 py-0.5 rounded bg-slate-800 text-[11px] font-semibold text-slate-300 border border-slate-700"
                      >
                        {c.name} ({c.format})
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500 italic">No competitions linked yet</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
