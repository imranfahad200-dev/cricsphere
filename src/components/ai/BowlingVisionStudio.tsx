import React, { useState, useEffect } from 'react';
import { Player } from '../../types';
import { db } from '../../services/db';
import {
  BowlingVisionSession,
  BowlingDeliveryRecord,
  PitchCalibrationData,
  DeliveryTargetZone,
  BowlingLine,
  BowlingLength,
  ConfidenceGrade,
  CameraAngle,
  MultiViewVideoAttachment,
} from '../../types/aiCoachTypes';
import { UniversalVideoUploader } from '../common/UniversalVideoUploader';
import {
  VideoMetadata,
  ExtractedVideoFrame,
  VideoQualityResult,
} from '../../services/videoIngestionService';
import { bowlingVisionService } from '../../services/bowlingVisionService';
import { PitchCalibrationModal } from './PitchCalibrationModal';
import { TargetZoneSelectorModal } from './TargetZoneSelectorModal';
import { CameraSetupAssistantModal } from './CameraSetupAssistantModal';
import { DeliveryClipPlayerModal } from './DeliveryClipPlayerModal';
import { PitchMapInteractive } from './PitchMapInteractive';
import { LiveBowlingVisionOverlay } from './LiveBowlingVisionOverlay';
import {
  Activity,
  Upload,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Sliders,
  Play,
  Pause,
  RotateCcw,
  Target,
  Info,
  Zap,
  Flame,
  Compass,
  Eye,
  Sparkles,
  Plus,
  Award,
  ChevronRight,
  Camera,
  Calendar,
  Layers,
  ArrowRight,
  TrendingUp,
  FileText,
  Video,
  Edit3,
} from 'lucide-react';

export type BowlingActionType = 'SIDE_ON' | 'FRONT_ON' | 'SEMI_OPEN' | 'MIXED_ACTION';

interface BowlingVisionStudioProps {
  player?: Player;
  onApplyPlan?: (planTitle: string) => void;
}

export const BowlingVisionStudio: React.FC<BowlingVisionStudioProps> = ({
  player,
  onApplyPlan,
}) => {
  // Navigation Sub-Tabs inside Bowling Vision
  const [visionTab, setVisionTab] = useState<
    'live_vision' | 'pitch_map' | 'deliveries' | 'report' | 'comparison' | 'biomechanics'
  >('live_vision');

  // Modals state
  const [isCameraModalOpen, setIsCameraModalOpen] = useState(false);
  const [isCalibrationModalOpen, setIsCalibrationModalOpen] = useState(false);
  const [isTargetModalOpen, setIsTargetModalOpen] = useState(false);
  const [isUploadVideoModalOpen, setIsUploadVideoModalOpen] = useState(false);
  const [uploadAngle, setUploadAngle] = useState<CameraAngle>('BOWLER_END');
  const [selectedClipDelivery, setSelectedClipDelivery] = useState<BowlingDeliveryRecord | null>(null);

  // Active Session State
  const [session, setSession] = useState<BowlingVisionSession | null>(null);
  const [selectedDeliveryId, setSelectedDeliveryId] = useState<string>('DEL-001');
  const [isSimulatingProcessing, setIsSimulatingProcessing] = useState(false);
  const [processingStage, setProcessingStage] = useState<string>('IDLE');

  // Biomechanics Action Parameters (Part 1 Foundation preservation)
  const [bowlingType, setBowlingType] = useState<'FAST' | 'SPIN'>('FAST');
  const [actionType, setActionType] = useState<BowlingActionType>('SEMI_OPEN');
  const [activePhaseIndex, setActivePhaseIndex] = useState(3);
  const [frontKneeAngle, setFrontKneeAngle] = useState(168);
  const [armSlotAngle, setArmSlotAngle] = useState(82);
  const [hipSeparationAngle, setHipSeparationAngle] = useState(18);
  const [trunkFlexionAngle, setTrunkFlexionAngle] = useState(32);
  const [stridePercentHeight, setStridePercentHeight] = useState(82);
  const [headTiltAngle, setHeadTiltAngle] = useState(6);
  const [planSuccessMessage, setPlanSuccessMessage] = useState<string | null>(null);

  // Initialize or load session when active player changes
  useEffect(() => {
    const activePlayerId = player?.id || 'ACADEMY-DEMO-PLAYER-001';
    const activePlayerName = player?.name || 'Zeeshan Ahmed';
    const handedness = player?.bowlingStyle?.toLowerCase().includes('left') ? 'LEFT_ARM' : 'RIGHT_ARM';

    bowlingVisionService.getPlayerBowlingVisionSessions(activePlayerId).then((existingSessions) => {
      if (existingSessions.length > 0) {
        setSession(existingSessions[0]);
        if (existingSessions[0].deliveries.length > 0) {
          setSelectedDeliveryId(existingSessions[0].deliveries[0].deliveryId);
        }
      } else {
        const sample = bowlingVisionService.createSampleSession(
          activePlayerId,
          activePlayerName,
          handedness
        );
        setSession(sample);
        setSelectedDeliveryId(sample.deliveries[0]?.deliveryId || 'DEL-001');
      }
    });
  }, [player]);

  const selectedDelivery =
    session?.deliveries.find((d) => d.deliveryId === selectedDeliveryId) ||
    session?.deliveries[0];

  // Derived kinematic values for Part 1 Safety
  const isKneeBraced = frontKneeAngle >= 162;
  const isMixedAction = actionType === 'MIXED_ACTION' || hipSeparationAngle > 30;
  const isHeadFallingAway = headTiltAngle > 12;

  // Run new delivery ingestion simulation
  const handleIngestNewDeliveries = () => {
    if (!session || !player) return;
    setIsSimulatingProcessing(true);

    const stages = [
      'DETECTING PITCH',
      'CALIBRATING 22-YARD CORRIDOR',
      'TRACKING BALL TRAJECTORY',
      'DETECTING RELEASE & BOUNCE',
      'GENERATING PITCH MAP',
      'COMPLETE',
    ];

    let step = 0;
    const interval = setInterval(() => {
      if (step < stages.length) {
        setProcessingStage(stages[step]);
        step++;
      } else {
        clearInterval(interval);
        setIsSimulatingProcessing(false);
        setProcessingStage('IDLE');

        // Create fresh updated session
        const fresh = bowlingVisionService.createSampleSession(
          player.id,
          player.name,
          player.bowlingStyle?.toLowerCase().includes('left') ? 'LEFT_ARM' : 'RIGHT_ARM',
          session.target
        );
        setSession(fresh);
        setSelectedDeliveryId(fresh.deliveries[0]?.deliveryId || 'DEL-001');
      }
    }, 700);
  };

  // Assign SMART Target from AI Insight
  const handleAssignPlan = (problemOverride?: string) => {
    if (!player || !session) return;

    const problem = problemOverride || session.aiCoachInsight.topIssue;
    const drill = session.aiCoachInsight.drill;
    const targetGoal = session.aiCoachInsight.target;

    db.addBowlingPlan({
      playerId: player.id,
      problem,
      severity: isMixedAction ? 'High' : 'Medium',
      cause: session.aiCoachInsight.evidence,
      correction: session.aiCoachInsight.trainingPriority,
      recommendedDrill: drill,
      target: targetGoal,
      deadline: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      coachNotes: `Created via CricSphere AI Bowling Vision Engine. Re-test criteria: ${session.aiCoachInsight.reTest}. Target accuracy: ${session.stats.accuracyPercent}%.`,
      progress: 15,
      status: 'In Progress',
    });

    setPlanSuccessMessage(`SMART Bowling Plan assigned to ${player.name}: "${problem}"`);
    setTimeout(() => setPlanSuccessMessage(null), 4500);

    if (onApplyPlan) {
      onApplyPlan(problem);
    }
  };

  const handleRealVideoIngested = (res: {
    attachment: MultiViewVideoAttachment;
    metadata: VideoMetadata;
    quality: VideoQualityResult;
    frames: ExtractedVideoFrame[];
  }) => {
    if (!session) return;
    const activePlayerId = player?.id || 'ACADEMY-PLAYER-001';
    const activePlayerName = player?.name || 'Academy Player';
    const handedness = player?.bowlingStyle?.toLowerCase().includes('left') ? 'LEFT_ARM' : 'RIGHT_ARM';

    const videoResult = {
      metadata: res.metadata,
      quality: res.quality,
      frames: res.frames,
      objectUrl: res.attachment.url,
      cameraAngle: uploadAngle,
    };

    let updatedSession: BowlingVisionSession;
    if (session.isDemoSession) {
      // Ingesting a real delivery replaces the demo synthetic benchmark
      updatedSession = bowlingVisionService.createRealDeliverySession(
        activePlayerId,
        activePlayerName,
        videoResult,
        handedness,
        session.target
      );
    } else {
      // Append real delivery to ongoing real session
      updatedSession = bowlingVisionService.appendRealDeliveryToSession(
        session,
        videoResult
      );
    }

    setSession(updatedSession);
    setSelectedDeliveryId(
      updatedSession.deliveries[updatedSession.deliveries.length - 1]?.deliveryId || 'DEL-001'
    );
    setIsUploadVideoModalOpen(false);
    setPlanSuccessMessage(
      `Real video delivery ingested (${res.metadata.fileName}, ${res.frames.length} frames). Delivery timeline and quality gate ready.`
    );
    setTimeout(() => setPlanSuccessMessage(null), 5000);
  };

  if (!session) {
    return (
      <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center text-slate-400 text-xs">
        Loading Bowling Vision Engine...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Banner & Control Toolbar */}
      <div className="p-4 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border border-emerald-500/30 text-emerald-400">
              <Activity className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-white tracking-wide">
                  CRICSPHERE AI BOWLING VISION & DELIVERY ANALYSIS ENGINE
                </h3>
                {session.isDemoSession ? (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
                    DEMO BENCHMARK
                  </span>
                ) : (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    REAL VIDEO
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                {session.isDemoSession
                  ? 'Simulated benchmark deliveries. Ingest real bowling delivery footage to analyze actual player video.'
                  : `Active Video Session: ${session.deliveries.length} real video deliveries with extracted frame timestamps.`}
              </p>
            </div>
          </div>

          {/* Action Modals Launchers */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              onClick={() => setIsUploadVideoModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black transition flex items-center gap-1.5 shadow"
            >
              <Upload className="w-3.5 h-3.5 text-slate-950" />
              Upload Delivery Video
            </button>

            <button
              onClick={() => setIsCameraModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-200 font-bold transition flex items-center gap-1.5 shadow-sm"
            >
              <Camera className="w-3.5 h-3.5 text-cyan-400" />
              Camera Setup
            </button>

            <button
              onClick={() => setIsCalibrationModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-200 font-bold transition flex items-center gap-1.5 shadow-sm"
            >
              <Compass className="w-3.5 h-3.5 text-amber-400" />
              Pitch Calibration
            </button>

            <button
              onClick={() => setIsTargetModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-200 font-bold transition flex items-center gap-1.5 shadow-sm"
            >
              <Target className="w-3.5 h-3.5 text-emerald-400" />
              Set Target
            </button>

            <button
              onClick={handleIngestNewDeliveries}
              disabled={isSimulatingProcessing}
              className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 font-bold transition flex items-center gap-1.5 shadow-sm"
              title="Generate simulated benchmark spell"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              {isSimulatingProcessing ? processingStage : 'Simulate Demo Spell'}
            </button>
          </div>
        </div>

        {/* Vision Engine Sub-Navigation Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
          {[
            { id: 'live_vision', label: 'Live Vision Overlay', icon: Eye },
            { id: 'pitch_map', label: 'Pitch Map & Heatmap', icon: Target },
            { id: 'deliveries', label: 'Deliveries Log', icon: Layers, count: session.deliveries.length },
            { id: 'report', label: 'Session Report', icon: FileText },
            { id: 'comparison', label: 'Progression Trends', icon: TrendingUp },
            { id: 'biomechanics', label: 'Action Biomechanics', icon: Sliders },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = visionTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setVisionTab(tab.id as any)}
                className={`px-3 py-2 rounded-xl whitespace-nowrap font-bold text-xs transition flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-emerald-500 text-slate-950 shadow-md font-black'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                      isActive ? 'bg-slate-950 text-emerald-300' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SUB-TAB 1: LIVE BOWLING VISION OVERLAY */}
      {/* ========================================================================= */}
      {visionTab === 'live_vision' && (
        <div className="space-y-4">
          <LiveBowlingVisionOverlay
            currentDelivery={selectedDelivery}
            calibration={session.calibration}
            target={session.target}
          />

          {/* Quick Target vs Actual Summary Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 block">Target Zone</span>
                <span className="font-bold text-white truncate max-w-[120px] block">
                  {session.target.title}
                </span>
              </div>
              <Target className="w-4 h-4 text-emerald-400" />
            </div>

            <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 block">Target Accuracy</span>
                <span className="font-bold text-emerald-400 text-sm font-mono">
                  {session.stats.accuracyPercent}% ({session.stats.targetHits}/{session.stats.totalDeliveries})
                </span>
              </div>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>

            <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 block">Best Target Streak</span>
                <span className="font-bold text-amber-300 text-sm font-mono">
                  {session.stats.bestCorridorStreak} Consecutive
                </span>
              </div>
              <Award className="w-4 h-4 text-amber-400" />
            </div>

            <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 block">Mean Delivery Speed</span>
                <span className="font-bold text-purple-300 text-sm font-mono">
                  {session.stats.averageSpeedKmph ? `${session.stats.averageSpeedKmph} km/h` : 'Available'}
                </span>
              </div>
              <Zap className="w-4 h-4 text-purple-400" />
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 2: PITCH MAP & HEATMAP */}
      {/* ========================================================================= */}
      {visionTab === 'pitch_map' && (
        <div className="space-y-4">
          <PitchMapInteractive
            deliveries={session.deliveries}
            calibration={session.calibration}
            target={session.target}
            selectedDeliveryId={selectedDeliveryId}
            onSelectDelivery={(d) => setSelectedDeliveryId(d.deliveryId)}
            onOpenClipModal={(d) => setSelectedClipDelivery(d)}
          />
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 3: DELIVERIES LOG & TABLE */}
      {/* ========================================================================= */}
      {visionTab === 'deliveries' && (
        <div className="p-4 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-400" />
                Delivery-by-Delivery Analysis Log
              </h3>
              <p className="text-[11px] text-slate-400">
                Click any delivery to open slow-motion clip player and coach override tool
              </p>
            </div>
            <span className="text-[11px] text-slate-400 font-mono">
              Total Recorded: {session.deliveries.length} balls
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
                  <th className="py-2 px-3">Ball #</th>
                  <th className="py-2 px-3">Line</th>
                  <th className="py-2 px-3">Length</th>
                  <th className="py-2 px-3">Swing</th>
                  <th className="py-2 px-3">Speed</th>
                  <th className="py-2 px-3">Target</th>
                  <th className="py-2 px-3">Confidence</th>
                  <th className="py-2 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-medium">
                {session.deliveries.map((d) => {
                  const isSelected = selectedDeliveryId === d.deliveryId;
                  return (
                    <tr
                      key={d.deliveryId}
                      onClick={() => setSelectedDeliveryId(d.deliveryId)}
                      className={`hover:bg-slate-800/40 cursor-pointer transition ${
                        isSelected ? 'bg-slate-800/70 border-l-2 border-emerald-500' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3 font-mono font-bold text-white flex items-center gap-1.5">
                        <span>{d.deliveryId}</span>
                        {d.isDemoDelivery ? (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
                            DEMO
                          </span>
                        ) : (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                            REAL
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-200">
                        {d.line.replace(/_/g, ' ')}
                      </td>
                      <td className="py-2.5 px-3 text-slate-200">
                        {d.length.replace(/_/g, ' ')}
                        {d.yorkerType && (
                          <span className="text-[10px] text-purple-400 ml-1">
                            ({d.yorkerType.replace(/_/g, ' ')})
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-amber-300">
                        {d.preBounceSwing}
                        {d.estimatedSwingMm ? ` (${d.estimatedSwingMm}mm)` : ''}
                      </td>
                      <td className="py-2.5 px-3 text-slate-300 font-mono">
                        {d.estimatedSpeedKmph ? `${d.estimatedSpeedKmph} km/h` : 'N/A'}
                      </td>
                      <td className="py-2.5 px-3">
                        {d.targetHit ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold text-[10px] flex items-center gap-1 w-max">
                            <CheckCircle2 className="w-3 h-3" /> Hit
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 font-bold text-[10px] flex items-center gap-1 w-max">
                            <XCircle className="w-3 h-3" /> {d.targetFeedback}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                          {d.overallConfidence}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedClipDelivery(d);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 font-bold text-[10px] transition"
                        >
                          Review Clip
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 4: SESSION REPORT & AI COACH INSIGHT */}
      {/* ========================================================================= */}
      {visionTab === 'report' && (
        <div className="space-y-4">
          {/* Executive Summary Card */}
          <div className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-black text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-400" />
                  Bowling Session Technical Report — {session.stats.totalDeliveries} Deliveries
                </h3>
                <p className="text-[11px] text-slate-400">
                  Player: {session.playerName} • Date: {session.sessionDate} • Bowler-End Camera Calibrated
                </p>
              </div>
              <span className="px-3 py-1 rounded-xl bg-emerald-500/20 text-emerald-300 font-black text-xs border border-emerald-500/30">
                {session.stats.accuracyPercent}% Target Success
              </span>
            </div>

            {/* Distribution Metrics Breakdown (Section 20, 21) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Line Breakdown */}
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 block">
                  Line Distribution
                </span>
                <div className="space-y-1 text-[11px]">
                  {Object.entries(session.stats.lineDistribution).map(([k, v]) => (
                    <div key={k} className="flex justify-between items-center py-0.5">
                      <span className="text-slate-300">{k.replace(/_/g, ' ')}</span>
                      <span className="font-bold text-white font-mono">{v}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Length Breakdown */}
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
                  Length Distribution
                </span>
                <div className="space-y-1 text-[11px]">
                  {Object.entries(session.stats.lengthDistribution).map(([k, v]) => (
                    <div key={k} className="flex justify-between items-center py-0.5">
                      <span className="text-slate-300">{k.replace(/_/g, ' ')}</span>
                      <span className="font-bold text-white font-mono">{v}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Swing Breakdown */}
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block">
                  Movement / Swing
                </span>
                <div className="space-y-1 text-[11px]">
                  {Object.entries(session.stats.swingDistribution).map(([k, v]) => (
                    <div key={k} className="flex justify-between items-center py-0.5">
                      <span className="text-slate-300">{k}</span>
                      <span className="font-bold text-white font-mono">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* AI Coach Structured Insight (Section 33) */}
            <div className="p-4 rounded-2xl bg-emerald-950/20 border border-emerald-500/40 text-xs space-y-3">
              <div className="flex items-center gap-2 text-emerald-400 font-black">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>AI COACH CLINICAL FINDING & DEVELOPMENT PLAN</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-200">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    What is Working
                  </span>
                  <p className="text-[11px] leading-relaxed text-emerald-200">
                    {session.aiCoachInsight.whatIsWorking}
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Top Technical Issue
                  </span>
                  <p className="text-[11px] leading-relaxed text-amber-200 font-bold">
                    {session.aiCoachInsight.topIssue}
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Telemetry Evidence
                  </span>
                  <p className="text-[11px] leading-relaxed text-slate-300">
                    {session.aiCoachInsight.evidence}
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Why It Matters (Match Effect)
                  </span>
                  <p className="text-[11px] leading-relaxed text-slate-300">
                    {session.aiCoachInsight.whyItMatters}
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2 pt-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">
                      Prescribed Corrective Drill
                    </span>
                    <span className="font-bold text-white text-xs">{session.aiCoachInsight.drill}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">
                      Measurable Target
                    </span>
                    <span className="font-bold text-emerald-400 text-xs">
                      {session.aiCoachInsight.target}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => handleAssignPlan()}
                  className="w-full mt-2 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 transition shadow"
                >
                  <Target className="w-3.5 h-3.5" />
                  Assign SMART Plan to Academy Player Profile
                </button>
              </div>

              {planSuccessMessage && (
                <div className="p-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-center font-bold text-[11px]">
                  {planSuccessMessage}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 5: SESSION COMPARISON & PROGRESSION */}
      {/* ========================================================================= */}
      {visionTab === 'comparison' && (
        <div className="p-4 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-3.5 text-xs">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                Multi-Session Target Consistency & Accuracy Progression
              </h3>
              <p className="text-[11px] text-slate-400">
                Track long-term player development across consecutive training spells
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <span className="text-[10px] text-slate-400 block font-mono">Session 1 (Sep 1)</span>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-black text-slate-300">46%</span>
                <span className="text-[10px] text-slate-500">Target Accuracy</span>
              </div>
              <p className="text-[10px] text-slate-400">Overpitched 38% of deliveries</p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <span className="text-[10px] text-slate-400 block font-mono">Session 2 (Sep 8)</span>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-black text-amber-300">58%</span>
                <span className="text-[10px] text-emerald-400">+12% gain</span>
              </div>
              <p className="text-[10px] text-slate-400">Front knee brace improved to 158°</p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950 border border-emerald-500/30 space-y-2">
              <span className="text-[10px] text-emerald-400 block font-mono font-bold">
                Current Session (Today)
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-black text-emerald-400">
                  {session.stats.accuracyPercent}%
                </span>
                <span className="text-[10px] text-emerald-300 font-bold">Top Performance</span>
              </div>
              <p className="text-[10px] text-slate-300">
                {session.stats.bestCorridorStreak} ball streak on off-stump good length
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 6: ACTION BIOMECHANICS & SPINAL SAFETY (PART 1 CORE) */}
      {/* ========================================================================= */}
      {visionTab === 'biomechanics' && (
        <div className="p-4 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-3.5 text-xs">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-400" />
                Kinematic Action Classifier & Lumbar Safety Audit
              </h3>
              <p className="text-[11px] text-slate-400">
                Front-leg bracing, arm slot clock position and spinal counter-rotation diagnostics
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              {
                id: 'SIDE_ON',
                label: 'Side-On Action',
                sub: 'Hips & Shoulders ~90°',
                desc: 'Safe lumbar loading, classical swing',
                color: 'text-cyan-400 border-cyan-500/30 bg-cyan-950/20',
              },
              {
                id: 'FRONT_ON',
                label: 'Front-On Action',
                sub: 'Chest open to batter ~0°-20°',
                desc: 'Inswing and reverse swing orientation',
                color: 'text-blue-400 border-blue-500/30 bg-blue-950/20',
              },
              {
                id: 'SEMI_OPEN',
                label: 'Semi-Open Action',
                sub: 'Hips & Shoulders ~45°',
                desc: 'Balanced modern fast bowling action',
                color: 'text-emerald-400 border-emerald-500/30 bg-emerald-950/20',
              },
              {
                id: 'MIXED_ACTION',
                label: 'Mixed Action',
                sub: 'Counter-rotation >30°',
                desc: 'Lumbar spondylolysis risk trigger',
                color: 'text-rose-400 border-rose-500/40 bg-rose-950/30',
              },
            ].map((act) => (
              <button
                key={act.id}
                onClick={() => {
                  setActionType(act.id as any);
                  setHipSeparationAngle(act.id === 'MIXED_ACTION' ? 36 : 16);
                }}
                className={`p-2.5 rounded-2xl border text-left transition ${
                  actionType === act.id
                    ? `${act.color} ring-2 ring-emerald-500/50 shadow-md`
                    : 'border-slate-800 bg-slate-950 text-slate-400'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-white">{act.label}</span>
                  {act.id === 'MIXED_ACTION' && <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />}
                </div>
                <span className="text-[10px] font-mono text-slate-400 block mt-0.5">{act.sub}</span>
                <p className="text-[10px] text-slate-400 mt-1 line-clamp-2">{act.desc}</p>
              </button>
            ))}
          </div>

          {isMixedAction && (
            <div className="p-3 rounded-2xl bg-rose-950/30 border border-rose-500/50 text-rose-200 space-y-1">
              <span className="font-black text-rose-300 block flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-rose-400" />
                LUMBAR SPONDYLOLYSIS HAZARD ALERT (Separation: {hipSeparationAngle}°)
              </span>
              <p className="text-[11px] text-rose-200/90 leading-relaxed">
                Separation exceeding 30° creates torsional stress at the L4-L5 vertebrae. Immediate re-alignment drills are strongly recommended.
              </p>
            </div>
          )}
        </div>
      )}

      {/* MODALS */}
      {isCameraModalOpen && (
        <CameraSetupAssistantModal
          isOpen={isCameraModalOpen}
          onClose={() => setIsCameraModalOpen(false)}
        />
      )}

      {isCalibrationModalOpen && (
        <PitchCalibrationModal
          isOpen={isCalibrationModalOpen}
          onClose={() => setIsCalibrationModalOpen(false)}
          calibration={session.calibration}
          onSaveCalibration={(cal) => {
            const updated = { ...session, calibration: cal };
            setSession(updated);
            bowlingVisionService.saveBowlingVisionSession(updated);
          }}
        />
      )}

      {isTargetModalOpen && (
        <TargetZoneSelectorModal
          isOpen={isTargetModalOpen}
          onClose={() => setIsTargetModalOpen(false)}
          currentTarget={session.target}
          onSaveTarget={(tgt) => {
            const updated = { ...session, target: tgt };
            setSession(updated);
            bowlingVisionService.saveBowlingVisionSession(updated);
          }}
        />
      )}

      {selectedClipDelivery && (
        <DeliveryClipPlayerModal
          isOpen={!!selectedClipDelivery}
          onClose={() => setSelectedClipDelivery(null)}
          delivery={selectedClipDelivery}
          onSaveOverride={(delId, override) => {
            bowlingVisionService
              .submitDeliveryOverride(session.id, delId, override)
              .then((updated) => {
                if (updated) {
                  setSession(updated);
                }
              });
          }}
        />
      )}

      {/* REAL VIDEO INGESTION MODAL */}
      {isUploadVideoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Ingest Real Bowling Delivery Video</h3>
                  <p className="text-xs text-slate-400">
                    Extract frames at true timestamps & evaluate pixel quality for {player?.name || 'Academy Bowler'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsUploadVideoModalOpen(false)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <UniversalVideoUploader
              label="Select or Drop Bowling Delivery Video (MP4 / MOV / WebM)"
              selectedAngle={uploadAngle}
              onAngleChange={(ang) => setUploadAngle(ang)}
              onVideoIngested={handleRealVideoIngested}
            />
          </div>
        </div>
      )}
    </div>
  );
};
