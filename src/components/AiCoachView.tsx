import React, { useState, useEffect } from 'react';
import { Player, UserRole } from '../types';
import { db } from '../services/db';
import {
  CricketDiscipline,
  CameraAngle,
  PlayerAnalysisSession,
  MultiViewVideoAttachment,
  EvidenceFirstFinding,
  CoachingLevel,
  CricketKnowledgeItem,
  CoachReviewModification,
} from '../types/aiCoachTypes';
import { aiCoachService } from '../services/aiCoachService';
import { BiomechanicsVisualOverlay } from './ai/BiomechanicsVisualOverlay';
import { VideoQualityGateModal } from './ai/VideoQualityGateModal';
import { VideoRecordingAssistantModal } from './ai/VideoRecordingAssistantModal';
import { CoachReviewModal } from './ai/CoachReviewModal';
import { BowlingVisionStudio } from './ai/BowlingVisionStudio';
import { UniversalVideoUploader } from './common/UniversalVideoUploader';
import { VideoMetadata, ExtractedVideoFrame } from '../services/videoIngestionService';
import { VideoQualityResult } from '../types/aiCoachTypes';
import {
  Sparkles,
  Camera,
  Layers,
  Award,
  BookOpen,
  Target,
  Activity,
  History,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Plus,
  RefreshCw,
  Search,
  ExternalLink,
  Sliders,
  Shield,
  Upload,
  Video,
  Play,
  Maximize2,
  Split,
  ChevronDown,
} from 'lucide-react';
import { Back3DButton } from './common/Back3DButton';

interface AiCoachViewProps {
  players: Player[];
  selectedPlayer?: Player;
  initialProblem?: string;
  onPlanCreated?: () => void;
  onBack?: () => void;
}

type ActiveTab =
  | 'analyze'
  | 'assistant'
  | 'history'
  | 'knowledge'
  | 'bowling_vision'
  | 'targets';

export const AiCoachView: React.FC<AiCoachViewProps> = ({
  players = [],
  selectedPlayer,
  initialProblem = '',
  onPlanCreated,
  onBack,
}) => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('analyze');
  const [playerId, setPlayerId] = useState<string>(selectedPlayer?.id || players?.[0]?.id || '');
  const [skill, setSkill] = useState<CricketDiscipline>('BOWLING');
  const [subSkillOrShot, setSubSkillOrShot] = useState<string>('Express Outswing Delivery');
  const [cameraAngle, setCameraAngle] = useState<CameraAngle>('SIDE_ON');
  const [videoUrl, setVideoUrl] = useState<string>(
    'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=800&auto=format&fit=crop&q=80'
  );
  const [secondaryVideoUrl, setSecondaryVideoUrl] = useState<string>('');
  const [secondaryAngle, setSecondaryAngle] = useState<CameraAngle>('FRONT_ON');
  const [hasSecondaryView, setHasSecondaryView] = useState(false);
  const [coachNotes, setCoachNotes] = useState<string>(
    initialProblem || 'Front knee collapses on landing; losing trajectory pace and line control.'
  );

  // Real Ingested Video State
  const [primaryAttachment, setPrimaryAttachment] = useState<MultiViewVideoAttachment | null>(null);
  const [primaryMetadata, setPrimaryMetadata] = useState<VideoMetadata | null>(null);
  const [primaryQuality, setPrimaryQuality] = useState<VideoQualityResult | null>(null);
  const [primaryFrames, setPrimaryFrames] = useState<ExtractedVideoFrame[]>([]);

  const [isLoading, setIsLoading] = useState(false);
  const [currentSession, setCurrentSession] = useState<PlayerAnalysisSession | null>(null);
  const [playerHistory, setPlayerHistory] = useState<PlayerAnalysisSession[]>([]);

  // Modals state
  const [isQualityModalOpen, setIsQualityModalOpen] = useState(false);
  const [isAssistantModalOpen, setIsAssistantModalOpen] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);

  // Before / After comparison state
  const [comparisonSessionA, setComparisonSessionA] = useState<PlayerAnalysisSession | null>(null);
  const [comparisonSessionB, setComparisonSessionB] = useState<PlayerAnalysisSession | null>(null);
  const [isComparing, setIsComparing] = useState(false);

  // Knowledge base filters
  const [kbSkillFilter, setKbSkillFilter] = useState<string>('ALL');
  const [kbLevelFilter, setKbLevelFilter] = useState<string>('ALL');
  const [kbSearch, setKbSearch] = useState('');

  const activePlayer = (players || []).find((p) => p.id === playerId);

  // Load player analysis history whenever active player changes
  useEffect(() => {
    if (playerId) {
      aiCoachService.getPlayerAnalyses(playerId).then((history) => {
        setPlayerHistory(history);
        if (history.length > 0 && !currentSession) {
          setCurrentSession(history[0]);
        }
      });
    }
  }, [playerId]);

  // Skill sub-options
  const getSubSkillOptions = (s: CricketDiscipline): string[] => {
    switch (s) {
      case 'BOWLING':
        return [
          'Express Outswing Delivery',
          'Express Inswing Delivery',
          'Off-Spin & Drift Action',
          'Leg-Break & Googly Release',
          'Bouncer / Short-Pitched Bumper',
          'Yorker Toe-Crusher Execution',
          'Slower Ball Off-Cutter',
        ];
      case 'BATTING':
        return [
          'Front-Foot Cover Drive',
          'Straight Drive Down the Ground',
          'Back-Foot Punch & Cut',
          'Pull & Hook Against High Pace',
          'Forward Defensive Against Spin',
          'Sweep & Reverse Sweep',
          'Lofted Extra-Cover Loft',
        ];
      case 'WICKETKEEPING':
        return [
          'Standing Up to Spin (Low Collection)',
          'Standing Back to Pace (Leg-Side Take)',
          'Quick Stumping Reflex Execution',
          'Dive & Lateral Reach',
        ];
      case 'FIELDING':
        return [
          'High Boundary Skier Catching',
          'Aggressive Pick-up & Direct Hit',
          'Crow-Hop Deep Outfield Throw',
          'Sliding Stop & Boundary Boundary Cut',
        ];
    }
  };

  // Run AI Video Analysis
  const handleRunAnalysis = async () => {
    setIsLoading(true);
    try {
      const primary: MultiViewVideoAttachment = primaryAttachment || {
        id: `vid-${Date.now()}-1`,
        angle: cameraAngle,
        url: videoUrl,
        label: `${cameraAngle} View (Sample Resource)`,
        durationSec: 3.5,
        fps: 120,
        quality: 'GOOD',
        isPrimary: true,
        isRealVideo: false,
      };

      const videos: MultiViewVideoAttachment[] = [primary];

      if (hasSecondaryView && secondaryVideoUrl) {
        videos.push({
          id: `vid-${Date.now()}-2`,
          angle: secondaryAngle,
          url: secondaryVideoUrl,
          label: `${secondaryAngle} View`,
          durationSec: 3.5,
          fps: 120,
          quality: 'GOOD',
          isRealVideo: false,
        });
      }

      const qualityCheck =
        primaryQuality ||
        aiCoachService.evaluateVideoQuality({
          detectedAngle: cameraAngle,
          frameRateFps: primaryMetadata?.estimatedFps || 120,
          cameraStability: 'STABLE_TRIPOD',
          resolution: primaryMetadata?.resolutionLabel || '1080p',
        });

      const response = await fetch('/api/ai/analyze-player-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId,
          playerName: activePlayer?.name || 'Academy Player',
          skill,
          subSkillOrShotType: subSkillOrShot,
          videos,
          qualityChecklist: qualityCheck.checklist,
          isRealVideo: !!primary.isRealVideo,
          videoMetadata: primaryMetadata,
          extractedFrames: primaryFrames.map((f) => ({
            frameIndex: f.frameIndex,
            timestampSec: f.timestampSec,
            blurVariance: f.blurVariance,
            meanLuminance: f.meanLuminance,
          })),
          playerContext: {
            playerId: activePlayer?.id,
            name: activePlayer?.name,
            age: activePlayer?.age,
            group: activePlayer?.group,
            primaryRole: activePlayer?.primaryRole,
            battingStyle: activePlayer?.battingStyle,
            bowlingStyle: activePlayer?.bowlingStyle,
            overallRating: activePlayer?.overallRating,
          },
          coachNotes,
        }),
      });

      if (response.ok) {
        const json = await response.json();
        if (json.success && json.data) {
          setCurrentSession(json.data);
          setPlayerHistory((prev) => [json.data, ...prev]);
        }
      }
    } catch (e) {
      console.error('Failed to run AI player analysis', e);
    } finally {
      setIsLoading(false);
    }
  };

  // Convert approved finding into a persistent Academy plan/target
  const handleApplyFindingToPlan = (finding: EvidenceFirstFinding) => {
    if (!playerId) return;

    if (skill === 'BOWLING') {
      db.addBowlingPlan({
        playerId,
        problem: finding.directObservation,
        severity: finding.priority === 'TOP_PRIORITY' ? 'High' : 'Medium',
        cause: finding.rootCauseHypothesis,
        correction: `${finding.recommendation.cue}: ${finding.recommendation.coachingCue}`,
        recommendedDrill: `${finding.recommendation.drillName} (${finding.recommendation.sets} of ${finding.recommendation.reps})`,
        target: finding.recommendation.measurableTarget,
        deadline: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        coachNotes: `AI Biomechanical finding: ${finding.technicalInterpretation}. Re-test condition: ${finding.recommendation.reTestCondition}`,
        progress: 10,
        status: 'In Progress',
      });
    } else {
      db.addTarget({
        playerId,
        category: skill === 'BATTING' ? 'Batting' : skill === 'WICKETKEEPING' ? 'Wicketkeeping' : 'Fielding',
        problem: finding.directObservation,
        objective: finding.recommendation.measurableTarget,
        targetValue: finding.recommendation.measurableTarget,
        currentValue: 'Baseline captured',
        deadline: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        drillOrExercise: `${finding.recommendation.drillName}: ${finding.recommendation.drillDescription}`,
        status: 'In Progress',
        progress: 10,
        priority: finding.priority === 'TOP_PRIORITY' ? 'High' : 'Medium',
        coachName: 'CRICSPHERE Head Coach',
      });
    }

    if (onPlanCreated) onPlanCreated();
  };

  // Filtered knowledge base items
  const filteredKb = aiCoachService.getKnowledgeBase({
    skill: kbSkillFilter === 'ALL' ? undefined : (kbSkillFilter as CricketDiscipline),
    level: kbLevelFilter === 'ALL' ? undefined : (kbLevelFilter as CoachingLevel),
    topic: kbSearch || undefined,
  });

  return (
    <div className="space-y-4 pb-4 px-3 pt-3 max-w-5xl mx-auto text-xs text-white">
      {onBack && (
        <div className="flex items-center">
          <Back3DButton onClick={onBack} label="Back" />
        </div>
      )}
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-teal-950 p-4 rounded-3xl border border-emerald-500/30 shadow-2xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 via-teal-400 to-cyan-400 p-0.5 shadow-lg flex items-center justify-center shrink-0">
              <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-amber-300 animate-pulse" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg font-black text-white tracking-tight">
                  CRICSPHERE HIGH-PERFORMANCE AI COACH
                </h1>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                  Level 1–3 & HP Research
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Evidence-First Biomechanics • Multi-View Computer Vision • Player Development Directorate
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsAssistantModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-300 hover:text-white hover:border-emerald-600 transition flex items-center gap-1.5 shadow"
            >
              <Camera className="w-3.5 h-3.5 text-cyan-400" />
              <span>Camera Setup</span>
            </button>
            <button
              onClick={() => setIsQualityModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-300 hover:text-white hover:border-emerald-600 transition flex items-center gap-1.5 shadow"
            >
              <Shield className="w-3.5 h-3.5 text-emerald-400" />
              <span>Quality Gate</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none border-b border-slate-800 text-xs">
        {[
          { id: 'analyze', label: 'Analyze Player', icon: Sparkles },
          { id: 'assistant', label: 'Capture Guide', icon: Camera },
          { id: 'history', label: 'Analysis History', icon: History, count: playerHistory.length },
          { id: 'knowledge', label: 'Knowledge Base', icon: BookOpen },
          { id: 'bowling_vision', label: 'Bowling Vision', icon: Activity },
          { id: 'targets', label: 'Development Plans', icon: Target },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as ActiveTab)}
              className={`px-3 py-2 rounded-xl whitespace-nowrap font-bold text-xs transition flex items-center gap-1.5 ${
                isActive
                  ? 'bg-emerald-500 text-slate-950 shadow-md font-black'
                  : 'bg-slate-900/60 text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {tab.count !== undefined && tab.count > 0 && (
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

      {/* ========================================================================= */}
      {/* TAB 1: ANALYZE PLAYER (EVIDENCE-FIRST BIOMECHANICS & MULTI-VIEW VISION) */}
      {/* ========================================================================= */}
      {activeTab === 'analyze' && (
        <div className="space-y-4">
          {/* Player & Session Configuration Card */}
          <div className="p-4 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Player Selector */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Academy Player</label>
                <select
                  value={playerId}
                  onChange={(e) => setPlayerId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-semibold focus:outline-none focus:border-emerald-500"
                >
                  {players.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.primaryRole} • {p.group})
                    </option>
                  ))}
                </select>
              </div>

              {/* Skill Discipline */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Cricket Discipline</label>
                <select
                  value={skill}
                  onChange={(e) => {
                    const next = e.target.value as CricketDiscipline;
                    setSkill(next);
                    setSubSkillOrShot(getSubSkillOptions(next)[0]);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-semibold focus:outline-none focus:border-emerald-500"
                >
                  <option value="BOWLING">Bowling Biomechanics</option>
                  <option value="BATTING">Batting Technique & Shots</option>
                  <option value="WICKETKEEPING">Wicketkeeping Fundamentals</option>
                  <option value="FIELDING">Fielding & Catching Dynamics</option>
                </select>
              </div>

              {/* Sub-Skill / Shot Classification */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Shot / Delivery Pattern</label>
                <select
                  value={subSkillOrShot}
                  onChange={(e) => setSubSkillOrShot(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-semibold focus:outline-none focus:border-emerald-500"
                >
                  {getSubSkillOptions(skill).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Real Video Ingestion Pipeline */}
            <div className="pt-1">
              <UniversalVideoUploader
                label={`Select or Drop Video (${subSkillOrShot})`}
                selectedAngle={cameraAngle}
                onAngleChange={setCameraAngle}
                existingAttachment={primaryAttachment}
                onVideoIngested={({ attachment, metadata, quality, frames }) => {
                  setPrimaryAttachment(attachment);
                  setPrimaryMetadata(metadata);
                  setPrimaryQuality(quality);
                  setPrimaryFrames(frames);
                  setVideoUrl(attachment.url);
                }}
                onClear={() => {
                  setPrimaryAttachment(null);
                  setPrimaryMetadata(null);
                  setPrimaryQuality(null);
                  setPrimaryFrames([]);
                }}
              />

              {/* Secondary View Option (Multi-Angle Evidence Fusion) */}
              <div className="mt-3 p-3 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-purple-400 flex items-center gap-1.5">
                    <Split className="w-3.5 h-3.5" /> Secondary Corroborating View (Dual-Angle Fusion)
                  </span>
                  <label className="flex items-center gap-1.5 text-[10px] text-slate-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasSecondaryView}
                      onChange={(e) => setHasSecondaryView(e.target.checked)}
                      className="rounded accent-purple-500"
                    />
                    <span>Enable Dual-Angle Fusion</span>
                  </label>
                </div>

                {hasSecondaryView ? (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center gap-2">
                      <select
                        value={secondaryAngle}
                        onChange={(e) => setSecondaryAngle(e.target.value as CameraAngle)}
                        className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[10px] text-purple-300 font-bold focus:outline-none"
                      >
                        <option value="FRONT_ON">Front-On (Stump Line)</option>
                        <option value="SIDE_ON">Side-On (90° Sagittal)</option>
                        <option value="BACK_ON">Back-On (Behind Bowler)</option>
                        <option value="BOWLER_END">Bowler-End View</option>
                      </select>
                      <input
                        type="text"
                        value={secondaryVideoUrl}
                        onChange={(e) => setSecondaryVideoUrl(e.target.value)}
                        placeholder="Secondary camera angle video URL or cloud asset..."
                        className="flex-1 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-white focus:outline-none"
                      />
                    </div>
                  </div>
                ) : (
                  <p className="text-[10px] text-slate-500">
                    Dual-angle fusion combines side-on and front-on views to correlate sagittal stride and frontal head alignment.
                  </p>
                )}
              </div>
            </div>

            {/* Coach Clinical Notes & Focus Area */}
            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1">
                Coach Focus Area / Suspected Technical Issue
              </label>
              <textarea
                rows={2}
                value={coachNotes}
                onChange={(e) => setCoachNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500 text-xs"
                placeholder="Describe specific flaw or question for the AI Biomechanics engine..."
              />
            </div>

            {/* Action Bar */}
            <div className="flex items-center justify-between pt-1">
              <span className="text-[10px] text-slate-400">
                Active Player: <strong className="text-white">{activePlayer?.name}</strong> • Rating: {activePlayer?.overallRating}/100
              </span>

              <button
                onClick={handleRunAnalysis}
                disabled={isLoading}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:brightness-110 text-white font-black text-xs transition flex items-center gap-2 shadow-lg shadow-emerald-950 active:scale-95 disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-amber-300" />
                    <span>Processing Biomechanics...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>Run Evidence-First AI Analysis</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Current Session Results Display */}
          {currentSession && (
            <div className="space-y-4">
              {/* Biomechanical Visual Overlay Card */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                    <Activity className="w-4 h-4 text-amber-400" />
                    Interactive Computer Vision & Biomechanical Joint Mapping
                  </h3>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-900 border border-slate-800 text-slate-300 font-mono">
                      Session ID: {currentSession.id.slice(0, 15)}...
                    </span>
                    <button
                      onClick={() => setIsReviewModalOpen(true)}
                      className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold hover:bg-amber-500/30 transition flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Coach Endorsement</span>
                    </button>
                  </div>
                </div>

                <BiomechanicsVisualOverlay
                  mediaUrl={currentSession.videos?.[0]?.url || videoUrl}
                  frames={currentSession.visualAnnotations}
                />
              </div>

              {/* Multi-View Evidence Fusion Summary */}
              {currentSession.evidenceFusion && (
                <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-purple-500/30 shadow-lg space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-purple-300 flex items-center gap-1.5">
                      <Split className="w-3.5 h-3.5 text-purple-400" />
                      Multi-View Evidence Fusion Synthesis ({currentSession.evidenceFusion.angleCount} Camera Views)
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 text-[10px] font-bold border border-purple-500/40">
                      Fused Confidence: {currentSession.evidenceFusion.fusedConfidence}
                    </span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {currentSession.evidenceFusion.synthesisSummary}
                  </p>
                </div>
              )}

              {/* TOP 1–3 PRIORITY ISSUES (Evidence-First Framework) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-rose-400" />
                    Top Priority Biomechanical Flaws (Immediate Intervention)
                  </h3>
                  <span className="text-[10px] text-slate-400">
                    Prioritized by: High Impact • High Confidence • Trainable
                  </span>
                </div>

                <div className="space-y-3">
                  {currentSession.topPriorityFlaws.map((flaw, idx) => (
                    <div
                      key={flaw.id || idx}
                      className="p-4 rounded-3xl bg-slate-900 border border-rose-900/40 shadow-xl space-y-3"
                    >
                      {/* Flaw Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[10px] font-black border border-rose-500/40">
                              PRIORITY #{idx + 1}
                            </span>
                            <span className="text-xs font-bold text-white">{flaw.subPhase}</span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              Confidence: {flaw.confidence}
                            </span>
                          </div>
                          <p className="text-xs font-bold text-slate-200 mt-1">
                            {flaw.directObservation}
                          </p>
                        </div>

                        {flaw.measurement && (
                          <div className="text-right shrink-0 p-2 rounded-xl bg-slate-950 border border-slate-800">
                            <div className="text-base font-black text-amber-400">
                              {flaw.measurement.value} {flaw.measurement.unit}
                            </div>
                            <div className="text-[9px] text-slate-400">{flaw.measurement.parameter}</div>
                            {flaw.measurement.normalRange && (
                              <div className="text-[9px] text-emerald-400">Normal: {flaw.measurement.normalRange}</div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Evidence-First Technical Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px] pt-1">
                        <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800/80 space-y-1">
                          <span className="text-[10px] uppercase font-bold text-cyan-400 block">
                            Technical Interpretation
                          </span>
                          <p className="text-slate-300 leading-relaxed">{flaw.technicalInterpretation}</p>
                        </div>

                        <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800/80 space-y-1">
                          <span className="text-[10px] uppercase font-bold text-amber-400 block">
                            Root Cause Hypothesis
                          </span>
                          <p className="text-slate-300 leading-relaxed">{flaw.rootCauseHypothesis}</p>
                        </div>

                        <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800/80 space-y-1">
                          <span className="text-[10px] uppercase font-bold text-rose-400 block">
                            Performance Effect
                          </span>
                          <p className="text-slate-300 leading-relaxed">{flaw.performanceEffect}</p>
                        </div>
                      </div>

                      {/* Prescriptive Correction & Drill Card */}
                      <div className="p-3.5 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-black uppercase text-emerald-400">
                              Prescribed Corrective Drill:
                            </span>
                            <span className="font-bold text-white text-xs">{flaw.recommendation.drillName}</span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-900 text-slate-300 border border-slate-700">
                              {flaw.recommendation.sets} • {flaw.recommendation.reps}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300">{flaw.recommendation.drillDescription}</p>
                          <div className="text-[10px] text-amber-300 pt-0.5">
                            <strong>Mental Coaching Cue:</strong> "{flaw.recommendation.cue}" • <strong>Target:</strong> {flaw.recommendation.measurableTarget}
                          </div>
                        </div>

                        <button
                          onClick={() => handleApplyFindingToPlan(flaw)}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition flex items-center gap-1.5 shadow active:scale-95 shrink-0"
                          title="Save this correction to player's official development target list"
                        >
                          <Target className="w-3.5 h-3.5" />
                          <span>Add to Training Plan</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Secondary Observations */}
              {currentSession.secondaryObservations && currentSession.secondaryObservations.length > 0 && (
                <div className="space-y-2 pt-2">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                    Secondary Technical Observations
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {currentSession.secondaryObservations.map((obs, i) => (
                      <div key={i} className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-1 text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white">{obs.subPhase}</span>
                          <span className="text-[10px] text-slate-400 font-mono">Conf: {obs.confidence}</span>
                        </div>
                        <p className="text-slate-300">{obs.directObservation}</p>
                        <p className="text-[10px] text-slate-400 italic">Cue: "{obs.recommendation.cue}"</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: VIDEO CAPTURE ASSISTANT (STANDARDIZED RECORDING GUIDE) */}
      {/* ========================================================================= */}
      {activeTab === 'assistant' && (
        <div className="p-4 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-sm font-black text-white flex items-center gap-2">
                <Camera className="w-4 h-4 text-emerald-400" />
                Standardized Video Capture Assistant
              </h2>
              <p className="text-xs text-slate-400">
                Follow these exact placement guidelines so computer vision can reliably calculate joint angles.
              </p>
            </div>
            <button
              onClick={() => setIsAssistantModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition"
            >
              Open Interactive Wizard
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <h3 className="font-bold text-white text-xs text-emerald-400">Fast Bowling Capture Protocol</h3>
              <p className="text-slate-300 text-[11px] leading-relaxed">
                • <strong>Side-On (90°):</strong> Place tripod 6-8 meters away on the bowler's bowling arm side at waist height. Keep both bowling crease and popping crease visible.
              </p>
              <p className="text-slate-300 text-[11px] leading-relaxed">
                • <strong>Front-On (Stump Line):</strong> Mount directly behind bowling stumps at 1.4m height or from keeper position aligned with off-stump.
              </p>
              <p className="text-slate-300 text-[11px] leading-relaxed">
                • <strong>Slow-Mo:</strong> Use 120fps or 240fps slow-motion to prevent ball and hand motion blur at release.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <h3 className="font-bold text-white text-xs text-cyan-400">Batting Analysis Protocol</h3>
              <p className="text-slate-300 text-[11px] leading-relaxed">
                • <strong>Side-On View:</strong> Perpendicular to the pitch looking through the square leg or point corridor, 5-7 meters away.
              </p>
              <p className="text-slate-300 text-[11px] leading-relaxed">
                • <strong>Front 45° Angle:</strong> Diagonal view from extra cover to observe head dip and front shoulder alignment into the drive.
              </p>
              <p className="text-slate-300 text-[11px] leading-relaxed">
                • <strong>Framing:</strong> Keep batter stance, full bat backlift peak, stride, and 2 follow-through paces visible.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: ANALYSIS HISTORY & BEFORE / AFTER COMPARISON */}
      {/* ========================================================================= */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-white flex items-center gap-2">
              <History className="w-4 h-4 text-emerald-400" />
              Player Analysis History ({playerHistory.length} Sessions Recorded)
            </h2>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsComparing(!isComparing)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  isComparing ? 'bg-cyan-600 text-white shadow' : 'bg-slate-900 border border-slate-800 text-slate-300'
                }`}
              >
                <Split className="w-3.5 h-3.5" />
                <span>{isComparing ? 'Exit Comparison' : 'Compare Before vs After'}</span>
              </button>
            </div>
          </div>

          {/* Side-by-side comparison mode */}
          {isComparing && (
            <div className="p-4 rounded-3xl bg-slate-900/95 border border-cyan-500/30 shadow-2xl space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="font-bold text-white text-xs">Before vs After Biomechanical Progress Inspection</span>
                <span className="text-[10px] text-slate-400">Select two historical sessions to compare kinetic angles</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                  <span className="font-bold text-emerald-400 text-xs block">Baseline Session (Before)</span>
                  <select
                    onChange={(e) => {
                      const found = playerHistory.find((s) => s.id === e.target.value);
                      setComparisonSessionA(found || null);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                  >
                    <option value="">Select Baseline Session...</option>
                    {playerHistory.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.sessionDate} • {s.skill} ({s.subSkillOrShotType})
                      </option>
                    ))}
                  </select>

                  {comparisonSessionA && (
                    <div className="space-y-1.5 pt-2 text-[11px]">
                      <span className="font-bold text-white block">Top Flaw:</span>
                      <p className="text-slate-300">{comparisonSessionA.topPriorityFlaws[0]?.directObservation}</p>
                      {comparisonSessionA.topPriorityFlaws[0]?.measurement && (
                        <div className="text-amber-400 font-bold">
                          Angle: {comparisonSessionA.topPriorityFlaws[0]?.measurement?.value}{comparisonSessionA.topPriorityFlaws[0]?.measurement?.unit}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                  <span className="font-bold text-cyan-400 text-xs block">Follow-Up Re-Test Session (After)</span>
                  <select
                    onChange={(e) => {
                      const found = playerHistory.find((s) => s.id === e.target.value);
                      setComparisonSessionB(found || null);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                  >
                    <option value="">Select Follow-up Session...</option>
                    {playerHistory.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.sessionDate} • {s.skill} ({s.subSkillOrShotType})
                      </option>
                    ))}
                  </select>

                  {comparisonSessionB && (
                    <div className="space-y-1.5 pt-2 text-[11px]">
                      <span className="font-bold text-white block">Top Flaw:</span>
                      <p className="text-slate-300">{comparisonSessionB.topPriorityFlaws[0]?.directObservation}</p>
                      {comparisonSessionB.topPriorityFlaws[0]?.measurement && (
                        <div className="text-emerald-400 font-bold">
                          Angle: {comparisonSessionB.topPriorityFlaws[0]?.measurement?.value}{comparisonSessionB.topPriorityFlaws[0]?.measurement?.unit}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Timeline list of sessions */}
          <div className="space-y-2.5">
            {playerHistory.length === 0 ? (
              <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center text-slate-500">
                No historical AI biomechanical analyses recorded yet for this player.
              </div>
            ) : (
              playerHistory.map((sess) => (
                <div
                  key={sess.id}
                  onClick={() => {
                    setCurrentSession(sess);
                    setActiveTab('analyze');
                  }}
                  className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-emerald-600/60 transition cursor-pointer shadow-md flex items-center justify-between gap-3 group"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">{sess.sessionDate}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">
                        {sess.skill}
                      </span>
                      <span className="text-[10px] text-slate-400">{sess.subSkillOrShotType}</span>
                    </div>
                    <p className="text-xs text-slate-300 truncate">
                      {sess.topPriorityFlaws[0]?.directObservation || 'Biomechanical session recorded'}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        sess.coachReviewStatus === 'COACH_APPROVED'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-amber-500/20 text-amber-400'
                      }`}
                    >
                      {sess.coachReviewStatus.replace('_', ' ')}
                    </span>
                    <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 transition" />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: CRICKET COACHING KNOWLEDGE BASE (LEVELS 1-3 & HP LAYER) */}
      {/* ========================================================================= */}
      {activeTab === 'knowledge' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-black text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-400" />
                Verified Cricket Coaching Knowledge Repository
              </h2>
              <p className="text-xs text-slate-400">
                Ground-truth coaching progressions: Foundation, Levels 1–3 & Advanced High-Performance Research Layer.
              </p>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <input
                type="text"
                value={kbSearch}
                onChange={(e) => setKbSearch(e.target.value)}
                placeholder="Search topic or claim..."
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Skill:</span>
            {['ALL', 'BOWLING', 'BATTING', 'WICKETKEEPING', 'FIELDING'].map((sk) => (
              <button
                key={sk}
                onClick={() => setKbSkillFilter(sk)}
                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition ${
                  kbSkillFilter === sk ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                {sk}
              </button>
            ))}

            <span className="text-[10px] font-bold text-slate-400 uppercase ml-2">Level:</span>
            {['ALL', 'LEVEL_1', 'LEVEL_2', 'LEVEL_3', 'ADVANCED_HP_RESEARCH'].map((lvl) => (
              <button
                key={lvl}
                onClick={() => setKbLevelFilter(lvl)}
                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition ${
                  kbLevelFilter === lvl ? 'bg-cyan-600 text-white' : 'bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                {lvl.replace('_', ' ')}
              </button>
            ))}
          </div>

          {/* Knowledge Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredKb.map((item) => (
              <div
                key={item.knowledgeId}
                className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2 text-xs shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">
                      {item.level.replace('_', ' ')}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                      {item.skill}
                    </span>
                  </div>
                  <span className="text-[10px] text-amber-400 font-mono">{item.status}</span>
                </div>

                <div>
                  <h4 className="font-bold text-white text-xs">{item.topic}</h4>
                  <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">{item.claim}</p>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-850 text-[10px] space-y-1">
                  <div className="flex items-center justify-between text-slate-400">
                    <span>Source: {item.source}</span>
                    <span>Evidence: {item.evidenceStrength}/5 ★</span>
                  </div>
                  <p className="text-slate-400 italic">"{item.evidence}"</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: BOWLING VISION & BIOMECHANICS STUDIO */}
      {/* ========================================================================= */}
      {activeTab === 'bowling_vision' && (
        <BowlingVisionStudio
          player={activePlayer}
          onApplyPlan={(title) => {
            if (onPlanCreated) {
              onPlanCreated();
            }
          }}
        />
      )}

      {/* ========================================================================= */}
      {/* TAB 6: DEVELOPMENT PLANS & SMART TARGETS */}
      {/* ========================================================================= */}
      {activeTab === 'targets' && (
        <div className="p-4 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Target className="w-4 h-4 text-emerald-400" />
                Active Player Development Plans & Corrective Targets
              </h3>
              <p className="text-xs text-slate-400">
                Directly synchronized with official Academy SMART targets and correction plans.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {db.getState().targets.filter((t) => t.playerId === playerId).length === 0 &&
            db.getState().bowlingPlans.filter((p) => p.playerId === playerId).length === 0 ? (
              <p className="text-slate-500 text-center py-6 text-xs">
                No active development targets registered for this player. Run an AI analysis to prescribe customized drills.
              </p>
            ) : (
              <>
                {db
                  .getState()
                  .bowlingPlans.filter((p) => p.playerId === playerId)
                  .map((bp) => (
                    <div
                      key={bp.id}
                      className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-start justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white">{bp.problem}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-red-500/20 text-red-400 font-bold">
                            {bp.severity} Flaw
                          </span>
                        </div>
                        <p className="text-[11px] text-emerald-400 mt-1">Drill: {bp.recommendedDrill}</p>
                        <p className="text-[10px] text-slate-400">Target: {bp.target}</p>
                      </div>
                      <span className="text-[11px] font-bold text-amber-400">{bp.progress}%</span>
                    </div>
                  ))}
              </>
            )}
          </div>
        </div>
      )}

      {/* MODALS */}
      {isQualityModalOpen && (
        <VideoQualityGateModal
          isOpen={isQualityModalOpen}
          onClose={() => setIsQualityModalOpen(false)}
          qualityResult={aiCoachService.evaluateVideoQuality({
            detectedAngle: cameraAngle,
            frameRateFps: 120,
            cameraStability: 'STABLE_TRIPOD',
            resolution: '1080p',
          })}
          onProceedAnyway={() => {}}
        />
      )}

      {isAssistantModalOpen && (
        <VideoRecordingAssistantModal
          isOpen={isAssistantModalOpen}
          onClose={() => setIsAssistantModalOpen(false)}
          defaultSkill={skill}
        />
      )}

      {isReviewModalOpen && currentSession && (
        <CoachReviewModal
          isOpen={isReviewModalOpen}
          onClose={() => setIsReviewModalOpen(false)}
          session={currentSession}
          onSaveReview={(rev) => {
            aiCoachService.submitCoachReview(currentSession.id, rev).then((updated) => {
              if (updated) {
                setCurrentSession(updated);
              }
            });
          }}
        />
      )}
    </div>
  );
};
