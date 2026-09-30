import React, { useState } from 'react';
import { Tournament, MatchFormat, BallType, TournamentFormulaId } from '../types';
import { cricketEngine } from '../services/cricketEngine';
import { authService } from '../services/authService';
import { tournamentFormulaService } from '../services/tournamentFormulaService';
import { DEFAULT_T20_RULES } from '../data/initialCricketData';
import {
  X,
  Trophy,
  Calendar,
  MapPin,
  Shield,
  Layers,
  Sparkles,
  Plus,
  Trash2,
  Users,
  GitBranch,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { UniversalImageUploader } from './common/UniversalImageUploader';

interface CreateTournamentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTournamentCreated: (tournament: Tournament) => void;
  leagueId?: string;
}

export const CreateTournamentModal: React.FC<CreateTournamentModalProps> = ({
  isOpen,
  onClose,
  onTournamentCreated,
  leagueId,
}) => {
  const user = authService.getUser();

  const [name, setName] = useState('');
  const [logo, setLogo] = useState('');
  const [banner, setBanner] = useState('');
  const [season, setSeason] = useState(new Date().getFullYear().toString());
  const [edition, setEdition] = useState('1st Edition');
  const [venueCity, setVenueCity] = useState('Rawalpindi & Islamabad');
  const [format, setFormat] = useState<MatchFormat>('T20');
  const [ballType, setBallType] = useState<BallType>('Leather White');
  const [totalOvers, setTotalOvers] = useState(20);
  const [maxOversPerBowler, setMaxOversPerBowler] = useState(4);
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(() => new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0]);
  const [trophyTitle, setTrophyTitle] = useState('');
  const [sponsorshipSlogan, setSponsorshipSlogan] = useState('');
  
  // Mandatory Formula Selection
  const [formulaId, setFormulaId] = useState<TournamentFormulaId | ''>('FORMULA_2_QF');
  const [numberOfPools, setNumberOfPools] = useState<number>(2);

  // Quick teams registration
  const [teamNames, setTeamNames] = useState<string[]>([
    'Islamabad Tigers',
    'Rawalpindi Stallions',
    'Lahore Eagles',
    'Peshawar Warriors',
    'Karachi Kings',
    'Quetta Gladiators',
    'Multan Sultans',
    'Sialkot Stallions',
  ]);
  const [newTeamName, setNewTeamName] = useState('');
  const [autoGenerateFixtures, setAutoGenerateFixtures] = useState(true);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const formulaOptions = tournamentFormulaService.getAllFormulas();
  const selectedFormulaDef = formulaId ? tournamentFormulaService.getFormula(formulaId) : null;

  const handleAddTeam = () => {
    if (newTeamName.trim()) {
      setTeamNames([...teamNames, newTeamName.trim()]);
      setNewTeamName('');
    }
  };

  const handleRemoveTeam = (index: number) => {
    setTeamNames(teamNames.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a tournament name');
      return;
    }
    if (!formulaId) {
      setError('A competition formula is required. Please select Formula 1, Formula 2, or Formula 3.');
      return;
    }
    if (teamNames.length < 2) {
      setError('A tournament requires at least 2 registered teams');
      return;
    }

    try {
      // 1. Initial pool structure calculation
      const dummyTeamIds = teamNames.map((_, idx) => `team_temp_${idx}`);
      const initialPools = tournamentFormulaService.generateDefaultPools(dummyTeamIds, formulaId, numberOfPools);

      // 2. Create Tournament
      const newTournament = cricketEngine.createTournament({
        name: name.trim(),
        season: season.trim(),
        edition: edition.trim(),
        venueCity: venueCity.trim(),
        logo: logo.trim() || undefined,
        banner: banner.trim() || undefined,
        format,
        ballType,
        startDate,
        endDate,
        trophyTitle: trophyTitle.trim() || `${name.trim()} Championship Cup`,
        sponsorshipSlogan: sponsorshipSlogan.trim() || undefined,
        leagueId,
        formulaId,
        rules: {
          ...DEFAULT_T20_RULES,
          totalOvers,
          maxOversPerBowler,
          powerplay1Overs: Math.ceil(totalOvers * 0.3),
          dlsAllowed: true,
          dlsEnabled: true,
          superOverOnTie: true,
          superOverTied: true,
          freeHitOnNoBall: true,
          playingXISize: 11,
          squadSizeLimit: 15,
        },
      });

      // 3. Register Teams to Tournament
      const registeredTeams = teamNames.map((tName) => {
        return cricketEngine.registerTeam({
          name: tName,
          shortName: tName.split(' ').map((w) => w[0]).join('').substring(0, 4).toUpperCase(),
          tournamentId: newTournament.id,
          clubName: `${tName} Cricket Club`,
          managerName: user?.name || 'Club Manager',
        });
      });

      // 4. Distribute real registered teams into pools
      const actualPools = initialPools.map((p, pIdx) => {
        const poolTeamIds = registeredTeams
          .filter((_, idx) => idx % numberOfPools === pIdx)
          .map((t) => t.id);
        return {
          ...p,
          teamIds: poolTeamIds,
        };
      });

      // 5. Generate cross pool pairings
      const initialPairings = tournamentFormulaService.generateDefaultCrossPoolPairings(
        actualPools,
        formulaId
      );

      // 6. Update tournament with pools & pairings
      cricketEngine.updateTournament(newTournament.id, {
        pools: actualPools,
        crossPoolPairings: initialPairings,
        teamIds: registeredTeams.map((t) => t.id),
      });

      // 7. Auto generate pool fixtures if requested
      if (autoGenerateFixtures) {
        try {
          cricketEngine.generatePoolFixtures(newTournament.id, actualPools);
        } catch (fErr) {
          console.warn('Could not auto-generate pool fixtures', fErr);
        }
      }

      const refreshed = cricketEngine.getTournament(newTournament.id) || newTournament;
      onTournamentCreated(refreshed);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create tournament');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-xl bg-slate-900 border border-emerald-500/30 rounded-2xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 border-b border-emerald-900/40 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">
                Create Cricket Tournament
              </h3>
              <p className="text-xs text-slate-400">
                Set up championship bracket, register teams, and generate fixtures
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-950/60 border border-red-800/60 text-red-300 text-xs">
              {error}
            </div>
          )}

          {/* Tournament Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Tournament Name <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. All-Pakistan Imran Fahad Super League (IFSL T20)"
              className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
            />
          </div>

          {/* Tournament Competition Formula (Mandatory Requirement) */}
          <div className="p-4 bg-slate-800/40 border border-slate-700/80 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-white flex items-center gap-1.5">
                <GitBranch className="w-4 h-4 text-emerald-400" />
                <span>Tournament Competition Formula (Mandatory) <span className="text-red-400">*</span></span>
              </label>
              <span className="text-[10px] text-slate-400">Select 1 competition pathway</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {formulaOptions.map((f) => {
                const isSelected = formulaId === f.id;
                return (
                  <div
                    key={f.id}
                    onClick={() => setFormulaId(f.id)}
                    className={`p-3 rounded-xl border cursor-pointer transition flex flex-col justify-between ${
                      isSelected
                        ? 'bg-emerald-500/10 border-emerald-500 shadow-md shadow-emerald-950/30'
                        : 'bg-slate-900/60 border-slate-700/60 hover:border-slate-600'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                            isSelected
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {f.id === 'FORMULA_1_PRE_QF' ? 'FORMULA 1' : f.id === 'FORMULA_2_QF' ? 'FORMULA 2' : 'FORMULA 3'}
                        </span>
                        <span className="text-[10px] text-emerald-400 font-semibold">
                          {f.totalKnockoutTeams} Teams
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white mb-1">{f.name}</h4>
                      <p className="text-[11px] text-slate-400 line-clamp-2">{f.description}</p>
                    </div>

                    <div className="mt-2 pt-2 border-t border-slate-800 text-[10px] text-slate-400 flex flex-wrap items-center gap-1">
                      {f.stages.map((stg, sIdx) => (
                        <React.Fragment key={sIdx}>
                          <span className="font-semibold text-slate-300">{stg.replace(' Final', '')}</span>
                          {sIdx < f.stages.length - 1 && <ArrowRight className="w-2.5 h-2.5 text-slate-500" />}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Selected Formula Preview Banner */}
            {selectedFormulaDef && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-between text-xs text-emerald-200">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>
                    Selected: <strong className="text-white">{selectedFormulaDef.name}</strong> •{' '}
                    {selectedFormulaDef.totalKnockoutTeams} qualified teams advance to knockouts
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-300">Number of Pools:</span>
                  <select
                    value={numberOfPools}
                    onChange={(e) => setNumberOfPools(parseInt(e.target.value) || 2)}
                    className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value={2}>2 Pools</option>
                    <option value={3}>3 Pools</option>
                    <option value={4}>4 Pools</option>
                    <option value={6}>6 Pools</option>
                    <option value={7}>7 Pools</option>
                    <option value={8}>8 Pools</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Tournament Logo & Banner Uploads */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <UniversalImageUploader
              value={logo}
              onChange={setLogo}
              label="Tournament Logo / Trophy Crest"
              placeholderText="Tap to upload Logo"
              shape="square"
              size="sm"
              helperText="Official tournament logo for banners and scorecards."
            />
            <UniversalImageUploader
              value={banner}
              onChange={setBanner}
              label="Tournament Feature Banner (16:9)"
              placeholderText="Tap to upload Banner"
              shape="banner"
              helperText="Wide showcase banner for tournament hub."
            />
          </div>

          {/* Season, Edition & City */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Season
              </label>
              <input
                type="text"
                value={season}
                onChange={(e) => setSeason(e.target.value)}
                placeholder="2026"
                className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Edition
              </label>
              <input
                type="text"
                value={edition}
                onChange={(e) => setEdition(e.target.value)}
                placeholder="1st Edition"
                className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Host City / Region
              </label>
              <input
                type="text"
                value={venueCity}
                onChange={(e) => setVenueCity(e.target.value)}
                placeholder="Rawalpindi"
                className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
          </div>

          {/* Format, Ball Type, Overs */}
          <div className="grid grid-cols-4 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Format
              </label>
              <select
                value={format}
                onChange={(e) => {
                  const f = e.target.value as MatchFormat;
                  setFormat(f);
                  if (f === 'T20') { setTotalOvers(20); setMaxOversPerBowler(4); }
                  else if (f === 'ODI') { setTotalOvers(50); setMaxOversPerBowler(10); }
                }}
                className="w-full px-2 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 transition"
              >
                <option value="T20">T20</option>
                <option value="ODI">ODI</option>
                <option value="Custom">Custom</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Ball Type
              </label>
              <select
                value={ballType}
                onChange={(e) => setBallType(e.target.value as BallType)}
                className="w-full px-2 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 transition"
              >
                <option value="Leather White">Leather White</option>
                <option value="Leather Red">Leather Red</option>
                <option value="Tape Ball">Tape Ball</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Overs
              </label>
              <input
                type="number"
                min={1}
                max={50}
                value={totalOvers}
                onChange={(e) => setTotalOvers(parseInt(e.target.value) || 20)}
                className="w-full px-2 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Max / Bowler
              </label>
              <input
                type="number"
                min={1}
                max={15}
                value={maxOversPerBowler}
                onChange={(e) => setMaxOversPerBowler(parseInt(e.target.value) || 4)}
                className="w-full px-2 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
          </div>

          {/* Teams Registration */}
          <div className="p-3.5 bg-slate-800/50 border border-slate-700 rounded-xl">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-emerald-400" />
                <span>Registered Teams ({teamNames.length})</span>
              </label>
              <span className="text-[10px] text-slate-400">Min. 2 teams required</span>
            </div>

            <div className="flex gap-2 mb-2.5">
              <input
                type="text"
                value={newTeamName}
                onChange={(e) => setNewTeamName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTeam();
                  }
                }}
                placeholder="Enter team name..."
                className="flex-1 px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
              />
              <button
                type="button"
                onClick={handleAddTeam}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
              {teamNames.map((team, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200"
                >
                  <span>{team}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTeam(idx)}
                    className="text-slate-400 hover:text-red-400"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Pool Fixtures Auto-Generation */}
          <div className="p-3 bg-slate-800/30 border border-slate-700/60 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="autoGen"
                checked={autoGenerateFixtures}
                onChange={(e) => setAutoGenerateFixtures(e.target.checked)}
                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 bg-slate-900 border-slate-700"
              />
              <label htmlFor="autoGen" className="text-xs font-semibold text-slate-300">
                Auto-generate round-robin pool fixtures upon creation
              </label>
            </div>
            <span className="text-[10px] text-emerald-400 font-semibold">
              Formula Pools Ready
            </span>
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-bold shadow-lg shadow-amber-900/30 transition flex items-center justify-center gap-2"
          >
            <Trophy className="w-4 h-4" />
            <span>Create Tournament & Publish Bracket</span>
          </button>
        </form>
      </div>
    </div>
  );
};
