import React, { useState } from 'react';
import {
  Player,
  PlayerGroup,
  PrimaryRole,
  BattingStyle,
  BowlingStyle,
  AcademyState,
  UserRole,
  SmartTarget,
  BowlingCorrectionPlan,
  BattingAssessment,
  BowlingAssessment,
  FieldingAssessment,
  FitnessRecord,
  MatchRecord,
  MediaItem,
} from '../types';
import { db } from '../services/db';
import { cricketEngine } from '../services/cricketEngine';
import { boardService } from '../services/boardService';
import { authService } from '../services/authService';
import { isAppAdmin } from '../utils/rbac';
import { formatLocationPayload, getPlayerLocationLabel, getPlayerMapUrl } from '../utils/locationUtils';
import { Back3DButton } from './common/Back3DButton';
import { PlayerAvatar } from './common/PlayerAvatar';
import { PlayerLocationField, PlayerLocationValue } from './common/PlayerLocationField';
import {
  ArrowLeft,
  Award,
  Activity,
  Target,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  TrendingUp,
  Plus,
  Printer,
  Sparkles,
  Phone,
  Video,
  FileText,
  Sliders,
  Shield,
  Trash2,
  Edit,
  X,
  Trophy,
  Camera,
  MapPin,
  ExternalLink,
} from 'lucide-react';
import { UniversalImageUploader } from './common/UniversalImageUploader';

interface PlayerDetailViewProps {
  player: Player;
  state: AcademyState;
  currentRole: UserRole;
  canManagePlayers?: boolean;
  onBack: () => void;
  onOpenAiCoachForPlayer: (player: Player) => void;
  onOpenBattingAssessment: (playerId: string) => void;
  onOpenBowlingAssessment: (playerId: string) => void;
  onOpenAddTarget: (playerId: string) => void;
  onOpenAddBowlingPlan: (playerId: string) => void;
  onOpenAddFitness: (playerId: string) => void;
  onOpenAddMatch: (playerId: string) => void;
  onOpenAddMedia: (playerId: string) => void;
  onPrintReport: (playerId: string) => void;
}

type TabType =
  | 'overview'
  | 'batting'
  | 'bowling'
  | 'fielding_wk'
  | 'fitness'
  | 'targets'
  | 'matches'
  | 'media'
  | 'attendance';

// Safe number formatting helper: prevents toFixed crashes on strings or NaN
const safeFixed = (val: any, digits: number = 1): string => {
  const num = typeof val === 'number' ? val : parseFloat(val);
  return isNaN(num) ? (0).toFixed(digits) : num.toFixed(digits);
};

export const PlayerDetailView: React.FC<PlayerDetailViewProps> = ({
  player,
  state,
  currentRole: _currentRole,
  canManagePlayers = false,
  onBack,
  onOpenAiCoachForPlayer,
  onOpenBattingAssessment,
  onOpenBowlingAssessment,
  onOpenAddTarget,
  onOpenAddBowlingPlan,
  onOpenAddFitness,
  onOpenAddMatch,
  onOpenAddMedia,
  onPrintReport,
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);

  const currentUser = authService.getUser();
  const isAdminAuthorized = Boolean(canManagePlayers) && isAppAdmin(currentUser);

  const persistPlayerUpdates = (updates: Partial<Player>) => {
    if (!isAdminAuthorized || !currentUser) {
      throw new Error('Only App Administrators can update player profiles or photos.');
    }
    const existingBoardPlayer = boardService.getAllPlayers().find((p) => p.id === player.id);

    if (existingBoardPlayer) {
      boardService.updatePlayer(player.id, updates, currentUser);
    } else {
      db.updatePlayer(player.id, updates);
    }
  };

  // Safe evaluation calculation: falls back to player's ratings if db score is 0
  const evaluation = (() => {
    const raw = db.calculatePlayer100PointScore(player.id);
    if (raw && raw.totalScore > 0) return raw;

    const baseRating = player.overallRating || 82;
    const battingR = player.battingRating || baseRating;
    const bowlingR = player.bowlingRating || 70;
    const fitnessR = player.fitnessRating || baseRating;
    const matchR = player.matchRating || baseRating;
    const fieldingR = player.fieldingRating || 80;
    const mentalR = player.mentalRating || 80;
    const attendanceR = player.attendanceRating || 90;

    const weights = state.evaluationWeights || {
      attendance: 15,
      warmupFitness: 15,
      matchPerformance: 30,
      fieldingAttitude: 15,
      disciplineConduct: 15,
      academyResponsibilities: 10,
    };

    const attendanceScore = Math.round(((attendanceR / 100) * weights.attendance) * 10) / 10;
    const fitnessScore = Math.round(((fitnessR / 100) * weights.warmupFitness) * 10) / 10;
    const matchScore = Math.round(((matchR / 100) * weights.matchPerformance) * 10) / 10;
    const fieldingScore = Math.round(((fieldingR / 100) * weights.fieldingAttitude) * 10) / 10;
    const disciplineScore = Math.round(((mentalR / 100) * weights.disciplineConduct) * 10) / 10;
    const academyScore = Math.round(((baseRating / 100) * weights.academyResponsibilities) * 10) / 10;

    const totalScore = Math.round(attendanceScore + fitnessScore + matchScore + fieldingScore + disciplineScore + academyScore);

    return {
      totalScore,
      breakdown: {
        attendance: { score: attendanceScore, weight: weights.attendance, actualPercentage: attendanceR },
        warmupFitness: { score: fitnessScore, weight: weights.warmupFitness, actualRating: fitnessR },
        matchPerformance: { score: matchScore, weight: weights.matchPerformance, actualRating: matchR },
        fieldingAttitude: { score: fieldingScore, weight: weights.fieldingAttitude, actualRating: fieldingR },
        disciplineConduct: { score: disciplineScore, weight: weights.disciplineConduct, actualRating: mentalR },
        academyResponsibilities: { score: academyScore, weight: weights.academyResponsibilities, actualRating: baseRating },
      },
      level: (totalScore >= 90 ? 'Elite' : totalScore >= 80 ? 'Performance' : totalScore >= 70 ? 'Development' : 'Beginner') as 'Elite' | 'Performance' | 'Development' | 'Beginner',
    };
  })();

  const playerTargets = (state.targets || []).filter((t) => t.playerId === player.id);
  const playerPlans = (state.bowlingPlans || []).filter((p) => p.playerId === player.id);
  const playerBattingAssessments = (state.battingAssessments || []).filter((b) => b.playerId === player.id);
  const playerBowlingAssessments = (state.bowlingAssessments || []).filter((b) => b.playerId === player.id);
  const playerFieldingAssessments = (state.fieldingAssessments || []).filter((f) => f.playerId === player.id);
  const playerWkAssessments = (state.wicketkeepingAssessments || []).filter((w) => w.playerId === player.id);
  const playerFitness = (state.fitnessRecords || []).filter((f) => f.playerId === player.id);
  const playerMatches = (state.matches || []).filter((m) => m.playerId === player.id);
  const playerMedia = (state.media || []).filter((m) => m.playerId === player.id);

  // Sessions where player participated
  const playerSessions = (state.sessions || []).filter((s) => (s.records || []).some((r) => r.playerId === player.id));

  // Resolved Career Stats from engine or player record
  const engineCareer = cricketEngine.getPlayerCareerStats(player.id);
  const careerBatting = player.careerStats?.batting || engineCareer?.batting || {
    matches: 0,
    innings: 0,
    runs: 0,
    balls: 0,
    average: 0,
    strikeRate: 0,
    highestScore: '0',
    fifties: 0,
    hundreds: 0,
    fours: 0,
    sixes: 0,
  };
  const careerBowling = player.careerStats?.bowling || engineCareer?.bowling || {
    matches: 0,
    innings: 0,
    overs: '0.0',
    wickets: 0,
    runsConceded: 0,
    economy: 0,
    average: 0,
    bestBowling: '0/0',
  };
  const careerFielding = player.careerStats?.fielding || engineCareer?.fielding || {
    catches: 0,
    runOuts: 0,
    stumpings: 0,
  };

  const tournMatches = cricketEngine.getMatchesForPlayer(player.id);
  const totalMatchesCount = Math.max(
    playerMatches.length,
    tournMatches.length,
    careerBatting.matches || 0,
    careerBowling.matches || 0
  );

  const playerTeam = player.teamId ? boardService.getTeamById(player.teamId) : undefined;
  const playerBoard = player.boardId ? boardService.getBoardById(player.boardId) : undefined;

  // Auto calculate BMI
  const heightM = (player.heightCm || 178) / 100;
  const bmi = heightM > 0 ? ((player.weightKg || 72) / (heightM * heightM)).toFixed(1) : '22.0';

  const tabs: { id: TabType; label: string; count?: number }[] = [
    { id: 'overview', label: 'Overview & Stats' },
    { id: 'matches', label: 'Career Stats & Matches', count: totalMatchesCount },
    { id: 'batting', label: 'Batting Assessments', count: playerBattingAssessments.length },
    { id: 'bowling', label: 'Bowling & Flaws', count: playerPlans.length },
    { id: 'fielding_wk', label: 'Fielding & WK' },
    { id: 'fitness', label: 'Fitness & Tests', count: playerFitness.length },
    { id: 'targets', label: 'SMART Targets', count: playerTargets.filter((t) => t.status !== 'Completed').length },
    { id: 'media', label: 'Video Analysis', count: playerMedia.length },
    { id: 'attendance', label: 'Attendance' },
  ];

  return (
    <div className="space-y-4 pb-4 px-3 pt-3 max-w-5xl mx-auto">
      {/* Top navigation row */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <Back3DButton onClick={onBack} label="Back" />

        <div className="flex items-center gap-2">
          <button
            onClick={() => onPrintReport(player.id)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-300 hover:text-emerald-400 hover:border-emerald-800 transition"
            title="Export / Print Player Development Dossier"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export Report</span>
          </button>

          {isAdminAuthorized ? (
            <>
              <button
                onClick={() => setIsEditModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-cyan-800/60 text-xs font-semibold text-cyan-300 hover:bg-cyan-950/40 hover:text-white transition"
                title="Edit Player Profile"
              >
                <Edit className="w-3.5 h-3.5 text-cyan-400" />
                <span className="hidden sm:inline">Edit Profile</span>
              </button>

              <button
                onClick={() => setIsDeleteConfirmOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-rose-900/60 text-xs font-semibold text-rose-400 hover:bg-rose-950/40 hover:text-rose-200 transition"
                title="Delete Player"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                <span className="hidden sm:inline">Delete</span>
              </button>

              <button
                onClick={() => onOpenAiCoachForPlayer(player)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-bold shadow-md shadow-emerald-950 transition active:scale-95"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
                <span>AI Diagnosis</span>
              </button>
            </>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] font-semibold text-slate-400">
              <Shield className="w-3.5 h-3.5 text-slate-500" />
              <span>Read-Only</span>
            </span>
          )}
        </div>
      </div>

      {/* Main Profile Header Card */}
      <div className="bg-gradient-to-br from-emerald-950/90 via-slate-900 to-slate-950 p-4 rounded-3xl border border-emerald-500/30 shadow-2xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 relative z-10">
          <div className="relative shrink-0">
            <PlayerAvatar
              src={player.photoUrl}
              name={player.name}
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border-2 border-amber-400 shadow-xl"
              textClassName="text-2xl sm:text-3xl"
            />
            {isAdminAuthorized && (
              <button
                type="button"
                onClick={() => setIsPhotoModalOpen(true)}
                className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-2 border-slate-950 shadow-lg flex items-center justify-center transition active:scale-95"
                title={player.photoUrl ? 'Update Player Photo (App Admin Only)' : 'Add Player Photo (App Admin Only)'}
                aria-label={player.photoUrl ? 'Update Player Photo' : 'Add Player Photo'}
              >
                <Camera className="w-4 h-4" />
              </button>
            )}
            <span className="absolute -bottom-2 -right-2 px-2 py-0.5 rounded-full bg-slate-950 text-[10px] font-bold text-amber-400 border border-amber-500/40">
              {player.group || 'Performance'}
            </span>
          </div>

          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-black text-white tracking-tight">{player.name}</h1>
              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
                ID: {player.id}
              </span>
              {player.registrationNumber && (
                <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 font-mono font-bold border border-cyan-800">
                  Reg: {player.registrationNumber}
                </span>
              )}
              {player.status && (
                <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${
                  player.status === 'ACTIVE'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                }`}>
                  {player.status}
                </span>
              )}
            </div>

            <p className="text-xs text-emerald-300 font-semibold">
              {player.primaryRole || 'Cricket Player'} {player.secondaryRole ? `• ${player.secondaryRole}` : ''}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1 text-[11px] text-slate-300 pt-1">
              <div><span className="text-slate-500">Batting:</span> {player.battingStyle || 'Right-hand bat'}</div>
              <div><span className="text-slate-500">Bowling:</span> {player.bowlingStyle || 'Right-arm medium'}</div>
              <div><span className="text-slate-500">Age:</span> {player.age || 22} yrs {player.dob ? `(DOB: ${player.dob})` : ''}</div>
              <div><span className="text-slate-500">Physical:</span> {player.heightCm || 178}cm / {player.weightKg || 72}kg (BMI {bmi})</div>
            </div>

            <div className="flex items-center gap-2.5 text-[11px] text-slate-400 pt-1 flex-wrap">
              {playerTeam && (
                <span className="font-semibold text-emerald-400 flex items-center gap-1">
                  <Shield className="w-3 h-3 text-emerald-400" /> Club: {playerTeam.name}
                </span>
              )}
              {playerBoard && (
                <>
                  <span>•</span>
                  <span className="text-slate-300 font-medium">Board: {playerBoard.name}</span>
                </>
              )}
              {canManagePlayers && player.phone && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Phone className="w-3 h-3 text-emerald-400" /> {player.phone}
                  </span>
                </>
              )}
              {player.guardianName && (
                <>
                  <span>•</span>
                  <span>Guardian: {player.guardianName}</span>
                </>
              )}
            </div>

            {(() => {
              const locLabel = getPlayerLocationLabel(player);
              const mapUrl = getPlayerMapUrl(player);
              if (!mapUrl) return null;
              return (
                <div className="pt-1.5 flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-200 bg-slate-950/75 border border-slate-800 px-2.5 py-1 rounded-xl">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate max-w-[240px]">{locLabel || 'Pinned Location'}</span>
                  </span>
                  <a
                    href={mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-cyan-200 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 px-2.5 py-1 rounded-xl transition"
                  >
                    <span>Open in Google Maps</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                </div>
              );
            })()}
          </div>

          {/* Development Score Badge */}
          <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-800 text-center sm:text-right min-w-[120px] self-stretch sm:self-auto flex flex-col justify-center">
            <div className="text-3xl font-black text-amber-400 tracking-tight leading-none">
              {player.overallRating || evaluation.totalScore || 82}
            </div>
            <div className="text-[10px] uppercase tracking-wider font-bold text-slate-400 mt-1">
              Rating / 100
            </div>
            <div className={`mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full inline-block ${
              evaluation.level === 'Elite' ? 'bg-amber-400/20 text-amber-300' :
              evaluation.level === 'Performance' ? 'bg-emerald-400/20 text-emerald-300' :
              'bg-blue-400/20 text-blue-300'
            }`}>
              {evaluation.level} Level
            </div>
            {player.previousRating && (
              <div className="text-[10px] text-emerald-400 flex items-center justify-center sm:justify-end gap-0.5 mt-1">
                <TrendingUp className="w-3 h-3" />
                <span>+{player.overallRating - player.previousRating} pts progress</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs Navigation Bar (Horizontally scrollable on mobile) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none border-b border-slate-800 text-xs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-2 rounded-xl whitespace-nowrap font-bold text-xs transition flex items-center gap-1.5 ${
              activeTab === tab.id
                ? 'bg-emerald-500 text-slate-950 shadow-md'
                : 'bg-slate-900/60 text-slate-400 border border-slate-800 hover:text-white'
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && tab.count > 0 && (
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                activeTab === tab.id ? 'bg-slate-950 text-emerald-300' : 'bg-slate-800 text-slate-300'
              }`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB 1: 100-POINT DEVELOPMENT & OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          {/* Official Cricket Career Statistics Card */}
          <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border border-emerald-500/40 rounded-2xl p-4 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold border border-amber-500/30">
                  <Trophy className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
                    Official Career Statistics
                  </h3>
                  <p className="text-[10px] text-emerald-400 font-medium">
                    Verified Match Performance Ledger
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="px-2.5 py-1 rounded-xl bg-emerald-950/80 text-emerald-300 border border-emerald-700/60 text-[10px] font-black">
                  {careerBatting.matches || careerBowling.matches || totalMatchesCount || 0} Matches
                </span>
                <span className="px-2.5 py-1 rounded-xl bg-slate-950 text-slate-300 border border-slate-800 text-[10px] font-bold">
                  {careerBatting.innings || 0} Innings
                </span>
              </div>
            </div>

            {/* Batting Ledger */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold text-emerald-400 uppercase tracking-wider">
                  Batting Career
                </span>
                <span className="text-[10px] text-slate-400">
                  {player.battingStyle || 'Right-hand bat'}
                </span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
                  <div className="text-[9px] uppercase font-bold text-slate-400">Total Runs</div>
                  <div className="text-lg font-black text-white">{careerBatting.runs ?? 0}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
                  <div className="text-[9px] uppercase font-bold text-slate-400">Average</div>
                  <div className="text-lg font-black text-emerald-400">{safeFixed(careerBatting.average, 1)}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
                  <div className="text-[9px] uppercase font-bold text-slate-400">Strike Rate</div>
                  <div className="text-lg font-black text-cyan-400">{safeFixed(careerBatting.strikeRate, 1)}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
                  <div className="text-[9px] uppercase font-bold text-slate-400">Highest Score</div>
                  <div className="text-lg font-black text-amber-400">{careerBatting.highestScore ?? '0'}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
                  <div className="text-[9px] uppercase font-bold text-slate-400">50s / 100s</div>
                  <div className="text-lg font-black text-white">{careerBatting.fifties ?? 0} / {careerBatting.hundreds ?? 0}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
                  <div className="text-[9px] uppercase font-bold text-slate-400">4s / 6s</div>
                  <div className="text-lg font-black text-white">{careerBatting.fours ?? 0} / {careerBatting.sixes ?? 0}</div>
                </div>
              </div>
            </div>

            {/* Bowling Ledger */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold text-sky-400 uppercase tracking-wider">
                  Bowling Career
                </span>
                <span className="text-[10px] text-slate-400">
                  {player.bowlingStyle || 'Right-arm medium'}
                </span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
                  <div className="text-[9px] uppercase font-bold text-slate-400">Wickets</div>
                  <div className="text-lg font-black text-sky-400">{careerBowling.wickets ?? 0}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
                  <div className="text-[9px] uppercase font-bold text-slate-400">Overs</div>
                  <div className="text-lg font-black text-white">{careerBowling.overs ?? '0.0'}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
                  <div className="text-[9px] uppercase font-bold text-slate-400">Economy</div>
                  <div className="text-lg font-black text-white">{safeFixed(careerBowling.economy, 2)}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
                  <div className="text-[9px] uppercase font-bold text-slate-400">Average</div>
                  <div className="text-lg font-black text-white">{safeFixed(careerBowling.average, 1)}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
                  <div className="text-[9px] uppercase font-bold text-slate-400">Best Bowling</div>
                  <div className="text-lg font-black text-amber-400">{careerBowling.bestBowling || '0/0'}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
                  <div className="text-[9px] uppercase font-bold text-slate-400">Catches</div>
                  <div className="text-lg font-black text-white">{careerFielding.catches ?? 0}</div>
                </div>
              </div>
            </div>
          </div>

          {/* 100-Point Formula Card */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-400" />
                  Official 100-Point Evaluation System
                </h3>
                <p className="text-[11px] text-slate-400">CRICSPHERE High-Performance Standardized Matrix</p>
              </div>
              <div className="text-right">
                <span className="text-lg font-black text-white">{evaluation.totalScore}</span>
                <span className="text-xs text-slate-400 font-bold"> / 100</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                { label: 'Attendance & Punctuality', weight: evaluation.breakdown.attendance.weight, score: evaluation.breakdown.attendance.score, detail: `${evaluation.breakdown.attendance.actualPercentage}% attended` },
                { label: 'Warm-up & Fitness', weight: evaluation.breakdown.warmupFitness.weight, score: evaluation.breakdown.warmupFitness.score, detail: `Score: ${evaluation.breakdown.warmupFitness.actualRating}/100` },
                { label: 'Match Performance', weight: evaluation.breakdown.matchPerformance.weight, score: evaluation.breakdown.matchPerformance.score, detail: `Score: ${evaluation.breakdown.matchPerformance.actualRating}/100` },
                { label: 'Fielding & Attitude', weight: evaluation.breakdown.fieldingAttitude.weight, score: evaluation.breakdown.fieldingAttitude.score, detail: `Score: ${evaluation.breakdown.fieldingAttitude.actualRating}/100` },
                { label: 'Discipline & Conduct', weight: evaluation.breakdown.disciplineConduct.weight, score: evaluation.breakdown.disciplineConduct.score, detail: `Score: ${evaluation.breakdown.disciplineConduct.actualRating}/100` },
                { label: 'Academy Responsibilities', weight: evaluation.breakdown.academyResponsibilities.weight, score: evaluation.breakdown.academyResponsibilities.score, detail: `Score: ${evaluation.breakdown.academyResponsibilities.actualRating}/100` },
              ].map((item) => (
                <div key={item.label} className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1">
                  <div className="text-[10px] text-slate-400 truncate">{item.label} ({item.weight} pts)</div>
                  <div className="text-base font-black text-amber-400">{item.score} <span className="text-xs font-normal text-slate-500">pts</span></div>
                  <div className="text-[10px] text-emerald-400 font-semibold">{item.detail}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Technical Ratings Breakdown */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-emerald-400" />
              Core Competencies Breakdown
            </h3>
            <div className="space-y-2.5">
              {[
                { label: 'Batting Technique & Execution', val: player.battingRating, color: 'bg-emerald-500' },
                { label: 'Bowling Biomechanics & Control', val: player.bowlingRating, color: 'bg-blue-500' },
                { label: 'Fielding, Agility & Catching', val: player.fieldingRating, color: 'bg-amber-500' },
                { label: 'Physical Conditioning & Stamina', val: player.fitnessRating, color: 'bg-teal-500' },
                { label: 'Mental Skills & Tactical Discipline', val: player.mentalRating, color: 'bg-purple-500' },
                { label: 'Match Impact & Consistency', val: player.matchRating, color: 'bg-rose-500' },
              ].map((item) => (
                <div key={item.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300 font-medium">{item.label}</span>
                    <span className="text-white font-bold">{item.val} / 100</span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.val}%` }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Strengths & Weaknesses */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Player Strengths
              </h3>
              {player.strengths && player.strengths.length > 0 ? (
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {player.strengths.map((s, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0"></span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">No strengths documented yet.</p>
              )}
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                Developmental Weaknesses
              </h3>
              {player.weaknesses && player.weaknesses.length > 0 ? (
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {player.weaknesses.map((w, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 shrink-0"></span>
                      <span>{w}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">No weaknesses documented.</p>
              )}
            </div>
          </div>

          {/* Head Coach Notes */}
          {player.coachNotes && (
            <div className="bg-slate-900/90 border border-emerald-800/40 rounded-2xl p-4 shadow-lg space-y-1.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                CRICSPHERE Coaching & Technical Notes
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed italic">
                "{player.coachNotes}"
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: BATTING MODULE */}
      {activeTab === 'batting' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Batting Technique Assessments ({playerBattingAssessments.length})
            </h3>
            {canManagePlayers && (
              <button
                onClick={() => onOpenBattingAssessment(player.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Batting Assessment</span>
              </button>
            )}
          </div>

          {playerBattingAssessments.length === 0 ? (
            <div className="text-center py-10 border border-dashed border-slate-800 rounded-2xl p-6">
              <p className="text-xs text-slate-400">No batting assessments recorded for {player.name} yet.</p>
              {canManagePlayers && (
                <button
                  onClick={() => onOpenBattingAssessment(player.id)}
                  className="mt-2 text-xs text-emerald-400 font-bold hover:underline"
                >
                  + Conduct Comprehensive Batting Assessment
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {playerBattingAssessments.map((assess) => (
                <div key={assess.id} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <div>
                      <span className="text-xs font-bold text-white">Assessment Date: {assess.date}</span>
                      <p className="text-[11px] text-slate-400">Coach: {assess.coachName}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-base font-black text-amber-400">{assess.overallBattingScore}/100</span>
                      <p className="text-[9px] text-slate-400">Batting Score</p>
                    </div>
                  </div>

                  {/* 24 Technical parameters grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    {[
                      { l: 'Stance', v: assess.stance },
                      { l: 'Grip', v: assess.grip },
                      { l: 'Head Position', v: assess.headPosition },
                      { l: 'Balance', v: assess.balance },
                      { l: 'Backlift', v: assess.backlift },
                      { l: 'Footwork', v: assess.footwork },
                      { l: 'Front-Foot Play', v: assess.frontFootPlay },
                      { l: 'Back-Foot Play', v: assess.backFootPlay },
                      { l: 'Drive', v: assess.drive },
                      { l: 'Cut', v: assess.cut },
                      { l: 'Pull', v: assess.pull },
                      { l: 'Hook', v: assess.hook },
                      { l: 'Sweep', v: assess.sweep },
                      { l: 'Defense', v: assess.defense },
                      { l: 'Running B/W Wickets', v: assess.runningBetweenWickets },
                      { l: 'Strike Rotation', v: assess.strikeRotation },
                      { l: 'Shot Selection', v: assess.shotSelection },
                      { l: 'Against Pace', v: assess.againstPace },
                      { l: 'Against Spin', v: assess.againstSpin },
                      { l: 'Short Ball Handling', v: assess.shortBallHandling },
                      { l: 'Swing Handling', v: assess.swingHandling },
                      { l: 'Spin Reading', v: assess.spinReading },
                      { l: 'Power Hitting', v: assess.powerHitting },
                      { l: 'Finishing Ability', v: assess.finishingAbility },
                    ].map((param) => (
                      <div key={param.l} className="p-2 rounded-xl bg-slate-950/60 border border-slate-850 flex items-center justify-between">
                        <span className="text-slate-400 text-[10px] truncate">{param.l}</span>
                        <span className="font-bold text-white text-[11px] ml-1">{param.v}/10</span>
                      </div>
                    ))}
                  </div>

                  {assess.identifiedProblems.length > 0 && (
                    <div className="p-2.5 rounded-xl bg-amber-950/20 border border-amber-900/40 text-xs text-amber-300">
                      <span className="font-bold">Identified Problems:</span> {assess.identifiedProblems.join(', ')}
                    </div>
                  )}

                  {assess.notes && (
                    <p className="text-xs text-slate-300 italic">Coach Notes: "{assess.notes}"</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: BOWLING & CORRECTION PLANS */}
      {activeTab === 'bowling' && (
        <div className="space-y-4">
          {/* Bowling Correction Plans Section */}
          <div className="bg-slate-900/90 border border-red-950/50 rounded-2xl p-4 shadow-lg space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-red-400 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                  Bowling Problem Detection & Correction Plans ({playerPlans.length})
                </h3>
                <p className="text-[11px] text-slate-400">Dedicated biomechanical flaw correction & drill milestones</p>
              </div>
              {canManagePlayers && (
                <button
                  onClick={() => onOpenAddBowlingPlan(player.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-700 hover:bg-red-600 text-white text-xs font-bold shadow transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Correction Plan</span>
                </button>
              )}
            </div>

            {playerPlans.length === 0 ? (
              <div className="text-center py-6 border border-dashed border-slate-800 rounded-xl">
                <p className="text-xs text-slate-400">No active bowling flaws identified. Action is clean!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {playerPlans.map((plan) => (
                  <div key={plan.id} className="p-3.5 rounded-2xl bg-slate-950 border border-red-900/40 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-red-300">{plan.problem}</span>
                        <span className="text-[10px] px-2 py-0.2 rounded bg-red-900/40 text-red-300 font-bold border border-red-800/40">
                          {plan.severity} Severity
                        </span>
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                        plan.status === 'Completed' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
                      }`}>
                        {plan.status}
                      </span>
                    </div>

                    <div className="text-xs space-y-1">
                      <p className="text-slate-300"><span className="text-slate-500 font-semibold">Cause:</span> {plan.cause}</p>
                      <p className="text-emerald-300"><span className="text-slate-500 font-semibold">Correction:</span> {plan.correction}</p>
                      <p className="text-amber-300"><span className="text-slate-500 font-semibold">Recommended Drill:</span> {plan.recommendedDrill}</p>
                      <p className="text-slate-400"><span className="text-slate-500 font-semibold">Target:</span> {plan.target} (Deadline: {plan.deadline})</p>
                    </div>

                    {/* Progress Slider */}
                    <div className="pt-2 border-t border-slate-900 flex items-center gap-3">
                      <span className="text-[10px] text-slate-400 font-semibold">Progress:</span>
                      <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-red-500 rounded-full" style={{ width: `${plan.progress}%` }}></div>
                      </div>
                      <span className="text-xs font-black text-white">{plan.progress}%</span>

                      {canManagePlayers && plan.status !== 'Completed' && (
                        <button
                          onClick={() => {
                            db.updateBowlingPlan(plan.id, {
                              progress: 100,
                              status: 'Completed',
                            });
                          }}
                          className="text-[10px] px-2 py-1 rounded-lg bg-emerald-950 text-emerald-400 border border-emerald-800 font-bold hover:bg-emerald-900 transition"
                        >
                          Mark Resolved
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bowling Assessments history */}
          <div className="flex items-center justify-between pt-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Bowling Mechanics Assessments ({playerBowlingAssessments.length})
            </h3>
            {canManagePlayers && (
              <button
                onClick={() => onOpenBowlingAssessment(player.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Bowling Assessment</span>
              </button>
            )}
          </div>

          {playerBowlingAssessments.map((assess) => (
            <div key={assess.id} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div>
                  <span className="text-xs font-bold text-white">Date: {assess.date}</span>
                  <p className="text-[11px] text-slate-400">Coach: {assess.coachName} • {assess.isSpinBowler ? 'Spin Specialist' : 'Pace Bowler'}</p>
                </div>
                <div className="text-right">
                  <span className="text-base font-black text-amber-400">{assess.overallBowlingScore}/100</span>
                  <p className="text-[9px] text-slate-400">Mechanics Score</p>
                </div>
              </div>

              {/* Parameters list */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {[
                  { l: 'Run-up Rhythm', v: assess.runUpRhythm },
                  { l: 'Approach Speed', v: assess.approachSpeed },
                  { l: 'Gather & Load', v: assess.loadingPosition },
                  { l: 'Front Arm Frame', v: assess.frontArm },
                  { l: 'Body Alignment', v: assess.bodyAlignment },
                  { l: 'Front Leg Brace', v: assess.frontLegStability },
                  { l: 'Release Point', v: assess.releasePoint },
                  { l: 'Follow-Through', v: assess.followThrough },
                  { l: 'Seam / Wrist', v: assess.seamPosition },
                  { l: 'Pace & Acceleration', v: assess.pace },
                  { l: 'Swing Movement', v: assess.swing },
                  { l: 'Line & Length Control', v: assess.accuracy },
                ].map((param) => (
                  <div key={param.l} className="p-2 rounded-xl bg-slate-950/60 border border-slate-850 flex items-center justify-between">
                    <span className="text-slate-400 text-[10px] truncate">{param.l}</span>
                    <span className="font-bold text-white text-[11px] ml-1">{param.v}/10</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: FIELDING & WICKETKEEPING */}
      {activeTab === 'fielding_wk' && (
        <div className="space-y-4">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Fielding Standards & Metrics
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {[
                { l: 'High Catching (Skier)', v: 9 },
                { l: 'Slip Cordon Reflexes', v: 9 },
                { l: 'Ground Pickup & Direct Hit', v: 9 },
                { l: 'Throwing Power & Velocity', v: 8 },
                { l: 'Agility & Diving', v: 9 },
                { l: 'Boundary Patrolling', v: 9 },
                { l: 'Inner-Circle Reaction', v: 9 },
                { l: 'Calling & Communication', v: 9 },
              ].map((item) => (
                <div key={item.l} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <span className="text-slate-400 text-[10px] truncate">{item.l}</span>
                  <span className="font-bold text-emerald-400 text-xs">{item.v}/10</span>
                </div>
              ))}
            </div>
          </div>

          {Boolean(player.primaryRole?.includes('Wicketkeeper') || player.isWicketkeeper) && (
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                Wicketkeeping Technical Metrics
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {[
                  { l: 'Stance Depth', v: 8 },
                  { l: 'Glove Technique & Softness', v: 8 },
                  { l: 'Take from Fast Pace', v: 8 },
                  { l: 'Take from Spin (Standing Up)', v: 9 },
                  { l: 'Stumping Speed & Removal', v: 9 },
                  { l: 'Lateral Foot Movement', v: 8 },
                  { l: 'Anticipation & Byes prevention', v: 8 },
                  { l: 'Communication with Bowler', v: 8 },
                ].map((item) => (
                  <div key={item.l} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                    <span className="text-slate-400 text-[10px] truncate">{item.l}</span>
                    <span className="font-bold text-amber-400 text-xs">{item.v}/10</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: FITNESS & TESTS */}
      {activeTab === 'fitness' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Conditioning & Physical Tests ({playerFitness.length})
            </h3>
            {canManagePlayers && (
              <button
                onClick={() => onOpenAddFitness(player.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold shadow transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Log Fitness Test</span>
              </button>
            )}
          </div>

          {playerFitness.map((fit) => (
            <div key={fit.id} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div>
                  <span className="text-xs font-bold text-white">Test Date: {fit.date}</span>
                  <p className="text-[11px] text-slate-400">Weight: {fit.weightKg}kg • Height: {fit.heightCm}cm • BMI: {fit.bmi}</p>
                </div>
                <div className="text-right">
                  <span className="text-base font-black text-teal-400">{fit.overallFitnessScore}/100</span>
                  <p className="text-[9px] text-slate-400">Fitness Score</p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {[
                  { l: 'Yo-Yo Test Level', v: fit.yoYoTestLevel },
                  { l: 'Beep Test Level', v: fit.beepTestLevel },
                  { l: '20m Sprint', v: `${fit.sprint20mSec}s` },
                  { l: '40m Sprint', v: fit.sprint40mSec ? `${fit.sprint40mSec}s` : 'N/A' },
                  { l: '2km Endurance Run', v: fit.run2kmMinSec },
                  { l: 'Push-ups', v: `${fit.pushUpsCount} reps` },
                  { l: 'Vertical Jump', v: `${fit.verticalJumpCm} cm` },
                  { l: 'Plank Core Hold', v: `${fit.plankSec}s` },
                ].map((item) => (
                  <div key={item.l} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400 truncate">{item.l}</div>
                    <div className="font-black text-white text-sm mt-0.5">{item.v}</div>
                  </div>
                ))}
              </div>

              {fit.coachNotes && (
                <p className="text-xs text-slate-300 italic">Notes: "{fit.coachNotes}"</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* TAB 6: SMART TARGETS */}
      {activeTab === 'targets' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              SMART Targets Board ({playerTargets.length})
            </h3>
            {canManagePlayers && (
              <button
                onClick={() => onOpenAddTarget(player.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Assign New Target</span>
              </button>
            )}
          </div>

          <div className="space-y-3">
            {playerTargets.map((target) => (
              <div key={target.id} className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold">
                      {target.category}
                    </span>
                    <span className="text-xs font-bold text-white">{target.objective}</span>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                    target.status === 'Completed' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
                  }`}>
                    {target.status}
                  </span>
                </div>

                <div className="text-xs space-y-1">
                  <p className="text-slate-300"><span className="text-slate-500 font-semibold">Identified Flaw:</span> {target.problem}</p>
                  <p className="text-emerald-300"><span className="text-slate-500 font-semibold">Assigned Drill:</span> {target.drillOrExercise}</p>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                    <span>Target: {target.targetValue}</span>
                    <span>Current: {target.currentValue}</span>
                    <span>Deadline: {target.deadline}</span>
                  </div>
                </div>

                {/* Progress */}
                <div className="pt-2 border-t border-slate-800 flex items-center gap-3">
                  <span className="text-[10px] text-slate-400 font-semibold">Progress:</span>
                  <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${target.progress}%` }}></div>
                  </div>
                  <span className="text-xs font-black text-white">{target.progress}%</span>

                  {canManagePlayers && target.status !== 'Completed' && (
                    <button
                      onClick={() => {
                        db.updateTarget(target.id, {
                          progress: 100,
                          status: 'Completed',
                          completedAt: new Date().toISOString().split('T')[0],
                        });
                      }}
                      className="text-[10px] px-2 py-1 rounded-lg bg-emerald-950 text-emerald-400 border border-emerald-800 font-bold hover:bg-emerald-900 transition"
                    >
                      Mark Achieved
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: MATCH PERFORMANCE */}
      {activeTab === 'matches' && (() => {
        const career = {
          batting: careerBatting,
          bowling: careerBowling,
          fielding: careerFielding,
        };
        const tournMatches = cricketEngine.getMatchesForPlayer(player.id);

        return (
          <div className="space-y-6">
            {/* Career Statistics Summary Card */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                    Official Cricket Career Statistics
                  </h3>
                </div>
                <span className="text-[11px] font-bold text-slate-400">
                  {career.batting.matches} Matches • {career.batting.innings} Innings
                </span>
              </div>

              {/* Batting Career */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
                  Batting Career
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2">
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">Runs</span>
                    <p className="text-base font-black text-white">{career.batting?.runs ?? 0}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">Average</span>
                    <p className="text-base font-black text-emerald-400">{safeFixed(career.batting?.average, 1)}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">SR</span>
                    <p className="text-base font-black text-white">{safeFixed(career.batting?.strikeRate, 1)}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">Highest</span>
                    <p className="text-base font-black text-white">{career.batting?.highestScore ?? 0}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">50s</span>
                    <p className="text-base font-black text-white">{career.batting?.fifties ?? 0}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">100s</span>
                    <p className="text-base font-black text-white">{career.batting?.hundreds ?? 0}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">4s</span>
                    <p className="text-base font-black text-white">{career.batting?.fours ?? 0}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">6s</span>
                    <p className="text-base font-black text-white">{career.batting?.sixes ?? 0}</p>
                  </div>
                </div>
              </div>

              {/* Bowling Career */}
              <div className="space-y-2 pt-2 border-t border-slate-800/60">
                <span className="text-[11px] font-bold text-sky-400 uppercase tracking-wider">
                  Bowling Career
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">Wickets</span>
                    <p className="text-base font-black text-sky-400">{career.bowling?.wickets ?? 0}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">Overs</span>
                    <p className="text-base font-black text-white">{career.bowling?.overs ?? 0}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">Econ</span>
                    <p className="text-base font-black text-white">{safeFixed(career.bowling?.economy, 2)}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">BBI</span>
                    <p className="text-base font-black text-white">{career.bowling?.bestBowling || '0/0'}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">Average</span>
                    <p className="text-base font-black text-white">{safeFixed(career.bowling?.average, 1)}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">Catches</span>
                    <p className="text-base font-black text-amber-400">{career.fielding?.catches ?? 0}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Match Performances & Scorecards ({playerMatches.length})
              </h3>
              {canManagePlayers && (
                <button
                  onClick={() => onOpenAddMatch(player.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Log Match Record</span>
                </button>
              )}
            </div>

            <div className="space-y-3">
            {playerMatches.map((match) => (
              <div key={match.id} className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div>
                    <span className="text-xs font-bold text-white">vs {match.opponent}</span>
                    <p className="text-[11px] text-slate-400">{match.matchDate} • {match.matchType} • {match.venue}</p>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                    Result: {match.result}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  {/* Batting */}
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] font-bold text-emerald-400 uppercase">Batting</span>
                    <div className="text-base font-black text-white mt-0.5">{match.runs} <span className="text-xs text-slate-400">({match.ballsFaced} balls)</span></div>
                    <div className="text-[10px] text-slate-400">{match.fours}x4, {match.sixes}x6 • SR: {match.strikeRate}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{match.dismissal} (Pos #{match.battingPosition})</div>
                  </div>

                  {/* Bowling */}
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] font-bold text-blue-400 uppercase">Bowling</span>
                    <div className="text-base font-black text-white mt-0.5">{match.wickets} / {match.runsConceded}</div>
                    <div className="text-[10px] text-slate-400">{match.overs} overs • Econ: {match.economy}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{match.maidens} maidens • {match.dotBalls} dots</div>
                  </div>

                  {/* Fielding */}
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 col-span-2 sm:col-span-1">
                    <span className="text-[10px] font-bold text-amber-400 uppercase">Fielding</span>
                    <div className="text-base font-black text-white mt-0.5">{match.catches} <span className="text-xs text-slate-400">catches</span></div>
                    <div className="text-[10px] text-slate-400">{match.runOuts} run-outs • {match.stumpings} stumpings</div>
                  </div>
                </div>

                {match.coachReview && (
                  <p className="text-xs text-slate-300 italic pt-1 border-t border-slate-850">
                    Coach Review: "{match.coachReview}"
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
        );
      })()}

      {/* TAB 8: MEDIA & VIDEO ANALYSIS */}
      {activeTab === 'media' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Video & Photo Biomechanical Analysis ({playerMedia.length})
            </h3>
            {canManagePlayers && (
              <button
                onClick={() => onOpenAddMedia(player.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Upload Media Clip</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {playerMedia.map((item) => (
              <div key={item.id} className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
                <div className="relative aspect-video bg-black flex items-center justify-center overflow-hidden">
                  <img src={item.url} alt={item.title} className="w-full h-full object-cover" />
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/70 backdrop-blur-md text-[10px] font-bold text-amber-300 border border-white/10">
                    {item.category}
                  </div>
                </div>
                <div className="p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-white">{item.title}</h4>
                    <span className="text-[10px] text-slate-400">{item.date}</span>
                  </div>
                  <p className="text-xs text-emerald-400 font-semibold bg-emerald-950/40 p-2 rounded-xl border border-emerald-900/40">
                    "{item.coachNotes}"
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 9: ATTENDANCE & DISCIPLINE */}
      {activeTab === 'attendance' && (
        <div className="space-y-4">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Attendance & Punctuality Records ({playerSessions.length} Sessions)
            </h3>
            <div className="space-y-2">
              {playerSessions.map((session) => {
                const rec = (session.records || []).find((r) => r.playerId === player.id);
                if (!rec) return null;
                return (
                  <div key={session.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">{session.date}</span>
                        <span className="text-[10px] text-slate-400">{session.startTime}-{session.endTime}</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">{session.sessionType}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">{session.objective}</p>
                      {rec.coachObservations && (
                        <p className="text-[11px] text-emerald-400 italic mt-0.5">Obs: "{rec.coachObservations}"</p>
                      )}
                    </div>
                    <div className="text-right">
                      <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                        rec.status === 'Present' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                      }`}>
                        {rec.status}
                      </span>
                      <p className="text-[9px] text-slate-400 mt-1">Effort: {rec.effortScore}/10</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Quick Player Photo Modal (App Admin Only) */}
      {isAdminAuthorized && isPhotoModalOpen && (
        <UpdatePlayerPhotoModal
          player={player}
          onClose={() => setIsPhotoModalOpen(false)}
          onSave={(newPhotoUrl) => {
            persistPlayerUpdates({ photoUrl: newPhotoUrl.trim() });
            setIsPhotoModalOpen(false);
          }}
        />
      )}

      {/* Edit Player Modal (App Admin Only) */}
      {isAdminAuthorized && isEditModalOpen && (
        <EditPlayerModal
          player={player}
          canUploadPhoto={isAdminAuthorized}
          onClose={() => setIsEditModalOpen(false)}
          onSave={(updates) => {
            persistPlayerUpdates(updates);
            setIsEditModalOpen(false);
          }}
        />
      )}

      {/* Delete Confirmation Modal (App Admin Only) */}
      {isAdminAuthorized && isDeleteConfirmOpen && (
        <DeleteConfirmModal
          playerName={player.name}
          playerId={player.samplePlayerId || player.id}
          onClose={() => setIsDeleteConfirmOpen(false)}
          onConfirm={() => {
            db.deletePlayer(player.id);
            setIsDeleteConfirmOpen(false);
            onBack();
          }}
        />
      )}
    </div>
  );
};

// Lightweight App Admin modal for uploading or updating a player's profile photo later
const UpdatePlayerPhotoModal: React.FC<{
  player: Player;
  onClose: () => void;
  onSave: (photoUrl: string) => void;
}> = ({ player, onClose, onSave }) => {
  const [photoUrl, setPhotoUrl] = useState(player.photoUrl || '');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setError(null);
      onSave(photoUrl);
    } catch (err: any) {
      setError(err?.message || 'Failed to update player photo.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl w-full max-w-sm shadow-2xl p-5 space-y-4 text-xs">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <Camera className="w-4 h-4 text-emerald-400" />
              {player.photoUrl ? 'Update Player Photo' : 'Upload Player Photo'}
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">{player.name}</p>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[11px] font-semibold">
              {error}
            </div>
          )}

          <UniversalImageUploader
            value={photoUrl}
            onChange={setPhotoUrl}
            onRemove={() => setPhotoUrl('')}
            label="Profile Photograph"
            placeholderText="Tap to upload player photo"
            shape="circle"
            size="md"
            helperText="App Admin only. You can upload, replace, or remove this photo anytime."
          />

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold hover:bg-slate-700 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black transition shadow-lg shadow-emerald-950/50"
            >
              Save Photo
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Modal for editing an existing Academy Player
const EditPlayerModal: React.FC<{
  player: Player;
  canUploadPhoto?: boolean;
  onClose: () => void;
  onSave: (updates: Partial<Player>) => void;
}> = ({ player, canUploadPhoto = false, onClose, onSave }) => {
  const [name, setName] = useState(player.name || '');
  const [photoUrl, setPhotoUrl] = useState(player.photoUrl || '');
  const [dob, setDob] = useState(player.dob || '2006-01-01');
  const [gender, setGender] = useState<'Male' | 'Female'>(player.gender || 'Male');
  const [guardianName, setGuardianName] = useState(player.guardianName || '');
  const [phone, setPhone] = useState(player.phone || '');
  const [guardianPhone, setGuardianPhone] = useState(player.guardianPhone || '');
  const [location, setLocation] = useState<PlayerLocationValue>({
    homeLocationLabel: player.homeLocationLabel || (player.address && player.address !== 'Protected' ? player.address : ''),
    homeLocationMapUrl: player.homeLocationMapUrl || '',
    homeLat: player.homeLat,
    homeLng: player.homeLng,
  });
  const [emergencyContact, setEmergencyContact] = useState(player.emergencyContact || '');
  const [primaryRole, setPrimaryRole] = useState<PrimaryRole>(player.primaryRole || 'Top-order Batter');
  const [secondaryRole, setSecondaryRole] = useState(player.secondaryRole || '');
  const [battingStyle, setBattingStyle] = useState<BattingStyle>(player.battingStyle || 'Right-hand bat');
  const [bowlingStyle, setBowlingStyle] = useState<BowlingStyle>(player.bowlingStyle || 'Right-arm medium');
  const [group, setGroup] = useState<PlayerGroup>(player.group || 'Elite');
  const [heightCm, setHeightCm] = useState(player.heightCm || 178);
  const [weightKg, setWeightKg] = useState(player.weightKg || 70);
  const [fitnessLevel, setFitnessLevel] = useState<'Elite' | 'Very Good' | 'Good' | 'Average' | 'Needs Work'>(
    player.fitnessLevel || 'Very Good'
  );
  const [medicalNotes, setMedicalNotes] = useState(player.medicalNotes || '');
  const [coachNotes, setCoachNotes] = useState(player.coachNotes || '');
  const [strengths, setStrengths] = useState((player.strengths || []).join(', '));
  const [weaknesses, setWeaknesses] = useState((player.weaknesses || []).join(', '));

  const calculateAge = (dateStr: string) => {
    if (!dateStr) return player.age || 18;
    const birthDate = new Date(dateStr);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return Math.max(8, age);
  };

  const calculatedAge = calculateAge(dob);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const locPayload = formatLocationPayload({
      label: location.homeLocationLabel,
      mapUrl: location.homeLocationMapUrl,
      lat: location.homeLat,
      lng: location.homeLng,
    });

    onSave({
      name: name.trim(),
      ...(canUploadPhoto ? { photoUrl } : {}),
      dob,
      age: calculatedAge,
      gender,
      guardianName: guardianName.trim(),
      phone: phone.trim(),
      guardianPhone: guardianPhone.trim(),
      address: locPayload.address,
      homeLocationLabel: locPayload.homeLocationLabel,
      homeLocationMapUrl: locPayload.homeLocationMapUrl,
      homeLat: locPayload.homeLat,
      homeLng: locPayload.homeLng,
      emergencyContact: emergencyContact.trim(),
      primaryRole,
      secondaryRole: secondaryRole.trim(),
      battingStyle,
      bowlingStyle,
      group,
      heightCm: Number(heightCm),
      weightKg: Number(weightKg),
      fitnessLevel,
      medicalNotes: medicalNotes.trim(),
      coachNotes: coachNotes.trim(),
      strengths: strengths.split(',').map((s) => s.trim()).filter(Boolean),
      weaknesses: weaknesses.split(',').map((w) => w.trim()).filter(Boolean),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-4 my-6 max-h-[92vh] flex flex-col text-xs">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <Edit className="w-4 h-4 text-cyan-400" />
              Edit Player Profile
            </h3>
            <p className="text-[10px] text-slate-400 mt-0.5">
              ID: {player.samplePlayerId || player.id} {player.isDemo && '(Sample Player)'}
            </p>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto pr-1 space-y-3.5 my-3 flex-1">
          {/* Admin-Only Photo Uploader — hidden from Officials and non-admins */}
          {canUploadPhoto && (
            <UniversalImageUploader
              value={photoUrl}
              onChange={setPhotoUrl}
              onRemove={() => setPhotoUrl('')}
              label="Player Photograph (Admin Only)"
              placeholderText="Upload or change player photo"
              shape="circle"
              size="sm"
              helperText="Optional. Only App Admin can upload, update, or remove this photo."
            />
          )}

          {/* Home Location & Google Maps Pin */}
          <PlayerLocationField
            value={location}
            onChange={setLocation}
            required={false}
          />

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-cyan-500 focus:outline-none"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">Date of Birth</label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-cyan-500 focus:outline-none"
              />
              <span className="text-[10px] text-slate-500 mt-0.5 block">Age: {calculatedAge} years</span>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">Academy Group</label>
              <select
                value={group}
                onChange={(e) => setGroup(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-cyan-500 focus:outline-none"
              >
                <option value="Elite">Elite</option>
                <option value="Performance">Performance</option>
                <option value="Development">Development</option>
                <option value="Beginners">Beginners</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">Primary Role</label>
              <select
                value={primaryRole}
                onChange={(e) => setPrimaryRole(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-cyan-500 focus:outline-none"
              >
                <option value="Top-order Batter">Top-order Batter</option>
                <option value="Middle-order Batter">Middle-order Batter</option>
                <option value="Wicketkeeper Batter">Wicketkeeper Batter</option>
                <option value="All-rounder (Batting)">All-rounder (Batting)</option>
                <option value="All-rounder (Bowling)">All-rounder (Bowling)</option>
                <option value="Fast Bowler">Fast Bowler</option>
                <option value="Spin Bowler">Spin Bowler</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">Secondary Role</label>
              <input
                type="text"
                value={secondaryRole}
                onChange={(e) => setSecondaryRole(e.target.value)}
                placeholder="e.g. Occasional Medium Pacer"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">Batting Style</label>
              <select
                value={battingStyle}
                onChange={(e) => setBattingStyle(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-cyan-500 focus:outline-none"
              >
                <option value="Right-hand bat">Right-hand bat</option>
                <option value="Left-hand bat">Left-hand bat</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">Bowling Style</label>
              <select
                value={bowlingStyle}
                onChange={(e) => setBowlingStyle(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-cyan-500 focus:outline-none"
              >
                <option value="Right-arm fast">Right-arm fast</option>
                <option value="Right-arm medium">Right-arm medium</option>
                <option value="Right-arm off-spin">Right-arm off-spin</option>
                <option value="Right-arm leg-spin">Right-arm leg-spin</option>
                <option value="Left-arm fast">Left-arm fast</option>
                <option value="Left-arm orthodox spin">Left-arm orthodox spin</option>
                <option value="None">None</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">Guardian Name</label>
              <input
                type="text"
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">Guardian Phone</label>
              <input
                type="text"
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">Emergency Contact</label>
              <input
                type="text"
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">Height (cm)</label>
              <input
                type="number"
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">Weight (kg)</label>
              <input
                type="number"
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">Fitness Level</label>
              <select
                value={fitnessLevel}
                onChange={(e) => setFitnessLevel(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-cyan-500 focus:outline-none"
              >
                <option value="Elite">Elite</option>
                <option value="Very Good">Very Good</option>
                <option value="Good">Good</option>
                <option value="Average">Average</option>
                <option value="Needs Work">Needs Work</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">Strengths (comma separated)</label>
            <input
              type="text"
              value={strengths}
              onChange={(e) => setStrengths(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">Weaknesses (comma separated)</label>
            <input
              type="text"
              value={weaknesses}
              onChange={(e) => setWeaknesses(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">Coach Notes</label>
            <textarea
              rows={2}
              value={coachNotes}
              onChange={(e) => setCoachNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">Medical Notes</label>
            <input
              type="text"
              value={medicalNotes}
              onChange={(e) => setMedicalNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold hover:bg-slate-700 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold transition active:scale-95 shadow-md shadow-cyan-950"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Modal for confirming player deletion
const DeleteConfirmModal: React.FC<{
  playerName: string;
  playerId: string;
  onClose: () => void;
  onConfirm: () => void;
}> = ({ playerName, playerId, onClose, onConfirm }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-sm shadow-2xl p-5 text-xs text-white space-y-4">
        <div className="flex items-center gap-3 text-rose-400">
          <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-800/40">
            <Trash2 className="w-5 h-5 text-rose-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Delete Academy Player</h3>
            <p className="text-[11px] text-slate-400">This action cannot be undone</p>
          </div>
        </div>

        <p className="text-slate-300 leading-relaxed">
          Are you sure you want to permanently delete <strong className="text-white">{playerName}</strong> (ID: {playerId})?
          This player will be permanently removed from the Academy roster and will not be resurrected upon page refresh or app restart.
        </p>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold hover:bg-slate-700 transition"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold transition active:scale-95 shadow-md shadow-rose-950"
          >
            Delete Player
          </button>
        </div>
      </div>
    </div>
  );
};
