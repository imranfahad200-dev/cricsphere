import React, { useState } from 'react';
import { CricketBoard, CompetitionType, MatchFormat, BallType, UserAccount, BoardCompetition } from '../types';
import { boardService } from '../services/boardService';
import { isAppAdmin } from '../utils/rbac';
import { Trophy, Calendar, MapPin, X, Plus, AlertCircle, Shield } from 'lucide-react';

interface CreateBoardCompetitionModalProps {
  board: CricketBoard;
  user: UserAccount;
  isOpen: boolean;
  onClose: () => void;
  onCompetitionCreated: (comp: BoardCompetition) => void;
}

export const CreateBoardCompetitionModal: React.FC<CreateBoardCompetitionModalProps> = ({
  board,
  user,
  isOpen,
  onClose,
  onCompetitionCreated,
}) => {
  const [name, setName] = useState('');
  const [season, setSeason] = useState('2026-2027');
  const [type, setType] = useState<CompetitionType>('Tournament');
  const [format, setFormat] = useState<MatchFormat>('T20');
  const [ballType, setBallType] = useState<BallType>('Leather White');
  const [totalOvers, setTotalOvers] = useState(20);
  const [maxOversPerBowler, setMaxOversPerBowler] = useState(4);
  const [venueCity, setVenueCity] = useState(board.city || '');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]
  );
  const [pointsForWin, setPointsForWin] = useState(2);
  const [pointsForTie, setPointsForTie] = useState(1);
  const [pointsForNoResult, setPointsForNoResult] = useState(1);
  const [description, setDescription] = useState('');
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const eligibleTeams = boardService.getEligibleTeamsForBoard(board.id);
  const ineligibleTeams = boardService.getIneligibleTeamsForBoard(board.id);

  const handleFormatChange = (newFormat: MatchFormat) => {
    setFormat(newFormat);
    if (newFormat === 'T20') {
      setTotalOvers(20);
      setMaxOversPerBowler(4);
    } else if (newFormat === 'T10') {
      setTotalOvers(10);
      setMaxOversPerBowler(2);
    } else if (newFormat === 'ODI') {
      setTotalOvers(50);
      setMaxOversPerBowler(10);
    } else if (newFormat === 'The Hundred') {
      setTotalOvers(20);
      setMaxOversPerBowler(4);
    }
  };

  const handleToggleTeam = (teamId: string) => {
    setSelectedTeamIds((prev) =>
      prev.includes(teamId) ? prev.filter((id) => id !== teamId) : [...prev, teamId]
    );
  };

  const handleSelectAllEligible = () => {
    setSelectedTeamIds(eligibleTeams.map((t) => t.id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const canCreate = boardService.getUserBoardPermissions(board.id, user).canCreateTournaments;
    if (!canCreate) {
      setError('Your board role does not have permission to create tournaments.');
      return;
    }

    if (!name.trim()) {
      setError('Competition name is required.');
      return;
    }

    try {
      const created = boardService.createCompetition(
        board.id,
        {
          name: name.trim(),
          season,
          type,
          format,
          ballType,
          totalOvers: Number(totalOvers),
          maxOversPerBowler: Number(maxOversPerBowler),
          venueCity: venueCity.trim() || board.city,
          participatingTeamIds: selectedTeamIds.length > 0 ? selectedTeamIds : eligibleTeams.map((t) => t.id),
          startDate,
          endDate,
          pointsForWin: Number(pointsForWin),
          pointsForTie: Number(pointsForTie),
          pointsForNoResult: Number(pointsForNoResult),
          description: description.trim(),
        },
        user
      );

      onCompetitionCreated(created);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create competition');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl my-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Create Tournament</h2>
              <p className="text-xs text-slate-400">
                {board.name} • Season {season}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="m-5 p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-2 text-rose-300 text-xs">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!boardService.getUserBoardPermissions(board.id, user).canCreateTournaments ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
              <Shield className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-white">Authorized Role Required</h3>
              <p className="text-xs text-slate-400">
                Only App Administrators or authorized executive officials (e.g. General Secretary, President, Tournament Committee) can create board tournaments.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 bg-slate-800 text-slate-200 text-sm font-semibold rounded-xl hover:bg-slate-700 transition"
            >
              Close
            </button>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Tournament Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., RICA Daylight Championship 2026"
              className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Season</label>
              <input
                type="text"
                value={season}
                onChange={(e) => setSeason(e.target.value)}
                placeholder="2026-2027"
                className="w-full px-3.5 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Tournament Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as CompetitionType)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Tournament">Tournament (Group + Knockout)</option>
                <option value="Championship">Championship</option>
                <option value="League">League (Round-Robin)</option>
                <option value="Bilateral">Bilateral Series</option>
                <option value="Friendly">Friendly / Exhibition</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Match Format</label>
              <select
                value={format}
                onChange={(e) => handleFormatChange(e.target.value as MatchFormat)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="T20">T20 (20 Overs)</option>
                <option value="T10">T10 (10 Overs)</option>
                <option value="ODI">ODI (50 Overs)</option>
                <option value="100-Ball">100-Ball Cricket</option>
                <option value="Test">Test Match</option>
                <option value="Custom">Custom Overs</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Ball Type</label>
              <select
                value={ballType}
                onChange={(e) => setBallType(e.target.value as BallType)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Leather White">Leather White (White Kookaburra/SG)</option>
                <option value="Leather Red">Leather Red (Day Match)</option>
                <option value="Tape Ball">Tape Ball (Night / Street spec)</option>
                <option value="Heavy Tennis">Heavy Tennis</option>
                <option value="Soft Tennis">Soft Tennis</option>
                <option value="Pink Leather">Pink Leather (Day/Night)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Total Overs</label>
              <input
                type="number"
                min="1"
                max="100"
                value={totalOvers}
                onChange={(e) => setTotalOvers(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Max Overs/Bowler</label>
              <input
                type="number"
                min="1"
                max="20"
                value={maxOversPerBowler}
                onChange={(e) => setMaxOversPerBowler(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Host City / Region</label>
              <input
                type="text"
                value={venueCity}
                onChange={(e) => setVenueCity(e.target.value)}
                placeholder="e.g. Islamabad"
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Points rules */}
          <div className="p-3 bg-slate-800/60 border border-slate-700/60 rounded-2xl">
            <p className="text-xs font-bold text-slate-300 mb-2">Points Table Calibration</p>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <span className="text-[11px] text-slate-400">Win Points</span>
                <input
                  type="number"
                  value={pointsForWin}
                  onChange={(e) => setPointsForWin(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs text-white"
                />
              </div>
              <div>
                <span className="text-[11px] text-slate-400">Tie Points</span>
                <input
                  type="number"
                  value={pointsForTie}
                  onChange={(e) => setPointsForTie(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs text-white"
                />
              </div>
              <div>
                <span className="text-[11px] text-slate-400">No Result Points</span>
                <input
                  type="number"
                  value={pointsForNoResult}
                  onChange={(e) => setPointsForNoResult(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs text-white"
                />
              </div>
            </div>
          </div>

          {/* Participating Active Teams Selection */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-300">
                Participating Registered Teams ({selectedTeamIds.length || eligibleTeams.length} of {eligibleTeams.length} Active Selected)
              </label>
              <button
                type="button"
                onClick={handleSelectAllEligible}
                className="text-xs text-emerald-400 hover:underline"
              >
                Select All Active
              </button>
            </div>

            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {eligibleTeams.map((team) => {
                const isSelected =
                  selectedTeamIds.length === 0 || selectedTeamIds.includes(team.id);
                return (
                  <div
                    key={team.id}
                    onClick={() => handleToggleTeam(team.id)}
                    className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition ${
                      isSelected
                        ? 'bg-emerald-500/10 border-emerald-500/40 text-white'
                        : 'bg-slate-800/40 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <img
                        src={team.logo}
                        alt={team.name}
                        className="w-7 h-7 rounded-lg object-cover bg-slate-800 border border-slate-700"
                      />
                      <div>
                        <span className="text-xs font-semibold">{team.name}</span>
                        <span className="text-[10px] text-slate-400 ml-2">({team.shortName})</span>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      ACTIVE
                    </span>
                  </div>
                );
              })}

              {ineligibleTeams.length > 0 && (
                <div className="pt-2 border-t border-slate-800">
                  <p className="text-[11px] font-medium text-slate-500 mb-1">
                    Deactivated / Ineligible Teams (Cannot Participate):
                  </p>
                  {ineligibleTeams.map((team) => (
                    <div
                      key={team.id}
                      className="flex items-center justify-between p-2 rounded-xl bg-slate-900/50 border border-slate-800 text-slate-600 opacity-60 cursor-not-allowed"
                    >
                      <div className="flex items-center gap-2">
                        <img
                          src={team.logo}
                          alt={team.name}
                          className="w-6 h-6 rounded-lg object-cover grayscale"
                        />
                        <span className="text-xs line-through">{team.name}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                        DEACTIVE
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Regulations / Description (Optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Board tournament bylaws. Playing XI must be confirmed 30 minutes before toss."
              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 text-slate-300 text-sm font-medium rounded-xl hover:bg-slate-700 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-500 text-slate-950 text-sm font-bold rounded-xl hover:bg-emerald-400 transition flex items-center gap-2 shadow-lg shadow-emerald-500/20"
            >
              <Trophy className="w-4 h-4" />
              <span>Create Tournament</span>
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
};
