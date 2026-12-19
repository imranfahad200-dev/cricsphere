import React, { useState, useEffect } from 'react';
import {
  CricketMatch,
  Tournament,
  TournamentTeam,
  CompetitionStructure,
  UserRole,
} from '../types';
import { cricketEngine } from '../services/cricketEngine';
import { MatchWorkflowModal } from './MatchWorkflowModal';
import { ScorecardView } from './ScorecardView';
import { BroadcastOverlayModal } from './BroadcastOverlayModal';
import {
  Trophy,
  Plus,
  Play,
  Calendar,
  Clock,
  MapPin,
  Users,
  Shield,
  Award,
  ChevronRight,
  TrendingUp,
  Activity,
  CheckCircle,
  Eye,
  Radio,
  FileText,
  Filter,
  Flame,
  Search,
  Sparkles,
  DollarSign,
  Tv,
  Layers,
  GitBranch,
  Sliders,
} from 'lucide-react';
import { TournamentSponsorManager } from './sponsors/TournamentSponsorManager';
import { SponsorAdSlot } from './sponsors/SponsorAdSlot';
import { SponsorRequestModal } from './sponsors/SponsorRequestModal';
import { sponsorshipService } from '../services/sponsorshipService';
import { CustomPoolAndKnockoutBuilder } from './tournament/CustomPoolAndKnockoutBuilder';
import { Back3DButton } from './common/Back3DButton';

interface TournamentHubViewProps {
  currentRole?: UserRole;
  onOpenLiveScoring: (matchId: string) => void;
  onOpenPublicMatch: (matchId: string) => void;
  onBack?: () => void;
}

export const TournamentHubView: React.FC<TournamentHubViewProps> = ({
  currentRole = 'coach',
  onOpenLiveScoring,
  onOpenPublicMatch,
  onBack,
}) => {
  const [activeTab, setActiveTab] = useState<
    'live' | 'fixtures' | 'tournaments' | 'points' | 'pools' | 'leaderboards' | 'sponsors'
  >('live');

  const [matches, setMatches] = useState<CricketMatch[]>(cricketEngine.getMatches());
  const [tournaments, setTournaments] = useState<Tournament[]>(cricketEngine.getTournaments());
  const [teams, setTeams] = useState<TournamentTeam[]>(cricketEngine.getTeams());

  // Selected tournament filter
  const [selectedTournId, setSelectedTournId] = useState<string>(
    tournaments[0]?.id || 'tourn-ifsl-2026'
  );

  // Modals state
  const [activeWorkflowMatch, setActiveWorkflowMatch] = useState<CricketMatch | null>(null);
  const [broadcastMatch, setBroadcastMatch] = useState<CricketMatch | null>(null);
  const [isNewFixtureModalOpen, setIsNewFixtureModalOpen] = useState(false);
  const [isNewTournamentModalOpen, setIsNewTournamentModalOpen] = useState(false);
  const [isNewTeamModalOpen, setIsNewTeamModalOpen] = useState(false);
  const [isSponsorRequestModalOpen, setIsSponsorRequestModalOpen] = useState(false);

  // Fixture form state
  const [fixtureTeamA, setFixtureTeamA] = useState<string>(teams[0]?.id || '');
  const [fixtureTeamB, setFixtureTeamB] = useState<string>(teams[1]?.id || '');
  const [fixtureVenue, setFixtureVenue] = useState('Rawalpindi Cricket Stadium');
  const [fixtureDate, setFixtureDate] = useState(new Date().toISOString().split('T')[0]);
  const [fixtureTime, setFixtureTime] = useState('15:00 PKT');
  const [fixtureOvers, setFixtureOvers] = useState(20);
  const [structureFeedback, setStructureFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleUpdateStructureType = (newType: any) => {
    try {
      const updated = cricketEngine.updateTournamentStructure(selectedTournId, newType as CompetitionStructure);
      if (updated) {
        setTournaments(cricketEngine.getTournaments());
        setStructureFeedback({ type: 'success', text: `Format updated to ${String(newType).toUpperCase()}` });
      }
    } catch (err: any) {
      setStructureFeedback({ type: 'error', text: err.message || 'Failed to update structure' });
    }
  };

  const handleGeneratePoolFixtures = () => {
    try {
      const generated = cricketEngine.generatePoolFixtures(selectedTournId);
      setMatches(cricketEngine.getMatches());
      setStructureFeedback({ type: 'success', text: `Generated ${generated.length} pool match fixtures!` });
    } catch (err: any) {
      setStructureFeedback({ type: 'error', text: err.message || 'Failed to generate pool fixtures' });
    }
  };

  const handleGenerateKnockoutFixtures = () => {
    try {
      const generated = cricketEngine.generateKnockoutBracketFromPools(selectedTournId);
      setMatches(cricketEngine.getMatches());
      setStructureFeedback({ type: 'success', text: `Knockout bracket generated (${generated.length} matches scheduled)!` });
    } catch (err: any) {
      setStructureFeedback({ type: 'error', text: err.message || 'Failed to generate knockout bracket' });
    }
  };

  // Subscribe to cricket engine updates
  useEffect(() => {
    const unsub = cricketEngine.subscribe(() => {
      setMatches(cricketEngine.getMatches());
      setTournaments(cricketEngine.getTournaments());
      setTeams(cricketEngine.getTeams());
    });
    return () => unsub();
  }, []);

  const liveMatches = matches.filter((m) => m.status === 'Live' || m.status === 'Innings Break');
  const upcomingFixtures = matches.filter((m) => m.status === 'Fixture' || m.status === 'Toss');
  const completedMatches = matches.filter((m) => m.status === 'Completed');

  const selectedTournament = tournaments.find((t) => t.id === selectedTournId) || tournaments[0];
  const tournamentTeams = teams.filter((t) => t.tournamentId === selectedTournId);

  // Sorted teams for Points Table
  const sortedPointsTable = [...tournamentTeams].sort((a, b) => {
    if (b.stats.points !== a.stats.points) {
      return b.stats.points - a.stats.points;
    }
    return b.stats.netRunRate - a.stats.netRunRate;
  });

  const handleCreateFixture = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fixtureTeamA || !fixtureTeamB) return;
    if (fixtureTeamA === fixtureTeamB) {
      alert('Team A and Team B must be different teams.');
      return;
    }

    try {
      const match = cricketEngine.createFixture({
        tournamentId: selectedTournId,
        teamAId: fixtureTeamA,
        teamBId: fixtureTeamB,
        venue: fixtureVenue,
        date: fixtureDate,
        time: fixtureTime,
        matchNumber: matches.length + 1,
        format: 'T20',
        totalOvers: fixtureOvers,
        maxOversPerBowler: Math.ceil(fixtureOvers / 5),
        ballType: 'Leather White',
      });
      setIsNewFixtureModalOpen(false);
      setActiveWorkflowMatch(match);
    } catch (err: any) {
      alert(err.message || 'Failed to create fixture');
    }
  };

  return (
    <div className="space-y-5">
      {onBack && (
        <div className="flex items-center">
          <Back3DButton onClick={onBack} label="Back" />
        </div>
      )}
      {/* Header Banner */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-[#09152D] via-[#0F1E3F] to-[#1A1636] border border-amber-400/35 shadow-[0_20px_54px_rgba(2,6,23,0.65)] text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-black uppercase tracking-wider bg-amber-400/15 text-amber-300 border border-amber-400/35 flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 shrink-0 text-amber-300" />
              Tournament &amp; Match Hub
            </span>
            <span className="text-xs font-semibold text-cyan-300/90">• Offline-First Engine</span>
            {/* Official Title Sponsor Badge */}
            <SponsorAdSlot
              placement="tournament_header"
              variant="header_badge"
              tournamentId={selectedTournId}
            />
          </div>
          <h1 className="text-xl sm:text-3xl font-black text-white tracking-tight">
            Tournaments &amp; Official Scoring
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl leading-relaxed">
            Official match fixtures, playing XI enforcement, ball-by-ball scoring, live public broadcast, and tournament standings.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setIsSponsorRequestModalOpen(true)}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-slate-950 font-black text-xs sm:text-sm flex items-center gap-1.5 shadow-lg shadow-amber-400/20 transition whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            + Sponsor Tournament
          </button>
          <button
            onClick={() => setIsNewFixtureModalOpen(true)}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 hover:from-emerald-300 hover:to-teal-200 text-slate-950 font-black text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            + New Fixture
          </button>
          <button
            onClick={() => setIsNewTeamModalOpen(true)}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs sm:text-sm border border-white/20 transition whitespace-nowrap"
          >
            + Register Team
          </button>
        </div>
      </div>

      {/* Main Tournament Banner Ad Slot */}
      <SponsorAdSlot
        placement="tournament_banner"
        variant="banner"
        tournamentId={selectedTournId}
        showFallback={true}
        onOpenRequestModal={() => setIsSponsorRequestModalOpen(true)}
      />

      {/* Main Tabs Navigation */}
      <div className="cs-tab-rail p-1.5 rounded-2xl flex items-center gap-1.5 overflow-x-auto scrollbar-none max-w-full">
        {[
          {
            id: 'live',
            label: 'Live Matches',
            icon: Radio,
            count: liveMatches.length,
            activeClass: 'bg-gradient-to-r from-rose-500 to-orange-400 text-white shadow-lg shadow-rose-500/25',
            badgeClass: 'bg-white/20 text-white',
          },
          {
            id: 'fixtures',
            label: 'Fixtures & Schedule',
            icon: Calendar,
            count: upcomingFixtures.length,
            activeClass: 'bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 shadow-lg shadow-cyan-500/25',
            badgeClass: 'bg-slate-950/20 text-slate-950',
          },
          {
            id: 'tournaments',
            label: 'Teams & Squads',
            icon: Users,
            count: tournamentTeams.length,
            activeClass: 'bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950 shadow-lg shadow-emerald-500/25',
            badgeClass: 'bg-slate-950/20 text-slate-950',
          },
          {
            id: 'points',
            label: 'Points Table',
            icon: Trophy,
            activeClass: 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow-lg shadow-amber-400/25',
            badgeClass: 'bg-slate-950/20 text-slate-950',
          },
          {
            id: 'leaderboards',
            label: 'Leaderboards & Stats',
            icon: TrendingUp,
            activeClass: 'bg-gradient-to-r from-indigo-400 to-cyan-300 text-slate-950 shadow-lg shadow-indigo-500/25',
            badgeClass: 'bg-slate-950/20 text-slate-950',
          },
          {
            id: 'sponsors',
            label: 'Sponsors & Advertising',
            icon: Sparkles,
            count: sponsorshipService.getAllSponsors().length,
            activeClass: 'bg-gradient-to-r from-amber-300 to-orange-400 text-slate-950 shadow-lg shadow-amber-500/25',
            badgeClass: 'bg-slate-950/20 text-slate-950',
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`min-h-[38px] px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition flex items-center gap-2 whitespace-nowrap shrink-0 ${
                isActive
                  ? tab.activeClass
                  : 'text-slate-100/90 hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && tab.count > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-black tabular-nums ${
                    isActive ? tab.badgeClass : 'bg-white/10 text-slate-200'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: LIVE MATCHES */}
      {activeTab === 'live' && (
        <div className="space-y-4">
          {liveMatches.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {liveMatches.map((m) => {
                const currentInnings = m.currentInningsNumber === 1 ? m.innings1 : m.innings2;
                return (
                  <div
                    key={m.id}
                    className="cs-panel p-5 rounded-2xl border border-white/12 hover:border-rose-400/45 transition shadow-lg space-y-4 text-white"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                        <span className="text-xs font-black uppercase tracking-wider text-rose-400">
                          {m.status}
                        </span>
                        <span className="text-xs text-slate-300">• {m.format}</span>
                      </div>
                      <span className="text-xs text-slate-300 font-mono flex items-center gap-1 min-w-0 truncate">
                        <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        <span className="truncate">{m.venue.split(',')[0]}</span>
                      </span>
                    </div>

                    <h3 className="font-bold text-base text-white truncate">{m.matchTitle}</h3>

                    {/* Scores Section */}
                    <div className="p-3.5 sm:p-4 rounded-xl bg-[#050A17]/90 border border-white/12 space-y-2">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-bold text-sm text-slate-100 truncate">{m.teamA.teamName}</span>
                        <span className="font-mono font-bold text-xs sm:text-sm text-white tabular-nums shrink-0">
                          {m.innings1.battingTeamId === m.teamA.teamId
                            ? `${m.innings1.totalRuns}/${m.innings1.wickets} (${m.innings1.oversBowled} ov)`
                            : m.innings2
                            ? `${m.innings2.totalRuns}/${m.innings2.wickets} (${m.innings2.oversBowled} ov)`
                            : 'Yet to bat'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-bold text-sm text-slate-100 truncate">{m.teamB.teamName}</span>
                        <span className="font-mono font-bold text-xs sm:text-sm text-white tabular-nums shrink-0">
                          {m.innings1.battingTeamId === m.teamB.teamId
                            ? `${m.innings1.totalRuns}/${m.innings1.wickets} (${m.innings1.oversBowled} ov)`
                            : m.innings2
                            ? `${m.innings2.totalRuns}/${m.innings2.wickets} (${m.innings2.oversBowled} ov)`
                            : 'Yet to bat'}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-emerald-300 font-semibold">{m.statusNote}</p>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                      <button
                        onClick={() => onOpenLiveScoring(m.id)}
                        className="flex-1 min-w-[150px] min-h-[38px] py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 hover:from-emerald-300 hover:to-teal-200 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 transition whitespace-nowrap shadow"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Official Scorer Console
                      </button>
                      <button
                        onClick={() => setBroadcastMatch(m)}
                        className="min-h-[38px] py-2 px-3 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-200 font-bold text-xs flex items-center gap-1.5 border border-indigo-400/40 transition whitespace-nowrap"
                        title="Broadcast & Stream Overlay (OBS / Prism)"
                      >
                        <Tv className="w-3.5 h-3.5 text-indigo-300" />
                        <span className="hidden sm:inline">Overlay</span>
                      </button>
                      <button
                        onClick={() => onOpenPublicMatch(m.id)}
                        className="min-h-[38px] py-2 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-slate-100 font-bold text-xs flex items-center gap-1.5 border border-white/15 transition whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5 text-cyan-300" />
                        Public View
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="cs-panel p-12 text-center border border-white/12 rounded-2xl">
              <Radio className="w-12 h-12 text-slate-500 mx-auto mb-3" />
              <h3 className="text-base font-bold text-white">No Matches Currently Live</h3>
              <p className="text-xs text-slate-300 mt-1 max-w-sm mx-auto">
                Schedule a new fixture or select an upcoming match to initiate the Playing XI and toss protocol.
              </p>
              <button
                onClick={() => setIsNewFixtureModalOpen(true)}
                className="mt-4 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950 font-black text-xs inline-flex items-center gap-1.5 shadow"
              >
                <Plus className="w-4 h-4" />
                Schedule Match Fixture
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: FIXTURES & SCHEDULE */}
      {activeTab === 'fixtures' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">Upcoming Matches & Fixtures</h3>
            <span className="text-xs text-slate-400">{upcomingFixtures.length} matches scheduled</span>
          </div>

          {/* Fixtures Ad Strip */}
          <SponsorAdSlot
            placement="fixtures"
            variant="compact_strip"
            tournamentId={selectedTournId}
          />

          <div className="space-y-3">
            {upcomingFixtures.map((m) => (
              <div
                key={m.id}
                className="cs-panel p-4 rounded-2xl border border-white/12 hover:border-cyan-400/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-white transition"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-cyan-500/15 text-cyan-300 border border-cyan-400/30">
                      Match #{m.matchNumber} • {m.format}
                    </span>
                    <span className="text-xs text-slate-300 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-cyan-400" />
                      {m.date} at {m.time}
                    </span>
                  </div>
                  <h4 className="text-lg font-bold text-white">{m.matchTitle}</h4>
                  <p className="text-xs text-slate-300 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                    {m.venue}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setBroadcastMatch(m)}
                    className="px-3 py-2 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-200 font-bold text-xs flex items-center gap-1.5 border border-indigo-400/40 transition"
                    title="Live Broadcast & Stream Overlay (OBS / Prism)"
                  >
                    <Tv className="w-3.5 h-3.5 text-indigo-300" />
                    <span className="hidden sm:inline">Overlay</span>
                  </button>
                  <button
                    onClick={() => {
                      if (m.status === 'Live' || m.workflowStep === 'innings1_live' || m.workflowStep === 'innings2_live') {
                        onOpenLiveScoring(m.id);
                      } else {
                        setActiveWorkflowMatch(m);
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 hover:from-emerald-300 hover:to-teal-200 text-slate-950 font-black text-xs flex items-center gap-1.5 transition shadow"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    {!m.teamA.isConfirmed ? 'Select Squads & XI' : !m.toss ? 'Conduct Toss' : 'Start Scoring'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Past Results */}
          <div className="pt-6 border-t border-white/10">
            <h3 className="text-base font-bold text-white mb-4">Completed Results</h3>
            {completedMatches.length > 0 ? (
              <div className="space-y-3">
                {completedMatches.map((m) => (
                  <div
                    key={m.id}
                    className="cs-panel p-4 rounded-2xl border border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-white"
                  >
                    <div>
                      <span className="text-xs text-slate-300">Match #{m.matchNumber} Result</span>
                      <h4 className="text-base font-bold text-white">{m.matchTitle}</h4>
                      <p className="text-xs text-emerald-300 font-semibold mt-0.5">
                        {m.result?.summaryText || m.statusNote}
                      </p>
                    </div>

                    <button
                      onClick={() => onOpenPublicMatch(m.id)}
                      className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-100 font-bold text-xs border border-white/15 self-start sm:self-center transition"
                    >
                      View Full Scorecard
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">No past completed matches found.</p>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: TEAMS & SQUADS */}
      {activeTab === 'tournaments' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">Registered Teams &amp; Squads</h3>
            <button
              onClick={() => setIsNewTeamModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white border border-white/15"
            >
              + Register New Team
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tournamentTeams.map((team) => (
              <div
                key={team.id}
                className="cs-panel p-5 rounded-2xl border border-white/12 space-y-3 text-white"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#050A17] border border-white/15 flex-shrink-0">
                    <img src={team.logo} alt={team.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                      {team.shortName}
                    </span>
                    <h4 className="text-base font-bold text-white">{team.name}</h4>
                    <p className="text-xs text-slate-300">{team.clubName}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-white/10">
                  <div>
                    <span className="text-slate-400">Coach:</span>
                    <p className="font-semibold text-slate-200">{team.coachName}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Manager:</span>
                    <p className="font-semibold text-slate-200">{team.managerName}</p>
                  </div>
                </div>

                <div className="pt-2 border-t border-white/10">
                  <span className="text-xs text-slate-300 block mb-1">
                    Squad ({team.squadPlayerIds.length} players):
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {team.squadPlayerIds.slice(0, 8).map((pid) => (
                      <span
                        key={pid}
                        className="px-2 py-0.5 rounded bg-[#050A17]/90 text-[11px] text-slate-200 border border-white/10"
                      >
                        {pid.replace(/^(ply|rwp|lqe|ijs)-/, 'Player ')}
                      </span>
                    ))}
                    {team.squadPlayerIds.length > 8 && (
                      <span className="px-2 py-0.5 rounded bg-[#050A17]/90 text-[11px] text-slate-300 border border-white/10">
                        +{team.squadPlayerIds.length - 8} more
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: POINTS TABLE */}
      {activeTab === 'points' && (
        <div className="space-y-4">
          <SponsorAdSlot
            placement="points_table"
            variant="compact_strip"
            tournamentId={selectedTournId}
          />
          <div className="cs-panel border border-white/12 rounded-2xl overflow-hidden shadow-lg">
            <div className="p-4 border-b border-white/10 flex items-center justify-between bg-[#050A17]/60">
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider text-white">
                  {selectedTournament?.name || 'Tournament Standings'}
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">Win: 2 pts | Tie/NR: 1 pt | Loss: 0 pts</p>
              </div>
            </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm text-white tabular-nums">
              <thead>
                <tr className="border-b border-white/10 text-[11px] font-bold uppercase tracking-wider text-slate-200 bg-[#050A17]">
                  <th className="py-3 px-4">Pos</th>
                  <th className="py-3 px-4">Team</th>
                  <th className="py-3 px-3 text-center">P</th>
                  <th className="py-3 px-3 text-center">W</th>
                  <th className="py-3 px-3 text-center">L</th>
                  <th className="py-3 px-3 text-center">T</th>
                  <th className="py-3 px-3 text-center">NR</th>
                  <th className="py-3 px-4 text-center font-bold text-amber-300">Pts</th>
                  <th className="py-3 px-4 text-right">NRR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {sortedPointsTable.map((team, idx) => (
                  <tr key={team.id} className="hover:bg-white/5 transition">
                    <td className="py-3 px-4 font-bold text-slate-300">{idx + 1}</td>
                    <td className="py-3 px-4 font-bold whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <div className="w-6 h-6 rounded-md overflow-hidden bg-[#050A17] border border-white/15 flex-shrink-0">
                          <img src={team.logo} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        </div>
                        <span>{team.name}</span>
                        <span className="text-xs text-slate-400 font-normal">({team.shortName})</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-center text-slate-200">{team.stats.matchesPlayed}</td>
                    <td className="py-3 px-3 text-center font-bold text-emerald-300">{team.stats.matchesWon}</td>
                    <td className="py-3 px-3 text-center text-rose-300">{team.stats.matchesLost}</td>
                    <td className="py-3 px-3 text-center text-slate-300">{team.stats.matchesTied}</td>
                    <td className="py-3 px-3 text-center text-slate-300">{team.stats.noResult}</td>
                    <td className="py-3 px-4 text-center font-black text-amber-300 bg-amber-400/10">
                      {team.stats.points}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-cyan-200">
                      {team.stats.netRunRate > 0 ? `+${team.stats.netRunRate.toFixed(3)}` : team.stats.netRunRate.toFixed(3)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        </div>
      )}

      {/* TAB: POOLS & KNOCKOUT BRACKETS (OFFICIALLY MOVED TO REGISTERED BOARD DASHBOARD) */}
      {(activeTab as string) === 'pools' && (
        <div className="p-8 text-center bg-slate-900 border border-slate-800 rounded-3xl space-y-4">
          <Layers className="w-12 h-12 text-emerald-400 mx-auto" />
          <h3 className="text-lg font-black text-white">
            Pools & Groups Managed at Cricket Board Level
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Tournament and League Pool management has been officially relocated to the{' '}
            <strong className="text-white">Registered Board Dashboard</strong>. Please open your
            Cricket Board dashboard to manage pools, display order, and board-specific team allocations.
          </p>
          <div className="pt-2">
            <button
              onClick={() => setActiveTab('tournaments')}
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl shadow"
            >
              View Tournaments & Squads
            </button>
          </div>
        </div>
      )}

      {/* TAB 5: LEADERBOARDS & STATS */}
      {activeTab === 'leaderboards' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Top Run Scorers */}
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 text-white">
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
              <Award className="w-4 h-4" />
              Tournament Leading Run Scorers
            </h4>
            <div className="space-y-2">
              {[
                { name: 'Zeeshan Malik (IFCC)', runs: 148, hs: 58, avg: 74.0, sr: 154.2 },
                { name: 'Babar Abbasi (RCC)', runs: 124, hs: 54, avg: 41.3, sr: 139.5 },
                { name: 'Bilal Tariq (IFCC)', runs: 96, hs: 42, avg: 48.0, sr: 145.0 },
                { name: 'Kamran Ali (RCC)', runs: 88, hs: 45, avg: 29.3, sr: 148.0 },
              ].map((p, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-slate-800/40 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-slate-700 flex items-center justify-center font-bold text-[10px]">
                      {i + 1}
                    </span>
                    <div>
                      <p className="font-bold text-white">{p.name}</p>
                      <p className="text-[10px] text-slate-400">HS: {p.hs} | Avg: {p.avg} | SR: {p.sr}</p>
                    </div>
                  </div>
                  <span className="text-base font-black text-emerald-400">{p.runs} runs</span>
                </div>
              ))}
            </div>
          </div>

          {/* Top Wicket Takers */}
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 text-white">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
              <Activity className="w-4 h-4" />
              Tournament Leading Wicket Takers
            </h4>
            <div className="space-y-2">
              {[
                { name: 'Hamza Rashid (IFCC)', wkts: 7, bbi: '3/18', econ: 6.8 },
                { name: 'Usman Afridi (RCC)', wkts: 6, bbi: '3/22', econ: 7.2 },
                { name: 'Arham Sohail (IFCC)', wkts: 5, bbi: '2/15', econ: 6.5 },
                { name: 'Kamran Ali (RCC)', wkts: 4, bbi: '2/28', econ: 7.8 },
              ].map((p, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-slate-800/40 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-slate-700 flex items-center justify-center font-bold text-[10px]">
                      {i + 1}
                    </span>
                    <div>
                      <p className="font-bold text-white">{p.name}</p>
                      <p className="text-[10px] text-slate-400">BBI: {p.bbi} | Econ: {p.econ}</p>
                    </div>
                  </div>
                  <span className="text-base font-black text-amber-400">{p.wkts} wickets</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: SPONSORS & ADVERTISING MANAGEMENT */}
      {activeTab === 'sponsors' && (
        <div className="space-y-6">
          <TournamentSponsorManager
            tournamentId={selectedTournId}
            tournamentName={selectedTournament?.name || 'Tournament'}
          />
        </div>
      )}

      {/* MATCH WORKFLOW MODAL */}
      {activeWorkflowMatch && (
        <MatchWorkflowModal
          match={activeWorkflowMatch}
          isOpen={!!activeWorkflowMatch}
          onClose={() => setActiveWorkflowMatch(null)}
          onWorkflowComplete={(updatedMatch) => {
            setActiveWorkflowMatch(null);
            onOpenLiveScoring(updatedMatch.id);
          }}
          currentRole={currentRole}
        />
      )}

      {/* NEW FIXTURE MODAL */}
      {isNewFixtureModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl p-6 text-white shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-white">Create New Match Fixture</h3>

            <form onSubmit={handleCreateFixture} className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Team A *</label>
                <select
                  value={fixtureTeamA}
                  onChange={(e) => setFixtureTeamA(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                >
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.shortName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Team B *</label>
                <select
                  value={fixtureTeamB}
                  onChange={(e) => setFixtureTeamB(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                >
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.shortName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Venue *</label>
                <input
                  type="text"
                  value={fixtureVenue}
                  onChange={(e) => setFixtureVenue(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Date *</label>
                  <input
                    type="date"
                    value={fixtureDate}
                    onChange={(e) => setFixtureDate(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Time *</label>
                  <input
                    type="text"
                    value={fixtureTime}
                    onChange={(e) => setFixtureTime(e.target.value)}
                    placeholder="15:00 PKT"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Overs Per Innings</label>
                <select
                  value={fixtureOvers}
                  onChange={(e) => setFixtureOvers(parseInt(e.target.value, 10))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value={5}>5 Overs (Blitz)</option>
                  <option value={10}>10 Overs (T10)</option>
                  <option value={15}>15 Overs</option>
                  <option value={20}>20 Overs (Standard T20)</option>
                  <option value={30}>30 Overs</option>
                  <option value={50}>50 Overs (One Day)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsNewFixtureModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20"
                >
                  Save Fixture & Setup XI
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SPONSOR REQUEST MODAL */}
      <SponsorRequestModal
        isOpen={isSponsorRequestModalOpen}
        onClose={() => setIsSponsorRequestModalOpen(false)}
        tournamentId={selectedTournId}
        tournamentName={selectedTournament?.name || 'CRICSPHERE Cricket League'}
      />

      {/* BROADCAST OVERLAY MODAL */}
      {broadcastMatch && (
        <BroadcastOverlayModal
          match={broadcastMatch}
          isOpen={!!broadcastMatch}
          onClose={() => setBroadcastMatch(null)}
          onOverlayUpdated={(updated) => {
            setBroadcastMatch((prev) => (prev ? { ...prev, broadcastOverlay: updated } : null));
            setMatches(cricketEngine.getMatches());
          }}
        />
      )}
    </div>
  );
};
