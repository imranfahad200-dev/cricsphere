import React, { useState } from 'react';
import { BoardCompetition, CricketBoard } from '../types';
import {
  Trophy,
  Plus,
  Layers,
  Activity,
  Trash2,
  AlertTriangle,
  X,
} from 'lucide-react';
import { boardService } from '../services/boardService';
import { cricketEngine } from '../services/cricketEngine';

interface BoardCompetitionsTabProps {
  competitions: BoardCompetition[];
  board: CricketBoard;
  isAuthorizedAdmin?: boolean;
  canCreateTournament?: boolean;
  canScheduleMatch?: boolean;
  canDeleteTournament?: boolean;
  onScheduleMatchForCompetition: (competitionId: string) => void;
  onCreateCompetition: () => void;
  onViewStandings: (competitionId: string) => void;
  onManagePools?: (competitionId: string) => void;
  onDeleteCompetition?: (competition: BoardCompetition) => void;
}

export const BoardCompetitionsTab: React.FC<BoardCompetitionsTabProps> = ({
  competitions,
  board,
  isAuthorizedAdmin = false,
  canCreateTournament,
  canScheduleMatch,
  canDeleteTournament,
  onScheduleMatchForCompetition,
  onCreateCompetition,
  onViewStandings,
  onManagePools,
  onDeleteCompetition,
}) => {
  const allowCreate = canCreateTournament ?? isAuthorizedAdmin;
  const allowSchedule = canScheduleMatch ?? isAuthorizedAdmin;
  const allowDelete = canDeleteTournament ?? isAuthorizedAdmin;
  const [selectedFormat, setSelectedFormat] = useState<string>('ALL');
  const [confirmDeleteComp, setConfirmDeleteComp] = useState<BoardCompetition | null>(null);

  const filteredCompetitions = competitions.filter((c) => {
    if (selectedFormat !== 'ALL' && c.format !== selectedFormat) return false;
    return true;
  });

  const pendingPoolsCount = confirmDeleteComp
    ? boardService.getPoolsByCompetitionId(confirmDeleteComp.id, true).length
    : 0;
  const pendingMatchesCount = confirmDeleteComp
    ? cricketEngine.getMatchesByCompetitionId(confirmDeleteComp.id).length
    : 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-4 rounded-2xl">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Format:</span>
          {['ALL', 'T20', 'ODI', 'T10', 'Test', 'The Hundred'].map((fmt) => (
            <button
              key={fmt}
              onClick={() => setSelectedFormat(fmt)}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                selectedFormat === fmt
                  ? 'bg-emerald-500 text-slate-950 font-black'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {fmt === 'ALL' ? 'All Formats' : fmt}
            </button>
          ))}
        </div>

        {allowCreate && (
          <button
            onClick={onCreateCompetition}
            className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-md hover:from-emerald-400 hover:to-teal-400 transition transform active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>New Tournament</span>
          </button>
        )}
      </div>

      {/* Tournaments Grid */}
      {filteredCompetitions.length === 0 ? (
        <div className="p-12 text-center bg-slate-900/60 border border-slate-800 rounded-3xl space-y-3">
          <Trophy className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">No Tournaments Created</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            {allowCreate
              ? 'Create a Board tournament to add pools, assign registered teams, schedule fixtures, and track points standings.'
              : 'No tournaments have been published for this board yet.'}
          </p>
          {allowCreate && (
            <button
              onClick={onCreateCompetition}
              className="mt-2 px-4 py-2 bg-emerald-500 text-slate-950 font-black rounded-xl text-xs inline-flex items-center gap-1.5 shadow"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create First Tournament</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCompetitions.map((comp) => {
            const participatingTeams = boardService
              .getTeamsByBoardId(board.id)
              .filter((t) => comp.participatingTeamIds.includes(t.id));

            return (
              <div
                key={comp.id}
                className="rounded-2xl border border-slate-800 bg-slate-900 p-5 flex flex-col justify-between space-y-4 hover:border-slate-700 transition"
              >
                <div className="space-y-3">
                  {/* Status, Season & Admin Delete */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                        comp.status === 'IN_PROGRESS'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : comp.status === 'COMPLETED'
                          ? 'bg-slate-800 text-slate-400 border border-slate-700'
                          : 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                      }`}
                    >
                      {comp.status.replace('_', ' ')}
                    </span>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-slate-400">{comp.season}</span>
                      {allowDelete && onDeleteCompetition && (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteComp(comp)}
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 hover:text-rose-200 transition cursor-pointer"
                          title={`Delete tournament "${comp.name}"`}
                          aria-label={`Delete tournament ${comp.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Title & Format Badges */}
                  <div>
                    <h3 className="text-lg font-black text-white leading-tight">{comp.name}</h3>
                    <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold uppercase">
                        {comp.type}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 text-[10px] font-bold">
                        {comp.format} • {comp.oversPerInnings} ov
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          comp.ballType === 'TAPE_BALL'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        }`}
                      >
                        {comp.ballType === 'TAPE_BALL' ? 'Tape-ball' : 'Hard-ball'}
                      </span>
                    </div>
                  </div>

                  {comp.description && (
                    <p className="text-xs text-slate-400 line-clamp-2">{comp.description}</p>
                  )}

                  {/* Teams Count & Preview */}
                  <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400 font-semibold">Participating Teams</span>
                      <span className="font-bold text-white font-mono">{comp.participatingTeamIds.length} Teams</span>
                    </div>

                    <div className="flex items-center gap-1 overflow-hidden">
                      {participatingTeams.slice(0, 5).map((t) => (
                        <span
                          key={t.id}
                          className="px-2 py-0.5 rounded-md bg-slate-800 text-[10px] font-bold text-slate-300 truncate max-w-[90px]"
                          title={t.name}
                        >
                          {t.shortName || t.name}
                        </span>
                      ))}
                      {participatingTeams.length > 5 && (
                        <span className="text-[10px] text-slate-500 font-bold">
                          +{participatingTeams.length - 5}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-3 border-t border-slate-800/80">
                  <button
                    onClick={() => onManagePools?.(comp.id)}
                    className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 border border-slate-700 transition cursor-pointer"
                    title="Manage pools and registered teams inside this tournament"
                  >
                    <Layers className="w-3.5 h-3.5 text-sky-400" />
                    <span>Pools &amp; Teams ({boardService.getPoolsByCompetitionId(comp.id, false).length})</span>
                  </button>

                  <button
                    onClick={() => onViewStandings(comp.id)}
                    className="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 border border-slate-700 transition"
                  >
                    <Activity className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Points</span>
                  </button>

                  {allowSchedule && (
                    <button
                      onClick={() => onScheduleMatchForCompetition(comp.id)}
                      className="py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1 shadow transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Match</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Admin Delete Tournament Confirmation Modal */}
      {allowDelete && confirmDeleteComp && onDeleteCompetition && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDeleteComp(null);
          }}
        >
          <div className="bg-slate-900 border border-rose-500/40 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center text-rose-400 shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Delete Tournament</h3>
                  <p className="text-xs text-slate-400">App Admin Action</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmDeleteComp(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 text-xs text-slate-300 space-y-1.5">
              <p>
                Are you sure you want to permanently delete{' '}
                <strong className="text-white">{confirmDeleteComp.name}</strong>?
              </p>
              {pendingPoolsCount > 0 && (
                <p className="text-amber-300 font-semibold">
                  • {pendingPoolsCount} {pendingPoolsCount === 1 ? 'pool' : 'pools'} inside this tournament will also be removed.
                </p>
              )}
              {pendingMatchesCount > 0 && (
                <p className="text-slate-400">
                  • {pendingMatchesCount} existing match {pendingMatchesCount === 1 ? 'record' : 'records'} will remain preserved in match history.
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteComp(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = confirmDeleteComp;
                  setConfirmDeleteComp(null);
                  onDeleteCompetition(target);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1.5 shadow-lg shadow-rose-900/40 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Permanently</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
