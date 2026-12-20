import React, { useEffect, useState } from 'react';
import { CricketMatch, BallType } from '../types';
import { cricketEngine } from '../services/cricketEngine';
import { formatCapitalizedPlayerName, normalizeManualPlayerName } from '../utils/playerName';
import scoringArtworkImg from '../assets/images/crickslab_scoring_artwork_1796539310111.jpg';
import {
  X,
  Play,
  Calendar,
  Clock,
  MapPin,
  ArrowLeftRight,
  Coins,
  Minus,
  Plus,
  ChevronDown,
  ChevronUp,
  UserCheck,
  Target,
  Shield,
  SlidersHorizontal,
} from 'lucide-react';

interface CreateMatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onMatchCreated: (match: CricketMatch) => void;
  tournamentId?: string;
  tournamentName?: string;
  leagueId?: string;
  leagueName?: string;
}

const QUICK_OVER_PRESETS = [5, 6, 8, 10, 12, 16, 20, 50];

const BALL_TYPE_OPTIONS: Array<{ value: BallType; label: string }> = [
  { value: 'Tape Ball', label: 'Tape Ball' },
  { value: 'Tennis', label: 'Tennis' },
  { value: 'Leather White', label: 'White Leather' },
  { value: 'Leather Red', label: 'Red Leather' },
];

export const CreateMatchModal: React.FC<CreateMatchModalProps> = ({
  isOpen,
  onClose,
  onMatchCreated,
  tournamentId,
  tournamentName,
  leagueId,
  leagueName,
}) => {
  const registeredTeams = cricketEngine.getTeams();

  const [teamAId, setTeamAId] = useState('');
  const [teamBId, setTeamBId] = useState('');
  const [teamAName, setTeamAName] = useState('');
  const [teamAShort, setTeamAShort] = useState('');
  const [teamBName, setTeamBName] = useState('');
  const [teamBShort, setTeamBShort] = useState('');

  const [totalOvers, setTotalOvers] = useState<number>(10);
  const [maxOversPerBowler, setMaxOversPerBowler] = useState<number>(2);
  const [ballType, setBallType] = useState<BallType>('Tape Ball');

  // Easy Cricket Toss & Decision step inline (or direct 2nd Innings Target entry)
  const [startFromSecondInnings, setStartFromSecondInnings] = useState<boolean>(false);
  const [chasingTeamSide, setChasingTeamSide] = useState<'teamA' | 'teamB'>('teamB');
  const [targetRuns, setTargetRuns] = useState<string>('');
  const [firstInningsWickets, setFirstInningsWickets] = useState<string>('');
  const [firstInningsOvers, setFirstInningsOvers] = useState<string>('');
  const [tossWinnerSide, setTossWinnerSide] = useState<'teamA' | 'teamB'>('teamA');
  const [tossDecision, setTossDecision] = useState<'Bat' | 'Field'>('Bat');

  // Easy Cricket Opening Lineup inline (instant start directly into ball-by-ball scoring)
  const [startImmediately, setStartImmediately] = useState<boolean>(true);
  const [strikerName, setStrikerName] = useState<string>('');
  const [nonStrikerName, setNonStrikerName] = useState<string>('');
  const [openingBowlerName, setOpeningBowlerName] = useState<string>('');

  // Optional ground / schedule / rules drawer
  const [showGroundOptions, setShowGroundOptions] = useState<boolean>(false);
  const [matchTitle, setMatchTitle] = useState('');
  const [venue, setVenue] = useState('Stadium Ground');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState('16:00 PKT');

  const [error, setError] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  // Every new match opens completely blank (Easy Cricket clean slate)
  useEffect(() => {
    if (!isOpen) return;
    setTeamAId('');
    setTeamBId('');
    setTeamAName('');
    setTeamAShort('');
    setTeamBName('');
    setTeamBShort('');
    setTotalOvers(10);
    setMaxOversPerBowler(2);
    setBallType('Tape Ball');
    setStartFromSecondInnings(false);
    setChasingTeamSide('teamB');
    setTargetRuns('');
    setFirstInningsWickets('');
    setFirstInningsOvers('');
    setTossWinnerSide('teamA');
    setTossDecision('Bat');
    setStartImmediately(true);
    setStrikerName('');
    setNonStrikerName('');
    setOpeningBowlerName('');
    setShowGroundOptions(false);
    setMatchTitle('');
    setVenue('Stadium Ground');
    setDate(new Date().toISOString().split('T')[0]);
    setTime('16:00 PKT');
    setError(null);
  }, [isOpen]);

  const deriveShortCode = (name: string): string => {
    const words = name.trim().split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
      return words
        .slice(0, 3)
        .map((w) => w[0])
        .join('')
        .toUpperCase();
    }
    return name.trim().slice(0, 4).toUpperCase();
  };

  const handleSelectTeamA = (id: string) => {
    if (!id || id === 'custom') {
      setTeamAId('');
      return;
    }
    const t = registeredTeams.find((item) => item.id === id);
    if (t) {
      setTeamAId(t.id);
      setTeamAName(t.name);
      setTeamAShort(t.shortName);
    }
  };

  const handleSelectTeamB = (id: string) => {
    if (!id || id === 'custom') {
      setTeamBId('');
      return;
    }
    const t = registeredTeams.find((item) => item.id === id);
    if (t) {
      setTeamBId(t.id);
      setTeamBName(t.name);
      setTeamBShort(t.shortName);
    }
  };

  const handleSwapTeams = () => {
    const prevAId = teamAId;
    const prevAName = teamAName;
    const prevAShort = teamAShort;
    setTeamAId(teamBId);
    setTeamAName(teamBName);
    setTeamAShort(teamBShort);
    setTeamBId(prevAId);
    setTeamBName(prevAName);
    setTeamBShort(prevAShort);
    setTossWinnerSide((prev) => (prev === 'teamA' ? 'teamB' : 'teamA'));
    setChasingTeamSide((prev) => (prev === 'teamA' ? 'teamB' : 'teamA'));
  };

  const updateOvers = (nextOvers: number) => {
    const clamped = Math.max(1, Math.min(100, Math.round(nextOvers || 1)));
    setTotalOvers(clamped);
    setMaxOversPerBowler(Math.max(1, Math.ceil(clamped / 5)));
  };

  const inferFormat = (overs: number): 'T20' | 'ODI' | 'Test' | 'Custom' => {
    if (overs === 20) return 'T20';
    if (overs === 50) return 'ODI';
    if (overs >= 90) return 'Test';
    return 'Custom';
  };

  const displayTeamA = teamAName.trim() || 'Team A';
  const displayTeamB = teamBName.trim() || 'Team B';

  const battingFirstSide: 'teamA' | 'teamB' =
    (tossWinnerSide === 'teamA' && tossDecision === 'Bat') ||
    (tossWinnerSide === 'teamB' && tossDecision === 'Field')
      ? 'teamA'
      : 'teamB';

  const battingNowSide: 'teamA' | 'teamB' = startFromSecondInnings
    ? chasingTeamSide
    : battingFirstSide;

  const battingTeamLabel = battingNowSide === 'teamA' ? displayTeamA : displayTeamB;
  const bowlingTeamLabel = battingNowSide === 'teamA' ? displayTeamB : displayTeamA;
  const parsedTargetRuns = parseInt(targetRuns, 10);
  const hasValidTarget = Number.isFinite(parsedTargetRuns) && parsedTargetRuns >= 1;
  const parsedFirstInnWickets = firstInningsWickets.trim() === ''
    ? 0
    : Math.min(10, Math.max(0, parseInt(firstInningsWickets, 10) || 0));

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!teamAName.trim() || !teamBName.trim()) {
      setError('Please enter names for both Team A and Team B.');
      return;
    }
    if (teamAName.trim().toLowerCase() === teamBName.trim().toLowerCase()) {
      setError('Team A and Team B must have different names.');
      return;
    }
    if (totalOvers <= 0 || maxOversPerBowler <= 0) {
      setError('Overs must be positive numbers.');
      return;
    }

    if (startFromSecondInnings && !hasValidTarget) {
      setError('Please enter a valid 2nd innings target (1 or more runs).');
      return;
    }

    const sName = normalizeManualPlayerName(strikerName);
    const nsName = normalizeManualPlayerName(nonStrikerName);
    const bName = normalizeManualPlayerName(openingBowlerName);

    if (sName && nsName && sName.toLowerCase() === nsName.toLowerCase()) {
      setError('Striker and Non-Striker cannot be the same player.');
      return;
    }

    try {
      const generatedTitle = matchTitle.trim() || `${teamAName.trim()} vs ${teamBName.trim()}`;
      const newMatch = cricketEngine.createSingleMatch({
        matchTitle: generatedTitle,
        venue: venue.trim() || 'Stadium Ground',
        date,
        time,
        format: inferFormat(totalOvers),
        totalOvers,
        maxOversPerBowler,
        ballType,
        teamAName: teamAName.trim(),
        teamBName: teamBName.trim(),
        teamAId: teamAId || undefined,
        teamBId: teamBId || undefined,
        teamAShort: teamAShort.trim() || deriveShortCode(teamAName),
        teamBShort: teamBShort.trim() || deriveShortCode(teamBName),
        tournamentId,
        tournamentName,
        leagueId,
        leagueName,
        tossWinnerSide,
        tossDecision,
        strikerName: sName || undefined,
        nonStrikerName: nsName || undefined,
        openingBowlerName: bName || undefined,
        startImmediately,
        startFromSecondInnings,
        targetRuns: startFromSecondInnings ? parsedTargetRuns : undefined,
        chasingTeamSide: startFromSecondInnings ? chasingTeamSide : undefined,
        firstInningsWickets: startFromSecondInnings ? parsedFirstInnWickets : undefined,
        firstInningsOvers: startFromSecondInnings && firstInningsOvers.trim() ? firstInningsOvers.trim() : undefined,
      });

      onMatchCreated(newMatch);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create match.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-2 sm:p-4 bg-[#020614]/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-[#071128] border border-emerald-500/25 rounded-2xl shadow-2xl overflow-hidden my-3 sm:my-6 text-slate-100">
        {/* CricSlab Broadcast Stadium Header */}
        <div className="relative overflow-hidden border-b border-emerald-500/20 bg-gradient-to-r from-[#071B2E] via-[#0B1D39] to-[#081A29]">
          {!heroImgFailed && (
            <img
              src={scoringArtworkImg}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover opacity-20 mix-blend-luminosity pointer-events-none select-none"
            />
          )}
          <div className="relative px-5 py-4 flex items-center justify-between gap-3 bg-gradient-to-r from-[#04091A]/90 via-[#071128]/75 to-[#04091A]/90">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center text-slate-950 shadow-lg shadow-emerald-500/25 shrink-0">
                <Play className="w-5 h-5 fill-current" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base sm:text-lg font-extrabold text-white tracking-tight truncate">
                  {tournamentName ? `New Match · ${tournamentName}` : 'New Match Setup'}
                </h3>
                <p className="text-xs text-emerald-300/90 truncate">
                  Easy Cricket match creation — Teams, Overs, Toss &amp; Openers in one screen
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close create match modal"
              className="w-10 h-10 rounded-xl bg-slate-900/70 border border-slate-700/80 text-slate-300 hover:text-white hover:border-slate-500 flex items-center justify-center transition shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-200 text-xs font-medium">
              {error}
            </div>
          )}

          {/* SECTION 1: TEAMS (HOST VS VISITOR WITH 1-TAP SWAP) */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-[#0B1733]/90 border border-slate-800/90 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
                <Shield className="w-4 h-4 shrink-0" />
                <span>1. Playing Teams</span>
              </div>
              <button
                type="button"
                onClick={handleSwapTeams}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700/80 hover:border-cyan-400/60 text-[11px] font-semibold text-cyan-300 transition whitespace-nowrap shrink-0"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Swap Sides</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Team A */}
              <div className="p-3 rounded-xl bg-[#060E23] border border-emerald-500/25 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-emerald-400">
                    Host Team (Team A) *
                  </label>
                  <span className="text-[11px] font-mono font-bold text-emerald-300/90">
                    {teamAShort.trim() || (teamAName ? deriveShortCode(teamAName) : 'TM1')}
                  </span>
                </div>
                {registeredTeams.length > 0 && (
                  <select
                    value={teamAId}
                    onChange={(e) => handleSelectTeamA(e.target.value)}
                    className="w-full px-2.5 py-2 bg-[#0B1733] border border-slate-700/80 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-emerald-400"
                  >
                    <option value="">Quick pick saved team...</option>
                    {registeredTeams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.shortName})
                      </option>
                    ))}
                    <option value="custom">+ Custom Team Name</option>
                  </select>
                )}
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={teamAName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTeamAName(val);
                      setTeamAId('');
                      if (!teamAShort || teamAShort === deriveShortCode(teamAName)) {
                        setTeamAShort(deriveShortCode(val));
                      }
                    }}
                    placeholder="e.g. Lahore Falcons"
                    className="flex-1 min-w-0 px-3 py-2.5 bg-[#0B1733] border border-slate-700 rounded-xl text-base sm:text-sm font-semibold text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400 transition"
                  />
                  <input
                    type="text"
                    value={teamAShort}
                    onChange={(e) => setTeamAShort(e.target.value.toUpperCase())}
                    placeholder="CODE"
                    maxLength={5}
                    className="w-16 px-2 py-2.5 bg-[#0B1733] border border-slate-700 rounded-xl text-xs font-mono font-bold text-center text-emerald-300 placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              {/* Team B */}
              <div className="p-3 rounded-xl bg-[#060E23] border border-cyan-500/25 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-cyan-400">
                    Visitor Team (Team B) *
                  </label>
                  <span className="text-[11px] font-mono font-bold text-cyan-300/90">
                    {teamBShort.trim() || (teamBName ? deriveShortCode(teamBName) : 'TM2')}
                  </span>
                </div>
                {registeredTeams.length > 0 && (
                  <select
                    value={teamBId}
                    onChange={(e) => handleSelectTeamB(e.target.value)}
                    className="w-full px-2.5 py-2 bg-[#0B1733] border border-slate-700/80 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-cyan-400"
                  >
                    <option value="">Quick pick saved team...</option>
                    {registeredTeams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.shortName})
                      </option>
                    ))}
                    <option value="custom">+ Custom Team Name</option>
                  </select>
                )}
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={teamBName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTeamBName(val);
                      setTeamBId('');
                      if (!teamBShort || teamBShort === deriveShortCode(teamBName)) {
                        setTeamBShort(deriveShortCode(val));
                      }
                    }}
                    placeholder="e.g. Karachi Strikers"
                    className="flex-1 min-w-0 px-3 py-2.5 bg-[#0B1733] border border-slate-700 rounded-xl text-base sm:text-sm font-semibold text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition"
                  />
                  <input
                    type="text"
                    value={teamBShort}
                    onChange={(e) => setTeamBShort(e.target.value.toUpperCase())}
                    placeholder="CODE"
                    maxLength={5}
                    className="w-16 px-2 py-2.5 bg-[#0B1733] border border-slate-700 rounded-xl text-xs font-mono font-bold text-center text-cyan-300 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 2: EASY CRICKET OVERS & BALL TYPE */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-[#0B1733]/90 border border-slate-800/90 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-400">
                <Target className="w-4 h-4 shrink-0" />
                <span>2. Overs &amp; Ball Type</span>
              </div>
              <div className="flex items-center gap-1.5 bg-[#060E23] border border-slate-700/80 rounded-xl p-1">
                <button
                  type="button"
                  onClick={() => updateOvers(totalOvers - 1)}
                  className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center transition"
                  aria-label="Decrease overs"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <div className="flex items-baseline gap-1 px-2">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={totalOvers}
                    onChange={(e) => updateOvers(parseInt(e.target.value, 10))}
                    className="w-11 bg-transparent text-center text-sm font-extrabold text-white tabular-nums focus:outline-none"
                  />
                  <span className="text-[11px] font-semibold text-slate-400">Ov</span>
                </div>
                <button
                  type="button"
                  onClick={() => updateOvers(totalOvers + 1)}
                  className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center transition"
                  aria-label="Increase overs"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Quick Overs Chips */}
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
              {QUICK_OVER_PRESETS.map((ov) => {
                const active = totalOvers === ov;
                return (
                  <button
                    key={ov}
                    type="button"
                    onClick={() => updateOvers(ov)}
                    className={`py-2 px-1 rounded-xl text-xs font-bold tabular-nums transition whitespace-nowrap ${
                      active
                        ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/25'
                        : 'bg-[#060E23] border border-slate-700/80 text-slate-300 hover:border-emerald-500/50 hover:text-white'
                    }`}
                  >
                    {ov} Ov
                  </button>
                );
              })}
            </div>

            {/* Ball Type Segmented Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              {BALL_TYPE_OPTIONS.map((opt) => {
                const active = ballType === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setBallType(opt.value)}
                    className={`py-2 px-2.5 rounded-xl text-xs font-semibold transition whitespace-nowrap ${
                      active
                        ? 'bg-cyan-500/20 border border-cyan-400 text-cyan-200'
                        : 'bg-[#060E23] border border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* SECTION 3: START INNINGS (1ST INNINGS TOSS OR DIRECT 2ND INNINGS TARGET) */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-[#0B1733]/90 border border-slate-800/90 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400">
                <Coins className="w-4 h-4 shrink-0" />
                <span>
                  {startFromSecondInnings ? '3. 2nd Innings Target Setup' : '3. Toss Won By & Opted To'}
                </span>
              </div>
              <div className="grid grid-cols-2 p-0.5 rounded-xl bg-[#060E23] border border-slate-700/80">
                <button
                  type="button"
                  onClick={() => setStartFromSecondInnings(false)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition whitespace-nowrap ${
                    !startFromSecondInnings
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  1st Innings
                </button>
                <button
                  type="button"
                  onClick={() => setStartFromSecondInnings(true)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition whitespace-nowrap ${
                    startFromSecondInnings
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  2nd Innings (Target)
                </button>
              </div>
            </div>

            {!startFromSecondInnings ? (
              <div className="space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <p className="text-[11px] font-semibold text-slate-400 mb-1.5">Toss Won By</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setTossWinnerSide('teamA')}
                        className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold truncate transition border ${
                          tossWinnerSide === 'teamA'
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                            : 'bg-[#060E23] border-slate-700/80 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {displayTeamA}
                      </button>
                      <button
                        type="button"
                        onClick={() => setTossWinnerSide('teamB')}
                        className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold truncate transition border ${
                          tossWinnerSide === 'teamB'
                            ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                            : 'bg-[#060E23] border-slate-700/80 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {displayTeamB}
                      </button>
                    </div>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold text-slate-400 mb-1.5">Opted To</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setTossDecision('Bat')}
                        className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold transition border ${
                          tossDecision === 'Bat'
                            ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20'
                            : 'bg-[#060E23] border-slate-700/80 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        Bat First
                      </button>
                      <button
                        type="button"
                        onClick={() => setTossDecision('Field')}
                        className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold transition border ${
                          tossDecision === 'Field'
                            ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20'
                            : 'bg-[#060E23] border-slate-700/80 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        Bowl First
                      </button>
                    </div>
                  </div>
                </div>
                <p className="text-[11px] font-semibold text-emerald-300">
                  {battingTeamLabel} bats first
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-[11px] text-slate-300">
                  1st innings not scored in the app? Just enter the target and start scoring the chase right away.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <p className="text-[11px] font-semibold text-slate-400 mb-1.5">
                      Which Team is Chasing? *
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setChasingTeamSide('teamA')}
                        className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold truncate transition border ${
                          chasingTeamSide === 'teamA'
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                            : 'bg-[#060E23] border-slate-700/80 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {displayTeamA}
                      </button>
                      <button
                        type="button"
                        onClick={() => setChasingTeamSide('teamB')}
                        className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold truncate transition border ${
                          chasingTeamSide === 'teamB'
                            ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                            : 'bg-[#060E23] border-slate-700/80 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {displayTeamB}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-amber-300 mb-1.5">
                      Target Runs (To Win) *
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      required={startFromSecondInnings}
                      value={targetRuns}
                      onChange={(e) => setTargetRuns(e.target.value)}
                      placeholder="e.g. 125"
                      className="w-full min-h-[42px] px-3 py-2 bg-[#060E23] border border-amber-400/60 rounded-xl text-base font-extrabold text-white font-mono tabular-nums placeholder-slate-500 focus:outline-none focus:border-amber-300"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      1st Inn. Wickets (Optional)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={firstInningsWickets}
                      onChange={(e) => setFirstInningsWickets(e.target.value)}
                      placeholder="0–10"
                      className="w-full px-3 py-2 bg-[#060E23] border border-slate-700 rounded-xl text-xs text-white font-mono tabular-nums placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      1st Inn. Overs (Optional)
                    </label>
                    <input
                      type="text"
                      value={firstInningsOvers}
                      onChange={(e) => setFirstInningsOvers(e.target.value)}
                      placeholder={`${totalOvers}.0`}
                      className="w-full px-3 py-2 bg-[#060E23] border border-slate-700 rounded-xl text-xs text-white font-mono tabular-nums placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>

                {hasValidTarget && (
                  <div className="px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs font-semibold text-amber-200">
                    {bowlingTeamLabel} scored {Math.max(0, parsedTargetRuns - 1)}/{parsedFirstInnWickets} ({firstInningsOvers.trim() || `${totalOvers}.0`} ov) · {battingTeamLabel} needs <span className="font-mono font-black text-white">{parsedTargetRuns}</span> runs to win.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* SECTION 4: EASY CRICKET OPENING PLAYERS */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-[#0B1733]/90 border border-slate-800/90 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
                <UserCheck className="w-4 h-4 shrink-0" />
                <span>4. Opening Players</span>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={startImmediately}
                  onChange={(e) => setStartImmediately(e.target.checked)}
                  className="w-4 h-4 accent-emerald-500 rounded"
                />
                <span>Launch directly to Live Scoring</span>
              </label>
            </div>

            {startImmediately && (
              <div className="space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-emerald-300 mb-1 truncate">
                      Striker ({battingTeamLabel})
                    </label>
                    <input
                      type="text"
                      value={strikerName}
                      onChange={(e) => setStrikerName(formatCapitalizedPlayerName(e.target.value))}
                      placeholder="Type batter name"
                      autoCapitalize="words"
                      className="w-full px-3 py-2.5 bg-[#060E23] border border-slate-700 rounded-xl text-base sm:text-xs font-medium text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-emerald-300 mb-1 truncate">
                      Non-Striker ({battingTeamLabel})
                    </label>
                    <input
                      type="text"
                      value={nonStrikerName}
                      onChange={(e) => setNonStrikerName(formatCapitalizedPlayerName(e.target.value))}
                      placeholder="Type batter name"
                      autoCapitalize="words"
                      className="w-full px-3 py-2.5 bg-[#060E23] border border-slate-700 rounded-xl text-base sm:text-xs font-medium text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-cyan-300 mb-1 truncate">
                      Opening Bowler ({bowlingTeamLabel})
                    </label>
                    <input
                      type="text"
                      value={openingBowlerName}
                      onChange={(e) => setOpeningBowlerName(formatCapitalizedPlayerName(e.target.value))}
                      placeholder="Type bowler name"
                      autoCapitalize="words"
                      className="w-full px-3 py-2.5 bg-[#060E23] border border-slate-700 rounded-xl text-base sm:text-xs font-medium text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-slate-400">
                  Manual entry only — every new match starts with a blank player list and capitalizes the first letter automatically.
                </p>
              </div>
            )}
          </div>

          {/* SECTION 5: COLLAPSIBLE GROUND, TIMING & BOWLER CAP */}
          <div className="rounded-2xl bg-[#0B1733]/70 border border-slate-800/80 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowGroundOptions((prev) => !prev)}
              className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-300 hover:text-white transition"
            >
              <span className="flex items-center gap-2">
                <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
                <span>Ground, Schedule &amp; Bowler Limit ({maxOversPerBowler} ov max)</span>
              </span>
              {showGroundOptions ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {showGroundOptions && (
              <div className="p-3.5 pt-1 border-t border-slate-800/80 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Match Title (Optional)
                    </label>
                    <input
                      type="text"
                      value={matchTitle}
                      onChange={(e) => setMatchTitle(e.target.value)}
                      placeholder={`${displayTeamA} vs ${displayTeamB}`}
                      className="w-full px-3 py-2 bg-[#060E23] border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Max Overs Per Bowler
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={totalOvers}
                      value={maxOversPerBowler}
                      onChange={(e) => setMaxOversPerBowler(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      className="w-full px-3 py-2 bg-[#060E23] border border-slate-700 rounded-xl text-xs text-white tabular-nums focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Venue
                    </label>
                    <div className="relative">
                      <MapPin className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-500" />
                      <input
                        type="text"
                        value={venue}
                        onChange={(e) => setVenue(e.target.value)}
                        className="w-full pl-8 pr-2.5 py-2 bg-[#060E23] border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-400"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Date
                    </label>
                    <div className="relative">
                      <Calendar className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-500" />
                      <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full pl-8 pr-2.5 py-2 bg-[#060E23] border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-400"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Time
                    </label>
                    <div className="relative">
                      <Clock className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-500" />
                      <input
                        type="text"
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        className="w-full pl-8 pr-2.5 py-2 bg-[#060E23] border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-400"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* PRIMARY CTA */}
          <div className="pt-1">
            <button
              type="submit"
              className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 hover:brightness-110 text-slate-950 text-sm font-extrabold shadow-lg shadow-emerald-500/25 transition flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current shrink-0" />
              <span>
                {startFromSecondInnings
                  ? startImmediately
                    ? 'Start 2nd Innings & Score Now'
                    : 'Save 2nd Innings Target'
                  : startImmediately
                  ? 'Start Match & Score Now'
                  : 'Save Match Fixture'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
