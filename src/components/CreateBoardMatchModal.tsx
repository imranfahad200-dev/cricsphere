import React, { useState, useEffect } from 'react';
import { CricketBoard, TournamentTeam, UserAccount, BoardCompetition } from '../types';
import { boardService } from '../services/boardService';
import { cricketEngine } from '../services/cricketEngine';
import {
  Calendar,
  Clock,
  MapPin,
  X,
  Trophy,
  Shield,
  AlertCircle,
  CheckCircle2,
  Swords,
  Play,
} from 'lucide-react';

interface CreateBoardMatchModalProps {
  board: CricketBoard;
  user?: UserAccount | null;
  initialCompetitionId?: string;
  defaultCompetitionId?: string;
  competitions?: BoardCompetition[];
  isOpen: boolean;
  onClose: () => void;
  onMatchCreated: (matchId: string) => void;
  onRequestCreateCompetition?: () => void;
}

export const CreateBoardMatchModal: React.FC<CreateBoardMatchModalProps> = ({
  board,
  user,
  initialCompetitionId,
  defaultCompetitionId,
  competitions: propCompetitions,
  isOpen,
  onClose,
  onMatchCreated,
  onRequestCreateCompetition,
}) => {
  const [competitions, setCompetitions] = useState<BoardCompetition[]>(() =>
    boardService.getCompetitionsByBoardId(board.id)
  );

  const [selectedCompetitionId, setSelectedCompetitionId] = useState<string>(
    initialCompetitionId || (competitions[0]?.id ?? '')
  );

  const [teamAId, setTeamAId] = useState<string>('');
  const [teamBId, setTeamBId] = useState<string>('');
  const [venue, setVenue] = useState<string>(board.city ? `${board.city} Cricket Stadium` : 'National Cricket Ground');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState<string>('14:30 PKT');
  const [format, setFormat] = useState<'T20' | 'ODI' | 'Test' | 'Custom'>('T20');
  const [totalOvers, setTotalOvers] = useState<number>(20);
  const [maxOversPerBowler, setMaxOversPerBowler] = useState<number>(4);
  const [ballType, setBallType] = useState<
    'Leather White' | 'Leather Red' | 'Tape Ball' | 'Tennis' | 'Pink Leather'
  >('Leather White');
  const [customTitle, setCustomTitle] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  // Teams under this board
  const allBoardTeams = boardService.getTeamsByBoardId(board.id);
  const eligibleTeams = boardService.getEligibleTeamsForBoard(board.id);
  const ineligibleTeams = boardService.getIneligibleTeamsForBoard(board.id);

  // Sync competitions list on open
  useEffect(() => {
    const list = boardService.getCompetitionsByBoardId(board.id);
    setCompetitions(list);
    if (!selectedCompetitionId && list.length > 0) {
      setSelectedCompetitionId(list[0].id);
    }
  }, [board.id, isOpen]);

  // Set default teams if available
  useEffect(() => {
    if (eligibleTeams.length >= 2 && !teamAId && !teamBId) {
      setTeamAId(eligibleTeams[0].id);
      setTeamBId(eligibleTeams[1].id);
    } else if (eligibleTeams.length >= 1 && !teamAId) {
      setTeamAId(eligibleTeams[0].id);
    }
  }, [eligibleTeams, isOpen]);

  // When competition changes, sync defaults
  useEffect(() => {
    const comp = competitions.find((c) => c.id === selectedCompetitionId);
    if (comp) {
      if (comp.format === 'T20' || comp.format === 'ODI' || comp.format === 'Test') {
        setFormat(comp.format);
      }
      setTotalOvers(comp.totalOvers || 20);
      setMaxOversPerBowler(comp.maxOversPerBowler || 4);
      if (comp.ballType) {
        setBallType(comp.ballType as any);
      }
      if (comp.venueCity) {
        setVenue(`${comp.venueCity} Cricket Complex`);
      }
    }
  }, [selectedCompetitionId, competitions]);

  if (!isOpen) return null;

  const currentComp = competitions.find((c) => c.id === selectedCompetitionId);

  const handleFormatChange = (newFormat: 'T20' | 'ODI' | 'Test' | 'Custom') => {
    setFormat(newFormat);
    if (newFormat === 'T20') {
      setTotalOvers(20);
      setMaxOversPerBowler(4);
    } else if (newFormat === 'ODI') {
      setTotalOvers(50);
      setMaxOversPerBowler(10);
    } else if (newFormat === 'Test') {
      setTotalOvers(90);
      setMaxOversPerBowler(99);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedCompetitionId && competitions.length > 0) {
      setError('Please select a sanctioned competition or create one first.');
      return;
    }

    if (!teamAId || !teamBId) {
      setError('Please select both competing teams.');
      return;
    }

    if (teamAId === teamBId) {
      setError('Team A and Team B must be two distinct registered teams.');
      return;
    }

    const teamA = allBoardTeams.find((t) => t.id === teamAId);
    const teamB = allBoardTeams.find((t) => t.id === teamBId);

    if (!teamA || !teamB) {
      setError('Selected team not found in Board records.');
      return;
    }

    // STRICT ELIGIBILITY CHECK
    if (teamA.status !== 'ACTIVE') {
      setError(`Team "${teamA.name}" is DEACTIVE and cannot participate in official matches.`);
      return;
    }

    if (teamB.status !== 'ACTIVE') {
      setError(`Team "${teamB.name}" is DEACTIVE and cannot participate in official matches.`);
      return;
    }

    try {
      const match = cricketEngine.createBoardMatch({
        boardId: board.id,
        boardName: board.name,
        competitionId: currentComp?.id || 'general-board-fixture',
        competitionName: currentComp?.name || `${board.name} Official Match`,
        competitionType: currentComp?.type || 'Tournament',
        season: currentComp?.season || '2026-2027',
        teamAId,
        teamBId,
        venue: venue.trim() || `${board.city} Ground`,
        date,
        time,
        format,
        totalOvers: Number(totalOvers),
        maxOversPerBowler: Number(maxOversPerBowler),
        ballType,
        matchTitle: customTitle.trim() || `${teamA.shortName} vs ${teamB.shortName}`,
      });

      onMatchCreated(match.id);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to initialize sanctioned match.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl my-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Swords className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Create Sanctioned Match</h2>
              <p className="text-xs text-slate-400">
                {board.name} • {board.city}, {board.country}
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
          <div className="m-5 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-rose-300 text-xs">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Competition / Tournament selector */}
          <div className="p-3.5 bg-slate-800/60 border border-slate-700/60 rounded-2xl space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-300">
                Select Sanctioned Competition / Tournament *
              </label>
              {onRequestCreateCompetition && (
                <button
                  type="button"
                  onClick={onRequestCreateCompetition}
                  className="text-xs text-emerald-400 hover:underline font-semibold"
                >
                  + New Competition
                </button>
              )}
            </div>

            {competitions.length > 0 ? (
              <select
                value={selectedCompetitionId}
                onChange={(e) => setSelectedCompetitionId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {competitions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.season} • {c.type} • {c.format})
                  </option>
                ))}
              </select>
            ) : (
              <div className="p-3 bg-slate-800 rounded-xl text-xs text-slate-400 flex items-center justify-between">
                <span>No competitions yet created for this board.</span>
                {onRequestCreateCompetition && (
                  <button
                    type="button"
                    onClick={onRequestCreateCompetition}
                    className="px-3 py-1 bg-emerald-500 text-slate-950 rounded-lg font-bold"
                  >
                    Create Now
                  </button>
                )}
              </div>
            )}
          </div>

          {/* TEAMS SELECTION - STRICT ACTIVE ENFORCEMENT */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Team A */}
            <div className="p-3.5 bg-slate-800/40 border border-slate-700/60 rounded-2xl">
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Team A (Home / Registered) *
              </label>
              <select
                value={teamAId}
                onChange={(e) => setTeamAId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              >
                <option value="">-- Choose Active Team A --</option>
                {eligibleTeams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.shortName}) [ACTIVE]
                  </option>
                ))}
                {ineligibleTeams.length > 0 && (
                  <optgroup label="Deactive (Ineligible - Cannot Play)">
                    {ineligibleTeams.map((t) => (
                      <option key={t.id} value={t.id} disabled>
                        {t.name} [DEACTIVE - INELIGIBLE]
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>

              {teamAId && (
                <div className="mt-2 flex items-center gap-2 text-xs">
                  {allBoardTeams.find((t) => t.id === teamAId)?.status === 'ACTIVE' ? (
                    <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Eligible Active Team
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-rose-400 font-semibold">
                      <AlertCircle className="w-3.5 h-3.5" /> Deactivated - Ineligible
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Team B */}
            <div className="p-3.5 bg-slate-800/40 border border-slate-700/60 rounded-2xl">
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Team B (Away / Opponent) *
              </label>
              <select
                value={teamBId}
                onChange={(e) => setTeamBId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              >
                <option value="">-- Choose Active Team B --</option>
                {eligibleTeams
                  .filter((t) => t.id !== teamAId)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.shortName}) [ACTIVE]
                    </option>
                  ))}
                {ineligibleTeams.length > 0 && (
                  <optgroup label="Deactive (Ineligible - Cannot Play)">
                    {ineligibleTeams.map((t) => (
                      <option key={t.id} value={t.id} disabled>
                        {t.name} [DEACTIVE - INELIGIBLE]
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>

              {teamBId && (
                <div className="mt-2 flex items-center gap-2 text-xs">
                  {allBoardTeams.find((t) => t.id === teamBId)?.status === 'ACTIVE' ? (
                    <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Eligible Active Team
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-rose-400 font-semibold">
                      <AlertCircle className="w-3.5 h-3.5" /> Deactivated - Ineligible
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Match Title & Venue */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Match Title / Heading (Optional)
              </label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g. Opening Fixture: RWP vs ISBJ"
                className="w-full px-3.5 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Ground / Venue *
              </label>
              <input
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="e.g. Rawalpindi Cricket Stadium"
                className="w-full px-3.5 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>
          </div>

          {/* Schedule: Date & Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Date *</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Match Time *</label>
              <input
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="e.g. 14:30 PKT or 19:00 Night"
                className="w-full px-3.5 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>
          </div>

          {/* Format, Overs, Bowler Limit, Ball Type */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Format</label>
              <select
                value={format}
                onChange={(e) => handleFormatChange(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="T20">T20</option>
                <option value="ODI">ODI</option>
                <option value="Test">Test</option>
                <option value="Custom">Custom</option>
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
              <label className="block text-xs font-semibold text-slate-300 mb-1">Max/Bowler</label>
              <input
                type="number"
                min="1"
                max="20"
                value={maxOversPerBowler}
                onChange={(e) => setMaxOversPerBowler(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Ball Type</label>
              <select
                value={ballType}
                onChange={(e) => setBallType(e.target.value as any)}
                className="w-full px-2.5 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Leather White">Leather White</option>
                <option value="Leather Red">Leather Red</option>
                <option value="Tape Ball">Tape Ball</option>
                <option value="Tennis">Tennis Ball</option>
                <option value="Pink Leather">Pink Leather</option>
              </select>
            </div>
          </div>

          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-xs text-emerald-300 flex items-start gap-2.5">
            <Shield className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-400" />
            <div>
              <span className="font-semibold text-white">Direct Scoring Engine Integration:</span>{' '}
              Creating this fixture connects it directly to the professional ball-by-ball
              CricketMatchEngine. Both registered teams' active squads will be ready for Playing XI
              selection, toss, live scoring, and automatic points table updates.
            </div>
          </div>

          {/* Buttons */}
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
              disabled={!teamAId || !teamBId || teamAId === teamBId}
              className="px-5 py-2 bg-emerald-500 text-slate-950 text-sm font-bold rounded-xl hover:bg-emerald-400 transition flex items-center gap-2 shadow-lg shadow-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              <span>Create & Go To Match</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
