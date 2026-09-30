import React, { useState } from 'react';
import { CricketMatch, TournamentTeam, Player, UserRole } from '../types';
import { cricketEngine } from '../services/cricketEngine';
import { db } from './../services/db';
import {
  X,
  CheckCircle,
  Shield,
  Award,
  Users,
  Coins,
  Play,
  ArrowRight,
  AlertCircle,
  Clock,
  MapPin,
  Flame,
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
  currentRole = 'coach',
}) => {
  if (!isOpen) return null;

  const allPlayers = db.getState().players || [];
  const teamAData = cricketEngine.getTeam(match.teamA.teamId);
  const teamBData = cricketEngine.getTeam(match.teamB.teamId);

  // Workflow steps:
  // 1: teamA_squad
  // 2: teamB_squad
  // 3: toss
  // 4: openers
  const getInitialStep = () => {
    if (!match.teamA.isConfirmed) return 1;
    if (!match.teamB.isConfirmed) return 2;
    if (!match.toss) return 3;
    return 4;
  };

  const [currentStep, setCurrentStep] = useState<number>(getInitialStep());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Team A Selection State
  const [teamAPlayingXI, setTeamAPlayingXI] = useState<string[]>(
    match.teamA.playingXI.length > 0 ? match.teamA.playingXI : (match.teamA.squadPlayerIds || []).slice(0, 11)
  );
  const [teamACaptain, setTeamACaptain] = useState<string>(match.teamA.captainId || match.teamA.playingXI[0] || '');
  const [teamAViceCaptain, setTeamAViceCaptain] = useState<string>(match.teamA.viceCaptainId || match.teamA.playingXI[1] || '');
  const [teamAWicketkeeper, setTeamAWicketkeeper] = useState<string>(match.teamA.wicketkeeperId || match.teamA.playingXI[2] || '');

  // Team B Selection State
  const [teamBPlayingXI, setTeamBPlayingXI] = useState<string[]>(
    match.teamB.playingXI.length > 0 ? match.teamB.playingXI : (match.teamB.squadPlayerIds || []).slice(0, 11)
  );
  const [teamBCaptain, setTeamBCaptain] = useState<string>(match.teamB.captainId || match.teamB.playingXI[0] || '');
  const [teamBViceCaptain, setTeamBViceCaptain] = useState<string>(match.teamB.viceCaptainId || match.teamB.playingXI[1] || '');
  const [teamBWicketkeeper, setTeamBWicketkeeper] = useState<string>(match.teamB.wicketkeeperId || match.teamB.playingXI[2] || '');

  // Toss State
  const [tossWinner, setTossWinner] = useState<string>(match.toss?.winnerTeamId || match.teamA.teamId);
  const [tossDecision, setTossDecision] = useState<'Bat' | 'Field'>(match.toss?.decision || 'Bat');

  // Openers State
  const battingTeamId = tossDecision === 'Bat' ? tossWinner : (tossWinner === match.teamA.teamId ? match.teamB.teamId : match.teamA.teamId);
  const bowlingTeamId = battingTeamId === match.teamA.teamId ? match.teamB.teamId : match.teamA.teamId;

  const battingPlayingXI = battingTeamId === match.teamA.teamId ? teamAPlayingXI : teamBPlayingXI;
  const bowlingPlayingXI = bowlingTeamId === match.teamA.teamId ? teamAPlayingXI : teamBPlayingXI;

  const [strikerId, setStrikerId] = useState<string>(battingPlayingXI[0] || '');
  const [nonStrikerId, setNonStrikerId] = useState<string>(battingPlayingXI[1] || '');
  const [openingBowlerId, setOpeningBowlerId] = useState<string>(bowlingPlayingXI[0] || '');

  const getPlayer = (id: string) => {
    const found = allPlayers.find((p) => p.id === id);
    if (found) {
      return {
        id: found.id,
        name: found.name,
        battingStyle: found.battingStyle || 'Right-hand bat',
        bowlingStyle: found.bowlingStyle || 'Right-arm medium',
        role: found.primaryRole || 'All-rounder',
        status: found.status || 'ACTIVE',
      };
    }
    return {
      id,
      name: id.replace(/^(ply|rwp|lqe|ijs)-/, 'Player '),
      battingStyle: 'Right-hand bat',
      bowlingStyle: 'Right-arm medium',
      role: 'All-rounder',
      status: 'ACTIVE',
    };
  };

  const handleTogglePlayer = (team: 'A' | 'B', playerId: string) => {
    const p = getPlayer(playerId);
    if (p.status !== 'ACTIVE') {
      setErrorMsg(`Player "${p.name}" is ineligible for Playing XI selection because player status is "${p.status}". Only ACTIVE players are eligible.`);
      return;
    }

    if (team === 'A') {
      if (teamAPlayingXI.includes(playerId)) {
        if (teamAPlayingXI.length <= 1) {
          setErrorMsg('Playing XI must have players selected.');
          return;
        }
        setTeamAPlayingXI(teamAPlayingXI.filter((id) => id !== playerId));
      } else {
        if (teamAPlayingXI.length >= 11) {
          setErrorMsg('Playing XI cannot exceed 11 players.');
          return;
        }
        setTeamAPlayingXI([...teamAPlayingXI, playerId]);
        setErrorMsg(null);
      }
    } else {
      if (teamBPlayingXI.includes(playerId)) {
        if (teamBPlayingXI.length <= 1) {
          setErrorMsg('Playing XI must have players selected.');
          return;
        }
        setTeamBPlayingXI(teamBPlayingXI.filter((id) => id !== playerId));
      } else {
        if (teamBPlayingXI.length >= 11) {
          setErrorMsg('Playing XI cannot exceed 11 players.');
          return;
        }
        setTeamBPlayingXI([...teamBPlayingXI, playerId]);
        setErrorMsg(null);
      }
    }
  };

  const handleNextStep = () => {
    setErrorMsg(null);

    if (currentStep === 1) {
      if (teamAPlayingXI.length !== 11 && currentRole !== 'admin') {
        setErrorMsg(`Team A must have exactly 11 players in the Playing XI (currently ${teamAPlayingXI.length}).`);
        return;
      }
      if (!teamACaptain) {
        setErrorMsg('Please select a Captain for Team A.');
        return;
      }
      setCurrentStep(2);
    } else if (currentStep === 2) {
      if (teamBPlayingXI.length !== 11 && currentRole !== 'admin') {
        setErrorMsg(`Team B must have exactly 11 players in the Playing XI (currently ${teamBPlayingXI.length}).`);
        return;
      }
      if (!teamBCaptain) {
        setErrorMsg('Please select a Captain for Team B.');
        return;
      }
      // Confirm squads in engine
      cricketEngine.confirmSquad(
        match.id,
        {
          playingXI: teamAPlayingXI,
          captainId: teamACaptain,
          viceCaptainId: teamAViceCaptain,
          wicketkeeperId: teamAWicketkeeper,
        },
        {
          playingXI: teamBPlayingXI,
          captainId: teamBCaptain,
          viceCaptainId: teamBViceCaptain,
          wicketkeeperId: teamBWicketkeeper,
        }
      );
      setCurrentStep(3);
    } else if (currentStep === 3) {
      if (!tossWinner) {
        setErrorMsg('Please select the toss winner.');
        return;
      }
      cricketEngine.recordToss(match.id, tossWinner, tossDecision);
      setCurrentStep(4);
    } else if (currentStep === 4) {
      if (!strikerId || !nonStrikerId || !openingBowlerId) {
        setErrorMsg('Please select Striker, Non-Striker, and Opening Bowler.');
        return;
      }
      if (strikerId === nonStrikerId) {
        setErrorMsg('Striker and Non-Striker cannot be the same player.');
        return;
      }
      try {
        cricketEngine.setOpeners(match.id, strikerId, nonStrikerId, openingBowlerId);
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden my-8 text-white">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-gradient-to-r from-emerald-950/40 via-slate-900 to-slate-900">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                Official Match Protocol
              </span>
              <span className="text-xs text-slate-400">Step {currentStep} of 4</span>
            </div>
            <h2 className="text-xl font-black text-white mt-1 tracking-tight">
              {currentStep === 1 && `${match.teamA.teamName} - Playing XI Selection`}
              {currentStep === 2 && `${match.teamB.teamName} - Playing XI Selection`}
              {currentStep === 3 && 'Toss & Match Decision'}
              {currentStep === 4 && 'Match Opening Setup (Openers & Bowler)'}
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
          {[
            { num: 1, label: `${match.teamA.shortName} XI` },
            { num: 2, label: `${match.teamB.shortName} XI` },
            { num: 3, label: 'Toss' },
            { num: 4, label: 'Start Match' },
          ].map((s) => (
            <div
              key={s.num}
              className={`h-1.5 rounded-full transition-all ${
                currentStep >= s.num ? 'bg-emerald-500' : 'bg-slate-800'
              }`}
            />
          ))}
        </div>

        {/* Content Body */}
        <div className="p-6 max-h-[60vh] overflow-y-auto space-y-6">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* STEP 1: TEAM A SQUAD */}
          {currentStep === 1 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-800/60 border border-slate-700/60">
                <div>
                  <h4 className="font-bold text-white text-sm">Select 11 Players</h4>
                  <p className="text-xs text-slate-400">Only selected Playing XI players will be eligible for live scoring.</p>
                </div>
                <div className={`px-3 py-1 rounded-full text-xs font-bold ${teamAPlayingXI.length === 11 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'}`}>
                  {teamAPlayingXI.length} / 11 Selected
                </div>
              </div>

              {/* Squad List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(match.teamA.squadPlayerIds || []).map((id) => {
                  const p = getPlayer(id);
                  const isSelected = teamAPlayingXI.includes(id);
                  const isEligible = p.status === 'ACTIVE';
                  return (
                    <div
                      key={id}
                      onClick={() => handleTogglePlayer('A', id)}
                      className={`p-3 rounded-xl border flex items-center justify-between transition select-none ${
                        !isEligible
                          ? 'bg-slate-900/50 border-slate-800/80 text-slate-500 opacity-60 cursor-not-allowed'
                          : isSelected
                          ? 'bg-emerald-950/40 border-emerald-500/60 text-white cursor-pointer'
                          : 'bg-slate-800/40 border-slate-800 text-slate-400 hover:border-slate-700 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                            !isEligible
                              ? 'bg-slate-800 text-slate-500'
                              : isSelected
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-slate-700 text-slate-300'
                          }`}
                        >
                          {!isEligible ? '✕' : isSelected ? '✓' : '+'}
                        </div>
                        <div className="truncate">
                          <p className={`font-semibold text-sm truncate ${!isEligible ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                            {p.name}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[11px] text-slate-400">{p.role || 'Player'}</span>
                            {!isEligible && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                                {p.status}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Leadership Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-800">
                <div>
                  <label className="text-xs font-semibold text-slate-300 mb-1 block">Captain (c)</label>
                  <select
                    value={teamACaptain}
                    onChange={(e) => setTeamACaptain(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  >
                    {teamAPlayingXI.map((id) => (
                      <option key={id} value={id}>
                        {getPlayer(id).name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 mb-1 block">Vice Captain (vc)</label>
                  <select
                    value={teamAViceCaptain}
                    onChange={(e) => setTeamAViceCaptain(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  >
                    {teamAPlayingXI.map((id) => (
                      <option key={id} value={id}>
                        {getPlayer(id).name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 mb-1 block">Wicketkeeper (wk)</label>
                  <select
                    value={teamAWicketkeeper}
                    onChange={(e) => setTeamAWicketkeeper(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  >
                    {teamAPlayingXI.map((id) => (
                      <option key={id} value={id}>
                        {getPlayer(id).name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: TEAM B SQUAD */}
          {currentStep === 2 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-800/60 border border-slate-700/60">
                <div>
                  <h4 className="font-bold text-white text-sm">Select 11 Players for {match.teamB.teamName}</h4>
                  <p className="text-xs text-slate-400">Strictly Playing XI members will be allowed to bowl and field.</p>
                </div>
                <div className={`px-3 py-1 rounded-full text-xs font-bold ${teamBPlayingXI.length === 11 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'}`}>
                  {teamBPlayingXI.length} / 11 Selected
                </div>
              </div>

              {/* Squad List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(match.teamB.squadPlayerIds || []).map((id) => {
                  const p = getPlayer(id);
                  const isSelected = teamBPlayingXI.includes(id);
                  const isEligible = p.status === 'ACTIVE';
                  return (
                    <div
                      key={id}
                      onClick={() => handleTogglePlayer('B', id)}
                      className={`p-3 rounded-xl border flex items-center justify-between transition select-none ${
                        !isEligible
                          ? 'bg-slate-900/50 border-slate-800/80 text-slate-500 opacity-60 cursor-not-allowed'
                          : isSelected
                          ? 'bg-emerald-950/30 border-emerald-500/60 text-white cursor-pointer'
                          : 'bg-slate-800/40 border-slate-800 text-slate-400 hover:border-slate-700 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                            !isEligible
                              ? 'bg-slate-800 text-slate-500'
                              : isSelected
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-slate-700 text-slate-300'
                          }`}
                        >
                          {!isEligible ? '✕' : isSelected ? '✓' : '+'}
                        </div>
                        <div className="truncate">
                          <p className={`font-semibold text-sm truncate ${!isEligible ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                            {p.name}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[11px] text-slate-400">{p.role || 'Player'}</span>
                            {!isEligible && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                                {p.status}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Leadership Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-800">
                <div>
                  <label className="text-xs font-semibold text-slate-300 mb-1 block">Captain (c)</label>
                  <select
                    value={teamBCaptain}
                    onChange={(e) => setTeamBCaptain(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  >
                    {teamBPlayingXI.map((id) => (
                      <option key={id} value={id}>
                        {getPlayer(id).name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 mb-1 block">Vice Captain (vc)</label>
                  <select
                    value={teamBViceCaptain}
                    onChange={(e) => setTeamBViceCaptain(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  >
                    {teamBPlayingXI.map((id) => (
                      <option key={id} value={id}>
                        {getPlayer(id).name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 mb-1 block">Wicketkeeper (wk)</label>
                  <select
                    value={teamBWicketkeeper}
                    onChange={(e) => setTeamBWicketkeeper(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  >
                    {teamBPlayingXI.map((id) => (
                      <option key={id} value={id}>
                        {getPlayer(id).name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: TOSS */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/60 text-center">
                <Coins className="w-12 h-12 text-amber-400 mx-auto mb-2 animate-bounce" />
                <h3 className="text-lg font-black text-white">Official Match Toss</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                  Record which team won the coin toss and whether they elected to Bat First or Bowl/Field First.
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
                    { val: 'Field', label: 'Field / Bowl First', desc: 'Chases the target in 2nd innings' },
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

          {/* STEP 4: OPENERS SELECTION */}
          {currentStep === 4 && (
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700">
                <h4 className="font-bold text-emerald-400 text-sm">
                  Batting Team: {battingTeamId === match.teamA.teamId ? match.teamA.teamName : match.teamB.teamName}
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Select the opening pair from the batting team's Playing XI.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1.5">
                    Striker (Facing First Ball) *
                  </label>
                  <select
                    value={strikerId}
                    onChange={(e) => setStrikerId(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                  >
                    {battingPlayingXI.map((id) => (
                      <option key={id} value={id}>
                        {getPlayer(id).name} ({getPlayer(id).role || 'Batter'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1.5">
                    Non-Striker (Runner End) *
                  </label>
                  <select
                    value={nonStrikerId}
                    onChange={(e) => setNonStrikerId(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                  >
                    {battingPlayingXI
                      .filter((id) => id !== strikerId)
                      .map((id) => (
                        <option key={id} value={id}>
                          {getPlayer(id).name} ({getPlayer(id).role || 'Batter'})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800">
                <label className="text-xs font-bold text-slate-300 block mb-1.5">
                  Opening Bowler ({bowlingTeamId === match.teamA.teamId ? match.teamA.teamName : match.teamB.teamName}) *
                </label>
                <select
                  value={openingBowlerId}
                  onChange={(e) => setOpeningBowlerId(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                >
                  {bowlingPlayingXI.map((id) => (
                    <option key={id} value={id}>
                      {getPlayer(id).name} ({getPlayer(id).bowlingStyle || 'Bowler'})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="p-4 border-t border-slate-800 bg-slate-950 flex items-center justify-between">
          {currentStep > 1 ? (
            <button
              onClick={() => setCurrentStep(currentStep - 1)}
              className="px-4 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 text-sm font-semibold transition"
            >
              Back
            </button>
          ) : (
            <div />
          )}

          <button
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
                Continue
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
