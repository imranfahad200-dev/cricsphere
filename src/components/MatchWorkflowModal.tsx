import React, { useEffect, useState } from 'react';
import { CricketMatch, UserRole } from '../types';
import { cricketEngine } from '../services/cricketEngine';
import { formatCapitalizedPlayerName, normalizeManualPlayerName } from '../utils/playerName';
import {
  X,
  Users,
  Coins,
  Play,
  ArrowRight,
  AlertCircle,
  Plus,
  UserPlus,
  Trash2,
} from 'lucide-react';

interface MatchWorkflowModalProps {
  match: CricketMatch;
  isOpen: boolean;
  onClose: () => void;
  onWorkflowComplete: (match: CricketMatch) => void;
  currentRole?: UserRole;
}

export const MatchWorkflowModal: React.FC<MatchWorkflowModalProps> = ({
  match,
  isOpen,
  onClose,
  onWorkflowComplete,
}) => {
  const computeInitialStep = (m: CricketMatch): number => {
    if (!m.teamA.isConfirmed) return 1;
    if (!m.teamB.isConfirmed) return 2;
    if (!m.toss) return 3;
    return 4;
  };

  const [currentStep, setCurrentStep] = useState<number>(() => computeInitialStep(match));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [squadAIds, setSquadAIds] = useState<string[]>(() => match.teamA.squadPlayerIds || []);
  const [squadBIds, setSquadBIds] = useState<string[]>(() => match.teamB.squadPlayerIds || []);

  const [newPlayerName, setNewPlayerName] = useState<string>('');
  const [newPlayerRole, setNewPlayerRole] = useState<'Batter' | 'Bowler' | 'All-rounder'>('All-rounder');

  // Toss State
  const [tossWinner, setTossWinner] = useState<string>(match.toss?.winnerTeamId || match.teamA.teamId);
  const [tossDecision, setTossDecision] = useState<'Bat' | 'Field'>(match.toss?.decision || 'Bat');

  // Openers Manual Name Inputs
  const [strikerName, setStrikerName] = useState<string>('');
  const [nonStrikerName, setNonStrikerName] = useState<string>('');
  const [openingBowlerName, setOpeningBowlerName] = useState<string>('');

  const resolveLocalPlayer = (id: string) => {
    const snap = match.teamA?.playerSnapshots?.[id] || match.teamB?.playerSnapshots?.[id];
    if (snap) {
      return {
        id: snap.id,
        name: snap.name,
        role: snap.primaryRole || snap.role || 'All-rounder',
      };
    }
    const name = cricketEngine.getPlayerName(id, match);
    return {
      id,
      name: name && name !== id ? name : id.replace(/^(ply|rwp|lqe|ijs)-/, 'Player '),
      role: 'All-rounder',
    };
  };

  useEffect(() => {
    if (!isOpen || !match) return;
    setCurrentStep(computeInitialStep(match));
    setErrorMsg(null);
    setSquadAIds(match.teamA.squadPlayerIds || []);
    setSquadBIds(match.teamB.squadPlayerIds || []);
    setNewPlayerName('');
    setNewPlayerRole('All-rounder');
    setTossWinner(match.toss?.winnerTeamId || match.teamA.teamId);
    setTossDecision(match.toss?.decision || 'Bat');

    const bSideFirst =
      match.toss?.decision === 'Bat'
        ? match.toss?.winnerTeamId
        : match.toss?.winnerTeamId === match.teamA.teamId
        ? match.teamB.teamId
        : match.teamA.teamId;
    const batTeam = bSideFirst === match.teamB.teamId ? match.teamB : match.teamA;
    const bowlTeam = bSideFirst === match.teamB.teamId ? match.teamA : match.teamB;

    const batIds = batTeam.playingXI || batTeam.squadPlayerIds || [];
    const bowlIds = bowlTeam.playingXI || bowlTeam.squadPlayerIds || [];

    const firstBatName = batIds[0] ? batTeam.playerSnapshots?.[batIds[0]]?.name || cricketEngine.getPlayerName(batIds[0], match) : '';
    const secondBatName = batIds[1] ? batTeam.playerSnapshots?.[batIds[1]]?.name || cricketEngine.getPlayerName(batIds[1], match) : '';
    const firstBowlName = bowlIds[0] ? bowlTeam.playerSnapshots?.[bowlIds[0]]?.name || cricketEngine.getPlayerName(bowlIds[0], match) : '';

    setStrikerName(firstBatName && firstBatName !== batIds[0] ? firstBatName : '');
    setNonStrikerName(secondBatName && secondBatName !== batIds[1] ? secondBatName : '');
    setOpeningBowlerName(firstBowlName && firstBowlName !== bowlIds[0] ? firstBowlName : '');
  }, [isOpen, match?.id]);

  if (!isOpen) return null;

  const battingTeamId =
    tossDecision === 'Bat'
      ? tossWinner
      : tossWinner === match.teamA.teamId
      ? match.teamB.teamId
      : match.teamA.teamId;
  const bowlingTeamId = battingTeamId === match.teamA.teamId ? match.teamB.teamId : match.teamA.teamId;
  const battingSide: 'A' | 'B' = battingTeamId === match.teamA.teamId ? 'A' : 'B';
  const bowlingSide: 'A' | 'B' = bowlingTeamId === match.teamA.teamId ? 'A' : 'B';

  const battingSquadIds = battingSide === 'A' ? squadAIds : squadBIds;
  const bowlingSquadIds = bowlingSide === 'A' ? squadAIds : squadBIds;

  const handleAddManualPlayer = (teamSide: 'A' | 'B') => {
    const clean = normalizeManualPlayerName(newPlayerName);
    if (!clean) {
      setErrorMsg('Please enter a player name.');
      return;
    }
    try {
      const res = cricketEngine.addManualPlayerToMatch(match.id, teamSide, clean, newPlayerRole);
      setSquadAIds([...(res.match.teamA.squadPlayerIds || [])]);
      setSquadBIds([...(res.match.teamB.squadPlayerIds || [])]);
      setNewPlayerName('');
      setErrorMsg(null);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to add player');
    }
  };

  const handleRemoveManualPlayer = (teamSide: 'A' | 'B', playerId: string) => {
    try {
      const updated = cricketEngine.removeManualPlayerFromMatch(match.id, teamSide, playerId);
      setSquadAIds([...(updated.teamA.squadPlayerIds || [])]);
      setSquadBIds([...(updated.teamB.squadPlayerIds || [])]);
      setErrorMsg(null);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to remove player');
    }
  };

  const handleNextStep = () => {
    setErrorMsg(null);

    if (currentStep === 1) {
      setNewPlayerName('');
      setCurrentStep(2);
      return;
    }

    if (currentStep === 2) {
      cricketEngine.confirmSquad(
        match.id,
        {
          playingXI: squadAIds,
          captainId: squadAIds[0] || '',
          viceCaptainId: squadAIds[1] || '',
          wicketkeeperId: squadAIds[2] || '',
        },
        {
          playingXI: squadBIds,
          captainId: squadBIds[0] || '',
          viceCaptainId: squadBIds[1] || '',
          wicketkeeperId: squadBIds[2] || '',
        }
      );
      setNewPlayerName('');
      setCurrentStep(3);
      return;
    }

    if (currentStep === 3) {
      if (!tossWinner) {
        setErrorMsg('Please select the toss winner.');
        return;
      }
      cricketEngine.recordToss(match.id, tossWinner, tossDecision);
      setCurrentStep(4);
      return;
    }

    if (currentStep === 4) {
      const sName = normalizeManualPlayerName(strikerName);
      const nsName = normalizeManualPlayerName(nonStrikerName);
      const bwName = normalizeManualPlayerName(openingBowlerName);

      if (!sName || !nsName || !bwName) {
        setErrorMsg('Please enter Striker, Non-Striker, and Opening Bowler names.');
        return;
      }
      if (sName.toLowerCase() === nsName.toLowerCase()) {
        setErrorMsg('Striker and Non-Striker cannot be the same player.');
        return;
      }

      try {
        const sRes = cricketEngine.addManualPlayerToMatch(match.id, battingSide, sName, 'Batter');
        const nsRes = cricketEngine.addManualPlayerToMatch(match.id, battingSide, nsName, 'Batter');
        const bwRes = cricketEngine.addManualPlayerToMatch(match.id, bowlingSide, bwName, 'Bowler');

        cricketEngine.setOpeners(match.id, sRes.playerId, nsRes.playerId, bwRes.playerId);
        const updated = cricketEngine.getMatch(match.id);
        if (updated) {
          onWorkflowComplete(updated);
        }
        onClose();
      } catch (err: any) {
        setErrorMsg(err.message || 'Failed to start match');
      }
    }
  };

  const renderManualTeamStep = (teamSide: 'A' | 'B') => {
    const teamObj = teamSide === 'A' ? match.teamA : match.teamB;
    const ids = teamSide === 'A' ? squadAIds : squadBIds;

    return (
      <div className="space-y-4">
        <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h4 className="font-bold text-white text-sm">{teamObj.teamName} — Manual Players (Optional)</h4>
              <p className="text-xs text-slate-400">
                Every new match starts blank. Add players below or skip and add them while scoring.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold shrink-0">
              {ids.length} Added
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={newPlayerName}
              onChange={(e) => setNewPlayerName(formatCapitalizedPlayerName(e.target.value))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddManualPlayer(teamSide);
                }
              }}
              placeholder="Type player name (auto-capitalized)"
              autoCapitalize="words"
              className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
            <select
              value={newPlayerRole}
              onChange={(e) => setNewPlayerRole(e.target.value as any)}
              className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:border-emerald-500"
            >
              <option value="Batter">Batter</option>
              <option value="Bowler">Bowler</option>
              <option value="All-rounder">All-rounder</option>
            </select>
            <button
              type="button"
              onClick={() => handleAddManualPlayer(teamSide)}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 transition shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add Player
            </button>
          </div>
        </div>

        {ids.length === 0 ? (
          <div className="p-6 rounded-2xl border border-dashed border-slate-700/80 bg-slate-950/50 text-center space-y-1.5">
            <UserPlus className="w-7 h-7 text-slate-500 mx-auto" />
            <p className="text-sm font-semibold text-slate-300">Player list is blank</p>
            <p className="text-xs text-slate-400">
              Type names above if you want to add players now, or click Continue to jump to Toss &amp; Openers.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {ids.map((id, idx) => {
              const p = resolveLocalPlayer(id);
              return (
                <div
                  key={id}
                  className="p-2.5 rounded-xl border border-emerald-500/40 bg-emerald-950/20 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-emerald-500 text-slate-950 text-xs font-black flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-white truncate">{p.name}</p>
                      <p className="text-[11px] text-slate-400 truncate">{p.role}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveManualPlayer(teamSide, id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition shrink-0"
                    title="Remove player"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden my-8 text-white">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-gradient-to-r from-emerald-950/40 via-slate-900 to-slate-900">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                Easy Cricket Setup
              </span>
              <span className="text-xs text-slate-400">Step {currentStep} of 4</span>
            </div>
            <h2 className="text-xl font-black text-white mt-1 tracking-tight">
              {currentStep === 1 && `${match.teamA.teamName} — Add Players`}
              {currentStep === 2 && `${match.teamB.teamName} — Add Players`}
              {currentStep === 3 && 'Toss & Match Decision'}
              {currentStep === 4 && 'Opening Batsmen & Bowler'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="grid grid-cols-4 gap-1 p-2 bg-slate-950 border-b border-slate-800/80">
          {[1, 2, 3, 4].map((num) => (
            <div
              key={num}
              className={`h-1.5 rounded-full transition-all ${
                currentStep >= num ? 'bg-emerald-500' : 'bg-slate-800'
              }`}
            />
          ))}
        </div>

        {/* Content Body */}
        <div className="p-6 max-h-[65vh] overflow-y-auto space-y-5">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {currentStep === 1 && renderManualTeamStep('A')}
          {currentStep === 2 && renderManualTeamStep('B')}

          {/* STEP 3: TOSS */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/60 text-center">
                <Coins className="w-12 h-12 text-amber-400 mx-auto mb-2" />
                <h3 className="text-lg font-black text-white">Match Toss</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                  Select which team won the toss and elected to Bat or Bowl first.
                </p>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">
                  Toss Winner
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { id: match.teamA.teamId, name: match.teamA.teamName, short: match.teamA.shortName },
                    { id: match.teamB.teamId, name: match.teamB.teamName, short: match.teamB.shortName },
                  ].map((team) => (
                    <button
                      key={team.id}
                      type="button"
                      onClick={() => setTossWinner(team.id)}
                      className={`p-4 rounded-xl border text-left transition ${
                        tossWinner === team.id
                          ? 'bg-emerald-950/40 border-emerald-500 text-white shadow-lg shadow-emerald-500/10'
                          : 'bg-slate-800/40 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <span className="text-xs text-emerald-400 font-bold uppercase block">{team.short}</span>
                      <span className="text-base font-bold text-white block mt-0.5">{team.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">
                  Elected Decision
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { val: 'Bat', label: 'Bat First', desc: 'Sets a target for the opposition' },
                    { val: 'Field', label: 'Bowl First', desc: 'Chases the target in 2nd innings' },
                  ].map((d) => (
                    <button
                      key={d.val}
                      type="button"
                      onClick={() => setTossDecision(d.val as any)}
                      className={`p-4 rounded-xl border text-left transition ${
                        tossDecision === d.val
                          ? 'bg-emerald-950/40 border-emerald-500 text-white shadow-lg shadow-emerald-500/10'
                          : 'bg-slate-800/40 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <span className="text-base font-black text-white block">{d.label}</span>
                      <span className="text-xs text-slate-400 block mt-1">{d.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: MANUAL OPENERS SELECTION */}
          {currentStep === 4 && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700">
                <h4 className="font-bold text-emerald-400 text-sm">
                  Batting First: {battingTeamId === match.teamA.teamId ? match.teamA.teamName : match.teamB.teamName}
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Type the Striker, Non-Striker, and Opening Bowler manually (first letter auto-capitalizes).
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-300 block">
                    Striker (Facing First Ball) *
                  </label>
                  <input
                    type="text"
                    value={strikerName}
                    onChange={(e) => setStrikerName(formatCapitalizedPlayerName(e.target.value))}
                    placeholder="Type striker name"
                    autoCapitalize="words"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                  {battingSquadIds.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {battingSquadIds.map((id) => {
                        const p = resolveLocalPlayer(id);
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setStrikerName(p.name)}
                            className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition ${
                              strikerName.trim().toLowerCase() === p.name.toLowerCase()
                                ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                                : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-emerald-500/60'
                            }`}
                          >
                            {p.name}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-300 block">
                    Non-Striker (Runner End) *
                  </label>
                  <input
                    type="text"
                    value={nonStrikerName}
                    onChange={(e) => setNonStrikerName(formatCapitalizedPlayerName(e.target.value))}
                    placeholder="Type non-striker name"
                    autoCapitalize="words"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                  {battingSquadIds.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {battingSquadIds.map((id) => {
                        const p = resolveLocalPlayer(id);
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setNonStrikerName(p.name)}
                            className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition ${
                              nonStrikerName.trim().toLowerCase() === p.name.toLowerCase()
                                ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                                : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-emerald-500/60'
                            }`}
                          >
                            {p.name}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 space-y-2">
                <label className="text-xs font-bold text-slate-300 block">
                  Opening Bowler ({bowlingTeamId === match.teamA.teamId ? match.teamA.teamName : match.teamB.teamName}) *
                </label>
                <input
                  type="text"
                  value={openingBowlerName}
                  onChange={(e) => setOpeningBowlerName(formatCapitalizedPlayerName(e.target.value))}
                  placeholder="Type opening bowler name"
                  autoCapitalize="words"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
                {bowlingSquadIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {bowlingSquadIds.map((id) => {
                      const p = resolveLocalPlayer(id);
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setOpeningBowlerName(p.name)}
                          className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition ${
                            openingBowlerName.trim().toLowerCase() === p.name.toLowerCase()
                              ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                              : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-cyan-500/60'
                          }`}
                        >
                          {p.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="p-4 border-t border-slate-800 bg-slate-950 flex items-center justify-between">
          {currentStep > 1 ? (
            <button
              type="button"
              onClick={() => setCurrentStep(currentStep - 1)}
              className="px-4 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 text-sm font-semibold transition"
            >
              Back
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={handleNextStep}
            className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition"
          >
            {currentStep === 4 ? (
              <>
                <Play className="w-4 h-4 fill-current" />
                Start Live Scoring
              </>
            ) : (
              <>
                {currentStep <= 2 && (currentStep === 1 ? squadAIds.length === 0 : squadBIds.length === 0)
                  ? 'Skip & Continue'
                  : 'Continue'}
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
